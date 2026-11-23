"""Diario privado del supervisor y recuperación acotada de lecturas antes de cualquier efecto."""

import hashlib
import json
import os
import re
import sys
import time
from collections.abc import Callable, Iterator
from contextlib import contextmanager
from contextvars import ContextVar
from dataclasses import dataclass
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from plataforma_datos.orquestacion.almacen_generaciones import (
    AlmacenGeneracionesInvalido,
    AlmacenGeneracionesNoDisponible,
)
from plataforma_datos.orquestacion.almacen_s3 import AlmacenS3NoDisponible
from plataforma_datos.orquestacion.formas_del_diario import CAUSA_DE_ETAPA
from plataforma_datos.orquestacion.notas_de_la_sombra import FASE as FASE_DE_LA_SOMBRA
from plataforma_datos.orquestacion.notas_de_la_sombra import leer as leer_notas_de_la_sombra

PAUSAS = (2, 4)


@dataclass(frozen=True)
class Diario:
    """Destino local privado e identidad validada de una ejecución."""

    ruta: Path
    identidad: dict[str, str | int]
    consola: bool


_ACTIVO: ContextVar[Diario | None] = ContextVar("diario_mantenimiento", default=None)


def activo() -> bool:
    """Indica si esta ejecución conserva observaciones.

    Returns:
        Verdadero si se configuró un destino para el diario.
    """
    return _ACTIVO.get() is not None


@contextmanager
def abrir(ruta: Path | None, identidad: dict[str, str | int], *, consola: bool = True) -> Iterator[None]:
    """Vincula el diario a esta invocación, incluso si falla la configuración.

    Yields:
        Contexto del supervisor que posee el directorio y la identidad.
    """
    token = _ACTIVO.set(Diario(ruta, identidad, consola) if ruta else None)
    try:
        yield
    finally:
        _ACTIVO.reset(token)


def anotar(fase: str, estado: str, **datos: object) -> None:
    """Añade una línea JSON sincronizada. Los llamadores proporcionan códigos y campos de contratos verificados."""
    diario = _ACTIVO.get()
    if diario is None:
        return
    evento = {
        "version": 1,
        "utc": datetime.now(UTC).isoformat(timespec="milliseconds"),
        **diario.identidad,
        "fase": fase,
        "estado": estado,
        **datos,
    }
    linea = json.dumps(evento, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    if diario.consola:
        print(linea, file=sys.stderr, flush=True)
    fd = os.open(diario.ruta, os.O_WRONLY | os.O_APPEND | os.O_CREAT | os.O_NOFOLLOW, 0o600)
    with os.fdopen(fd, "ab") as salida:
        salida.write((linea + "\n").encode())
        salida.flush()
        os.fsync(salida.fileno())


def _causa(error: Exception) -> str:
    if isinstance(error, (AlmacenGeneracionesNoDisponible, AlmacenS3NoDisponible)):
        return "almacen-no-disponible"
    if isinstance(error, AlmacenGeneracionesInvalido):
        return "integridad-generacion"
    if str(error) in ("Censo Cibernàrium admitido distinto de sus pruebas", "Conjunto Cibernàrium no reproducido"):
        return "censo-cibernarium-no-reproducible"
    if str(error) == "Falta el archivo histórico de las ediciones FUNDAE":
        return "archivo-ediciones-ausente"
    if isinstance(error, OSError):
        return "entrada-salida"
    return "comprobacion-fallida"


@contextmanager
def paso(fase: str) -> Iterator[None]:
    """Registra principio, confirmación y fallo con el mismo nombre estable.

    Yields:
        Operación real. Su excepción conserva sus efectos y su tipo.
    """
    anotar(fase, "inicio")
    try:
        yield
    except Exception as error:
        anotar(fase, "error", causa=_causa(error))
        raise
    anotar(fase, "confirmado")


def leer_con_reintento[T](fase: str, leer: Callable[[], T]) -> T:
    """Repite solo lecturas atómicas ante una indisponibilidad, conservando el último error.

    Returns:
        La primera lectura íntegra confirmada por el verificador original.

    Raises:
        AlmacenGeneracionesNoDisponible: Al agotar el plazo de recuperación de la base.
        AlmacenS3NoDisponible: Al agotar los intentos de acceso al almacén.
    """
    with paso(fase):
        for intento, pausa in enumerate(PAUSAS, 1):
            try:
                return leer()
            except (AlmacenGeneracionesNoDisponible, AlmacenS3NoDisponible):
                anotar(fase, "reintento", causa="almacen-no-disponible", intento=intento + 1, esperaSegundos=pausa)
                time.sleep(pausa)
        return leer()


def _registrar_calendarios_soc(candidato: Path) -> None:
    from plataforma_datos.orquestacion.archivos_de_generacion import _camino, _json

    nombre = "var/actualizacion/validados/formacion/validacion.json"
    informe = _json(_camino(candidato, nombre))
    for curso in informe.get("calendarios_soc_por_confirmar", []):
        identificador = curso if re.fullmatch(r"[0-9]{1,24}", curso) else hashlib.sha256(curso.encode()).hexdigest()
        anotar(
            "calendario-curso", "por-confirmar", fuente="formacion", curso=identificador, causa="fin-anterior-al-inicio"
        )


def registrar_intentos(candidato: Path) -> None:
    """Copia al diario persistente los hechos cerrados de cada etapa del motor recién ejecutado.

    Raises:
        ValueError: Si un archivo del candidato no corresponde a un intento reconocido.
    """
    if not activo():
        return
    from plataforma_datos.orquestacion.ejecucion_observada import CARPETA_DE_INTENTOS, ETAPAS, MAX_INTENTO_BYTES
    from plataforma_datos.orquestacion.piezas_de_la_actualizacion import CARPETA_DE_INFORMES, FUENTES

    carpeta = candidato / CARPETA_DE_INFORMES / CARPETA_DE_INTENTOS
    formacion_validada = False
    for ruta in sorted(carpeta.glob("*/intento.json")):
        if ruta.is_symlink() or ruta.parent.is_symlink() or ruta.stat().st_size > MAX_INTENTO_BYTES:
            raise ValueError("Intento de fuente ilegible")
        dato = json.loads(ruta.read_bytes())
        if dato["fuente"] not in FUENTES or dato["etapa"] not in ETAPAS or dato["id"] != ruta.parent.name:
            raise ValueError("Intento de fuente ajeno")
        if (dato["fuente"], dato["etapa"], dato["estado"], dato["codigo"]) == ("formacion", "validar", "terminado", 0):
            formacion_validada = True
        causa = dato.get("causa")
        if causa and not CAUSA_DE_ETAPA.fullmatch(causa):
            causa = "etapa-rechazada"
        anotar(
            "etapa-fuente",
            dato["estado"],
            fuente=dato["fuente"],
            etapa=dato["etapa"],
            intentoFuente=dato["id"],
            inicio=dato["inicio_utc"],
            fin=dato["fin_utc"],
            codigo=dato["codigo"],
            causa=causa,
        )
    if formacion_validada:
        _registrar_calendarios_soc(candidato)
    _registrar_sombra(candidato)


def _registrar_sombra(candidato: Path) -> None:
    """Copia al diario las notas de la retirada en sombra del ciclo, ya en su forma cerrada.

    Es telemetría: unas notas ilegibles se anotan como un problema de la sombra y no detienen al supervisor.
    """
    try:
        notas = leer_notas_de_la_sombra(candidato)
    except (OSError, ValueError) as error:
        anotar(FASE_DE_LA_SOMBRA, "problema", motivo="notas-ilegibles", tipo=type(error).__name__)
        return
    for nota in notas:
        anotar(
            FASE_DE_LA_SOMBRA, nota.estado, **{k: v for k, v in vars(nota).items() if k != "estado" and v is not None}
        )


def registrar_recibo(recibo: dict[str, Any]) -> None:
    """Conserva el veredicto y la situación verificable de cada módulo del recibo confirmado."""
    if _ACTIVO.get() is None:
        return
    for modulo in (recibo["estado"] or {}).get("modulos", []):
        anotar(
            "modulo", "observado", **{k: modulo[k] for k in ("id", "veredicto", "ultimoIntento", "proximoReintento")}
        )
    anotar("candidato", "resultado", resultado=recibo["resultado"], huellaPaquete=recibo["huellaPaquete"])
