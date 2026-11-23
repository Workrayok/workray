"""Controles de la validación de Cataluña: códigos, totales y porcentajes del censo y del Observatori.

Los ejecuta `mercado/fuentes/cataluna/lector.py` al validar. Cada control anota su resultado con su motivo en
`Controles`; ninguno detiene la validación con una excepción.
"""

from typing import Any

from plataforma_datos.comun.nucleo import Controles
from plataforma_datos.comun.textos_y_cifras import numero_es
from plataforma_datos.mercado.fuentes.cataluna.piezas.constantes_cataluna import (
    CAMPOS_CENSO,
    MAX_EXCESO_SUMA_OCUPACIONES,
    MIN_OCUPACIONES_OBSERVATORI,
    MIN_VARIACION,
    TOLERANCIA_TOTALES_CENSO,
)
from plataforma_datos.ocupaciones.fuentes.clasificaciones.lector import CODIGO_NO_CONSTA as NO_CONSTA
from plataforma_datos.ocupaciones.fuentes.clasificaciones.lector import codigos_en_cno

# Los porcentajes de censo y contratación miden partes de un total: no pueden superar el 100 %.
PORCENTAJE_MAXIMO = 100


def codigos_que_constan(censo: dict[str, Any]) -> list[str]:
    """Los códigos del censo, sin el grupo «No consta» de las filas sin ocupación.

    Returns:
        Los códigos con ocupación, en el orden del censo.
    """
    return [codigo for codigo in censo if codigo != NO_CONSTA]


def porcentajes_validos(filas: list[dict[str, Any]], campos: tuple[str, ...]) -> bool:
    """Si todos los porcentajes con dato de esos campos están entre 0 y 100.

    Returns:
        True si ningún porcentaje con dato sale de 0 a 100.
    """
    return all(0 <= fila[campo] <= PORCENTAJE_MAXIMO for fila in filas for campo in campos if fila[campo] is not None)


def controles_censo(controles: Controles, censo3: dict[str, Any], censo2: dict[str, Any], cno: dict[str, Any]) -> None:
    """Códigos, totales y porcentajes del censo a 3 y 2 cifras."""
    controles.comprobar(
        codigos_en_cno(codigos_que_constan(censo3), cno, "3"),
        "todos los códigos del censo a 3 cifras existen en la CNO-11",
    )
    controles.comprobar(
        codigos_en_cno(codigos_que_constan(censo2), cno, "2"),
        "todos los códigos del censo a 2 cifras existen en la CNO-11",
    )
    total3 = sum(fila["ocupados"] for fila in censo3.values())
    total2 = sum(fila["ocupados"] for fila in censo2.values())
    controles.comprobar(
        abs(total3 - total2) <= TOLERANCIA_TOTALES_CENSO * total2,
        f"el total de ocupados cuadra entre 3 y 2 cifras ({numero_es(total3)} y {numero_es(total2)}; el INE ajusta "
        "±3 por confidencialidad)",
    )
    controles.comprobar(
        porcentajes_validos([*censo3.values(), *censo2.values()], CAMPOS_CENSO[1:]),
        "porcentajes del censo entre 0 y 100",
    )
    controles.comprobar(
        "59" in censo2 and not any(codigo.startswith("59") for codigo in censo3),
        "591–599 no se publican a 3 cifras y sí a 2 (se usa el grupo 59)",
    )


def controles_conjunto_censo(controles: Controles, censo2: dict[str, Any], contexto: dict[str, Any]) -> None:
    """El conjunto de Cataluña suma los grupos de 2 cifras y sus porcentajes caen dentro de los de los grupos."""
    conjunto = contexto["conjunto_censo"]
    grupos = [fila for codigo, fila in censo2.items() if codigo != NO_CONSTA]
    suma = sum(fila["ocupados"] for fila in grupos)
    # Cada grupo se guarda redondeado a la persona: la suma puede diferir medio punto por grupo.
    cuadra = abs(conjunto["ocupados"] - suma) <= len(grupos) / 2
    por_campo = {campo: [fila[campo] for fila in grupos if fila[campo] is not None] for campo in CAMPOS_CENSO[1:]}
    dentro = all(
        bool(valores) and conjunto[campo] is not None and min(valores) <= conjunto[campo] <= max(valores)
        for campo, valores in por_campo.items()
    )
    controles.comprobar(
        cuadra and dentro,
        f"el conjunto de Cataluña ({numero_es(conjunto['ocupados'])} ocupados) suma los {len(grupos)} grupos de 2 "
        "cifras sin «No consta», y su % de mujeres, menores de 30 y 55 o más cae entre el menor y el mayor de ellos",
    )


def controles_observatori(
    controles: Controles, contratacion: dict[str, Any], cno: dict[str, Any], contexto: dict[str, Any]
) -> None:
    """Periodo, códigos y coherencia interna de cada ocupación del Observatori."""
    filas = list(contratacion.values())
    controles.comprobar(
        len(contratacion) >= MIN_OCUPACIONES_OBSERVATORI and {fila["mes"] for fila in filas} == {contexto["mes"]},
        f"{len(contratacion)} ocupaciones con un único periodo ({contexto['mes']})",
    )
    controles.comprobar(
        codigos_en_cno(contratacion, cno, "4"), "todos los códigos del Observatori existen en la CNO-11 a 4 cifras"
    )
    controles.comprobar(
        all(
            fila["personas_contratadas"] <= fila["contratos"]
            for fila in filas
            if fila["personas_contratadas"] is not None and fila["contratos"] is not None
        ),
        "en cada ocupación, personas contratadas ≤ contratos",
    )
    controles.comprobar(
        porcentajes_validos(filas, ("pct_indefinidos", "pct_mujeres_contratos")),
        "porcentajes de la contratación entre 0 y 100",
    )


def _variacion_publicable(fila: dict[str, Any]) -> bool:
    """Si una variación publicada se apoya en suficientes personas contratadas en los dos años.

    Returns:
        True si los dos años llegan a MIN_VARIACION personas contratadas.
    """
    return fila["personas_contratadas"] >= MIN_VARIACION and fila["personas_contratadas_anterior"] >= MIN_VARIACION


def controles_totales_observatori(controles: Controles, contratacion: dict[str, Any], contexto: dict[str, Any]) -> None:
    """Suma de todas las ocupaciones frente al total de Cataluña, y variaciones con base suficiente."""
    suma = sum(fila["personas_contratadas"] or 0 for fila in contratacion.values())
    total = contexto["personas_contratadas_total"]
    controles.comprobar(
        total != 0 and 1 <= suma / total <= MAX_EXCESO_SUMA_OCUPACIONES,
        f"la suma por ocupaciones ({numero_es(suma)}) es algo mayor que el total de Cataluña ({numero_es(total)}): hay "
        "personas contratadas en más de una ocupación",
    )
    controles.comprobar(
        all(fila["variacion_pct"] is None or _variacion_publicable(fila) for fila in contratacion.values()),
        f"la variación solo se publica con al menos {MIN_VARIACION} personas contratadas en los dos años",
    )
