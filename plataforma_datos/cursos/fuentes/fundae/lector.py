"""FUNDAE: ediciones en teleformación de la oferta estatal de formación subvencionada para personas trabajadoras.

FUNDAE (Fundación Estatal para la Formación en el Empleo) publica en su buscador, sin registro, las ediciones de los
cursos gratuitos que financia el SEPE para toda España: quién los imparte, el plazo de preinscripción y a qué colectivos
se dirigen. El canal de ediciones conserva las respuestas del 21/10/2026 y sus huellas; su lectura no acredita una
consulta nueva ni una licencia de reutilización de la API. Faro guarda solo hechos de cada edición, con el enlace
oficial; nunca los contactos
(correos, teléfonos, direcciones y CIF) que trae la API, y un control para la validación si alguno se cuela.

Entra una edición por especialidad, las 24 que se comprobaron a mano (EDICIONES): el código de su especialidad del
catálogo del SEPE, su nombre, horas y nivel digital, la entidad formadora, el plazo de preinscripción, los colectivos
que admite y el sector de la entidad («INTERSECTORIAL» o el de su convenio). Que el plazo esté abierto no garantiza
plaza. El canal separado catalogos/ consulta los índices públicos Digitalízate y subvencionada:
conserva presencia y recibos, sin actualizar estas ediciones ni acreditar disponibilidad individual.

Uso: python3 -m plataforma_datos.cursos.fuentes.fundae.lector {descargar,preparar,validar,todo}
"""

import json
import re
import sys
from typing import Any

from plataforma_datos.comun.entrada_salida import (
    ahora_utc,
    carpetas,
    controles_de_huella,
    guardar_jsonl,
    leer_json,
    leer_jsonl,
    original,
)
from plataforma_datos.comun.nucleo import (
    ADMITIDO,
    ARCHIVO_DE_PROCEDENCIA,
    CON_ERRORES,
    Controles,
    ErrorFuente,
    FormatoInesperado,
    exigir,
)
from plataforma_datos.cursos import operacion_fuente
from plataforma_datos.orquestacion.admision import cerrar_validacion
from plataforma_datos.orquestacion.ordenes import principal_fuente_con_descarga

FUENTE = "fundae"
ORIGINAL, PREPARADO, _ = carpetas(FUENTE)
PROCEDENCIA = ORIGINAL / ARCHIVO_DE_PROCEDENCIA
CONSULTA = "2026-10-21"
# La misma fecha, como la escribe el texto en castellano (DD/MM/AAAA).
CONSULTA_ES = f"{CONSULTA[8:]}/{CONSULTA[5:7]}/{CONSULTA[:4]}"
# Lo que escribe preparar y lee validar.
LEIDAS = PREPARADO / "ediciones.jsonl"

BUSCADOR = "https://experienciafundae.es/formacion-subvencionada"
CONDICIONES = "https://www.fundae.es/trabajadores"
PROGRAMAS = "https://www.fundae.es/docs/"
TELEFORMACION = 2
# La edición de cada especialidad que se comprobó a mano el 21/10/2026, con sus colectivos y el sector de su entidad.
EDICIONES = {
    "ADGD0090": 1502,
    "ADGG020PO": 1518,
    "ADGG021PO": 3525,
    "ADGG042PO": 1461,
    "ADGG052PO": 2083,
    "ADGG055PO": 3572,
    "ADGG057PO": 1474,
    "ADGG10": 217,
    "ADGG21": 532,
    "ADGN29": 703,
    "COMM18": 1550,
    "IFCD0099": 539,
    "IFCD0174": 3890,
    "IFCT0019": 4029,
    "IFCT0024": 709,
    "IFCT0049": 3177,
    "IFCT0138": 115,
    "IFCT0141": 1521,
    "IFCT102": 1331,
    "IFCT103": 313,
    "IFCT121": 299,
    "IFCT153": 711,
    "IFCT161PO": 543,
    "ITIFC0008": 712,
}
# Los colectivos de FUNDAE, con el texto con que los publica: si cambia el texto, la validación se para.
COLECTIVOS = {
    1: ("asalariados", "Soy trabajador asalariado"),
    2: ("autonomos", "Soy autónomo"),
    3: ("economia-social", "Trabajo/soy socio en una cooperativa. Sociedad laboral, ONG, etc"),
    4: ("administracion-publica", "Trabajo en la administración pública"),
    5: ("desempleados", "Desempleado"),
    6: ("erte", "Situación de ERTE / ERE"),
}
FECHA_API = re.compile(r"([0-9]{4}-[0-9]{2}-[0-9]{2})T00:00:00")
# Lo que nunca sale de la fuente: una arroba o un número de teléfono de España en el conjunto paran la validación.
CONTACTO = re.compile(r"@|\b[6789][0-9]{8}\b")
CITA = (
    "FUNDAE (Fundación Estatal para la Formación en el Empleo): ediciones en teleformación de la oferta de formación "
    f"subvencionada para personas trabajadoras, consultadas el {CONSULTA_ES}."
)


def fecha_api(valor: object) -> str:
    """«2026-10-31T00:00:00» como «2026-10-31».

    Returns:
        La fecha en formato AAAA-MM-DD.

    Raises:
        FormatoInesperado: Si la fecha no tiene la forma publicada.
    """
    partes = FECHA_API.fullmatch(valor) if isinstance(valor, str) else None
    if partes is None:
        raise FormatoInesperado(f"fecha inesperada de FUNDAE: {valor!r}")
    return partes.group(1)


def colectivos(lista: object) -> list[str]:
    """Los colectivos de una edición, con el nombre de Faro, en el orden de FUNDAE.

    Returns:
        Los nombres de los colectivos.

    Raises:
        FormatoInesperado: Si un colectivo no es uno de los conocidos o cambia su texto.
    """
    exigir(isinstance(lista, list) and lista, "colectivos de FUNDAE: debe ser una lista no vacía")
    nombres = []
    for fila in lista:
        exigir(isinstance(fila, dict), "colectivo de FUNDAE: debe ser un objeto")
        conocido = COLECTIVOS.get(fila.get("idColectivo"))
        if conocido is None or fila.get("descripcionColectivos") != conocido[1]:
            raise FormatoInesperado(f"colectivo inesperado de FUNDAE: {fila!r}")
        nombres.append(conocido[0])
    return nombres


def difusion(contenedor: object, edicion: int) -> dict[str, Any]:
    """La difusión `edicion` de una respuesta de FUNDAE (lista `centrosRFO`).

    Returns:
        La fila de esa difusión.

    Raises:
        FormatoInesperado: Si la respuesta no tiene la forma publicada o no trae esa difusión.
    """
    exigir(isinstance(contenedor, dict), "respuesta de FUNDAE: debe ser un objeto")
    filas = contenedor.get("centrosRFO")
    exigir(isinstance(filas, list), "respuesta de FUNDAE: centrosRFO debe ser una lista")
    for fila in filas:
        if isinstance(fila, dict) and fila.get("idDifusionAccionFormativa") == edicion:
            return fila
    raise FormatoInesperado(f"la respuesta de FUNDAE no trae la difusión {edicion}")


def curso(contenedor: object, codigo: str) -> dict[str, Any]:
    """La ficha del curso de una respuesta de FUNDAE, comprobando que es de `codigo` y en teleformación.

    Returns:
        La ficha del curso.

    Raises:
        FormatoInesperado: Si falta, es de otra especialidad o de otra modalidad.
    """
    ficha = contenedor.get("curso") if isinstance(contenedor, dict) else None
    exigir(isinstance(ficha, dict), f"{codigo}: la respuesta de FUNDAE no trae la ficha del curso")
    exigir(ficha.get("codigoTitulacion") == codigo, f"{codigo}: la ficha es de {ficha.get('codigoTitulacion')!r}")
    exigir(ficha.get("idModalidad") == TELEFORMACION, f"{codigo}: la ficha no es de teleformación")
    for campo in ("denominacion", "descripcionEstructurasSectoriales", "descripcionNivelDigitalizacion"):
        exigir(isinstance(ficha.get(campo), str), f"{codigo}: {campo} debe ser texto")
    exigir(isinstance(ficha.get("duracion"), int) and ficha["duracion"] > 0, f"{codigo}: duracion inesperada")
    return ficha


def programa(ficha: dict[str, Any], codigo: str) -> str:
    """El programa oficial en PDF de la especialidad, en fundae.es.

    Returns:
        Su dirección.

    Raises:
        FormatoInesperado: Si la ficha no lo trae o no está en fundae.es.
    """
    enlaces = ficha.get("url")
    exigir(isinstance(enlaces, list) and enlaces and isinstance(enlaces[0], dict), f"{codigo}: sin programa oficial")
    direccion = enlaces[0].get("item2")
    exigir(
        isinstance(direccion, str) and direccion.startswith(PROGRAMAS), f"{codigo}: programa inesperado {direccion!r}"
    )
    return direccion


def edicion(codigo: str, identificador: int, difusiones: object, centro: object, lista: object) -> dict[str, Any]:
    """Los hechos de una edición, de sus tres respuestas: difusiones de la especialidad, de su entidad y colectivos.

    El sector es el de la ficha de su entidad (cambia de una entidad a otra); el resto, de la difusión.

    Returns:
        La edición con su especialidad, nombre, horas, nivel, entidad, plazo, colectivos, sector y programa.
    """
    fila = difusion(difusiones, identificador)
    exigir(difusion(centro, identificador) is not None, f"{codigo}: la ficha de la entidad no trae la edición")
    ficha = curso(centro, codigo)
    exigir(isinstance(fila.get("entidadFormadora"), str), f"{codigo}: entidadFormadora debe ser texto")
    return {
        "id": str(identificador),
        "especialidad": codigo,
        "nombre": " ".join(ficha["denominacion"].split()),
        "horas": ficha["duracion"],
        "nivel_digital": ficha["descripcionNivelDigitalizacion"] or None,
        "entidad": " ".join(fila["entidadFormadora"].split()),
        "preinscripcion": {
            "inicio": fecha_api(fila.get("fechaPreinscripcionInicio")),
            "fin": fecha_api(fila.get("fechaPreinscripcionFin")),
        },
        "colectivos": colectivos(lista),
        "sector": " ".join(ficha["descripcionEstructurasSectoriales"].split()),
        "programa": programa(ficha, codigo),
    }


def descargar(aceptar_cambio: bool = False) -> None:
    """Actualiza índices públicos, sin sustituir las respuestas de las ediciones conservadas.

    Args:
        aceptar_cambio: Si se acepta un original que ya no coincide con su procedencia (`--aceptar-cambio`).
    """
    operacion_fuente.descargar(FUENTE, aceptar_cambio)


def preparar() -> None:
    """Lee las tres respuestas de cada edición comprobada y guarda sus hechos.

    Raises:
        FormatoInesperado: Si una respuesta tiene una forma inesperada, indicando su especialidad.
    """
    ediciones = []
    for codigo, identificador in EDICIONES.items():
        try:
            ediciones.append(
                edicion(
                    codigo,
                    identificador,
                    leer_json(original(FUENTE, f"fundae-difusiones-{codigo}-{CONSULTA}.json")),
                    leer_json(original(FUENTE, f"fundae-centro-{identificador}-{CONSULTA}.json")),
                    leer_json(original(FUENTE, f"fundae-colectivos-{identificador}-{CONSULTA}.json")),
                )
            )
        except ErrorFuente as error:
            raise FormatoInesperado(f"{codigo}, edición {identificador}: {error}") from error
    guardar_jsonl(LEIDAS, ediciones)
    print(f"{len(ediciones)} ediciones de FUNDAE")
    if (ORIGINAL / operacion_fuente.CANALES[FUENTE] / "procedencia.json").exists():
        operacion_fuente.preparar(FUENTE)


def _controles(controles: Controles, ediciones: list[dict[str, Any]]) -> None:
    """Las ediciones comprobadas, cada una con plazo, colectivos y programa, y ninguna con un contacto."""
    controles.comprobar(
        sorted(e["especialidad"] for e in ediciones) == sorted(EDICIONES)
        and len({e["id"] for e in ediciones}) == len(ediciones),
        f"una edición por especialidad comprobada, cada una con su identificador "
        f"({len(ediciones)} de {len(EDICIONES)})",
    )
    controles.comprobar(
        all(e["preinscripcion"]["inicio"] <= e["preinscripcion"]["fin"] for e in ediciones),
        "el plazo de preinscripción de cada edición no empieza después de acabar",
    )
    controles.comprobar(
        all(e["colectivos"] and len(set(e["colectivos"])) == len(e["colectivos"]) for e in ediciones),
        "cada edición dice a qué colectivos se dirige, sin repetirlos",
    )
    controles.comprobar(
        all(e["horas"] > 0 and e["nombre"] and e["entidad"] and e["sector"] for e in ediciones),
        "cada edición tiene nombre, horas, entidad formadora y sector",
    )
    con_contacto = [e["id"] for e in ediciones if CONTACTO.search(json.dumps(e, ensure_ascii=False))]
    controles.comprobar(not con_contacto, f"ninguna edición guarda un correo o un teléfono ({con_contacto})")


def validar() -> None:
    """Comprueba las ediciones y guarda el conjunto que lee el motor."""
    ediciones = leer_jsonl(LEIDAS)
    controles = Controles()
    controles_de_huella(controles, ORIGINAL, leer_json(PROCEDENCIA))
    _controles(controles, ediciones)
    admiten = {colectivo: sum(colectivo in e["colectivos"] for e in ediciones) for colectivo, _ in COLECTIVOS.values()}
    informe = {
        "estado": ADMITIDO if controles.admitido else CON_ERRORES,
        "comprobado_utc": ahora_utc(),
        "cobertura": {
            "ediciones": len(ediciones),
            "admiten": admiten,
            "asalariados_y_autonomos": sum({"asalariados", "autonomos"} <= set(e["colectivos"]) for e in ediciones),
            "intersectoriales": sum(e["sector"] == "INTERSECTORIAL" for e in ediciones),
        },
        "limites": (
            f"Copia del {CONSULTA_ES}, sin actualización: FUNDAE no publica licencia de reutilización de su API. Un "
            "plazo abierto no garantiza plaza, y la fecha de inicio de las clases no se publica. Un curso sectorial es "
            "para quien trabaja en una empresa de ese sector."
        ),
        "controles": controles.lista,
    }
    conjunto = {
        "cita": CITA,
        "consulta": CONSULTA,
        "buscador": BUSCADOR,
        "condiciones": CONDICIONES,
        "ediciones": ediciones,
    }
    cerrar_validacion(FUENTE, informe, controles, lambda: conjunto)
    if (ORIGINAL / operacion_fuente.CANALES[FUENTE] / "procedencia.json").exists():
        operacion_fuente.validar(FUENTE)


def main(argv: list[str] | None = None) -> int:
    """Interfaz de línea de órdenes: descargar, preparar, validar o todo.

    Returns:
        El código de salida del proceso: 0 si todo va bien.
    """
    # La orquestación pasa `--aceptar-cambio` a las fuentes de política renovable, como a las demás de cursos.
    return principal_fuente_con_descarga(__doc__, descargar, {"preparar": preparar, "validar": validar}, argv)


if __name__ == "__main__":
    sys.exit(main())
