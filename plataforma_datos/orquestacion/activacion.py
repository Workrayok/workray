"""Activa el artefacto conservado de una reserva; las fases durables preceden a cada efecto.

No ejecuta el motor ni modifica la referencia operativa. Un comienzo ambiguo solo se reconcilia
mediante observaciones; ninguna repetición devuelve permiso para subir o desplegar otra vez.
"""

import hashlib
import json
import os
import re
import shutil
import stat
import tempfile
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from plataforma_datos.orquestacion.almacen_artefactos import leer_descriptor_artefacto, recuperar_artefacto
from plataforma_datos.orquestacion.almacen_trabajos import (
    MAX_CONTROL_BYTES,
    VERSION_INDICE,
    VERSION_INDICE_COMPACTO,
    AlmacenTrabajos,
    recuperar_trabajo,
)
from plataforma_datos.orquestacion.cliente_mantenimiento import ClienteMantenimientoGitHub, validar_origen_publico
from plataforma_datos.orquestacion.ejecutor_operativo import ConfiguracionEjecutorOperativo
from plataforma_datos.orquestacion.procesos import ejecutar_con_plazo

ERROR = "Activación no confirmada; consulta el estado privado antes de continuar."
MAX_ADAPTADOR_BYTES = 16 * 1024
PLAZO_ADAPTADOR_S = 15 * 60
PORCENTAJE_COMPLETO = 100
HEX64 = re.compile(r"[0-9a-f]{64}")
HEX40 = re.compile(r"[0-9a-f]{40}")
ID_VERSION = re.compile(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}")
FASES = ("reservada", "preparada", "subiendo", "subida", "promoviendo", "confirmada", "rechazada")


class ErrorActivacion(ValueError):
    """La evidencia o el permiso no permiten continuar la activación."""


class RechazoPrevioActivacion(ErrorActivacion):
    """Evidencia local concluyente, nunca una ausencia o una transferencia fallida."""

    codigo = "candidato_no_verificable"


class CandidatoNoVerificable(RechazoPrevioActivacion):
    """El candidato conservado contradice las expectativas inmutables de la instantánea autorizada."""


class ConfiguracionNoAdmitida(RechazoPrevioActivacion):
    """El adaptador rechazó la configuración durante una operación exclusivamente de lectura."""

    codigo = "despliegue_no_admitido"


def _candidato(condicion: bool) -> None:
    if not condicion:
        raise CandidatoNoVerificable(ERROR)


def _exigir(condicion: bool) -> None:
    if not condicion:
        raise ErrorActivacion(ERROR)


def _objeto(valor: object, campos: str) -> dict[str, Any]:
    _exigir(type(valor) is dict and set(valor) == set(campos.split(",")))
    return valor


def _pares(pares: list[tuple[str, Any]]) -> dict[str, Any]:
    resultado = {}
    for clave, valor in pares:
        _exigir(clave not in resultado)
        resultado[clave] = valor
    return resultado


def _json(contenido: bytes | str) -> dict[str, Any]:
    def constante(_valor: str) -> None:
        raise ErrorActivacion(ERROR)

    documento = json.loads(contenido, object_pairs_hook=_pares, parse_constant=constante)
    _exigir(type(documento) is dict)
    return documento


def _texto(valor: object, patron: re.Pattern[str]) -> None:
    _exigir(isinstance(valor, str) and patron.fullmatch(valor) is not None)


def _evidencia(valor: object) -> None:
    o = _objeto(valor, "sha256Indice,sha256ManifiestoWeb,generacion,artefacto,anterior")
    for campo in ("sha256Indice", "sha256ManifiestoWeb"):
        _texto(o[campo], HEX64)
    generacion = _objeto(o["generacion"], "revisionCodigo,sha256Manifiesto")
    _texto(generacion["revisionCodigo"], HEX40)
    _texto(generacion["sha256Manifiesto"], HEX64)
    artefacto = _objeto(o["artefacto"], "revisionCodigo,huellaPaquete,sha256Artefacto")
    _texto(artefacto["revisionCodigo"], HEX40)
    _texto(artefacto["sha256Artefacto"], HEX64)
    _texto(artefacto["huellaPaquete"], re.compile(r"[0-9a-f]{16}"))
    anterior = _objeto(o["anterior"], "versionId,deploymentId")
    for campo in ("versionId", "deploymentId"):
        _texto(anterior[campo], ID_VERSION)


def _estado(respuesta: dict[str, Any]) -> dict[str, Any]:
    estado = _objeto(respuesta["activacion"], "version,revision,ultimaActivacion")
    _exigir(type(estado["version"]) is int and estado["version"] == 1)
    _exigir(type(estado["revision"]) is int and 0 <= estado["revision"] <= 2**53 - 1)
    actual = estado["ultimaActivacion"]
    if actual is not None:
        campos = "revisionBase,trabajo,fase,creadoEn,actualizadoEn,evidencia,versionId,deploymentId,error"
        _objeto(actual, campos + (",recuperacion" if "recuperacion" in actual else ""))
        if "recuperacion" in actual:
            recuperacion = _objeto(actual["recuperacion"], "version,intento,revisionBase,anterior")
            _exigir(type(recuperacion["version"]) is int and recuperacion["version"] == 1)
            _texto(recuperacion["intento"], re.compile(r"[1-9][0-9]*"))
            _exigir(1 < int(recuperacion["intento"]) <= 2**53 - 1)
            _exigir(
                type(recuperacion["revisionBase"]) is int and 0 <= recuperacion["revisionBase"] < estado["revision"]
            )
            anterior = _objeto(
                recuperacion["anterior"],
                "estado,runId,runAttempt,repositorioId,propietarioId,sha,workflowPath,evento,conclusion",
            )
            _exigir(anterior["estado"] == "completed" and anterior["evento"] == "workflow_dispatch")
            _exigir(anterior["runAttempt"] == str(int(recuperacion["intento"]) - 1))
        _exigir(actual["fase"] in FASES and type(actual["trabajo"]) is dict)
        trabajo = actual["trabajo"]
        _exigir(
            {
                "solicitudId",
                "revisionReserva",
                "runId",
                "runAttempt",
                "accion",
                "confianza",
                "huellaRecibo",
                "resultado",
            }.issubset(trabajo)
        )
        _exigir(type(trabajo["confianza"]) is dict and "sha" in trabajo["confianza"])
        _exigir(type(trabajo["resultado"]) is dict and {"resultado", "huellaPaquete"}.issubset(trabajo["resultado"]))
        _texto(trabajo["huellaRecibo"], HEX64)
        if "recuperacion" in actual:
            anterior = actual["recuperacion"]["anterior"]
            _exigir(anterior["runId"] == trabajo["runId"] and anterior["sha"] == trabajo["confianza"]["sha"])
        if actual["evidencia"] is not None:
            _evidencia(actual["evidencia"])
        _exigir(actual["fase"] in ("reservada", "rechazada") or actual["evidencia"] is not None)
        for campo in ("versionId", "deploymentId"):
            if actual[campo] is not None:
                _texto(actual[campo], ID_VERSION)
        if actual["fase"] in ("subida", "promoviendo", "confirmada"):
            _exigir(actual["versionId"] is not None)
        if actual["fase"] == "confirmada":
            _exigir(actual["deploymentId"] is not None)
    return estado


@dataclass(frozen=True, kw_only=True)
class ConfiguracionActivacion:
    """Configuración explícita privada del supervisor, separada del artefacto recuperado."""

    ejecucion: ConfiguracionEjecutorOperativo
    configuracion_cloudflare: Path
    origen_publico: str

    def __post_init__(self) -> None:
        _exigir(isinstance(self.configuracion_cloudflare, Path))
        _exigir(stat.S_ISREG(self.configuracion_cloudflare.lstat().st_mode))
        _exigir(not self.configuracion_cloudflare.resolve().is_relative_to(self.ejecucion.checkout.resolve()))
        validar_origen_publico(self.origen_publico)


class AdaptadorVersiones:
    """Invoca exclusivamente la CLI confiable fijada, mediante un archivo privado y sin shell."""

    def __init__(self, configuracion: ConfiguracionActivacion, directorio: Path) -> None:
        self.configuracion = configuracion
        self.directorio = directorio
        self.artefacto: dict[str, Any] | None = None

    def operar(self, operacion: str, **campos: object) -> dict[str, Any]:
        """Ejecuta una operación oficial; los errores de transporte conservan incertidumbre.

        Returns:
            Respuesta JSON acotada del adaptador confiable.

        Raises:
            ConfiguracionNoAdmitida: Rechazo explícito durante una lectura sin efecto remoto.
        """
        configuracion = self.configuracion
        nodo = shutil.which("node")
        _exigir(nodo is not None)
        _exigir(self.artefacto is not None)
        solicitud = {
            "version": 1,
            "operacion": operacion,
            "configuracion": str(configuracion.configuracion_cloudflare.resolve()),
            "intencionId": configuracion.ejecucion.solicitud_id,
            "artefacto": self.artefacto,
            **campos,
        }
        with tempfile.NamedTemporaryFile(dir=self.directorio, prefix=".versiones-", suffix=".json") as archivo:
            archivo.write(json.dumps(solicitud, separators=(",", ":"), allow_nan=False).encode())
            archivo.flush()
            # El adaptador solo recibe las credenciales del proveedor; nunca OIDC ni claves del almacén.
            entorno = {"PATH": os.environ.get("PATH", os.defpath), "TMPDIR": str(self.directorio)}
            for clave in ("CLOUDFLARE_API_TOKEN", "CLOUDFLARE_ACCOUNT_ID"):
                if clave in os.environ:
                    entorno[clave] = os.environ[clave]
            resultado = ejecutar_con_plazo(
                [nodo, str(configuracion.ejecucion.checkout / "herramientas/cloudflare/versiones.ts"), archivo.name],
                configuracion.ejecucion.checkout,
                PLAZO_ADAPTADOR_S,
                entorno,
            )
        _exigir(0 < len(resultado.stdout.encode()) <= MAX_ADAPTADOR_BYTES)
        if resultado.returncode != 0 and operacion == "estado":
            error = _objeto(_json(resultado.stdout), "version,error")
            if (
                type(error["version"]) is int
                and error["version"] == 1
                and error["error"] == "configuracion-incompatible"
            ):
                raise ConfiguracionNoAdmitida(ERROR)
        _exigir(resultado.returncode == 0)
        documento = _objeto(_json(resultado.stdout), "version,operacion,intencionId,artefacto,resultado")
        esperado = {k: self.artefacto[k] for k in ("revisionCodigo", "huellaPaquete", "sha256Artefacto")}
        _exigir(type(documento["version"]) is int and documento["version"] == 1)
        _exigir(documento["operacion"] == operacion and documento["intencionId"] == solicitud["intencionId"])
        _exigir(documento["artefacto"] == esperado and type(documento["resultado"]) is dict)
        respuesta = documento["resultado"]
        if operacion == "subir":
            _objeto(respuesta, "versionId")
            _texto(respuesta["versionId"], ID_VERSION)
        elif operacion in ("estado", "desplegar"):
            _objeto(respuesta, "deploymentId,versiones")
            _texto(respuesta["deploymentId"], ID_VERSION)
            _exigir(type(respuesta["versiones"]) is list)
        else:
            _objeto(respuesta, "versiones")
            _exigir(type(respuesta["versiones"]) is list)
            for version in respuesta["versiones"]:
                _objeto(version, "versionId,tag,message")
                _texto(version["versionId"], ID_VERSION)
                _exigir(version["tag"] is None or isinstance(version["tag"], str))
                _exigir(version["message"] is None or isinstance(version["message"], str))
        return respuesta


class _Consumidor:
    """Conserva el estado confirmado y exige permiso aplicado antes de cada mutación externa."""

    def __init__(self, configuracion: ConfiguracionActivacion, cliente: ClienteMantenimientoGitHub) -> None:
        self.configuracion = configuracion
        self.cliente = cliente
        operacion = "leer-recuperacion" if configuracion.ejecucion.recuperacion_activacion else "leer"
        self.estado = _estado(cliente.activacion(operacion))
        self.trabajo_conservado: tuple[dict[str, Any], bytes] | None = None

    @property
    def actual(self) -> dict[str, Any]:
        actual = self.estado["ultimaActivacion"]
        _exigir(actual is not None)
        trabajo, ejecucion = actual["trabajo"], self.configuracion.ejecucion
        _exigir(all(trabajo[k] == v for k, v in self.referencia().items()))
        _exigir(trabajo["runAttempt"] == "1" and trabajo["accion"] == ejecucion.accion)
        _exigir(trabajo["confianza"]["sha"] == ejecucion.revision_codigo)
        return actual

    def referencia(self) -> dict[str, Any]:
        """Devuelve la selección fija del candidato original, también durante su recuperación.

        Returns:
            Tupla privada de la construcción ya confirmada.
        """
        ejecucion = self.configuracion.ejecucion
        return {
            "solicitudId": ejecucion.solicitud_id,
            "revisionReserva": ejecucion.revision_reserva,
            "runId": ejecucion.run_id,
        }

    def _operacion(self, operacion: str, revision: int, previa: dict | None) -> tuple[str, int]:
        if not self.configuracion.ejecucion.recuperacion_activacion:
            return operacion, revision
        _exigir(operacion in ("recuperar", "paso"))
        relevo = previa.get("recuperacion") if previa is not None else None
        vigente = relevo is not None and relevo["intento"] == self.configuracion.ejecucion.run_attempt
        if operacion == "recuperar" and vigente:
            revision = relevo["revisionBase"]
        if operacion == "paso":
            _exigir(vigente)
            operacion = "paso-recuperacion"
        return operacion, revision

    def transicion(self, operacion: str, paso: dict[str, Any] | None = None) -> str:
        """Aplica CAS y sustituye el estado únicamente por una respuesta confirmada.

        Returns:
            aplicado o repetido; conflictos cierran la ejecución.
        """
        previa = self.estado["ultimaActivacion"]
        misma = previa is not None and all(previa["trabajo"][k] == v for k, v in self.referencia().items())
        revision = previa["revisionBase"] if operacion == "reservar" and misma else self.estado["revision"]
        operacion, revision = self._operacion(operacion, revision, previa)
        recuperacion = self.configuracion.ejecucion.recuperacion_activacion
        solicitud = {**self.referencia(), "revisionEsperada": revision}
        if paso is not None:
            solicitud["paso"] = paso
        respuesta = self.cliente.activacion(operacion, solicitud)
        _exigir(respuesta["estado"] in ("aplicado", "repetido"))
        self.estado = _estado(respuesta)
        actual = self.actual
        if recuperacion:
            _exigir(actual.get("recuperacion", {}).get("intento") == self.configuracion.ejecucion.run_attempt)
        if misma:
            _exigir(actual["trabajo"] == previa["trabajo"])
            if previa["evidencia"] is not None:
                _exigir(actual["evidencia"] == previa["evidencia"])
        if paso is not None:
            fase = {"preparar": "preparada", "rechazar": "rechazada"}.get(paso["tipo"], paso["tipo"])
            _exigir(actual["fase"] == fase)
            for campo in ("evidencia", "versionId", "deploymentId"):
                if campo in paso:
                    _exigir(actual[campo] == paso[campo])
        return respuesta["estado"]


def _resolver(consumidor: _Consumidor, almacen: AlmacenTrabajos, destino: Path) -> dict[str, Any]:
    actual, ejecucion = consumidor.actual, consumidor.configuracion.ejecucion
    trabajo = actual["trabajo"]
    existente = consumidor.trabajo_conservado
    _exigir(existente is not None)
    indice, recibo = existente
    _candidato(indice["version"] in (VERSION_INDICE, VERSION_INDICE_COMPACTO))
    _candidato(indice["revisionCodigo"] == trabajo["confianza"]["sha"])
    _candidato(indice["accion"] == trabajo["accion"] and indice["runAttempt"] == "1")
    _candidato(hashlib.sha256(recibo).hexdigest() == trabajo["huellaRecibo"])
    contenido = _json(recibo)
    _candidato(contenido["resultado"] == "validado" and trabajo["resultado"]["resultado"] == "validado")
    _candidato(contenido["huellaPaquete"] == trabajo["resultado"]["huellaPaquete"])
    clave = f"trabajos/{ejecucion.solicitud_id}/{ejecucion.revision_reserva}/{ejecucion.run_id}.json"
    lectura = almacen.leer_control(clave, MAX_CONTROL_BYTES)
    _exigir(lectura is not None)
    _candidato(_json(lectura[0]) == indice)
    artefacto = indice["artefacto"]
    _candidato(type(artefacto) is dict and indice["generacion"] is not None)
    recuperar_artefacto(
        destino, artefacto["revisionCodigo"], artefacto["huellaPaquete"], artefacto["sha256Artefacto"], almacen
    )
    descriptor = leer_descriptor_artefacto(
        artefacto["revisionCodigo"], artefacto["huellaPaquete"], artefacto["sha256Artefacto"], almacen
    )
    return {
        "sha256Indice": hashlib.sha256(lectura[0]).hexdigest(),
        "sha256ManifiestoWeb": descriptor["sha256ManifiestoDispositivo"],
        "generacion": indice["generacion"],
        "artefacto": artefacto,
    }


def _version_unica(estado: dict[str, Any]) -> str:
    o = _objeto(estado, "deploymentId,versiones")
    _exigir(type(o["versiones"]) is list and len(o["versiones"]) == 1)
    version = _objeto(o["versiones"][0], "versionId,porcentaje")
    _exigir(type(version["porcentaje"]) in (int, float) and version["porcentaje"] == PORCENTAJE_COMPLETO)
    _texto(o["deploymentId"], ID_VERSION)
    _texto(version["versionId"], ID_VERSION)
    return version["versionId"]


def _confirmar(consumidor: _Consumidor, adaptador: AdaptadorVersiones) -> None:
    actual = consumidor.actual
    observado = adaptador.operar("estado")
    _exigir(_version_unica(observado) == actual["versionId"])
    _exigir(consumidor.cliente.observar_construccion() == actual["versionId"])
    web_sha = actual["evidencia"]["sha256ManifiestoWeb"]
    consumidor.cliente.comprobar_manifiesto_web(consumidor.configuracion.origen_publico, web_sha)
    consumidor.transicion(
        "paso",
        {
            "tipo": "confirmada",
            "deploymentId": observado["deploymentId"],
            "versionId": actual["versionId"],
            "sha256ManifiestoWeb": web_sha,
        },
    )


def _reconciliar(consumidor: _Consumidor, adaptador: AdaptadorVersiones) -> None:
    actual = consumidor.actual
    if actual["fase"] == "subiendo":
        versiones = adaptador.operar("versiones")
        sha256 = actual["evidencia"]["artefacto"]["sha256Artefacto"]
        coincidencias = [
            v
            for v in versiones["versiones"]
            if v["tag"] == consumidor.configuracion.ejecucion.solicitud_id and v["message"] == sha256
        ]
        _exigir(len(coincidencias) == 1)
        consumidor.transicion("paso", {"tipo": "subida", "versionId": coincidencias[0]["versionId"]})
    elif actual["fase"] == "promoviendo":
        _confirmar(consumidor, adaptador)


def activar_trabajo(
    configuracion: ConfiguracionActivacion,
    cliente: ClienteMantenimientoGitHub,
    almacen: AlmacenTrabajos,
    *,
    reconciliar: bool = False,
    recuperar: bool = False,
) -> dict[str, Any]:
    """Consume el artefacto exacto con permiso CAS; recuperar cerca intentos anteriores.

    Reconciliar solo observa. Recuperar observa fases inciertas antes de continuar las seguras;
    nunca ejecuta el motor, crea una activación ausente ni repite un efecto incierto.

    Returns:
        Resumen privado confirmado; una fase pendiente nunca se presenta como publicación.

    Raises:
        RechazoPrevioActivacion: Invalidez demostrada, conservada como rechazo solo antes de efectos.
    """
    ejecucion = configuracion.ejecucion
    _exigir(recuperar == ejecucion.recuperacion_activacion and not (recuperar and reconciliar))
    existente = recuperar_trabajo(ejecucion.solicitud_id, ejecucion.revision_reserva, ejecucion.run_id, almacen)
    _exigir(existente is not None)
    indice, recibo = existente
    _exigir(indice["revisionCodigo"] == ejecucion.revision_codigo and indice["accion"] == ejecucion.accion)
    resultado = _json(recibo)["resultado"]
    if resultado != "validado":
        _exigir(not recuperar)
        return {
            "version": 1,
            "fase": "omitida",
            "resultado": resultado,
            "solicitudId": ejecucion.solicitud_id,
            "revisionReserva": ejecucion.revision_reserva,
            "runId": ejecucion.run_id,
        }
    consumidor = _Consumidor(configuracion, cliente)
    consumidor.trabajo_conservado = existente
    if not reconciliar and not recuperar:
        consumidor.transicion("reservar")
    raiz = configuracion.ejecucion.directorio_trabajo
    with tempfile.TemporaryDirectory(prefix="activacion-", dir=raiz) as nombre:
        directorio = Path(nombre)
        adaptador = AdaptadorVersiones(configuracion, directorio)
        if recuperar:
            _recuperar_activacion(consumidor, adaptador, almacen, directorio / "artefacto")
        elif reconciliar and consumidor.actual["fase"] in ("subiendo", "promoviendo"):
            destino = directorio / "artefacto"
            evidencia = _resolver(consumidor, almacen, destino)
            _exigir(all(consumidor.actual["evidencia"][k] == v for k, v in evidencia.items()))
            adaptador.artefacto = {"ruta": str(destino), **evidencia["artefacto"]}
            _reconciliar(consumidor, adaptador)
        elif not reconciliar:
            try:
                _activar(consumidor, adaptador, almacen, directorio / "artefacto")
            except RechazoPrevioActivacion as error:
                if consumidor.actual["fase"] in ("reservada", "preparada"):
                    consumidor.transicion("paso", {"tipo": "rechazar", "error": error.codigo})
                raise
    actual = consumidor.actual
    return {
        "version": 1,
        "fase": actual["fase"],
        **consumidor.referencia(),
        "versionId": actual["versionId"],
        "deploymentId": actual["deploymentId"],
    }


def _recuperar_activacion(
    consumidor: _Consumidor, adaptador: AdaptadorVersiones, almacen: AlmacenTrabajos, destino: Path
) -> None:
    evidencia = _resolver(consumidor, almacen, destino)
    if consumidor.actual["evidencia"] is not None:
        _candidato(all(consumidor.actual["evidencia"][k] == v for k, v in evidencia.items()))
    adaptador.artefacto = {"ruta": str(destino), **evidencia["artefacto"]}
    if consumidor.actual["fase"] == "preparada":
        observado = adaptador.operar("estado")
        anterior = consumidor.actual["evidencia"]["anterior"]
        _exigir(
            _version_unica(observado) == anterior["versionId"] and observado["deploymentId"] == anterior["deploymentId"]
        )
    consumidor.transicion("recuperar")
    if consumidor.actual["fase"] in ("subiendo", "promoviendo"):
        _reconciliar(consumidor, adaptador)
    _activar(consumidor, adaptador, almacen, destino, evidencia_verificada=evidencia)


def _activar(
    consumidor: _Consumidor,
    adaptador: AdaptadorVersiones,
    almacen: AlmacenTrabajos,
    destino: Path,
    *,
    evidencia_verificada: dict[str, Any] | None = None,
) -> None:
    fase = consumidor.actual["fase"]
    if fase in ("subiendo", "promoviendo"):
        raise ErrorActivacion(ERROR)
    if fase in ("confirmada", "rechazada"):
        return
    evidencia = evidencia_verificada if evidencia_verificada is not None else _resolver(consumidor, almacen, destino)
    adaptador.artefacto = {"ruta": str(destino), **evidencia["artefacto"]}
    if fase in ("reservada", "preparada"):
        if fase == "reservada":
            anterior = adaptador.operar("estado")
            evidencia["anterior"] = {"versionId": _version_unica(anterior), "deploymentId": anterior["deploymentId"]}
            consumidor.transicion("paso", {"tipo": "preparar", "evidencia": evidencia})
        else:
            _candidato(all(consumidor.actual["evidencia"][k] == v for k, v in evidencia.items()))
        _exigir(consumidor.transicion("paso", {"tipo": "subiendo"}) == "aplicado")
        evidencia = consumidor.actual["evidencia"]
        subida = adaptador.operar("subir")
        consumidor.transicion("paso", {"tipo": "subida", "versionId": subida["versionId"]})
    if consumidor.actual["fase"] == "subida":
        actual = consumidor.actual
        _exigir(all(actual["evidencia"][k] == v for k, v in evidencia.items()))
        _exigir(consumidor.transicion("paso", {"tipo": "promoviendo"}) == "aplicado")
        adaptador.operar(
            "desplegar",
            versionId=actual["versionId"],
            anteriorDeploymentId=actual["evidencia"]["anterior"]["deploymentId"],
        )
        _confirmar(consumidor, adaptador)
