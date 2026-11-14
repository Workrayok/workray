"""Versión de mantenimiento: una rama y su mínimo final declarados en .python-version.

La versión completa del archivo sirve de pin del provisionador y de mínimo del producto dentro de esa misma
rama. Una rama distinta o una prepublicación necesitan su validación; no se aceptan por ser numéricamente mayores.
Este módulo solo consulta el contrato local cuando se llama y también admite ejecución directa con python -I.
"""

import re
import sys
from pathlib import Path

ARCHIVO_VERSION = Path(__file__).resolve().parents[2] / ".python-version"
MAX_VERSION_BYTES = 64
CAMPOS_VERSION_INFO = 5
FORMATO_VERSION = re.compile(r"[1-9][0-9]*\.(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)")


class ErrorVersionPython(ValueError):
    """El runtime o su contrato local no permiten acreditar la versión de mantenimiento."""


def version_minima() -> tuple[int, int, int]:
    """Lee el único pin de versión sin depender del cwd ni resolver instalaciones por red.

    Returns:
        Mayor, menor y parche mínimos de la rama admitida.

    Raises:
        ErrorVersionPython: Si falta el contrato o no declara una versión completa canónica.
    """
    try:
        with ARCHIVO_VERSION.open("rb") as archivo:
            contenido = archivo.read(MAX_VERSION_BYTES + 1)
        texto = contenido.decode("ascii").removesuffix("\n")
        if len(contenido) > MAX_VERSION_BYTES or FORMATO_VERSION.fullmatch(texto) is None:
            raise ErrorVersionPython("El contrato .python-version debe indicar una versión completa de Python.")
    except (OSError, UnicodeError) as error:
        raise ErrorVersionPython("No se ha podido verificar el contrato de versión de Python.") from error
    mayor, menor, parche = texto.split(".")
    return int(mayor), int(menor), int(parche)


def comprobar_python() -> str:
    """Exige la rama declarada, su parche mínimo y una versión final del intérprete en ejecución.

    Returns:
        Rama admitida, para cotejarla con el lock de dependencias.

    Raises:
        ErrorVersionPython: Si el contrato es inválido o el runtime no cumple todos sus requisitos.
    """
    minimo = version_minima()
    actual = sys.version_info
    if not (
        len(actual) == CAMPOS_VERSION_INFO
        and actual[3] == "final"
        and actual[:2] == minimo[:2]
        and actual[:3] >= minimo
    ):
        completa = ".".join(str(parte) for parte in minimo)
        rama = f"{minimo[0]}.{minimo[1]}"
        raise ErrorVersionPython(f"Se requiere Python {rama} desde {completa}, en versión final de esa misma rama.")
    return f"{minimo[0]}.{minimo[1]}"


if __name__ == "__main__":
    try:
        comprobar_python()
    except ErrorVersionPython as error:
        sys.exit(str(error))
