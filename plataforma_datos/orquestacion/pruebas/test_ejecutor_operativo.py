"""Composición Git/generación/validador reales; motor interceptado sin descargas ni secretos."""

import json
import os
import subprocess
import sys
import tempfile
import unittest
from dataclasses import replace
from pathlib import Path
from unittest import mock

from plataforma_datos.comun.nucleo import RAIZ
from plataforma_datos.orquestacion import ejecutor_operativo as ejecutor
from plataforma_datos.orquestacion.almacen_generaciones import guardar_generacion, recuperar_generacion
from plataforma_datos.orquestacion.almacen_trabajos import REFERENCIA, inicializar_referencia, leer_referencia
from plataforma_datos.orquestacion.generacion_operativa import ESTADO, exportar_generacion, restaurar_generacion
from plataforma_datos.orquestacion.pruebas.test_almacen_artefactos import serializar, sha
from plataforma_datos.orquestacion.pruebas.test_almacen_trabajos import SOLICITUD, Memoria, snapshot
from plataforma_datos.orquestacion.pruebas.test_aprovisionar_candidato import git
from plataforma_datos.orquestacion.pruebas.test_generacion_operativa import preparar

REVISION_BASE = "b" * 40


class Cliente:
    """Solo confirma tras la referencia durable; puede perder el acuse de la llamada de retorno."""

    def __init__(self, almacen: Memoria) -> None:
        self.almacen = almacen
        self.inicios: list[tuple] = []
        self.recibos: list[bytes] = []
        self.inicio = "aplicado"
        self.perder = False

    def confirmar_inicio(self, *argumentos: object) -> str:
        """Registra una llamada de permiso.

        Returns:
            Respuesta controlada del receptor.
        """
        self.inicios.append(argumentos)
        return self.inicio

    def enviar_resultado(self, recibo: bytes) -> str:
        """Comprueba que la CAS precede a la llamada de retorno.

        Returns:
            Acuse confirmado cuando no se pierde la respuesta.

        Raises:
            OSError: Respuesta incierta después del envío.
        """
        documento = leer_referencia(self.almacen)
        assert documento["trabajo"]["solicitudId"] == json.loads(recibo)["solicitudId"]
        self.recibos.append(recibo)
        if self.perder:
            raise OSError("respuesta incierta")
        return "aplicado"


class PruebaEjecutorOperativo(unittest.TestCase):
    """El motor no se repite y cada resultado espera conservación verificable."""

    def setUp(self) -> None:
        """Checkout Git pequeño, dependencias privadas y generación sintética completa."""
        temporal = tempfile.TemporaryDirectory()
        self.addCleanup(temporal.cleanup)
        self.raiz = Path(temporal.name).resolve()
        self.checkout = self.raiz / "Código Año 2026"
        self.checkout.mkdir()
        git(self.checkout, "init", "-q")
        validador = self.checkout / ejecutor.VALIDADOR
        validador.parent.mkdir(parents=True)
        validador.write_text(
            f"import {{ comprobarRecibo }} from {json.dumps((RAIZ / ejecutor.VALIDADOR).as_uri())};\n"
            "comprobarRecibo(process.argv[2]);\n",
            encoding="utf-8",
        )
        exportador = self.checkout / ejecutor.EXPORTADOR
        exportador.parent.mkdir(parents=True)
        exportador.write_text("// La prueba intercepta solo la construcción, no sus verificadores.\n", encoding="utf-8")
        git(self.checkout, "add", ".")
        git(self.checkout, "commit", "-qm", "Fixture privada")
        revision = git(self.checkout, "rev-parse", "HEAD")
        (self.checkout / ".venv/bin").mkdir(parents=True)
        (self.checkout / ".venv/bin/python").symlink_to(sys.executable)
        (self.checkout / "node_modules").mkdir()
        self.trabajo = self.raiz / "Trabajo separado"
        self.trabajo.mkdir()
        self.config = ejecutor.ConfiguracionEjecutorOperativo(
            checkout=self.checkout,
            directorio_trabajo=self.trabajo,
            revision_codigo=revision,
            solicitud_id=SOLICITUD,
            revision_reserva=1,
            run_id="123",
            run_attempt="1",
            accion="actualizar-datos",
        )
        self.almacen = Memoria()
        origen = self.raiz / "base original"
        preparar(origen)
        generacion = self.raiz / "base exportada"
        resumen = exportar_generacion(origen, generacion, REVISION_BASE)
        guardar_generacion(generacion, REVISION_BASE, resumen["sha256Manifiesto"], self.almacen)
        self.base = {"revisionCodigo": REVISION_BASE, "sha256Manifiesto": resumen["sha256Manifiesto"]}
        self.inicial = inicializar_referencia(self.base, self.almacen)
        self.cliente = Cliente(self.almacen)
        self.motores: list[Path] = []
        self.exportaciones: list[Path] = []
        self.resultado = "validado"
        self.version_recibo = 1
        self.proceso_real = ejecutor.ejecutar_con_plazo
        parche = mock.patch.object(ejecutor, "ejecutar_con_plazo", side_effect=self.proceso)
        parche.start()
        self.addCleanup(parche.stop)

    def proceso(self, orden: list[str], cwd: Path, plazo: float, entorno: dict) -> subprocess.CompletedProcess:
        """Intercepta motor/construcción; los validadores y transferencias son reales.

        Returns:
            Resultado del motor sintético o del validador real.
        """
        if len(orden) > 1 and orden[1] == str(cwd / ejecutor.EXPORTADOR):
            return self.exportar_artefacto(orden, cwd, plazo, entorno)
        if "plataforma_datos.orquestacion.candidato" not in orden:
            return self.proceso_real(orden, cwd, plazo, entorno)
        self.motores.append(cwd)
        self.assertFalse(any(k.startswith(("FARO_", "AWS_", "ACTIONS_")) for k in entorno))
        self.assertTrue(Path(entorno["HOME"]).is_relative_to(self.config.directorio_trabajo))
        self.assertNotIn("SECRETO-SENTINELA", json.dumps(orden + list(entorno.values())))
        self.assertEqual((cwd / ".venv").resolve(), self.checkout / ".venv")
        rechazo = self.resultado == "rechazado"
        cuerpo = {
            "version": self.version_recibo,
            "accion": self.config.accion,
            "resultado": self.resultado,
            "veredicto": "ámbar" if rechazo else "verde",
            "terminadoEn": snapshot()["observadoEn"],
            "estado": snapshot(),
            "huellaPaquete": None if rechazo else sha((cwd / "datos/manifiesto.json").read_bytes())[:16],
            "error": "actualizacion_no_admitida" if rechazo else None,
        }
        if self.resultado == "sin-pendientes":
            cuerpo.update(veredicto=None, huellaPaquete=None)
        if rechazo:
            estado = json.loads((cwd / ESTADO).read_bytes())
            estado["modulos"]["paquete"]["fallos_seguidos"] = 1
            estado["actualizacion"]["comienzo_utc"] = "2026-10-16T12:00:00+00:00"
            # Estado coherente real para demostrar que el siguiente intento conserva el rechazo.
            estado["modulos"]["paquete"].update(
                ultimo_intento_utc="2026-10-16T12:00:00+00:00",
                veredicto="ámbar",
                proximo_reintento_utc="2026-10-17T12:00:00+00:00",
            )
            (cwd / ESTADO).write_text(json.dumps(estado), encoding="utf-8")
        Path(orden[-1]).write_text(json.dumps(cuerpo), encoding="utf-8")
        return subprocess.CompletedProcess(orden, int(rechazo), "", "")

    def exportar_artefacto(
        self, orden: list[str], cwd: Path, plazo: float, entorno: dict
    ) -> subprocess.CompletedProcess:
        """Construcción pequeña con los mismos bytes del candidato; no compila otro Worker.

        Returns:
            Resumen del descriptor que comprobarán las CLI TS reales.
        """
        self.exportaciones.append(cwd)
        self.assertEqual(cwd, self.motores[-1])
        self.assertEqual(plazo, ejecutor.PLAZO_ARTEFACTO_S)
        self.assertFalse(any(k.startswith(("FARO_", "AWS_", "ACTIONS_", "NODE_")) for k in entorno))
        self.assertEqual(orden[1], str(cwd / "herramientas/web/construir.ts"))
        esperado = sha((cwd / "datos/manifiesto.json").read_bytes())[:16]
        self.assertEqual(
            orden[2:],
            [
                "--destino",
                str(cwd.parent / "artefacto"),
                "--revision-codigo",
                self.config.revision_codigo,
                "--huella-paquete",
                esperado,
                "--solo-nuevo",
            ],
        )
        self.assertTrue(
            any(
                k.startswith("generaciones/") and k != f"generaciones/{self.base['sha256Manifiesto']}.json"
                for k in self.almacen.objetos
            )
        )
        self.assertFalse(any(k.startswith("trabajos/") for k in self.almacen.objetos))
        manifiesto = (cwd / "datos/manifiesto.json").read_bytes()
        paquete = sha(manifiesto)[:16]
        motor = b"export const motor = 1;\n"
        archivos = {
            "worker/worker.mjs": b"import datos from './datos/uno.json'; export default datos;\n",
            "worker/datos/uno.json": (cwd / "datos/uno.json").read_bytes(),
            f"web/paquete/{paquete}/uno.json": (cwd / "datos/uno.json").read_bytes(),
            f"web/paquete/{paquete}/manifiesto.json": manifiesto,
            "web/motor/entrada.js": motor,
        }
        archivos["web/firmas/manifiesto.json"] = serializar(
            {
                "formato": 1,
                "paquete": paquete,
                "archivos": {r.removeprefix("web/"): sha(c) for r, c in archivos.items() if r.startswith("web/")},
            }
        )
        descriptor = {
            "version": 1,
            "revisionCodigo": self.config.revision_codigo,
            "huellaPaquete": paquete,
            "sha256ManifiestoPaquete": sha(manifiesto),
            "sha256ManifiestoDispositivo": sha(archivos["web/firmas/manifiesto.json"]),
            "archivos": [{"ruta": r, "bytes": len(c), "sha256": sha(c)} for r, c in sorted(archivos.items())],
        }
        destino = Path(orden[3])
        destino.mkdir()
        for relativa, contenido in archivos.items():
            ruta = destino / relativa
            ruta.parent.mkdir(parents=True, exist_ok=True)
            ruta.write_bytes(contenido)
        contenido = serializar(descriptor)
        (destino / "artefacto.json").write_bytes(contenido)
        resumen = {
            "version": 1,
            "revisionCodigo": self.config.revision_codigo,
            "huellaPaquete": paquete,
            "sha256Artefacto": sha(contenido),
            "archivos": len(archivos),
            "bytesTotales": sum(len(c) for c in archivos.values()),
        }
        return subprocess.CompletedProcess(orden, 0, json.dumps(resumen), "")

    def ejecutar(self, *, reanudar: bool = False) -> dict:
        """Ejecuta el núcleo con capacidades privadas.

        Returns:
            Resumen cerrado tras la llamada de retorno.
        """
        return ejecutor.ejecutar_trabajo(self.config, self.cliente, self.almacen, reanudar=reanudar)

    def test_validado_conserva_antes_callback_y_entorno_sin_secretos(self) -> None:
        """La composición usa revisiones distintas y confirma contenido, índice y CAS antes de la llamada de retorno."""
        with mock.patch.dict(os.environ, {"FARO_SECRETO": "SECRETO-SENTINELA", "AWS_SECRET": "oculto"}):
            resumen = self.ejecutar()
        referencia = leer_referencia(self.almacen)
        self.assertEqual(resumen["resultado"], "validado")
        self.assertNotEqual(referencia["baseOperativa"], self.base)
        self.assertEqual(referencia["baseOperativa"], referencia["ultimaValidada"])
        self.assertEqual(len(self.motores), 1)
        self.assertEqual(json.loads(self.cliente.recibos[0])["revisionReserva"], 1)
        self.assertEqual(git(self.checkout, "rev-parse", "HEAD"), self.config.revision_codigo)
        clave = f"trabajos/{SOLICITUD}/1/123.json"
        descriptor = json.loads(self.almacen.objetos[clave])
        self.assertEqual(descriptor["version"], 2)
        artefacto = descriptor["artefacto"]
        self.assertEqual(artefacto["revisionCodigo"], self.config.revision_codigo)
        self.assertEqual(artefacto["huellaPaquete"], json.loads(self.cliente.recibos[0])["huellaPaquete"])
        self.assertIn(f"artefactos/{artefacto['sha256Artefacto']}.json", self.almacen.objetos)

    def test_callback_incierto_reanuda_bytes_exactos_sin_inicio_ni_motor(self) -> None:
        """El índice durable permite reenvío literal desde otra carpeta sin volver a pedir inicio."""
        self.cliente.perder = True
        with self.assertRaises(OSError):
            self.ejecutar()
        self.cliente.perder = False
        nueva = self.raiz / "reanudar aparte"
        nueva.mkdir()
        self.config = replace(self.config, directorio_trabajo=nueva)
        self.ejecutar(reanudar=True)
        self.assertEqual(self.cliente.recibos[0], self.cliente.recibos[1])
        self.assertEqual(len(self.motores), 1)
        self.assertEqual(len(self.cliente.inicios), 1)
        self.assertEqual(len(self.exportaciones), 1)

    def test_indice_antes_cas_reanuda_y_confirma_referencia(self) -> None:
        """Un índice ya publicado no salta la CAS que se interrumpió."""
        self.almacen.corte = (REFERENCIA, "antes")
        with self.assertRaises(ValueError):
            self.ejecutar()
        self.assertEqual(self.cliente.recibos, [])
        self.assertEqual(leer_referencia(self.almacen), self.inicial)
        self.almacen.corte = None
        self.ejecutar(reanudar=True)
        self.assertEqual(len(self.motores), 1)
        self.assertEqual(leer_referencia(self.almacen)["revisionReserva"], 1)
        self.assertEqual(len(self.exportaciones), 1)

    def test_repetido_sin_indice_no_autoriza_motor_en_otra_carpeta(self) -> None:
        """El permiso repetido puede esconder un comienzo remoto: otra carpeta no crea autorización."""
        self.cliente.inicio = "repetido"
        for nombre in ("primero", "segundo"):
            carpeta = self.raiz / nombre
            carpeta.mkdir()
            self.config = replace(self.config, directorio_trabajo=carpeta)
            with self.assertRaises(ValueError):
                self.ejecutar()
        self.assertEqual(self.motores, [])
        self.assertEqual(leer_referencia(self.almacen), self.inicial)

    def test_exportacion_fallida_no_publica_indice_cas_ni_callback(self) -> None:
        """Timeout, salida grande o contrato roto no degradan verde ni vuelven a ejecutar el motor."""
        respuestas = [
            subprocess.TimeoutExpired("privado", 1),
            subprocess.CompletedProcess([], 1, "", "SECRETO-SENTINELA"),
            subprocess.CompletedProcess([], 0, "x" * (ejecutor.MAX_RESUMEN_ARTEFACTO_BYTES + 1), ""),
            subprocess.CompletedProcess([], 0, "{}", ""),
        ]
        for numero, respuesta in enumerate(respuestas):
            carpeta = self.raiz / f"fallo-exportar-{numero}"
            carpeta.mkdir()
            self.config = replace(self.config, directorio_trabajo=carpeta)
            opciones = {"side_effect": respuesta} if isinstance(respuesta, Exception) else {"return_value": respuesta}
            with (
                self.subTest(numero=numero),
                mock.patch.object(self, "exportar_artefacto", **opciones),
                mock.patch.object(ejecutor, "guardar_artefacto") as guardar,
                self.assertRaisesRegex(ValueError, ejecutor.ERROR),
            ):
                self.ejecutar()
            guardar.assert_not_called()
            self.assertEqual(leer_referencia(self.almacen), self.inicial)
            self.assertEqual(self.cliente.recibos, [])
            self.assertFalse(any(k.startswith("trabajos/") for k in self.almacen.objetos))
            motores = len(self.motores)
            with self.assertRaises(FileExistsError):
                self.ejecutar()
            self.assertEqual(len(self.motores), motores)

    def test_resumen_otra_identidad_no_guarda_artefacto(self) -> None:
        """No toma como expectativa una revisión que declare la salida del constructor."""
        real = self.exportar_artefacto

        def cambiar(orden: list[str], cwd: Path, plazo: float, entorno: dict) -> subprocess.CompletedProcess:
            resultado = real(orden, cwd, plazo, entorno)
            resumen = json.loads(resultado.stdout)
            resumen["revisionCodigo"] = REVISION_BASE
            return subprocess.CompletedProcess(orden, 0, json.dumps(resumen), "")

        with (
            mock.patch.object(self, "exportar_artefacto", side_effect=cambiar),
            mock.patch.object(ejecutor, "guardar_artefacto") as guardar,
            self.assertRaises(ValueError),
        ):
            self.ejecutar()
        guardar.assert_not_called()
        self.assertEqual(self.cliente.recibos, [])
        self.assertEqual(leer_referencia(self.almacen), self.inicial)

    def test_resumen_otra_huella_no_guarda_artefacto_ni_cambia_recibo(self) -> None:
        """La construcción común debe coincidir con el paquete del recibo antes de conservarse."""
        real = self.exportar_artefacto

        def cambiar(orden: list[str], cwd: Path, plazo: float, entorno: dict) -> subprocess.CompletedProcess:
            resultado = real(orden, cwd, plazo, entorno)
            resumen = json.loads(resultado.stdout)
            resumen["huellaPaquete"] = "0" * 16
            return subprocess.CompletedProcess(orden, 0, json.dumps(resumen), "")

        with (
            mock.patch.object(self, "exportar_artefacto", side_effect=cambiar),
            mock.patch.object(ejecutor, "guardar_artefacto") as guardar,
            self.assertRaisesRegex(ValueError, ejecutor.ERROR),
        ):
            self.ejecutar()
        guardar.assert_not_called()
        self.assertEqual(self.cliente.recibos, [])
        self.assertEqual(leer_referencia(self.almacen), self.inicial)
        self.assertFalse(any(k.startswith(("artefactos/", "trabajos/")) for k in self.almacen.objetos))
        recibo = json.loads((self.trabajo / "run-123-1/recibo-callback.json").read_bytes())
        manifiesto = (self.trabajo / "run-123-1/candidato/datos/manifiesto.json").read_bytes()
        self.assertEqual(recibo["resultado"], "validado")
        self.assertEqual(recibo["huellaPaquete"], sha(manifiesto)[:16])
        self.assertEqual(len(self.motores), 1)

    def test_fallo_conservar_artefacto_no_indexa_ni_degrada_resultado(self) -> None:
        """Una generación guardada no sustituye la conservación completa del artefacto."""
        with (
            mock.patch.object(ejecutor, "guardar_artefacto", side_effect=OSError("no disponible")),
            self.assertRaises(OSError),
        ):
            self.ejecutar()
        self.assertEqual(self.cliente.recibos, [])
        self.assertEqual(leer_referencia(self.almacen), self.inicial)
        self.assertFalse(any(k.startswith("trabajos/") for k in self.almacen.objetos))
        recibo = json.loads((self.trabajo / "run-123-1/recibo-callback.json").read_bytes())
        self.assertEqual(recibo["resultado"], "validado")
        with self.assertRaises(FileExistsError):
            self.ejecutar()
        self.assertEqual(len(self.motores), 1)

    def test_reanudar_indice_v1_conserva_literal_sin_inventar_artefacto(self) -> None:
        """Un recibo previo conserva su índice v1; no adquiere una construcción que nunca acreditó."""
        self.ejecutar()
        clave = f"trabajos/{SOLICITUD}/1/123.json"
        descriptor = json.loads(self.almacen.objetos[clave])
        descriptor["version"] = 1
        descriptor.pop("artefacto")
        anterior = serializar(descriptor)
        self.almacen.objetos[clave] = anterior
        with (
            mock.patch.object(ejecutor, "_conservar_artefacto") as construir,
            mock.patch.object(ejecutor, "_candidato") as motor,
        ):
            self.ejecutar(reanudar=True)
        construir.assert_not_called()
        motor.assert_not_called()
        self.assertEqual(self.almacen.objetos[clave], anterior)
        self.assertEqual(self.cliente.recibos[0], self.cliente.recibos[1])
        self.assertEqual(len(self.cliente.inicios), 1)

    def test_sin_pendientes_conserva_base_sin_exportar(self) -> None:
        """No fabrica otra generación ni cambia la última validada cuando no se ejecutó una actualización."""
        self.config = replace(self.config, accion="reintentar-pendientes")
        self.resultado = "sin-pendientes"
        with mock.patch.object(ejecutor, "exportar_generacion") as exportar:
            self.ejecutar()
        exportar.assert_not_called()
        self.assertEqual(self.exportaciones, [])
        referencia = leer_referencia(self.almacen)
        self.assertEqual(referencia["baseOperativa"], self.base)
        self.assertEqual(referencia["ultimaValidada"], self.base)

    def test_validado_sin_exportacion_falla_sin_indice_cas_ni_callback(self) -> None:
        """Un recibo verde local no acredita conservación durable y queda disponible para diagnóstico."""
        with (
            mock.patch.object(ejecutor, "exportar_generacion", side_effect=ValueError("no exportable")),
            self.assertRaises(ValueError),
        ):
            self.ejecutar()
        self.assertEqual(self.cliente.recibos, [])
        self.assertEqual(leer_referencia(self.almacen), self.inicial)
        self.assertTrue((self.trabajo / "run-123-1/recibo-callback.json").is_file())
        self.assertTrue((self.trabajo / "run-123-1/motor-iniciado").is_file())
        self.assertFalse(any(k.startswith("trabajos/") for k in self.almacen.objetos))

    def test_error_transporte_no_degrada_rechazado_a_generacion_ausente(self) -> None:
        """La indisponibilidad remota no confirma un rechazo aparentemente conservado."""
        self.resultado = "rechazado"
        with (
            mock.patch.object(ejecutor, "guardar_generacion", side_effect=OSError("no disponible")),
            self.assertRaises(OSError),
        ):
            self.ejecutar()
        self.assertEqual(self.cliente.recibos, [])
        self.assertEqual(leer_referencia(self.almacen), self.inicial)

    def test_rechazado_no_exportable_conserva_recibo_y_bloquea_siguiente(self) -> None:
        """Sin generación completa se conservan ambas bases y el bloqueo impide otro motor."""
        self.resultado = "rechazado"
        with mock.patch.object(ejecutor, "exportar_generacion", side_effect=ValueError("no exportable")):
            self.ejecutar()
        referencia = leer_referencia(self.almacen)
        self.assertTrue(referencia["bloqueoOperativo"])
        self.assertEqual(referencia["baseOperativa"], self.base)
        self.config = replace(self.config, revision_reserva=2, run_id="124")
        with self.assertRaises(ValueError):
            self.ejecutar()
        self.assertEqual(len(self.motores), 1)
        self.assertEqual(self.exportaciones, [])

    def test_rechazado_exportable_conserva_estado_sin_avanzar_ultima_validada(self) -> None:
        """El intento rechazado recupera sus contadores completos manteniendo la última base verde."""
        self.resultado = "rechazado"
        self.ejecutar()
        referencia = leer_referencia(self.almacen)
        self.assertFalse(referencia["bloqueoOperativo"])
        self.assertEqual(referencia["ultimaValidada"], self.base)
        base = referencia["baseOperativa"]
        generacion = self.raiz / "recuperada"
        recuperar_generacion(generacion, base["revisionCodigo"], base["sha256Manifiesto"], self.almacen)
        restaurada = self.raiz / "restaurada"
        restaurar_generacion(generacion, restaurada, base["revisionCodigo"], base["sha256Manifiesto"])
        self.assertEqual(json.loads((restaurada / ESTADO).read_bytes())["modulos"]["paquete"]["fallos_seguidos"], 1)
        self.assertEqual(self.exportaciones, [])

    def test_plazo_motor_no_callback_ni_segundo_intento_local(self) -> None:
        """El marcador se conserva después del timeout y el mismo directorio no autoriza otro comienzo."""
        with (
            mock.patch.object(ejecutor, "ejecutar_con_plazo", side_effect=subprocess.TimeoutExpired("privado", 1)),
            self.assertRaisesRegex(ValueError, ejecutor.ERROR),
        ):
            self.ejecutar()
        with self.assertRaises(FileExistsError):
            self.ejecutar()
        self.assertEqual(len(self.cliente.inicios), 1)
        self.assertEqual(self.cliente.recibos, [])

    def test_reanudar_ausente_y_referencia_corrupta_fallan_antes_inicio(self) -> None:
        """La ausencia de índice o un control roto no se transforma en una ejecución nueva."""
        with self.assertRaises(ValueError):
            self.ejecutar(reanudar=True)
        self.almacen.objetos[REFERENCIA] = b"{}"
        with self.assertRaises(ValueError):
            self.ejecutar()
        self.assertEqual(self.cliente.inicios, [])

    def test_inicio_incierto_no_recupera_ni_ejecuta_motor(self) -> None:
        """La ausencia de acuse de inicio no concede permiso, aunque el servidor pudiera haberlo guardado."""
        with (
            mock.patch.object(self.cliente, "confirmar_inicio", side_effect=OSError("incierto")),
            mock.patch.object(ejecutor, "recuperar_generacion") as recuperar,
            self.assertRaises(OSError),
        ):
            self.ejecutar()
        recuperar.assert_not_called()
        self.assertEqual(self.motores, [])
        self.assertEqual(self.cliente.recibos, [])

    def test_recibo_invalido_se_rechaza_por_validador_real_antes_conservar(self) -> None:
        """El motor no puede inventar un resultado que el receptor público rechazaría."""
        real = self.proceso

        def invalido(orden: list[str], cwd: Path, plazo: float, entorno: dict) -> subprocess.CompletedProcess:
            resultado = real(orden, cwd, plazo, entorno)
            if "plataforma_datos.orquestacion.candidato" in orden:
                ruta = Path(orden[-1])
                cuerpo = json.loads(ruta.read_bytes())
                cuerpo["estado"]["modulos"][1]["veredicto"] = "rojo"
                ruta.write_text(json.dumps(cuerpo), encoding="utf-8")
            return resultado

        with (
            mock.patch.object(ejecutor, "ejecutar_con_plazo", side_effect=invalido),
            self.assertRaises(ValueError),
        ):
            self.ejecutar()
        self.assertEqual(leer_referencia(self.almacen), self.inicial)
        self.assertEqual(self.cliente.recibos, [])

    def test_identidad_de_recuperacion_nunca_entra_al_motor_o_callback(self) -> None:
        """El ejecutor rechaza expresamente una identidad válida solo para activación."""
        config = replace(self.config, run_attempt="2", recuperacion_activacion=True)
        cliente, almacen = mock.Mock(), mock.Mock()
        with self.assertRaises(ejecutor.ErrorEjecucionOperativa):
            ejecutor.ejecutar_trabajo(config, cliente, almacen)
        self.assertEqual(cliente.mock_calls, [])
        self.assertEqual(almacen.mock_calls, [])

    def test_configuracion_invalida_rechazada_sin_capacidades(self) -> None:
        """Identificadores y acciones tienen el mismo dominio cerrado del servidor."""
        for cambio in (
            {"revision_reserva": True},
            {"run_attempt": "2"},
            {"run_id": "01"},
            {"solicitud_id": "../otra"},
            {"accion": "desplegar"},
        ):
            with self.subTest(cambio=cambio), self.assertRaises(ValueError):
                replace(self.config, **cambio)


if __name__ == "__main__":
    unittest.main()
