"""El paso del ciclo que aplica en sombra la regla de retirada a las lecturas que las fuentes emitieron en él.

Antes de que lea ninguna fuente se toma una foto de lo publicado: las lecturas guardadas de cada fuente y las unidades
publicadas, las del catálogo de cursos servido y las del paquete de datos. Cuando el ciclo ya publicó el paquete, cada
ámbito con una lectura que no estaba en la foto se decide con `decisiones_en_sombra`, y lo publicado de antes y de
después dice qué retiró producción. Un ámbito sin lectura nueva, que no publica unidades propias o de una fuente sin
versión admitida se salta, diciéndolo.

Es telemetría: nunca detiene ni cambia el ciclo. `en_sombra` es la frontera: cualquier error de la sombra, también uno
inesperado, se anota con su tipo y el ciclo empieza, termina y devuelve lo mismo que sin ella. Las notas quedan en las
ejecuciones del ciclo (`notas_de_la_sombra`) y se escriben también en la salida del ciclo; sus decisiones las cuenta
el parte de salud del informe (`salud_del_resumen`). Un ensayo no decide nada, porque no conserva lo que lee.
"""

from collections.abc import Callable, Iterable, Iterator
from contextlib import contextmanager
from dataclasses import dataclass
from pathlib import Path

from plataforma_datos.comun.nucleo import DATOS_RELATIVOS, ErrorFuente
from plataforma_datos.cursos.altas_en_sombra import ALTAS
from plataforma_datos.cursos.decisiones_en_sombra import Alta, decidir_lectura
from plataforma_datos.cursos.lecturas.almacen_lecturas import listar_lecturas
from plataforma_datos.cursos.paquete_servido import Publicado, publicado
from plataforma_datos.orquestacion import notas_de_la_sombra
from plataforma_datos.orquestacion.modulos import FUENTES_CATALOGO
from plataforma_datos.orquestacion.notas_de_la_sombra import Nota

# Los errores de los datos, del disco y de la lectura conservada de una fuente: se anotan y se sigue con las demás.
ERRORES_DE_LA_SOMBRA = (OSError, ValueError, ErrorFuente)


@dataclass(frozen=True, kw_only=True)
class Foto:
    """Lo publicado antes de la ronda: las lecturas ya guardadas por fuente y las unidades que se publican."""

    lecturas: dict[str, frozenset[str] | None]
    servidas: Publicado | None


def _anotar(notas: list[Nota], nota: Nota) -> None:
    notas.append(nota)
    detalle = ", ".join(f"{k}={v}" for k, v in vars(nota).items() if v is not None and k != "estado")
    print(f"Retirada en sombra: {nota.estado} ({detalle})")


def foto(raiz: Path, altas: Iterable[Alta] = ALTAS) -> Foto:
    """Toma la foto de lo publicado antes de la ronda; lo que no se puede leer queda sin foto y se dice después.

    Returns:
        Las lecturas guardadas por fuente y lo publicado (`None` lo que no se pudo leer).
    """
    lecturas: dict[str, frozenset[str] | None] = {}
    for fuente in dict.fromkeys(alta.fuente for alta in altas):
        try:
            lecturas[fuente] = frozenset(x["lectura_id"] for x in listar_lecturas(raiz, fuente))
        except ERRORES_DE_LA_SOMBRA:
            lecturas[fuente] = None
    try:
        servidas = publicado(raiz)
    except ERRORES_DE_LA_SOMBRA:
        servidas = None
    return Foto(lecturas=lecturas, servidas=servidas)


def _sin_version_admitida(raiz: Path, fuente: str) -> bool:
    """Una fuente del catálogo aún sin versión admitida: su carpeta validada solo puede guardar sus lecturas.

    Returns:
        Si es así; la generación no admitiría otros archivos en ella (`generacion_operativa._admitidos`).
    """
    validacion = raiz / DATOS_RELATIVOS / "validados" / fuente / "validacion.json"
    return fuente in FUENTES_CATALOGO and not validacion.exists()


def _decidir_ambito(raiz: Path, alta: Alta, antes: Foto, servidas: Publicado, notas: list[Nota]) -> None:
    guardadas = antes.lecturas.get(alta.fuente)
    if guardadas is None or antes.servidas is None:
        _anotar(notas, Nota(estado="saltada", ambito=alta.ambito, motivo="sin-foto"))
        return
    lecturas = listar_lecturas(raiz, alta.fuente)
    nuevas = [x for x in lecturas if x["ambito"] == alta.ambito and x["lectura_id"] not in guardadas]
    motivo = (
        "no-publica"
        if not alta.publica
        else "sin-lectura-nueva"
        if not nuevas
        else "sin-version-admitida"
        if _sin_version_admitida(raiz, alta.fuente)
        else None
    )
    if motivo is not None:
        _anotar(notas, Nota(estado="saltada", ambito=alta.ambito, motivo=motivo))
        return
    comparacion = decidir_lectura(raiz, alta, nuevas[-1], lecturas, (antes.servidas, servidas))
    _anotar(
        notas,
        Nota(
            estado="decidida",
            ambito=alta.ambito,
            produccion_retira=comparacion["produccion_retira"],
            solo_la_regla_retira=comparacion["la_regla_retira_y_produccion_mantiene"],
        ),
    )


def decidir_en_sombra(raiz: Path, antes: Foto, altas: Iterable[Alta] = ALTAS) -> list[Nota]:
    """Decide en sombra cada ámbito con lectura nueva desde la foto; un ámbito que falla no detiene a los demás.

    Returns:
        Lo que se anotó de cada ámbito: decidido, saltado o el problema que lo impidió.
    """
    notas: list[Nota] = []
    servidas = publicado(raiz)
    for alta in altas:
        try:
            _decidir_ambito(raiz, alta, antes, servidas, notas)
        except ERRORES_DE_LA_SOMBRA as error:
            _anotar(notas, Nota(estado="problema", ambito=alta.ambito, motivo="fallo", tipo=type(error).__name__))
    return notas


def _en_la_frontera[T](paso: Callable[[], T], notas: list[Nota]) -> T | None:
    """Ejecuta un paso de la sombra sin que nada de lo que falle salga de ella.

    Aquí, y solo aquí, se recoge cualquier error: la sombra es telemetría y no puede cambiar el ciclo. No se esconde:
    queda anotado con su tipo.

    Returns:
        Lo que devuelve el paso, o `None` si falló.
    """
    try:
        return paso()
    # La frontera de la telemetría: cualquier error se anota con su tipo y el ciclo sigue.
    except Exception as error:
        _anotar(notas, Nota(estado="problema", motivo="fallo", tipo=type(error).__name__))
        return None


def _guardar_notas(raiz: Path, notas: list[Nota]) -> None:
    _en_la_frontera(lambda: notas_de_la_sombra.guardar(raiz, notas), [])


@contextmanager
def en_sombra(raiz: Path, *, ensayo: bool) -> Iterator[None]:
    """Envuelve un ciclo: foto antes de que lea ninguna fuente y decisión en sombra cuando ya publicó el paquete.

    Solo decide si el ciclo termina: uno que se corta no deja lecturas que decidir con lo publicado a medias. Nada de
    lo que falle en la sombra sale de aquí.
    """
    if ensayo:
        yield
        return
    notas: list[Nota] = []
    antes = _en_la_frontera(lambda: foto(raiz), notas)
    _guardar_notas(raiz, [*notas, Nota(estado="en-curso")])
    yield
    if antes is not None:
        notas += _en_la_frontera(lambda: decidir_en_sombra(raiz, antes), notas) or []
    _guardar_notas(raiz, notas)
