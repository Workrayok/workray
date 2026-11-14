"""Consulta de una edición admitida: catálogo vigente y todos sus originales vinculados al mismo intento."""

from pathlib import Path

import plataforma_datos.comun.fuentes.nombres.lector as nombres
import plataforma_datos.ia_y_trabajo.fuentes.ia_nacional_bra.lector as ia_nacional_bra
import plataforma_datos.ia_y_trabajo.fuentes.ia_nacional_gbr.lector as ia_nacional_gbr
import plataforma_datos.ia_y_trabajo.fuentes.tic_llars.lector as tic_llars
import plataforma_datos.ia_y_trabajo.fuentes.tich.lector as tich
import plataforma_datos.mercado.fuentes.salarios.lector as salarios
from plataforma_datos.comun.estadisticas import API_TEMPUS
from plataforma_datos.comun.nucleo import FormatoInesperado
from plataforma_datos.comun.observacion_remota import VERSION_VINCULADA, identidad_recurso
from plataforma_datos.orquestacion.cobertura_originales import (
    carpeta_originales,
    leer_procedencia,
    original_vinculado,
    por_nombre,
)

MAX_PROCEDENCIA_BYTES = 256 * 1024
CONTRATOS = {
    "tich": (tich.FUENTE, {"archivo": tich.CATALOGO, "url": tich.RESULTADOS}, tich.ARCHIVOS),
    "tic_llars": (tic_llars.FUENTE, tic_llars.CATALOGO, tic_llars.ARCHIVOS),
    "salarios": (salarios.FUENTE, salarios.CATALOGO, salarios.ARCHIVOS),
    "nombres": (nombres.FUENTE, nombres.CATALOGO, nombres.ARCHIVOS),
    "ia_nacional_gbr": (ia_nacional_gbr.FUENTE, ia_nacional_gbr.CATALOGO, ia_nacional_gbr.ARCHIVOS),
    "ia_nacional_bra": (ia_nacional_bra.FUENTE, ia_nacional_bra.CATALOGO, ia_nacional_bra.ARCHIVOS),
}


def _exigir(condicion: bool) -> None:
    if not condicion:
        raise ValueError("Consulta de edición no verificable.")


def _edicion(fuente: str, contenido: bytes, procedencia: dict) -> None:
    """Repite la decisión del productor sobre el catálogo observado, sin confiar en un año declarado."""
    if fuente == "tich":
        edicion = tich.edicion_del_catalogo(contenido.decode("utf-8", "strict"))
        tich.comprobar_edicion(edicion)
    elif fuente == "salarios":
        edicion = salarios.edicion_del_catalogo(contenido)
        salarios.comprobar_edicion(edicion)
    elif fuente == "nombres":
        edicion = nombres.edicion_del_catalogo(contenido)
        nombres.comprobar_edicion(edicion)
    elif fuente == "ia_nacional_gbr":
        edicion = ia_nacional_gbr.edicion_del_catalogo(contenido)
        ia_nacional_gbr.comprobar_edicion(edicion)
    elif fuente == "ia_nacional_bra":
        edicion = ia_nacional_bra.edicion_del_catalogo(contenido)
        ia_nacional_bra.comprobar_edicion(edicion)
    else:
        tic_llars.comprobar_edicion(tic_llars.edicion_del_catalogo(contenido))
        return
    registrada = procedencia.get("edicion")
    _exigir(
        type(registrada) is dict
        and registrada == edicion
        and all(type(registrada[clave]) is type(valor) for clave, valor in edicion.items())
    )


def _comprobar(raiz: Path, evidencia: dict) -> None:
    _exigir(type(evidencia) is dict and type(evidencia.get("version")) is int)
    _exigir(evidencia["version"] == VERSION_VINCULADA)
    fuente = evidencia["fuente"]
    nombre, catalogo, archivos = CONTRATOS[fuente]
    carpeta = carpeta_originales(raiz, nombre)
    procedencia = leer_procedencia(carpeta, MAX_PROCEDENCIA_BYTES)
    descubrimiento = por_nombre(procedencia["descubrimiento"])
    registros = por_nombre(procedencia["archivos"])
    _exigir(set(descubrimiento) == {catalogo["archivo"]})
    _exigir(set(registros) == {archivo["archivo"] for archivo in archivos})
    peticiones = evidencia["peticiones"]
    _exigir(type(peticiones) is list and all(type(peticion) is dict for peticion in peticiones))
    por_recurso = {peticion["recurso_sha256"]: peticion for peticion in peticiones}
    esperados = (catalogo, *archivos)
    _exigir(len(por_recurso) == len(peticiones) == len(esperados))
    _exigir(set(por_recurso) == {identidad_recurso(archivo["url"]) for archivo in esperados})
    contenido = original_vinculado(
        carpeta, catalogo, descubrimiento[catalogo["archivo"]], por_recurso[identidad_recurso(catalogo["url"])]
    )
    _edicion(fuente, contenido, procedencia)
    for archivo in archivos:
        url = archivo["url"]
        finales = {url}
        if url.startswith(API_TEMPUS + "/"):
            # Tempus puede servir el mismo recurso desde su caché, conservando host, tabla y filtros.
            finales.add(url.replace("/js/", "/jsCache/", 1))
        original_vinculado(
            carpeta, archivo, registros[archivo["archivo"]], por_recurso[identidad_recurso(url)], urls_finales=finales
        )


def comprobada(raiz: Path, evidencia: dict) -> bool:
    """Acredita consulta completa de la edición conocida solo si sigue siendo la anunciada.

    El llamador valida el recibo v2 del intento y exige preparación, validación y admisión del módulo.
    Una sucesora requiere revisar el contrato estadístico; aceptar bytes no autoriza otro método.
    Ni un catálogo aislado ni la reconstrucción local renuevan la fecha de comprobación remota.

    Returns:
        True con catálogo vigente y todos los cuerpos íntegros, sin alterar originales ni fechas.
    """
    try:
        _comprobar(raiz, evidencia)
    except (OSError, ValueError, TypeError, KeyError, RecursionError, FormatoInesperado):
        return False
    return True
