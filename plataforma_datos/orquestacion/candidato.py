"""Ejecuta operaciones cerradas de datos sobre una instalación candidata hidratada y sin tráfico.

La raíz es configuración privada del ejecutor, no una ruta recibida por HTTP. El recibo describe un candidato,
no una versión activa. La CLI deja el JSON fuera del candidato y solo imprime mensajes cerrados.
"""

import argparse
import json
import os
import re
import sys
import tempfile
from contextlib import redirect_stderr, redirect_stdout
from datetime import UTC, datetime
from pathlib import Path
from typing import Any, Literal

from plataforma_datos.comun.nucleo import ErrorFuente
from plataforma_datos.orquestacion import actualizar
from plataforma_datos.orquestacion.almacen_trabajos import ACCIONES
from plataforma_datos.orquestacion.estado_de_la_actualizacion import VERDE
from plataforma_datos.orquestacion.estado_panel import EstadoPanelInvalido, estado_panel
from plataforma_datos.orquestacion.modulos import PAQUETE
from plataforma_datos.orquestacion.piezas_de_la_actualizacion import CARPETA_DE_INFORMES

MAX_INFORME_BYTES = 256 * 1024
# La identidad procede del mismo contrato que usan la publicación y el servidor; no se recalcula en Python.
CODIGO_IDENTIDAD = """import {paqueteParaPublicar} from './src/plataforma/node/paquete-publicado.ts';
console.log(JSON.stringify({version:paqueteParaPublicar('./datos').version}));"""
ORDEN_IDENTIDAD = ("node", "--input-type=module", "-e", CODIGO_IDENTIDAD)
VERSION_PUBLICA = re.compile(r"[0-9a-f]{16}")
type Accion = Literal["actualizar-datos", "reintentar-pendientes", "comprobar-programada"]


def _exigir(condicion: bool) -> None:
    if not condicion:
        raise EstadoPanelInvalido("Candidato no verificable")


def _utc(momento: datetime) -> str:
    return momento.isoformat(timespec="seconds").replace("+00:00", "Z")


def _recibo(accion: str, resultado: str, estado: dict | None, veredicto: str | None = None) -> dict[str, Any]:
    return {
        "version": 3,
        "catalogo": None,
        "accion": accion,
        "resultado": resultado,
        "veredicto": veredicto,
        "terminadoEn": _utc(datetime.now(UTC)),
        "estado": estado,
        "huellaPaquete": None,
        "error": None,
    }


def _informe(raiz: Path, intento: actualizar.ResultadoActualizacion) -> None:
    _exigir(intento.comienzo is not None and intento.informe is not None)
    ruta = intento.informe.with_suffix(".json")
    _exigir(ruta.parent == raiz / CARPETA_DE_INFORMES and not ruta.is_symlink())
    with ruta.open("rb") as archivo:
        datos = archivo.read(MAX_INFORME_BYTES + 1)
    _exigir(len(datos) <= MAX_INFORME_BYTES)
    informe = json.loads(datos)
    _exigir(isinstance(informe, dict))
    momento = datetime.fromisoformat(informe["utc"])
    _exigir(momento.utcoffset() == UTC.utcoffset(momento))
    _exigir(intento.comienzo.replace(microsecond=0) <= momento <= datetime.now(UTC))
    veredicto = actualizar.decidir(intento.resultados, False)
    _exigir(informe["veredicto"] == veredicto.texto)
    _exigir(intento.codigo == actualizar.CODIGO_DE_SALIDA[veredicto.estado])


def _estado_del_intento(raiz: Path, intento: actualizar.ResultadoActualizacion) -> dict[str, Any]:
    _informe(raiz, intento)
    snapshot = estado_panel(raiz, datetime.now(UTC))
    modulos = {modulo["id"]: modulo for modulo in snapshot["modulos"]}
    _exigir(intento.comienzo is not None)
    for nombre, resultado in intento.resultados.items():
        modulo = modulos[nombre]
        _exigir(modulo["ultimoIntento"] == _utc(intento.comienzo) and modulo["veredicto"] == resultado.veredicto)
    return snapshot


def _identidad(raiz: Path, ejecutor: actualizar.Ejecutor) -> str:
    comprobacion = ejecutor(actualizar.COTEJO_DE_ARTEFACTOS.orden, raiz)
    _exigir(comprobacion.codigo == 0)
    respuesta = ejecutor(ORDEN_IDENTIDAD, raiz)
    _exigir(respuesta.codigo == 0)
    documento = json.loads(respuesta.salida)
    _exigir(isinstance(documento, dict) and set(documento) == {"version"})
    version = documento["version"]
    _exigir(isinstance(version, str) and VERSION_PUBLICA.fullmatch(version) is not None)
    return version


def _ejecutar(raiz: Path, accion: Accion, ejecutor: actualizar.Ejecutor) -> dict[str, Any]:
    opciones = actualizar.Opciones(
        reintentar_pendientes=accion == "reintentar-pendientes",
        programada=accion == "comprobar-programada",
        forzar_comprobaciones=accion == "actualizar-datos",
    )
    intento = actualizar.actualizar_con_resultado(raiz, opciones, ejecutor, comprobar_entrada=estado_panel)
    if (
        (opciones.programada or opciones.reintentar_pendientes)
        and type(intento.codigo) is int
        and intento.codigo == 0
        and intento.comienzo is None
        and intento.informe is None
        and type(intento.resultados) is dict
        and not intento.resultados
    ):
        return _recibo(accion, "sin-pendientes", estado_panel(raiz, datetime.now(UTC)))
    if intento.comienzo is None or intento.informe is None:
        return {**_recibo(accion, "rechazado", None), "error": "actualizacion_no_completada"}
    snapshot = _estado_del_intento(raiz, intento)
    veredicto = actualizar.decidir(intento.resultados, False).estado
    paquete = intento.resultados.get(PAQUETE)
    if intento.codigo != 0 or paquete is None or paquete.veredicto != VERDE:
        return {**_recibo(accion, "rechazado", snapshot, veredicto), "error": "actualizacion_no_admitida"}
    version = _identidad(raiz, ejecutor)
    return {**_recibo(accion, "validado", snapshot, veredicto), "huellaPaquete": version}


def ejecutar_candidato(
    raiz_candidata: Path, accion: Accion, ejecutor: actualizar.Ejecutor = actualizar.ejecutar_orden
) -> dict[str, Any]:
    """Actualiza solo la raíz candidata explícita y entrega un recibo saneado.

    Args:
        raiz_candidata: Checkout privado, hidratado, exclusivo de este job y sin tráfico.
        accion: Una de las operaciones cerradas.
        ejecutor: Ejecutor de órdenes fijadas; permite dobles sin red en pruebas.

    Returns:
        Recibo v3 con estado y proyección privada admitida; no acredita una publicación efectiva.
    """
    _exigir(accion in ACCIONES)
    try:
        _exigir(raiz_candidata.is_dir() and not raiz_candidata.is_symlink())
        with (
            tempfile.TemporaryFile(mode="w+", encoding="utf-8") as diagnostico,
            redirect_stdout(diagnostico),
            redirect_stderr(diagnostico),
        ):
            recibo = _ejecutar(raiz_candidata.resolve(), accion, ejecutor)
            if recibo["estado"] is not None:
                from plataforma_datos.cursos.panel_catalogo import crear

                recibo["catalogo"] = crear(raiz_candidata.resolve(), corte_utc=_utc(datetime.now(UTC)))
            recibo["terminadoEn"] = _utc(datetime.now(UTC))
            return recibo
    except (ErrorFuente, OSError, ValueError, TypeError, KeyError, OverflowError, RecursionError):
        return {**_recibo(accion, "rechazado", None), "error": "candidato_no_verificable"}


def _crear_recibo(ruta: Path, raiz: Path, accion: Accion) -> dict[str, Any]:
    """Reserva el temporal antes de ejecutar y publica bytes completos sin sobrescribir.

    El enlace atómico es no-clobber en macOS/Linux; el temporal pertenece al mismo sistema de archivos.
    Un corte puede dejar el temporal, pero nunca un recibo final parcialmente escrito.

    Returns:
        El mismo recibo del motor, una vez promovido a su destino exclusivo.
    """
    with tempfile.NamedTemporaryFile(
        mode="w", encoding="utf-8", dir=ruta.parent, prefix=f".{ruta.name}.", suffix=".tmp", delete=False
    ) as archivo:
        temporal = Path(archivo.name)
        try:
            recibo = ejecutar_candidato(raiz, accion)
            json.dump(recibo, archivo, ensure_ascii=False, separators=(",", ":"))
            archivo.write("\n")
            archivo.flush()
            os.fsync(archivo.fileno())
            os.link(temporal, ruta, follow_symlinks=False)
        finally:
            temporal.unlink()
    return recibo


def main(argv: list[str] | None = None) -> int:
    """Guarda un recibo fuera del candidato; stdout no contiene informes o errores libres.

    Args:
        argv: Argumentos privados del ejecutor, nunca parámetros de una petición HTTP.

    Returns:
        Cero para validado/sin pendientes; uno para rechazo o error de salida.
    """
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("accion", choices=ACCIONES)
    parser.add_argument("raiz", type=Path)
    parser.add_argument("--recibo", type=Path, required=True)
    argumentos = parser.parse_args(argv)
    try:
        _exigir(not argumentos.recibo.resolve().is_relative_to(argumentos.raiz.resolve()))
        _exigir(not argumentos.recibo.exists() and not argumentos.recibo.is_symlink())
        recibo = _crear_recibo(argumentos.recibo, argumentos.raiz, argumentos.accion)
    except (OSError, ValueError):
        print("No se pudo preparar el recibo del candidato.", file=sys.stderr)
        return 1
    print(f"Candidato: {recibo['resultado']}.")
    return 1 if recibo["resultado"] == "rechazado" else 0


if __name__ == "__main__":
    sys.exit(main())
