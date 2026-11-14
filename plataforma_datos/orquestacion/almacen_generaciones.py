"""Generaciones privadas por contenido: blobs verificados primero y manifiesto inmutable al final.

El transporte autentica el almacén y verifica cada lectura. Este módulo conserva el inventario existente;
no cambia referencias base, activa datos, borra objetos remotos ni introduce un formato de archivo nuevo.
"""

import stat
import tempfile
from pathlib import Path
from typing import Any, Protocol

from plataforma_datos.comun.nucleo import ErrorFuente
from plataforma_datos.orquestacion.codigo_candidato import promover_directorio
from plataforma_datos.orquestacion.generacion_operativa import (
    MAX_MANIFIESTO_BYTES,
    REVISION,
    SHA256,
    leer_manifiesto_generacion,
    verificar_generacion,
)

ERROR_GENERICO = "Generación almacenada no verificable."


class AlmacenGeneracionesInvalido(ValueError):
    """No se ha confirmado una generación completa con las expectativas privadas indicadas."""


class AlmacenGeneraciones(Protocol):
    """Transporte síncrono autenticado, sin sobrescritura y con lectura integral cotejada."""

    def guardar(self, clave: str, origen: Path, sha256: str, bytes: int) -> None:
        """Guarda condicionalmente y confirma tamaño exacto y hash por lectura remota completa."""
        ...

    def recuperar(self, clave: str, destino_nuevo: Path, sha256: str, bytes_maximos: int) -> None:
        """Recupera con cota y hash a un archivo exclusivo, sin publicar contenido parcial."""
        ...


def _exigir(condicion: bool) -> None:
    if not condicion:
        raise AlmacenGeneracionesInvalido(ERROR_GENERICO)


def _referencia(revision: str, huella: str) -> None:
    _exigir(isinstance(revision, str) and REVISION.fullmatch(revision) is not None)
    _exigir(isinstance(huella, str) and SHA256.fullmatch(huella) is not None)


def _resumen(manifiesto: dict[str, Any], huella: str) -> dict[str, Any]:
    return {
        "version": 1,
        "revisionCodigo": manifiesto["revisionCodigo"],
        "sha256Manifiesto": huella,
        "archivos": len(manifiesto["archivos"]),
        "bytesTotales": manifiesto["bytesTotales"],
    }


def guardar_generacion(origen: Path, revision: str, sha256: str, almacen: AlmacenGeneraciones) -> dict[str, Any]:
    """Confirma una generación local completa antes de guardar su marcador remoto.

    Returns:
        El mismo resumen cerrado de la exportación, sin afirmar activación de datos.

    Raises:
        AlmacenGeneracionesInvalido: Si la generación o alguna transferencia no se verifica.
    """
    try:
        _referencia(revision, sha256)
        manifiesto = verificar_generacion(origen, revision, sha256)
        enviados = set()
        for registro in manifiesto["archivos"]:
            huella = registro["sha256"]
            if huella not in enviados:
                almacen.guardar(f"blobs/{huella}", origen / "contenido" / registro["ruta"], huella, registro["bytes"])
                enviados.add(huella)
        ruta = origen / "manifiesto.json"
        almacen.guardar(f"generaciones/{sha256}.json", ruta, sha256, ruta.stat().st_size)
        return _resumen(manifiesto, sha256)
    except (ErrorFuente, OSError, ValueError, TypeError, KeyError, RecursionError):
        raise AlmacenGeneracionesInvalido(ERROR_GENERICO) from None


def recuperar_generacion(
    destino_nuevo: Path, revision: str, sha256: str, almacen: AlmacenGeneraciones
) -> dict[str, Any]:
    """Valida el manifiesto antes de crear sus rutas y promueve solo una generación completa.

    Returns:
        Resumen cerrado del destino nuevo, verificado y apto para el aprovisionamiento posterior.

    Raises:
        AlmacenGeneracionesInvalido: Si falla una expectativa, transferencia o comprobación local.
    """
    try:
        _referencia(revision, sha256)
        _exigir(stat.S_ISDIR(destino_nuevo.parent.lstat().st_mode))
        _exigir(not destino_nuevo.exists() and not destino_nuevo.is_symlink())
        with tempfile.TemporaryDirectory(prefix=".recuperando-generacion-", dir=destino_nuevo.parent) as nombre:
            temporal = Path(nombre)
            almacen.recuperar(f"generaciones/{sha256}.json", temporal / "manifiesto.json", sha256, MAX_MANIFIESTO_BYTES)
            manifiesto = leer_manifiesto_generacion(temporal, revision, sha256)
            contenido = temporal / "contenido"
            contenido.mkdir()
            for registro in manifiesto["archivos"]:
                ruta = contenido / registro["ruta"]
                ruta.parent.mkdir(parents=True, exist_ok=True)
                almacen.recuperar(f"blobs/{registro['sha256']}", ruta, registro["sha256"], registro["bytes"])
            verificar_generacion(temporal, revision, sha256)
            promover_directorio(temporal, destino_nuevo)
        return _resumen(manifiesto, sha256)
    except (ErrorFuente, OSError, ValueError, TypeError, KeyError, RecursionError):
        raise AlmacenGeneracionesInvalido(ERROR_GENERICO) from None
