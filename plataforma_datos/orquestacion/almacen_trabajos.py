"""Recibos privados inmutables y base operativa con CAS; ninguna referencia activa datos.

El recibo conserva sus bytes exactos para reenvíos. El catálogo repetido usa una pieza por contenido
y un sobre por trabajo; el corte original no se normaliza. El índice se escribe después del
contenido y antes de la referencia. Recuperar un índice no basta para enviar la llamada de retorno:
conservar_trabajo confirma también la CAS pendiente. Los directorios de trabajo y las credenciales
pertenecen al ejecutor privado.
"""

import hashlib
import json
import os
import re
import stat
import tempfile
from contextlib import suppress
from datetime import datetime
from pathlib import Path
from typing import Any, Protocol

from plataforma_datos.contratos.fuentes import POLITICAS
from plataforma_datos.orquestacion.almacen_artefactos import leer_descriptor_artefacto
from plataforma_datos.orquestacion.almacen_generaciones import AlmacenGeneraciones
from plataforma_datos.orquestacion.contrato_comprobaciones_panel import (
    VERSIONES_PANEL,
    clave_revision_pendiente,
    instante_panel,
    validar_catalogo_panel,
    validar_comprobaciones_panel,
    validar_seguimiento_panel,
)
from plataforma_datos.orquestacion.generacion_operativa import (
    MAX_MANIFIESTO_BYTES,
    REVISION,
    SHA256,
    leer_manifiesto_generacion,
)

VERSION_INDICE = 2
VERSION_INDICE_COMPACTO = 3
MAX_PIEZA_CATALOGO_BYTES = 4 * 1024 * 1024
MAX_SOBRE_RECIBO_BYTES = 132 * 1024
VERSION_SNAPSHOT_COMPROBACIONES = 2
VERSION_SNAPSHOT_SEGUIMIENTO = 3
VERSION_SNAPSHOT_CATALOGO = 4
MAX_CONTROL_BYTES = 8192
VERSION_RECIBO_CATALOGO = 3
MAX_ESTADO_RECIBO_BYTES = 128 * 1024
MAX_RECIBO_BYTES = 132 * 1024 + 4 * 1024 * 1024
MAX_ENTERO = 2**53 - 1
MAX_REGISTROS = 64
REFERENCIA = "referencias/mantenimiento.json"
UUID = re.compile(r"[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}")
RUN = re.compile(r"[1-9][0-9]{0,15}")
ACCIONES_V1 = ("actualizar-datos", "reintentar-pendientes")
ACCIONES = (*ACCIONES_V1, "comprobar-programada")
VEREDICTOS = ("verde", "ámbar", "rojo")
ERROR = "Trabajo conservado no verificable."


class AlmacenTrabajoInvalido(ValueError):
    """Contenido, correlación o referencia que no cumple el contrato privado."""


class ConflictoReferencia(AlmacenTrabajoInvalido):
    """Otro valor confirmado impide avanzar esta referencia; nunca se revierte."""


class AlmacenTrabajos(AlmacenGeneraciones, Protocol):
    """Solo los controles cerrados permiten descubrir contenido sin conocer previamente su hash."""

    def leer_control(self, clave: str, bytes_maximos: int) -> tuple[bytes, str] | None:
        """Lee íntegro y acotado; None significa exclusivamente objeto inexistente, no fallo de transporte."""
        ...

    def guardar_control(self, clave: str, contenido: bytes, etag_esperado: str | None) -> bool:
        """PUT condicional: None crea con IfNoneMatch; ETag compara con IfMatch; False solo ante 412."""
        ...


def _exigir(condicion: bool) -> None:
    if not condicion:
        raise AlmacenTrabajoInvalido(ERROR)


def _objeto(valor: object, claves: str) -> dict[str, Any]:
    _exigir(type(valor) is dict and set(valor) == set(claves.split(",")))
    return valor


def _pares(pares: list[tuple[str, Any]]) -> dict[str, Any]:
    resultado: dict[str, Any] = {}
    for clave, valor in pares:
        _exigir(clave not in resultado)
        resultado[clave] = valor
    return resultado


def _constante(_valor: str) -> None:
    raise AlmacenTrabajoInvalido(ERROR)


def _json(contenido: bytes, cota: int) -> dict[str, Any]:
    _exigir(type(contenido) is bytes and 0 < len(contenido) <= cota)
    try:
        valor = json.loads(contenido.decode("utf-8"), object_pairs_hook=_pares, parse_constant=_constante)
    except (ValueError, RecursionError):
        raise AlmacenTrabajoInvalido(ERROR) from None
    _exigir(type(valor) is dict)
    return valor


def _bytes(valor: dict[str, Any]) -> bytes:
    return json.dumps(valor, ensure_ascii=False, sort_keys=True, separators=(",", ":"), allow_nan=False).encode()


def _entero(valor: object, minimo: int = 0) -> None:
    _exigir(type(valor) is int and minimo <= valor <= MAX_ENTERO)


def _hex(valor: object, patron: re.Pattern[str]) -> None:
    _exigir(isinstance(valor, str) and patron.fullmatch(valor) is not None)


def _generacion(valor: object) -> dict[str, Any]:
    o = _objeto(valor, "revisionCodigo,sha256Manifiesto")
    _hex(o["revisionCodigo"], REVISION)
    _hex(o["sha256Manifiesto"], SHA256)
    return dict(o)


def _artefacto(valor: object) -> dict[str, Any]:
    o = _objeto(valor, "revisionCodigo,huellaPaquete,sha256Artefacto")
    _hex(o["revisionCodigo"], REVISION)
    _hex(o["huellaPaquete"], re.compile(r"[0-9a-f]{16}"))
    _hex(o["sha256Artefacto"], SHA256)
    return dict(o)


def _tupla(valor: object) -> dict[str, Any]:
    o = _objeto(valor, "solicitudId,revisionReserva,runId")
    _hex(o["solicitudId"], UUID)
    _hex(o["runId"], RUN)
    _exigir(int(o["runId"]) <= MAX_ENTERO)
    _entero(o["revisionReserva"], 1)
    return dict(o)


def _clave(tupla: dict[str, Any]) -> str:
    return f"trabajos/{tupla['solicitudId']}/{tupla['revisionReserva']}/{tupla['runId']}.json"


def _instante(valor: object) -> None:
    _exigir(isinstance(valor, str) and re.fullmatch(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z", valor) is not None)
    try:
        datetime.strptime(valor, "%Y-%m-%dT%H:%M:%SZ")
    except ValueError:
        raise AlmacenTrabajoInvalido(ERROR) from None


def _fecha(valor: object) -> None:
    _exigir(isinstance(valor, str) and re.fullmatch(r"\d{4}-\d{2}-\d{2}", valor) is not None)
    try:
        datetime.strptime(valor, "%Y-%m-%d")
    except ValueError:
        raise AlmacenTrabajoInvalido(ERROR) from None


def _fuente(r: dict[str, Any]) -> None:
    _exigir(r["id"] != "paquete" and r["politica"] in POLITICAS)
    if r["fecha"] is not None:
        _fecha(r["fecha"])
    if r["plazoDias"] is not None:
        _entero(r["plazoDias"])


def _modulo(r: dict[str, Any], observado: str) -> None:
    _entero(r["fallos"])
    _exigir(r["veredicto"] is None or r["veredicto"] in VEREDICTOS)
    for campo in ("ultimoIntento", "proximoReintento"):
        if r[campo] is not None:
            _instante(r[campo])
    buena = r["ultimaVersionBuena"]
    if buena is not None:
        _objeto(buena, "fecha,huella")
        _instante(buena["fecha"])
        _hex(buena["huella"], SHA256)
    if r["veredicto"] is None:
        _exigir(r["ultimoIntento"] is None and buena is None and r["fallos"] == 0 and r["proximoReintento"] is None)
        return
    _exigir(r["ultimoIntento"] is not None and instante_panel(r["ultimoIntento"]) <= instante_panel(observado))
    _exigir(buena is None or buena["fecha"] <= r["ultimoIntento"])
    if r["veredicto"] == "verde":
        _exigir(r["fallos"] == 0 and r["proximoReintento"] is None)
    else:
        _exigir(r["fallos"] > 0 and r["proximoReintento"] is not None and r["proximoReintento"] > r["ultimoIntento"])


def _snapshot(valor: object) -> None:
    """Valida el DTO cerrado existente; no lo convierte en un estado operativo restaurable.

    Raises:
        AlmacenTrabajoInvalido: Si falla la estructura o el vínculo de las comprobaciones.
    """
    _exigir(type(valor) is dict and type(valor.get("version")) is int and valor["version"] in VERSIONES_PANEL)
    _exigir(len(_bytes(valor)) <= MAX_ESTADO_RECIBO_BYTES)
    version = valor["version"]
    revision = clave_revision_pendiente(version)
    claves = "version,observadoEn,fuentes,modulos," + revision
    claves += ",comprobaciones" if version >= VERSION_SNAPSHOT_COMPROBACIONES else ""
    claves += ",seguimientoRemoto" if version >= VERSION_SNAPSHOT_SEGUIMIENTO else ""
    claves += ",catalogoFuentes" if version >= VERSION_SNAPSHOT_CATALOGO else ""
    o = _objeto(valor, claves)
    if version == 1:
        _instante(o["observadoEn"])
    else:
        instante_panel(o["observadoEn"])
    if o[revision] is not None:
        _fecha(o[revision])
    for campo, claves in (
        (
            "fuentes",
            "id,politica,fecha,plazoDias" + (",ultimaOperacion" if version >= VERSION_SNAPSHOT_COMPROBACIONES else ""),
        ),
        ("modulos", "id,ultimoIntento,veredicto,ultimaVersionBuena,fallos,proximoReintento"),
    ):
        lista = o[campo]
        _exigir(type(lista) is list and 0 < len(lista) <= MAX_REGISTROS)
        ids = []
        for registro in lista:
            r = _objeto(registro, claves)
            _exigir(isinstance(r["id"], str) and re.fullmatch(r"[a-z][a-z0-9_]{0,63}", r["id"]) is not None)
            ids.append(r["id"])
            if campo == "fuentes":
                _fuente(r)
            else:
                _modulo(r, o["observadoEn"])
        _exigir(len(ids) == len(set(ids)))
    _exigir({r["id"] for r in o["modulos"]} == {"paquete", *(r["id"] for r in o["fuentes"])})
    if version >= VERSION_SNAPSHOT_COMPROBACIONES:
        try:
            validar_comprobaciones_panel(o)
            if version == VERSION_SNAPSHOT_SEGUIMIENTO or (
                version >= VERSION_SNAPSHOT_CATALOGO and o["seguimientoRemoto"] is not None
            ):
                validar_seguimiento_panel(o)
            if version >= VERSION_SNAPSHOT_CATALOGO:
                validar_catalogo_panel(o)
        except ValueError:
            raise AlmacenTrabajoInvalido(ERROR) from None


def _resultado(o: dict[str, Any]) -> None:
    resultado = o["resultado"]
    _exigir(resultado in ("validado", "sin-pendientes", "rechazado"))
    _exigir(o["veredicto"] is None or o["veredicto"] in VEREDICTOS)
    if o["estado"] is not None:
        _snapshot(o["estado"])
        # El recibo conserva segundos: no atribuirle una precisión inferior que no contiene.
        _exigir(o["estado"]["observadoEn"][:19] <= o["terminadoEn"][:19])
    if resultado == "validado":
        _exigir(o["veredicto"] == "verde" and o["error"] is None)
        _hex(o["huellaPaquete"], re.compile(r"[0-9a-f]{16}"))
        _exigir(o["estado"] is not None)
        _exigir(next(m for m in o["estado"]["modulos"] if m["id"] == "paquete")["veredicto"] == "verde")
    elif resultado == "sin-pendientes":
        permitidas = (
            ("reintentar-pendientes",) if o["version"] == 1 else ("reintentar-pendientes", "comprobar-programada")
        )
        _exigir(o["accion"] in permitidas and o["estado"] is not None)
        _exigir(o["huellaPaquete"] is None and o["error"] is None and o["veredicto"] is None)
    else:
        _rechazo(o)


def _rechazo(o: dict[str, Any]) -> None:
    _exigir(o["huellaPaquete"] is None)
    if o["error"] == "actualizacion_no_admitida":
        _exigir(o["estado"] is not None and o["veredicto"] is not None)
    else:
        _exigir(o["error"] in ("actualizacion_no_completada", "candidato_no_verificable"))
        _exigir(o["estado"] is None and o["veredicto"] is None)


def _recibo(contenido: bytes) -> dict[str, Any]:
    documento = _json(contenido, MAX_RECIBO_BYTES)
    campos = "version,solicitudId,revisionReserva,accion,resultado,veredicto,terminadoEn,estado,huellaPaquete,error"
    o = _objeto(documento, campos + (",catalogo" if documento.get("version") == VERSION_RECIBO_CATALOGO else ""))
    _exigir(type(o["version"]) is int and o["version"] in (1, 2, VERSION_RECIBO_CATALOGO))
    _hex(o["solicitudId"], UUID)
    _entero(o["revisionReserva"], 1)
    _exigir(o["accion"] in (ACCIONES_V1 if o["version"] == 1 else ACCIONES))
    _instante(o["terminadoEn"])
    _resultado(o)
    if o["version"] == VERSION_RECIBO_CATALOGO and o["catalogo"] is not None:
        from plataforma_datos.cursos.panel_catalogo import validar

        _exigir(o["estado"] is not None)
        try:
            validar(o["catalogo"])
        except ValueError:
            raise AlmacenTrabajoInvalido(ERROR) from None
        fechas = [o["catalogo"]["corteRegistro"], o["catalogo"]["corteProyeccion"]]
        fechas.extend(r["fecha"] for r in o["catalogo"]["referencias"])
        fechas.extend(
            f[c]
            for f in o["catalogo"]["unidades"]
            for c in ("comprobadoEl", "evaluadoEl", "ultimoIntentoEl", "ultimoFinEl")
        )
        from plataforma_datos.cursos.vigencia import instante_utc

        limite = instante_utc(o["terminadoEn"], "cierre de recibo").replace(microsecond=999999)
        _exigir(all(f is None or instante_utc(f, "fecha privada") <= limite for f in fechas))
    return o


def _referencia(valor: object) -> dict[str, Any]:
    o = _objeto(valor, "version,revisionReserva,trabajo,baseOperativa,ultimaValidada,bloqueoOperativo")
    _exigir(type(o["version"]) is int and o["version"] == 1 and type(o["bloqueoOperativo"]) is bool)
    _entero(o["revisionReserva"])
    _generacion(o["baseOperativa"])
    _generacion(o["ultimaValidada"])
    if o["trabajo"] is None:
        _exigir(o["revisionReserva"] == 0 and not o["bloqueoOperativo"])
        _exigir(o["baseOperativa"] == o["ultimaValidada"])
    else:
        _exigir(_tupla(o["trabajo"])["revisionReserva"] == o["revisionReserva"])
    return _json(_bytes(o), MAX_CONTROL_BYTES)


def _vinculo_blob(valor: object, limite: int) -> dict[str, Any]:
    r = _objeto(valor, "sha256,bytes")
    _hex(r["sha256"], SHA256)
    _entero(r["bytes"], 1)
    _exigir(r["bytes"] <= limite)
    return r


def _vinculo_contenido(contenido: bytes) -> dict[str, Any]:
    return {"sha256": hashlib.sha256(contenido).hexdigest(), "bytes": len(contenido)}


def _bytes_ordenados(valor: dict) -> bytes:
    # El orden de todas las claves forma parte de los bytes autenticados del recibo.
    return json.dumps(valor, ensure_ascii=False, separators=(",", ":"), allow_nan=False).encode()


def _leer_sobre(contenido: bytes) -> dict[str, Any]:
    o = _objeto(_json(contenido, MAX_SOBRE_RECIBO_BYTES), "version,recibo,catalogo,corteProyeccion,revision")
    _exigir(type(o["version"]) is int and o["version"] == 1)
    _vinculo_blob(o["catalogo"], MAX_PIEZA_CATALOGO_BYTES)
    _exigir(
        type(o["recibo"]) is dict
        and type(o["recibo"].get("version")) is int
        and o["recibo"]["version"] == VERSION_RECIBO_CATALOGO
    )
    _exigir(o["recibo"].get("catalogo", False) is None)
    _hex(o["revision"], SHA256)
    from plataforma_datos.cursos.vigencia import instante_utc

    instante_utc(o["corteProyeccion"], "corte original conservado")
    return o


def _reconstruir_recibo(sobre: dict, pieza: bytes) -> bytes:
    catalogo = _json(pieza, MAX_PIEZA_CATALOGO_BYTES)
    _exigir("corteProyeccion" in catalogo and catalogo["corteProyeccion"] is None)
    _exigir("revision" in catalogo and catalogo["revision"] is None)
    catalogo["corteProyeccion"] = sobre["corteProyeccion"]
    catalogo["revision"] = sobre["revision"]
    recibo = dict(sobre["recibo"])
    recibo["catalogo"] = catalogo
    contenido = _bytes_ordenados(recibo)
    _exigir(len(contenido) <= MAX_RECIBO_BYTES)
    return contenido


def _factorizar_recibo(contenido: bytes, recibo: dict) -> tuple[bytes, bytes] | None:
    if recibo["version"] != VERSION_RECIBO_CATALOGO or recibo["catalogo"] is None:
        return None
    catalogo = dict(recibo["catalogo"])
    corte, revision = catalogo["corteProyeccion"], catalogo["revision"]
    catalogo.update(corteProyeccion=None, revision=None)
    pieza = _bytes_ordenados(catalogo)
    sobre = {
        "version": 1,
        "recibo": {**recibo, "catalogo": None},
        "catalogo": _vinculo_contenido(pieza),
        "corteProyeccion": corte,
        "revision": revision,
    }
    compacto = _bytes_ordenados(sobre)
    if len(compacto) > MAX_SOBRE_RECIBO_BYTES or _reconstruir_recibo(sobre, pieza) != contenido:
        # Espacios, escapes u otro formato legítimo: conservar los bytes literales existentes.
        return None
    _exigir(len(pieza) <= MAX_PIEZA_CATALOGO_BYTES)
    return pieza, compacto


def _guardar_blob(contenido: bytes, almacen: AlmacenTrabajos) -> None:
    vinculo = _vinculo_contenido(contenido)
    with tempfile.TemporaryDirectory(prefix=".conservando-recibo-") as nombre:
        ruta = Path(nombre) / "blob"
        ruta.write_bytes(contenido)
        almacen.guardar(f"blobs/{vinculo['sha256']}", ruta, vinculo["sha256"], vinculo["bytes"])


def _leer_blob(vinculo: dict, limite: int, almacen: AlmacenTrabajos) -> bytes:
    r = _vinculo_blob(vinculo, limite)
    with tempfile.TemporaryDirectory(prefix=".recibo-trabajo-") as nombre:
        ruta = Path(nombre) / "blob"
        almacen.recuperar(f"blobs/{r['sha256']}", ruta, r["sha256"], r["bytes"])
        with os.fdopen(os.open(ruta, os.O_RDONLY | os.O_NOFOLLOW), "rb") as archivo:
            estado = os.fstat(archivo.fileno())
            _exigir(stat.S_ISREG(estado.st_mode) and estado.st_nlink == 1 and estado.st_size == r["bytes"])
            contenido = archivo.read(r["bytes"] + 1)
    _exigir(_vinculo_contenido(contenido) == r)
    return contenido


def _descriptor(valor: object) -> dict[str, Any]:
    _exigir(
        type(valor) is dict
        and type(valor.get("version")) is int
        and valor["version"] in (1, VERSION_INDICE, VERSION_INDICE_COMPACTO)
    )
    claves = (
        "version,solicitudId,revisionReserva,runId,runAttempt,accion,revisionCodigo,"
        "base,ultimaValidadaAnterior,recibo,generacion"
    )
    o = _objeto(valor, claves + (",artefacto" if valor["version"] >= VERSION_INDICE else ""))
    _exigir(o["runAttempt"] == "1")
    _tupla({k: o[k] for k in ("solicitudId", "revisionReserva", "runId")})
    _exigir(o["accion"] in (ACCIONES_V1 if o["version"] == 1 else ACCIONES))
    _hex(o["revisionCodigo"], REVISION)
    _generacion(o["base"])
    _generacion(o["ultimaValidadaAnterior"])
    r = _objeto(o["recibo"], "sha256,bytes,composicion" if o["version"] == VERSION_INDICE_COMPACTO else "sha256,bytes")
    _hex(r["sha256"], SHA256)
    _entero(r["bytes"], 1)
    _exigir(r["bytes"] <= MAX_RECIBO_BYTES)
    if o["version"] == VERSION_INDICE_COMPACTO:
        _vinculo_blob(r["composicion"], MAX_SOBRE_RECIBO_BYTES)
    if o["generacion"] is not None:
        _generacion(o["generacion"])
    if o["version"] >= VERSION_INDICE and o["artefacto"] is not None:
        _artefacto(o["artefacto"])
    return o


def _leer_referencia(almacen: AlmacenTrabajos) -> tuple[dict[str, Any], str, bytes]:
    objeto = almacen.leer_control(REFERENCIA, MAX_CONTROL_BYTES)
    _exigir(objeto is not None)
    contenido, etag = objeto
    return _referencia(_json(contenido, MAX_CONTROL_BYTES)), etag, contenido


def leer_referencia(almacen: AlmacenTrabajos) -> dict[str, Any]:
    """Lee sin reinicializar ni omitir el bloqueo operativo.

    Returns:
        Copia completa del documento privado validado.
    """
    return _leer_referencia(almacen)[0]


def _manifestado(generacion: dict[str, Any], almacen: AlmacenTrabajos) -> dict[str, Any]:
    with tempfile.TemporaryDirectory(prefix=".manifiesto-trabajo-") as nombre:
        temporal = Path(nombre)
        huella = generacion["sha256Manifiesto"]
        almacen.recuperar(f"generaciones/{huella}.json", temporal / "manifiesto.json", huella, MAX_MANIFIESTO_BYTES)
        return leer_manifiesto_generacion(temporal, generacion["revisionCodigo"], huella)


def _conservacion(descriptor: dict[str, Any], recibo: dict[str, Any], almacen: AlmacenTrabajos) -> None:
    generacion = descriptor["generacion"]
    validado = recibo["resultado"] == "validado"
    _exigir(not validado or generacion is not None)
    if recibo["resultado"] == "sin-pendientes":
        _exigir(generacion == descriptor["base"])
    elif generacion is not None:
        _exigir(generacion["revisionCodigo"] == descriptor["revisionCodigo"])
    artefacto = descriptor.get("artefacto")
    if descriptor["version"] >= VERSION_INDICE:
        _exigir((artefacto is not None) == validado)
    manifiesto = _manifestado(generacion, almacen) if generacion is not None else None
    if artefacto is not None:
        _exigir(artefacto["revisionCodigo"] == descriptor["revisionCodigo"])
        _exigir(artefacto["huellaPaquete"] == recibo["huellaPaquete"])
        contenido = leer_descriptor_artefacto(
            artefacto["revisionCodigo"], artefacto["huellaPaquete"], artefacto["sha256Artefacto"], almacen
        )
        _exigir(manifiesto["manifiestoPaqueteSha256"] == contenido["sha256ManifiestoPaquete"])


def _escribir_confirmado(clave: str, contenido: bytes, etag: str | None, almacen: AlmacenTrabajos) -> None:
    # Una respuesta perdida no implica fallo de la escritura. Solo la lectura exacta confirma.
    with suppress(OSError):
        almacen.guardar_control(clave, contenido, etag)
    lectura = almacen.leer_control(clave, MAX_CONTROL_BYTES)
    if lectura is None or lectura[0] != contenido:
        raise ConflictoReferencia(ERROR)


def inicializar_referencia(base: dict[str, Any], almacen: AlmacenTrabajos) -> dict[str, Any]:
    """Bootstrap explícito de una base autorizada; no reemplaza ninguna referencia, ni siquiera inválida.

    Returns:
        Referencia inicial confirmada mediante lectura exacta.
    """
    base = _generacion(base)
    _manifestado(base, almacen)
    documento = {
        "version": 1,
        "revisionReserva": 0,
        "trabajo": None,
        "baseOperativa": base,
        "ultimaValidada": base,
        "bloqueoOperativo": False,
    }
    _escribir_confirmado(REFERENCIA, _bytes(documento), None, almacen)
    return documento


def recuperar_trabajo(
    solicitud_id: str, revision_reserva: int, run_id: str, almacen: AlmacenTrabajos
) -> tuple[dict[str, Any], bytes] | None:
    """Obtiene índice/recibo exactos sin motor; después conservar_trabajo debe confirmar la referencia CAS.

    Returns:
        Descriptor y bytes exactos, o None exclusivamente si no existe el índice.
    """
    tupla = _tupla({"solicitudId": solicitud_id, "revisionReserva": revision_reserva, "runId": run_id})
    lectura = almacen.leer_control(_clave(tupla), MAX_CONTROL_BYTES)
    if lectura is None:
        return None
    descriptor = _descriptor(_json(lectura[0], MAX_CONTROL_BYTES))
    _exigir(all(descriptor[k] == v for k, v in tupla.items()))
    r = descriptor["recibo"]
    if descriptor["version"] == VERSION_INDICE_COMPACTO:
        sobre = _leer_blob(r["composicion"], MAX_SOBRE_RECIBO_BYTES, almacen)
        datos = _leer_sobre(sobre)
        pieza = _leer_blob(datos["catalogo"], MAX_PIEZA_CATALOGO_BYTES, almacen)
        contenido = _reconstruir_recibo(datos, pieza)
    else:
        contenido = _leer_blob(r, MAX_RECIBO_BYTES, almacen)
    _exigir(len(contenido) == r["bytes"] and hashlib.sha256(contenido).hexdigest() == r["sha256"])
    recibo = _recibo(contenido)
    _exigir(all(recibo[k] == descriptor[k] for k in ("solicitudId", "revisionReserva", "accion")))
    if descriptor["version"] >= VERSION_INDICE:
        _conservacion(descriptor, recibo, almacen)
    return descriptor, contenido


def _nueva_referencia(descriptor: dict[str, Any], recibo: dict[str, Any]) -> dict[str, Any]:
    generacion = descriptor["generacion"]
    return {
        "version": 1,
        "revisionReserva": descriptor["revisionReserva"],
        "trabajo": {k: descriptor[k] for k in ("solicitudId", "revisionReserva", "runId")},
        "baseOperativa": generacion or descriptor["base"],
        "ultimaValidada": generacion if recibo["resultado"] == "validado" else descriptor["ultimaValidadaAnterior"],
        "bloqueoOperativo": recibo["resultado"] == "rechazado" and generacion is None,
    }


def _avanzar(
    descriptor: dict[str, Any],
    recibo: dict[str, Any],
    esperada: dict[str, Any],
    repetido: bool,
    almacen: AlmacenTrabajos,
) -> None:
    actual, etag, _contenido = _leer_referencia(almacen)
    tupla = {k: descriptor[k] for k in ("solicitudId", "revisionReserva", "runId")}
    if actual["revisionReserva"] > descriptor["revisionReserva"]:
        raise ConflictoReferencia(ERROR)
    if actual["trabajo"] == tupla:
        _exigir(repetido and actual == _nueva_referencia(descriptor, recibo))
        return
    if actual != esperada or actual["revisionReserva"] >= descriptor["revisionReserva"]:
        raise ConflictoReferencia(ERROR)
    _exigir(not actual["bloqueoOperativo"] and actual["baseOperativa"] == descriptor["base"])
    _exigir(actual["ultimaValidada"] == descriptor["ultimaValidadaAnterior"])
    nueva = _nueva_referencia(descriptor, recibo)
    _escribir_confirmado(REFERENCIA, _bytes(nueva), etag, almacen)


def conservar_trabajo(  # noqa: PLR0913 - Expectativas explícitas del recibo, código, base y generación; almacén keyword-only.
    recibo: bytes,
    run_id: str,
    revision_codigo: str,
    base_esperada: dict[str, Any],
    generacion: dict[str, Any] | None,
    *,
    artefacto: dict[str, Any] | None = None,
    almacen: AlmacenTrabajos,
) -> dict[str, Any]:
    """Confirma contenido→índice→CAS antes de la llamada de retorno; repetir no ejecuta motor ni revierte bases.

    Returns:
        Descriptor inmutable; no afirma activación de datos.
    """
    resultado = _recibo(recibo)
    previa = _referencia(base_esperada)
    _hex(revision_codigo, REVISION)
    tupla = _tupla(
        {"solicitudId": resultado["solicitudId"], "revisionReserva": resultado["revisionReserva"], "runId": run_id}
    )
    existente = recuperar_trabajo(tupla["solicitudId"], tupla["revisionReserva"], run_id, almacen)
    if generacion is not None:
        generacion = _generacion(generacion)
    if artefacto is not None:
        artefacto = _artefacto(artefacto)
    compacto = _factorizar_recibo(recibo, resultado)
    version = existente[0]["version"] if existente else (VERSION_INDICE_COMPACTO if compacto else VERSION_INDICE)
    if version != VERSION_INDICE_COMPACTO:
        compacto = None
    _exigir(version != VERSION_INDICE_COMPACTO or compacto is not None)
    _exigir(version != 1 or artefacto is None)
    huella = hashlib.sha256(recibo).hexdigest()
    descriptor = {
        "version": version,
        **tupla,
        "runAttempt": "1",
        "accion": resultado["accion"],
        "revisionCodigo": revision_codigo,
        "base": existente[0]["base"] if existente else previa["baseOperativa"],
        "ultimaValidadaAnterior": existente[0]["ultimaValidadaAnterior"] if existente else previa["ultimaValidada"],
        "recibo": {"sha256": huella, "bytes": len(recibo)},
        "generacion": generacion,
    }
    if compacto is not None:
        descriptor["recibo"]["composicion"] = _vinculo_contenido(compacto[1])
    if version >= VERSION_INDICE:
        descriptor["artefacto"] = artefacto
    if existente:
        _exigir(existente == (descriptor, recibo))
        if version == 1:
            _conservacion(descriptor, resultado, almacen)
    else:
        _exigir(not previa["bloqueoOperativo"] and previa["revisionReserva"] < tupla["revisionReserva"])
        _conservacion(descriptor, resultado, almacen)
        for contenido in compacto if compacto is not None else (recibo,):
            _guardar_blob(contenido, almacen)
        _escribir_confirmado(_clave(tupla), _bytes(descriptor), None, almacen)
    _avanzar(descriptor, resultado, previa, existente is not None, almacen)
    return descriptor
