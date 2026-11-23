"""Las notas que deja la retirada en sombra de un ciclo, para que el supervisor las pase a su diario.

El ciclo corre en el candidato y el diario lo escribe el supervisor después, como con los intentos de cada etapa
(`diario_mantenimiento.registrar_intentos`). Por eso la sombra deja sus notas en un archivo de las ejecuciones del
candidato y el supervisor las copia al diario. Cada nota es de forma cerrada: el ámbito, qué pasó, el motivo y, si
falló, el tipo del error; sin textos libres ni rutas. Este módulo no depende de la orquestación: lo importan los dos.
"""

import json
import re
from dataclasses import asdict, dataclass, fields
from pathlib import Path

from plataforma_datos.comun.entrada_salida import escribir_bytes_entero
from plataforma_datos.cursos.lecturas.contrato_lectura import AMBITO
from plataforma_datos.orquestacion.piezas_de_la_actualizacion import CARPETA_DE_INFORMES

ARCHIVO = f"{CARPETA_DE_INFORMES}/retirada-en-sombra.json"
FASE = "retirada-en-sombra"
ESTADOS = ("en-curso", "decidida", "saltada", "problema")
MOTIVOS = ("sin-lectura-nueva", "no-publica", "sin-version-admitida", "sin-foto", "fallo")
TIPO = re.compile(r"[A-Za-z][A-Za-z0-9_]{0,63}")
MAX_BYTES = 256 * 1024
MAX_NOTAS = 200


@dataclass(frozen=True, kw_only=True)
class Nota:
    """Lo que la sombra hizo con un ámbito (o con el ciclo entero, sin ámbito)."""

    estado: str
    ambito: str | None = None
    motivo: str | None = None
    tipo: str | None = None
    produccion_retira: int | None = None
    solo_la_regla_retira: int | None = None

    def __post_init__(self) -> None:
        """Rechaza una nota fuera de su forma cerrada.

        Raises:
            ValueError: Si un campo no es de la lista cerrada o no tiene su forma.
        """
        if (
            self.estado not in ESTADOS
            or (self.ambito is not None and AMBITO.fullmatch(self.ambito) is None)
            or (self.motivo is not None and self.motivo not in MOTIVOS)
            or (self.tipo is not None and TIPO.fullmatch(self.tipo) is None)
            or any(
                valor is not None and (type(valor) is not int or valor < 0)
                for valor in (self.produccion_retira, self.solo_la_regla_retira)
            )
        ):
            raise ValueError("nota de la retirada en sombra fuera de su forma")


def guardar(raiz: Path, notas: list[Nota]) -> None:
    """Escribe las notas del ciclo, sustituyendo las que hubiera."""
    destino = raiz / ARCHIVO
    destino.parent.mkdir(parents=True, exist_ok=True)
    contenido = [asdict(nota) for nota in notas[:MAX_NOTAS]]
    escribir_bytes_entero(destino, json.dumps(contenido, sort_keys=True, separators=(",", ":")).encode())


def leer(raiz: Path) -> list[Nota]:
    """Lee las notas del ciclo; si el ciclo no dejó ninguna, la lista está vacía.

    Returns:
        Las notas, validadas.

    Raises:
        ValueError: Si el archivo no es propio, es demasiado grande o una nota no tiene su forma.
    """
    ruta = raiz / ARCHIVO
    if not ruta.exists() and not ruta.is_symlink():
        return []
    if ruta.is_symlink() or not ruta.is_file() or ruta.stat().st_size > MAX_BYTES:
        raise ValueError("las notas de la retirada en sombra no son un archivo propio")
    datos = json.loads(ruta.read_bytes())
    campos = {campo.name for campo in fields(Nota)}
    if (
        not isinstance(datos, list)
        or len(datos) > MAX_NOTAS
        or not all(isinstance(d, dict) and set(d) == campos for d in datos)
    ):
        raise ValueError("las notas de la retirada en sombra no tienen su forma")
    return [Nota(**dato) for dato in datos]
