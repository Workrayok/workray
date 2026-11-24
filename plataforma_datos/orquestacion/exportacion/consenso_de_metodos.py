"""Recalcula el consenso de métodos de exposición a la IA que lee metodos.py, solo con los métodos que se publican.

El cálculo de partida (`consenso-isco4.json` de Faro) trae, por ocupación ISCO-08 de 4 cifras, el percentil y el tercio
de cada método. Cada percentil se calcula dentro del fichero de su autor, sin mirar los demás métodos: retirar uno no
cambia los de los otros. Antes de retirar nada se comprueba que el cálculo se reproduce (cada tercio sale de su
percentil, y «coinciden» y «con_dato», de los tercios); después se quitan los métodos que no se publican, con las
correspondencias que solo ellos usan, y se vuelve a contar. Se escriben el cálculo y su procedencia, con la huella del
cálculo de partida.

Uso: python -m plataforma_datos.orquestacion.exportacion.consenso_de_metodos CALCULO_DE_PARTIDA [--destino CARPETA]
"""

import argparse
import re
import sys
from collections.abc import Sequence
from datetime import date
from pathlib import Path
from typing import Any, NamedTuple

from plataforma_datos.comun.entrada_salida import carpetas, guardar_json, leer_json, sha256
from plataforma_datos.comun.nucleo import ARCHIVO_DE_PROCEDENCIA, FormatoInesperado, exigir
from plataforma_datos.orquestacion.exportacion.metodos import METODOS_PUBLICADOS, TERCIOS
from plataforma_datos.orquestacion.ordenes import con_motivo

ARCHIVO = "consenso-isco4.json"
# El método de referencia: los demás se comparan con su tercio y no se cuenta a sí mismo.
REFERENCIA = "oit"
# Los cortes de los tercios sobre el percentil: alto desde TERCIO_ALTO y bajo hasta TERCIO_BAJO.
TERCIO_ALTO = 66.67
TERCIO_BAJO = 33.33


class Retirada(NamedTuple):
    """Un método del cálculo de partida que no se publica: por qué, y las correspondencias que solo usa él."""

    motivo: str
    correspondencias: tuple[str, ...]


# Cada método de partida que no está en METODOS_PUBLICADOS necesita aquí su motivo: uno nuevo sin motivo detiene el
# recálculo en vez de desaparecer en silencio.
RETIRADOS = {
    "cambra_odee": Retirada(
        "su puntuación es la media de las notas de la OIT del grupo CNO, así que no es independiente de la OIT, y "
        "transcribe un estudio de la Cambra de Comerç de Barcelona que no se redistribuye",
        ("cno11_isco08",),
    ),
}
_CAMPOS = frozenset({"titulo_en", "tercio_oit", "percentiles", "tercios", "coinciden", "con_dato", "codigos_origen"})
# Recuentos alternativos del cálculo de partida («coinciden_sin_…»): no se arrastran, porque se cuenta de nuevo.
_RECUENTO_ALTERNATIVO = re.compile(r"(?:coinciden|con_dato)_sin_[a-z0-9_]+")


def tercio(percentil: float) -> str:
    """El tercio de un percentil: alto desde TERCIO_ALTO, bajo hasta TERCIO_BAJO y medio entre ambos.

    Returns:
        «alto», «medio» o «bajo».
    """
    return "alto" if percentil >= TERCIO_ALTO else "bajo" if percentil <= TERCIO_BAJO else "medio"


def recuento(tercios: dict[str, str]) -> tuple[int, int]:
    """Cuántos métodos, sin la referencia, sitúan la ocupación en el tercio de la referencia, y cuántos tienen dato.

    Returns:
        «coinciden» y «con_dato».
    """
    otros = [valor for metodo, valor in tercios.items() if metodo != REFERENCIA]
    return sum(valor == tercios[REFERENCIA] for valor in otros), len(otros)


def _comprobar_fila(isco: str, fila: dict[str, Any]) -> None:
    """Exige que la fila de partida se reproduzca con este método antes de recalcularla.

    Raises:
        FormatoInesperado: Si trae campos desconocidos o si su tercio o su recuento no salen de sus percentiles.
    """
    desconocidos = sorted(set(fila) - _CAMPOS - {c for c in fila if _RECUENTO_ALTERNATIVO.fullmatch(c)})
    exigir(not desconocidos, f"consenso: campos desconocidos en {isco}: {', '.join(desconocidos)}")
    exigir(fila.keys() >= _CAMPOS, f"consenso: faltan campos en {isco}")
    percentiles, tercios = fila["percentiles"], fila["tercios"]
    exigir(percentiles.keys() == tercios.keys() and REFERENCIA in tercios, f"consenso: métodos dispares en {isco}")
    exigir(
        all(tercio(percentiles[metodo]) == valor for metodo, valor in tercios.items()),
        f"consenso: un tercio de {isco} no sale de su percentil",
    )
    exigir(fila["tercio_oit"] == tercios[REFERENCIA] and fila["tercio_oit"] in TERCIOS, f"consenso: tercio de {isco}")
    exigir(
        recuento(tercios) == (fila["coinciden"], fila["con_dato"]),
        f"consenso: el recuento de {isco} no se reproduce con sus tercios",
    )
    exigir(fila["codigos_origen"].keys() == tercios.keys() - {REFERENCIA}, f"consenso: códigos de origen de {isco}")


def recalcular(calculo: dict[str, Any]) -> dict[str, Any]:
    """Recalcula el consenso con los métodos publicados, comprobando antes que el de partida se reproduce.

    Args:
        calculo: El cálculo de partida.

    Returns:
        El cálculo con los métodos de METODOS_PUBLICADOS y sus recuentos.

    Raises:
        FormatoInesperado: Si el de partida no se reproduce, o si trae un método sin publicar ni motivo de retirada.
    """
    metodos: dict[str, Any] = calculo["metodos"]
    retirados = sorted(set(metodos) - METODOS_PUBLICADOS)
    sin_motivo = [metodo for metodo in retirados if metodo not in RETIRADOS]
    exigir(not sin_motivo, f"consenso: métodos sin publicar ni motivo de retirada: {', '.join(sin_motivo)}")
    exigir(REFERENCIA in metodos, "consenso: falta el método de referencia")
    ocupaciones: dict[str, Any] = calculo["ocupaciones"]
    exigir(isinstance(ocupaciones, dict) and len(ocupaciones) > 0, "consenso: el cálculo no trae ocupaciones")
    quedan: dict[str, Any] = {}
    for isco, fila in sorted(ocupaciones.items()):
        _comprobar_fila(isco, fila)
        tercios = {metodo: valor for metodo, valor in fila["tercios"].items() if metodo in METODOS_PUBLICADOS}
        coinciden, con_dato = recuento(tercios)
        quedan[isco] = {
            "titulo_en": fila["titulo_en"],
            "tercio_oit": fila["tercio_oit"],
            "percentiles": {m: v for m, v in fila["percentiles"].items() if m in METODOS_PUBLICADOS},
            "tercios": tercios,
            "coinciden": coinciden,
            "con_dato": con_dato,
            "codigos_origen": {m: v for m, v in fila["codigos_origen"].items() if m in METODOS_PUBLICADOS},
        }
    fuera = {correspondencia for metodo in retirados for correspondencia in RETIRADOS[metodo].correspondencias}
    correspondencia = {clave: valor for clave, valor in calculo["correspondencia"].items() if clave not in fuera}
    if "vias_por_metodo" in correspondencia:
        vias = correspondencia["vias_por_metodo"]
        correspondencia["vias_por_metodo"] = {m: v for m, v in vias.items() if m in METODOS_PUBLICADOS}
    return {
        "fecha": calculo["fecha"],
        "metodos": {metodo: ficha for metodo, ficha in metodos.items() if metodo in METODOS_PUBLICADOS},
        "correspondencia": correspondencia,
        "calculo": calculo["calculo"],
        "ocupaciones": quedan,
    }


def procedencia(calculo: dict[str, Any], partida: Path, destino: Path, hoy: date) -> dict[str, Any]:
    """La procedencia del cálculo recalculado: sus métodos, sus licencias, cómo se obtuvo y las dos huellas.

    Args:
        calculo: El cálculo de partida.
        partida: El archivo del cálculo de partida.
        destino: El cálculo recalculado, ya escrito.
        hoy: La fecha del recálculo.

    Returns:
        El contenido de procedencia.json.
    """
    publicados = {metodo: ficha for metodo, ficha in calculo["metodos"].items() if metodo in METODOS_PUBLICADOS}
    retirados = sorted(set(calculo["metodos"]) - METODOS_PUBLICADOS)
    motivos = "; ".join(f"{metodo}: {RETIRADOS[metodo].motivo}" for metodo in retirados) or "ninguno"
    return {
        "fuente": (
            f"Consenso de {len(publicados)} métodos publicados de exposición a la IA por ocupación ISCO-08, "
            "recalculado para Workray"
        ),
        "cita": "Elaboración propia a partir de "
        + "; ".join(f"{ficha['autor']}, {ficha['anio']}" for ficha in publicados.values())
        + ", con las correspondencias descritas en «correspondencia».",
        "licencia": f"Cada método conserva su licencia («metodos» de {ARCHIVO}): "
        + "; ".join(f"{metodo}, {ficha['licencia']}" for metodo, ficha in publicados.items())
        + ".",
        "nota": (
            f"Recalculado el {hoy.isoformat()} con python -m plataforma_datos.orquestacion.exportacion."
            f"consenso_de_metodos desde el cálculo de Faro del {calculo['fecha']}, que se reproduce entero antes de "
            "recalcular. Los percentiles y los tercios de cada método no cambian; «coinciden» y «con_dato» se "
            f"cuentan de nuevo sin los métodos retirados ({motivos})."
        ),
        "partida": {"archivo": partida.name, "bytes": partida.stat().st_size, "sha256": sha256(partida)},
        "archivos": [
            {
                "archivo": ARCHIVO,
                "nivel": "calculado",
                "titulo": (
                    "Consenso de métodos de exposición a la IA por ocupación ISCO-08 de 4 cifras "
                    f"({len(calculo['ocupaciones'])} ocupaciones con nota de la OIT)"
                ),
                "bytes": destino.stat().st_size,
                "sha256": sha256(destino),
                "calculado": hoy.isoformat(),
            }
        ],
    }


def escribir(partida: Path, carpeta: Path, hoy: date) -> Path:
    """Recalcula el consenso de `partida` y escribe en `carpeta` el cálculo y su procedencia.

    Returns:
        La ruta del cálculo escrito.

    Raises:
        FormatoInesperado: Si el cálculo de partida no se reproduce o si el destino es el propio cálculo de partida.
    """
    calculo = leer_json(partida)
    exigir(isinstance(calculo, dict), "consenso: el cálculo de partida no es un objeto", FormatoInesperado)
    destino = carpeta / ARCHIVO
    exigir(destino.resolve() != partida.resolve(), "consenso: el destino no puede ser el cálculo de partida")
    guardar_json(destino, recalcular(calculo))
    guardar_json(carpeta / ARCHIVO_DE_PROCEDENCIA, procedencia(calculo, partida, destino, hoy))
    return destino


def principal(argumentos: Sequence[str] | None = None) -> int:
    """Orden: recalcula el consenso desde el cálculo de partida y lo escribe en los originales de `metodos`.

    Returns:
        El código de salida.
    """
    analizador = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    analizador.add_argument("partida", type=Path, help="el consenso-isco4.json de partida, que no se modifica")
    analizador.add_argument(
        "--destino", type=Path, default=carpetas("metodos").original, help="carpeta donde se escriben los dos archivos"
    )
    opciones = analizador.parse_args(argumentos)

    def orden() -> None:
        destino = escribir(opciones.partida.resolve(), opciones.destino, date.today())
        print(f"{destino}: {sha256(destino)}")

    return con_motivo(orden)


if __name__ == "__main__":
    sys.exit(principal())
