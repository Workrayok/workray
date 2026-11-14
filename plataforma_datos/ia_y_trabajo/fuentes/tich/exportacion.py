"""Compone el uso declarado de IA con los motivos de no uso del Idescat, conservando ambas procedencias."""

from plataforma_datos.comun.entrada_salida import ruta_del_conjunto
from plataforma_datos.comun.nucleo import exigir
from plataforma_datos.ia_y_trabajo.fuentes.tic_llars.lector import FUENTE as TIC_LLARS
from plataforma_datos.ia_y_trabajo.fuentes.tic_llars.lector import motivos_no_uso
from plataforma_datos.orquestacion.admision import leer_validado
from plataforma_datos.orquestacion.exportacion.comun import Paquete
from plataforma_datos.orquestacion.exportacion.validados import paquete_validado


def paquete_tich() -> Paquete:
    """Añade los motivos por clase de ocupación a la TIC-H, sin reinterpretar sus bases ni cifras.

    Returns:
        El conjunto TIC-H con «motivos_no_uso» y sus dos archivos de origen, en orden de composición.

    Raises:
        ValidacionFallida: Si alguna de las dos fuentes no está admitida.
        FormatoInesperado: Si los motivos carecen de los datos necesarios para el contrato.
    """
    paquete = paquete_validado("tich")
    motivos = motivos_no_uso(leer_validado(TIC_LLARS))
    exigir(
        paquete.datos.get("anio") == motivos["anio"],
        f"TIC-H e Idescat: el año del uso ({paquete.datos.get('anio')!r}) y de sus motivos "
        f"({motivos['anio']!r}) debe coincidir",
    )
    datos = {**paquete.datos, "motivos_no_uso": motivos}
    return Paquete(datos, [*paquete.origenes, ruta_del_conjunto(TIC_LLARS)])
