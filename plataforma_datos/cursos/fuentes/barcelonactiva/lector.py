"""Barcelona Activa: la ficha de cada ocupación en su Catàleg d'ocupacions y las formaciones de IA del Cibernàrium.

Dos piezas de un mismo organismo público (Ajuntament de Barcelona), las dos solo como enlace: su aviso legal autoriza
ver y descargar para uso personal y prohíbe reproducir. Por eso el conjunto no guarda ningún texto de sus fichas: de
cada ficha, el código y su identificador; de cada formación, el título (el nombre mínimo para el enlace), la fecha, la
modalidad y su identificador. La revisión incorporada añade únicamente hechos de edición (duración, idioma,
  modalidad/sincronía, fechas y estado observado), con referencia y SHA, nunca objetivos o temarios.

- Catàleg d'ocupacions: la página pública enlaza 1.734 fichas, cada una con el código ESCO que publica («1112.1 -
  Governador/a de banc central»). Una ocupación de Faro tiene enlace si su código es exactamente ese y ese código tiene
  una sola ficha: no se emparejan nombres. El informe enlaza la ficha en catalán, la única dirección comprobada.
- Cibernàrium: la consulta pública de formaciones de IA, en cuatro páginas JSON (53 actividades). El enlace de cada una
  es el que publica su propia página (`/ficha-actividad?activityId=`). El motor muestra las próximas y, detrás, las
  actividades en línea ya iniciadas mientras el día del informe sea anterior al de fin.

Además, `validar` escribe en `var/actualizacion/revisiones/barcelonactiva/` el contraste de nombres catalanes de Faro
(capturas ya admitidas) con las denominacions de Barcelona Activa: una lista para revisar, que no llega al informe.

Los originales de esta lectura se guardaron el 07/10/2026 y permanecen inmutables.
El canal operativo anidado cibernarium/ actualiza el catálogo completo mediante la API pública
y el mismo normalizador del robot; su admisión no sustituye esta salida ocupacional.
Solo la ausencia inicial de su índice omite las etapas del canal; un error se propaga. Python estándar.

Uso: python3 -m plataforma_datos.cursos.fuentes.barcelonactiva.lector {descargar,preparar,validar,todo}
"""

import hashlib
import html
import json
import math
import re
import sys
import unicodedata
from collections import Counter
from datetime import UTC, date, datetime, time
from pathlib import Path
from typing import Any

import plataforma_datos.comun.fuentes.catalan.lector as catalan
from plataforma_datos.comun.entrada_salida import (
    ahora_utc,
    carpetas,
    controles_de_huella,
    guardar_json,
    guardar_jsonl,
    leer_json,
    leer_jsonl,
    original,
)
from plataforma_datos.comun.fuentes.catalan.piezas.constantes_catalan import MAX_EJEMPLOS
from plataforma_datos.comun.nucleo import (
    ADMITIDO,
    ARCHIVO_DE_PROCEDENCIA,
    CON_ERRORES,
    DATOS,
    Controles,
    ErrorFuente,
    FormatoInesperado,
    exigir,
)
from plataforma_datos.cursos import operacion_fuente
from plataforma_datos.orquestacion.admision import cerrar_validacion
from plataforma_datos.orquestacion.ordenes import principal_fuente_con_descarga

FUENTE = "barcelonactiva"
ORIGINAL, PREPARADO, _ = carpetas(FUENTE)
PROCEDENCIA = ORIGINAL / ARCHIVO_DE_PROCEDENCIA
CONSULTA = "2026-10-07"
# La misma fecha, como la escribe el texto en castellano (DD/MM/AAAA).
CONSULTA_ES = f"{CONSULTA[8:]}/{CONSULTA[5:7]}/{CONSULTA[:4]}"
CATALOGO = f"barcelonactiva-cataleg-ocupacions-{CONSULTA}.html"
ARCHIVOS_CIBERNARIUM = tuple(
    f"cibernarium-ia-{CONSULTA}-{tramo}.json" for tramo in ("01-15", "16-30", "31-45", "46-60")
)
# Lo que escribe preparar y lee validar.
FICHAS = PREPARADO / "fichas.jsonl"
ACTIVIDADES = PREPARADO / "cibernarium.jsonl"
# El contraste de nombres, aparte del producto.
REVISION = DATOS / "revisiones" / FUENTE / "nombres-catalan.json"

URL_FICHA = "https://treball.barcelonactiva.cat/ca/cataleg-ocupacions?idFicha="
URL_ACTIVIDAD = "https://cibernarium.barcelonactiva.cat/ficha-actividad?activityId="
# Un enlace del árbol del catálogo:
# «<a href="?idFicha=<uuid>" class="tree-node-label"><strong>1112.1 - Nombre</strong></a>».
FICHA = re.compile(
    r'href="\?idFicha=([0-9a-f-]{36})" class="tree-node-label"><strong>(\d{4}(?:\.\d+)+) - (.*?)</strong>'
)
FICHAS_PUBLICADAS = 1734
ACTIVIDADES_PUBLICADAS = 53
MODALIDADES = {"ONLINE": "en-linea", "PRESENCIAL": "presencial"}
# Los finales femeninos abreviados de una denominació («Director/a», «Treballador/ora»): fuera, queda la forma base.
FEMENINO_ABREVIADO = re.compile(r"/\w{1,4}\b")
# Los meses con que el Cibernàrium escribe sus fechas, siempre en inglés (no depende de la configuración regional).
MESES_EN_INGLES = {
    mes: numero
    for numero, mes in enumerate(
        ("Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"), start=1
    )
}
# Fecha civil publicada: la zona se comprueba, pero no se convierte a UTC.
FECHA_CIBERNARIUM = re.compile(
    r"(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun) ([A-Z][a-z]{2}) ([0-9]{1,2}) "
    r"([0-9]{2}):([0-9]{2}):([0-9]{2}) (?:CET|CEST) ([0-9]{4})"
)
CITA = (
    "Barcelona Activa (Ajuntament de Barcelona): Catàleg d'ocupacions i formacions d'intel·ligència artificial del "
    f"Cibernàrium, consultats el {CONSULTA_ES}."
)


def fichas_del_catalogo(pagina: str) -> list[dict[str, str]]:
    """Cada ficha del árbol del catálogo, en su orden: código, identificador y denominació (solo para el contraste).

    Returns:
        Las fichas del catálogo, en su orden.
    """
    return [
        {"codigo": codigo, "id": ficha, "nombre": html.unescape(nombre).strip()}
        for ficha, codigo, nombre in FICHA.findall(pagina)
    ]


def fecha(valor: str) -> str:
    """«Thu Oct 08 10:00:00 CEST 2026» como «2026-10-08»: la zona horaria no cambia el día.

    Returns:
        La fecha en formato AAAA-MM-DD.

    Raises:
        FormatoInesperado: Si la fecha no tiene la forma publicada o no es válida.
    """
    exigir(isinstance(valor, str), "fecha inesperada del Cibernàrium: debe ser texto")
    partes = FECHA_CIBERNARIUM.fullmatch(valor)
    if partes is None:
        raise FormatoInesperado(f"fecha inesperada del Cibernàrium: {valor!r}")
    mes, dia, hora, minuto, segundo, anio = partes.groups()
    numero_mes = MESES_EN_INGLES.get(mes)
    exigir(numero_mes is not None, f"mes inesperado del Cibernàrium: {valor!r}")
    try:
        return datetime(int(anio), numero_mes or 1, int(dia), int(hora), int(minuto), int(segundo)).date().isoformat()
    except ValueError as error:
        raise FormatoInesperado(f"fecha inesperada del Cibernàrium: {valor!r}") from error


def actividad(fila: dict[str, Any]) -> dict[str, Any]:
    """Una formación del Cibernàrium con lo justo para enlazarla: título, fechas y modalidad.

    Returns:
        La formación con título, fechas y modalidad.
    """
    exigir(isinstance(fila, dict), "actividad del Cibernàrium: debe ser un objeto")
    for campo in ("activityId", "title", "beginDateTime", "endDateTime", "formationType"):
        exigir(campo in fila, f"actividad del Cibernàrium: falta {campo}")
    identificador = fila["activityId"]
    exigir(
        type(identificador) in (str, int) and re.fullmatch(r"[0-9]+", str(identificador)) is not None,
        f"activityId inesperado del Cibernàrium: {identificador!r}",
    )
    for campo in ("title", "beginDateTime", "endDateTime", "formationType"):
        exigir(isinstance(fila[campo], str), f"actividad del Cibernàrium: {campo} debe ser texto")
    exigir(fila["formationType"] in MODALIDADES, f"modalidad inesperada: {fila['formationType']!r}")
    return {
        "id": str(identificador),
        "titulo": " ".join(fila["title"].split()),
        "inicio": fecha(fila["beginDateTime"]),
        "fin": fecha(fila["endDateTime"]),
        "modalidad": MODALIDADES[fila["formationType"]],
    }


def normalizado(texto: str) -> str:
    """Minúsculas, apóstrofo recto y espacios simples: lo que no cuenta como diferencia de nombre.

    Returns:
        El texto normalizado.
    """
    compuesto = unicodedata.normalize("NFC", texto).replace("’", "'").lower()
    return " ".join(compuesto.split())


def coinciden(denominacio: str, nombre_faro: str) -> bool:
    """Si una denominació de Barcelona Activa y un nombre de Faro dicen lo mismo (el criterio está en `contraste`).

    Returns:
        Si ambos nombres coinciden una vez normalizados.
    """
    formas_barcelona_activa = {normalizado(denominacio), normalizado(FEMENINO_ABREVIADO.sub("", denominacio))}
    formas_faro = {normalizado(nombre_faro), *(normalizado(parte) for parte in nombre_faro.split("/"))}
    return bool(formas_barcelona_activa & formas_faro)


def nombres_de_faro() -> dict[str, str]:
    """El nombre catalán de cada ocupación ESCO de Faro, el mismo que lleva el paquete catalan.json.

    Lee las traducciones ya guardadas; si falta una, conserva el castellano de origen. No llama a IA.

    Returns:
        El nombre catalán de cada código ESCO.
    """
    nombres: dict[str, str] = {}
    traducciones = catalan.traducciones()
    for nombre, origen in catalan.origenes().items():
        if nombre.startswith("ocupaciones-"):
            nombres.update(origen["textos"])
            nombres.update(traducciones.get(nombre, {}).get("textos", {}))
    return nombres


def enlaces(fichas: list[dict[str, str]]) -> tuple[dict[str, str], list[str]]:
    """El identificador de la ficha de cada código con una sola ficha, y los códigos con varias (sin enlace).

    Returns:
        El identificador de ficha por código y los códigos con varias fichas.
    """
    veces = Counter(ficha["codigo"] for ficha in fichas)
    unicos = {ficha["codigo"]: ficha["id"] for ficha in fichas if veces[ficha["codigo"]] == 1}
    return dict(sorted(unicos.items())), sorted(codigo for codigo, cuantas in veces.items() if cuantas > 1)


def contraste(fichas: list[dict[str, str]], faro: dict[str, str]) -> dict[str, Any]:
    """Los nombres catalanes de Faro que no coinciden con la denominació de Barcelona Activa del mismo código.

    Returns:
        Los nombres que no coinciden, con los recuentos del contraste.
    """
    distintos = []
    comparados = 0
    for ficha in fichas:
        nombre_faro = faro.get(ficha["codigo"])
        if not nombre_faro:
            continue
        comparados += 1
        if not coinciden(ficha["nombre"], nombre_faro):
            distintos.append({"codigo": ficha["codigo"], "faro": nombre_faro, "barcelona_activa": ficha["nombre"]})
    return {
        "para": "Revisión de los nombres catalanes de Faro (traducidos con IA). No llega al informe ni cambia nada.",
        "criterio": "Coinciden si, en minúsculas y con espacios y apóstrofos normalizados, la denominació (o la misma "
        "sin los finales femeninos abreviados, «/a», «/ora»…) es igual al nombre de Faro o a una de sus formas "
        "separadas por «/».",
        "comparados": comparados,
        "coinciden": comparados - len(distintos),
        "distintos": distintos,
    }


def descargar(aceptar_cambio: bool = False) -> None:
    """Actualiza el canal API Cibernàrium, conservando los originales ocupacionales.

    Args:
        aceptar_cambio: Si se acepta un original que ya no coincide con su procedencia (`--aceptar-cambio`).
    """
    operacion_fuente.descargar(FUENTE, aceptar_cambio)


# Revisión factual versionada: solo metadatos; las capturas protegidas no son entradas de esta cadena.
REVISION_EDICIONES = Path(__file__).with_name("cibernarium-ediciones-revisadas.json")
CAMPOS_ORIGINALES = ("id", "titulo", "inicio", "fin", "modalidad")


def _campos(valor: object, campos: tuple[str, ...], pieza: str) -> None:
    exigir(
        isinstance(valor, dict) and set(valor) == set(campos), f"ediciones: campos no permitidos o ausentes en {pieza}"
    )


def _dia(valor: object) -> bool:
    if not isinstance(valor, str) or re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", valor) is None:
        return False
    try:
        return date.fromisoformat(valor).isoformat() == valor
    except ValueError:
        return False


def _hora_o_nulo(valor: object) -> bool:
    if valor is None:
        return True
    if not isinstance(valor, str) or re.fullmatch(r"[0-9]{2}:[0-9]{2}", valor) is None:
        return False
    try:
        time.fromisoformat(valor)
        return True
    except ValueError:
        return False


def horas_publicadas(literal: str) -> float:
    """Horas y minutos explícitos, sin deducirlos de las sesiones ni del título.

    Returns:
        La duración total en horas, incluidas las fracciones publicadas.
    """
    exigir(isinstance(literal, str), "ediciones: duración no textual")
    horas = re.findall(r"(?<![-\d.,])(\d+(?:[.,]\d+)?)\s*(?:hores?|horas?|h)(?![a-z])", literal, re.I)
    minutos = re.findall(r"(?<![-\d.,])(\d+(?:[.,]\d+)?)\s*(?:minuts?|minutos?|min)(?![a-z])", literal, re.I)
    exigir(len(horas) <= 1 and len(minutos) <= 1 and bool(horas or minutos), "ediciones: duración ambigua o sin unidad")
    total = (float(horas[0].replace(",", ".")) if horas else 0) + (
        float(minutos[0].replace(",", ".")) / 60 if minutos else 0
    )
    exigir(math.isfinite(total) and total > 0, "ediciones: duración no positiva o no finita")
    return total


def _evidencia_edicion(evidencia: dict[str, Any], actividad_id: str) -> None:
    _campos(
        evidencia,
        ("url", "observadoUTC", "origenFechaObservacion", "sha256Captura", "normalizacionFechas", "localizador"),
        "evidencia",
    )
    exigir(evidencia["url"] == URL_ACTIVIDAD + actividad_id, "ediciones: URL distinta de la actividad original")
    exigir(
        isinstance(evidencia["sha256Captura"], str)
        and re.fullmatch(r"[0-9a-f]{64}", evidencia["sha256Captura"]) is not None,
        "ediciones: SHA de captura inválida",
    )
    try:
        observado = datetime.fromisoformat(evidencia["observadoUTC"].replace("Z", "+00:00"))
        exigir(
            observado.tzinfo is not None and observado.utcoffset() == UTC.utcoffset(observado),
            "ediciones: observación sin UTC",
        )
    except (ValueError, TypeError, AttributeError) as error:
        raise FormatoInesperado("ediciones: observación UTC inválida") from error
    exigir(
        evidencia["origenFechaObservacion"] in ("consulta-http", "mtime-captura-previa"),
        "ediciones: origen de observación desconocido",
    )
    exigir(
        evidencia["normalizacionFechas"] in ("intervalo-publicado", "ano-del-registro-original"),
        "ediciones: normalización desconocida",
    )
    exigir(
        isinstance(evidencia["localizador"], str) and bool(evidencia["localizador"].strip()),
        "ediciones: falta localizador",
    )


def _temporalidad_edicion(edicion: dict[str, Any]) -> None:
    ventana = edicion["disponibilidad"]
    if ventana is not None:
        _campos(ventana, ("desde", "hasta"), "disponibilidad")
        exigir(
            _dia(ventana["desde"]) and _dia(ventana["hasta"]) and ventana["desde"] <= ventana["hasta"],
            "ediciones: ventana inválida",
        )
    exigir(isinstance(edicion["sesiones"], list), "ediciones: sesiones no es lista")
    vistas = set()
    for sesion in edicion["sesiones"]:
        _campos(sesion, ("fecha", "inicioLocal", "finLocal"), "sesión")
        exigir(
            _dia(sesion["fecha"]) and _hora_o_nulo(sesion["inicioLocal"]) and _hora_o_nulo(sesion["finLocal"]),
            "ediciones: fecha/hora de sesión inválida",
        )
        inicio, fin = sesion["inicioLocal"], sesion["finLocal"]
        exigir(
            (inicio is None and fin is None) or (inicio is not None and fin is not None and inicio < fin),
            "ediciones: horario de sesión incompleto o invertido",
        )
        clave = (sesion["fecha"], inicio, fin)
        exigir(clave not in vistas, "ediciones: sesión duplicada")
        vistas.add(clave)
    sincronia = edicion["sincronia"]
    if sincronia == "a-tu-ritmo":
        exigir(
            ventana is not None and not vistas and edicion["inscripcion"]["continuaDeclarada"] is True,
            "ediciones: autoformación sin ventana/continuidad acreditadas",
        )
    elif sincronia == "horario-fijo":
        exigir(ventana is None and bool(vistas), "ediciones: sesiones fijas sin fechas o mezcladas con disponibilidad")
    else:
        exigir(ventana is None and not vistas, "ediciones: fechas sin sincronía acreditada")


def _inscripcion_edicion(inscripcion: dict[str, Any]) -> None:
    _campos(inscripcion, ("continuaDeclarada", "apertura", "botonVisible"), "inscripción")
    exigir(
        inscripcion["continuaDeclarada"] is None or type(inscripcion["continuaDeclarada"]) is bool,
        "ediciones: continuidad no declarativa",
    )
    exigir(type(inscripcion["botonVisible"]) is bool, "ediciones: botón no booleano")
    apertura = inscripcion["apertura"]
    if apertura is not None:
        _campos(apertura, ("fecha", "horaLocal"), "apertura")
        exigir(_dia(apertura["fecha"]) and _hora_o_nulo(apertura["horaLocal"]), "ediciones: apertura inválida")


def _identidad_edicion(actividad_id: str, edicion: dict[str, Any]) -> str:
    identidad = {
        "actividad": actividad_id,
        "disponibilidad": edicion["disponibilidad"],
        "sesiones": edicion["sesiones"],
    }
    canonica = json.dumps(identidad, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode("utf-8")
    return "ba-edicion-v1:" + hashlib.sha256(canonica).hexdigest()


def _comprobar_vinculacion(original: dict[str, Any], edicion: dict[str, Any]) -> None:
    vinculacion = edicion["vinculacion"]
    exigir(
        vinculacion in ("id-edicion-publicado", "fechas-coincidentes", "pendiente"),
        "ediciones: vinculación desconocida",
    )
    if vinculacion == "id-edicion-publicado":
        exigir(edicion["idFuente"] is not None, "ediciones: vinculación por ID sin ID publicado")
    elif vinculacion == "fechas-coincidentes":
        ventana, sesiones = edicion["disponibilidad"], edicion["sesiones"]
        desde = ventana["desde"] if ventana else min((s["fecha"] for s in sesiones), default=None)
        hasta = ventana["hasta"] if ventana else max((s["fecha"] for s in sesiones), default=None)
        exigir(
            (desde, hasta) == (original["inicio"], original["fin"]),
            "ediciones: fechas no coinciden con la edición original",
        )
    else:
        exigir(
            all(
                edicion[k] is None
                for k in (
                    "idFuente",
                    "modalidad",
                    "sincronia",
                    "horas",
                    "duracionPublicada",
                    "idioma",
                    "disponibilidad",
                    "plazas",
                )
            )
            and not edicion["sesiones"]
            and edicion["inscripcion"] == {"continuaDeclarada": None, "apertura": None, "botonVisible": False},
            "ediciones: una vinculación pendiente no puede heredar hechos de otra edición",
        )
    exigir(
        edicion["identidadInterna"] == _identidad_edicion(original["id"], edicion),
        "ediciones: identidad interna no coincide con actividad y fechas",
    )


def _comprobar_edicion(original: dict[str, Any], edicion: dict[str, Any]) -> None:
    _campos(
        edicion,
        (
            "idFuente",
            "identidadInterna",
            "vinculacion",
            "modalidad",
            "sincronia",
            "horas",
            "duracionPublicada",
            "idioma",
            "disponibilidad",
            "sesiones",
            "inscripcion",
            "plazas",
            "evidencia",
        ),
        "edición",
    )
    identificador = edicion["idFuente"]
    exigir(
        identificador is None
        or (isinstance(identificador, str) and re.fullmatch(r"[0-9]+", identificador) is not None),
        "ediciones: ID de fuente inválido",
    )
    exigir(edicion["modalidad"] in (None, "en-linea", "presencial", "mixta"), "ediciones: modalidad inválida")
    exigir(edicion["sincronia"] in (None, "a-tu-ritmo", "horario-fijo"), "ediciones: sincronía inválida")
    exigir(
        edicion["idioma"] is None or (isinstance(edicion["idioma"], str) and bool(edicion["idioma"].strip())),
        "ediciones: idioma inválido",
    )
    exigir(edicion["plazas"] in (None, "sin-plazas", "disponibles-publicadas"), "ediciones: plazas inválidas")
    horas, literal = edicion["horas"], edicion["duracionPublicada"]
    exigir(
        (horas is None and literal is None)
        or (
            type(horas) in (int, float) and isinstance(literal, str) and math.isclose(horas, horas_publicadas(literal))
        ),
        "ediciones: horas distintas del literal publicado",
    )
    _inscripcion_edicion(edicion["inscripcion"])
    _temporalidad_edicion(edicion)
    _evidencia_edicion(edicion["evidencia"], original["id"])
    _comprobar_vinculacion(original, edicion)


def con_ediciones_revisadas(actividades: list[dict[str, Any]], ruta: Path | None = None) -> list[dict[str, Any]]:
    """Une metadatos incorporados al registro exacto, sin HTML ni dependencia de carpetas externas o de la red.

    Returns:
        Las actividades en su orden, con la revisión y su SHA cuando existe.
    """
    ruta = REVISION_EDICIONES if ruta is None else ruta
    revision = leer_json(ruta)
    _campos(revision, ("version", "fechaRevision", "entradas"), "revisión")
    exigir(
        type(revision["version"]) is int and revision["version"] == 1 and _dia(revision["fechaRevision"]),
        "ediciones: versión/fecha de revisión inválida",
    )
    exigir(isinstance(revision["entradas"], list), "ediciones: entradas no es lista")
    por_id = {a["id"]: a for a in actividades}
    exigir(len(por_id) == len(actividades), "ediciones: actividades originales duplicadas")
    revisadas = {}
    huella = hashlib.sha256(ruta.read_bytes()).hexdigest()
    for fila in revision["entradas"]:
        _campos(fila, ("original", "edicion"), "entrada de revisión")
        original = fila["original"]
        _campos(original, CAMPOS_ORIGINALES, "registro original")
        identificador = original["id"]
        exigir(
            isinstance(identificador, str) and identificador in por_id,
            "ediciones: actividad revisada ausente de los originales",
        )
        exigir(identificador not in revisadas, "ediciones: revisión duplicada")
        exigir(
            original == por_id[identificador],
            f"ediciones: revisión obsoleta para {identificador}; el registro original ha cambiado",
        )
        _comprobar_edicion(original, fila["edicion"])
        revisadas[identificador] = {
            **fila["edicion"],
            "evidencia": {**fila["edicion"]["evidencia"], "revisionSha256": huella},
        }
    return [{**a, **({"edicion": revisadas[a["id"]]} if a["id"] in revisadas else {})} for a in actividades]


def preparar() -> None:
    """Lee las fichas del catálogo y las formaciones de IA del Cibernàrium.

    Raises:
        FormatoInesperado: Si un contenedor o una actividad tiene una forma inesperada, indicando su archivo.
    """
    fichas = fichas_del_catalogo(original(FUENTE, CATALOGO).read_text(encoding="utf-8"))
    actividades = []
    for nombre in ARCHIVOS_CIBERNARIUM:
        contenido = leer_json(original(FUENTE, nombre))
        exigir(isinstance(contenido, dict), f"{nombre}: el JSON debe ser un objeto con activities")
        exigir(isinstance(contenido.get("activities"), list), f"{nombre}: activities debe ser una lista")
        for posicion, fila in enumerate(contenido["activities"], start=1):
            try:
                actividades.append(actividad(fila))
            except ErrorFuente as error:
                raise FormatoInesperado(f"{nombre}, actividad {posicion}: {error}") from error
    actividades = con_ediciones_revisadas(actividades)
    # Primero se interpreta todo: una fila defectuosa no deja un catálogo preparado junto a actividades antiguas.
    guardar_jsonl(FICHAS, fichas)
    guardar_jsonl(ACTIVIDADES, sorted(actividades, key=lambda formacion: (formacion["inicio"], formacion["id"])))
    print(f"{len(fichas)} fichas del catálogo · {len(actividades)} formaciones de IA del Cibernàrium")
    if (ORIGINAL / operacion_fuente.CANALES[FUENTE] / "procedencia.json").exists():
        operacion_fuente.preparar(FUENTE)


def _controles(
    controles: Controles, fichas: list[dict[str, Any]], actividades: list[dict[str, Any]], faro: dict[str, str]
) -> None:
    """Las fichas y las formaciones publicadas, cada código una ocupación de Faro y cada formación con su título."""
    ids = {ficha["id"] for ficha in fichas}
    fuera = sorted({ficha["codigo"] for ficha in fichas} - set(faro))
    controles.comprobar(
        len(fichas) == FICHAS_PUBLICADAS and len(ids) == len(fichas),
        f"{FICHAS_PUBLICADAS} fichas en el catálogo, cada una con su identificador ({len(fichas)}; {len(ids)} ids)",
    )
    controles.comprobar(
        not fuera, f"cada código publicado es una ocupación ESCO de Faro (fuera: {fuera[:MAX_EJEMPLOS]})"
    )
    controles.comprobar(
        len(actividades) == ACTIVIDADES_PUBLICADAS
        and len({formacion["id"] for formacion in actividades}) == len(actividades),
        f"{ACTIVIDADES_PUBLICADAS} formaciones de IA distintas en las cuatro páginas ({len(actividades)})",
    )
    controles.comprobar(
        all(formacion["inicio"] <= formacion["fin"] and formacion["titulo"] for formacion in actividades),
        "cada formación tiene título, y su inicio no es posterior a su final",
    )


def validar() -> None:
    """Comprueba las dos lecturas, guarda el conjunto que lee el motor y el contraste de nombres para revisar."""
    fichas, actividades = leer_jsonl(FICHAS), leer_jsonl(ACTIVIDADES)
    originales = [{k: a[k] for k in CAMPOS_ORIGINALES} for a in actividades]
    exigir(
        actividades == con_ediciones_revisadas(originales),
        "ediciones: preparados distintos de la revisión actual; vuelve a preparar",
    )
    faro = nombres_de_faro()
    controles = Controles()
    controles_de_huella(controles, ORIGINAL, leer_json(PROCEDENCIA))
    _controles(controles, fichas, actividades, faro)
    ocupaciones, ambiguos = enlaces(fichas)
    revision = contraste(fichas, faro)
    informe = {
        "estado": ADMITIDO if controles.admitido else CON_ERRORES,
        "comprobado_utc": ahora_utc(),
        "cobertura": {
            "fichas": len(fichas),
            "ocupaciones_de_faro": len(faro),
            "ocupaciones_con_enlace": len(ocupaciones),
            "codigos_con_varias_fichas": ambiguos,
            "formaciones_ia": len(actividades),
            "ediciones_revisadas": sum("edicion" in a for a in actividades),
            "ediciones_sin_vinculacion": sum(
                a.get("edicion", {}).get("vinculacion") == "pendiente" for a in actividades
            ),
            "nombres_comparados": revision["comparados"],
            "nombres_que_coinciden": revision["coinciden"],
        },
        "limites": (
            "Solo enlaces: Barcelona Activa no permite reproducir sus fichas. El enlace va por el código ESCO exacto; "
            "no dice nada del contenido de la ficha ni de si su formación es la del SOC. Las formaciones son una "
            f"copia del {CONSULTA_ES}: las plazas y los cambios de fecha se consultan en el Cibernàrium."
        ),
        "controles": controles.lista,
    }
    conjunto = {
        "cita": CITA,
        "consulta": CONSULTA,
        "url_ficha": URL_FICHA,
        "url_actividad": URL_ACTIVIDAD,
        "ocupaciones": ocupaciones,
        "cibernarium": actividades,
    }
    if controles.admitido:
        guardar_json(REVISION, revision)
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
