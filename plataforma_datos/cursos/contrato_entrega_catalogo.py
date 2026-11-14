"""Contrato público cerrado del catálogo; no contiene originales ni una regla de oferta."""

import math
import re

from plataforma_datos.comun.huella_json import sha256_json
from plataforma_datos.cursos import calendario_entrega, catalogo, contrato_fichas, vigencia
from plataforma_datos.cursos.hechos_entrega_catalogo import ALCANCES, CAMPOS_HECHOS, CAMPOS_SIN_PROYECCION, MOTIVOS
from plataforma_datos.cursos.referencias_entrega_catalogo import NATURALEZAS_DOCUMENTO, NATURALEZAS_FECHA
from plataforma_datos.cursos.tipos_json import ValorJson

VERSION = 4
MAX_FILAS = 100_000
MAX_TEXTO = 2_048
PRIMER_IMPRIMIBLE = 32
MAX_IDIOMAS = 50
CAMPOS_COLECCIONES = {
    "proveedores": ("id", "nombre"),
    "ofertas": (
        "unidad",
        "proveedor_id",
        "titulo_programa",
        "tipo_unidad",
        "url",
        "hechos",
        "referencias",
        "comprobado_el",
        "cierra_el",
        "incidencia_enlace_el",
        "corte_evaluacion_utc",
    ),
}
# Espacios que ninguna URL pública puede llevar: los que reconoce Python (`str.isspace`) más los que reconoce el
# lector web (`\s` de JavaScript). Solo la marca de orden de bytes es espacio en JavaScript y no en Python.
ESPACIO_SOLO_EN_JAVASCRIPT = "\ufeff"
# El lector web solo admite estos alcances en un campo sin proyección (como el esquema público).
ALCANCES_SIN_PROYECCION = ("unidad", "edicion")
DERECHOS = {"alcance": "indices_y_hechos_estructurados", "licencia_contenidos": None, "redistribuye_contenidos": False}


class ErrorEntregaCatalogo(ValueError):
    """Entrada, admisión o proyección incompatible; no se publica parcialmente."""


def exigir(condicion: object, motivo: str) -> None:
    """Rechaza un incumplimiento sin sustituir los hechos.

    Raises:
        ErrorEntregaCatalogo: Si la condición no se cumple.
    """
    if not condicion:
        raise ErrorEntregaCatalogo(motivo)


def _campos(valor: ValorJson, campos: tuple[str, ...], lugar: str) -> None:
    exigir(isinstance(valor, dict) and set(valor) == set(campos), lugar + ": campos no admitidos")


def _texto(valor: ValorJson) -> None:
    exigir(isinstance(valor, str) and 0 < len(valor) <= MAX_TEXTO, "Texto vacío o demasiado largo")
    exigir(not any(ord(c) < PRIMER_IMPRIMIBLE for c in valor), "Texto con caracteres de control")


def _url(valor: ValorJson, lugar: str) -> None:
    """Exige a toda URL pública lo mismo que el lector web: texto acotado, sin espacios y pública http(s)."""
    _texto(valor)
    exigir(ESPACIO_SOLO_EN_JAVASCRIPT not in valor, lugar + ": URL con espacios")
    catalogo.exigir_url_publica(valor, lugar)


def _fecha(valor: ValorJson) -> None:
    if valor is not None:
        vigencia.instante_utc(valor, "fecha conservada de evaluación")


def _hecho(campo: str, hecho: ValorJson) -> None:
    campos = ("valor", "motivo", "unidad", "moneda", "alcance")
    _campos(hecho, (*campos, "vigencia") if isinstance(hecho, dict) and "vigencia" in hecho else campos, "hecho")
    if "vigencia" in hecho:
        temporal = hecho["vigencia"]
        _campos(temporal, ("comprobado_el",), "vigencia de hecho")
        exigir(hecho["valor"] is not None, "Vigencia de hecho desconocido")
        vigencia.instante_utc(temporal["comprobado_el"], "vigencia de hecho")
    if campo in calendario_entrega.CAMPOS_CALENDARIO:
        exigir(hecho["alcance"] in ("unidad", "edicion"), "Ámbito de calendario no admitido")
    valor = hecho["valor"]
    exigir(hecho["motivo"] in MOTIVOS and hecho["alcance"] in ALCANCES, "Motivo o alcance desconocido")
    exigir((valor is not None) == (hecho["motivo"] == "conocido"), "Valor y desconocido incompatibles")
    exigir(hecho["unidad"] == ("h" if campo == "horas_publicadas" else None), "Unidad no admitida")
    _moneda(campo, hecho["moneda"])
    if valor is not None:
        if campo in calendario_entrega.CAMPOS_CALENDARIO:
            exigir(hecho["alcance"] == "edicion" and "vigencia" in hecho, "Calendario sin edición o plazo propio")
        _valor_hecho(campo, valor)


def _moneda(campo: str, moneda: ValorJson) -> None:
    monetario = campo in ("coste_formacion", "coste_certificado", "coste_practicas")
    exigir(
        moneda is None or monetario and isinstance(moneda, str) and re.fullmatch("[A-Z]{3}", moneda), "Moneda inválida"
    )


def _valor_hecho(campo: str, valor: ValorJson) -> None:
    vocabularios = {
        "modalidad": contrato_fichas.MODALIDADES,
        "sincronia": contrato_fichas.SINCRONIAS,
        "coste_formacion_tipo": contrato_fichas.COSTES,
    }
    if campo in calendario_entrega.CAMPOS_CALENDARIO:
        try:
            calendario_entrega.validar_valor(valor, campo)
        except calendario_entrega.ErrorCalendarioEntrega as error:
            raise ErrorEntregaCatalogo(str(error)) from error
    elif campo in vocabularios:
        exigir(isinstance(valor, str) and valor in vocabularios[campo], "Vocabulario no admitido")
    elif campo.startswith("idiomas_"):
        exigir(isinstance(valor, list) and 0 < len(valor) <= MAX_IDIOMAS, "Lista de idiomas inválida")
        for idioma in valor:
            _texto(idioma)
        exigir(valor == sorted(set(valor)), "Idiomas sin orden canónico o repetidos")
    elif campo in ("certificado_gratuito", "requiere_registro_previo"):
        exigir(type(valor) is bool, "Se exige declaración booleana")
    elif campo == "requisitos_publicados":
        exigir(False, "La prosa de requisitos no forma parte de esta entrega")
    else:
        exigir(type(valor) in (int, float) and math.isfinite(valor) and valor >= 0, "Cantidad no válida")


def _hechos(hechos: ValorJson) -> None:
    _campos(hechos, CAMPOS_HECHOS, "hechos")
    for campo in CAMPOS_HECHOS:
        _hecho(campo, hechos[campo])
        if campo in CAMPOS_SIN_PROYECCION:
            exigir(
                hechos[campo]["valor"] is None
                and hechos[campo]["motivo"] == "sin_soporte_de_campo"
                and hechos[campo]["alcance"] in ALCANCES_SIN_PROYECCION,
                "Campo sin proyección acreditada",
            )


def _referencias(referencias: ValorJson) -> None:
    exigir(isinstance(referencias, list) and len(referencias) <= MAX_FILAS, "Referencias inválidas")
    for referencia in referencias:
        _campos(
            referencia,
            ("url", "fecha_referencia", "sha256", "alcance", "naturaleza_fecha", "naturaleza_documento"),
            "referencia",
        )
        _url(referencia["url"], "referencia pública")
        _fecha(referencia["fecha_referencia"])
        exigir(referencia["fecha_referencia"] is not None, "Referencia sin fecha")
        catalogo.exigir_sha256(referencia["sha256"], "referencia")
        exigir(referencia["alcance"] == "entidad", "No se acredita un campo por proximidad")
        exigir(referencia["naturaleza_fecha"] in NATURALEZAS_FECHA, "Naturaleza temporal no admitida")
        exigir(referencia["naturaleza_documento"] in NATURALEZAS_DOCUMENTO, "Naturaleza documental no admitida")


def _oferta(fila: ValorJson, corte: str) -> tuple[str, str]:
    _campos(fila, CAMPOS_COLECCIONES["ofertas"], "oferta")
    unidad = fila["unidad"]
    _campos(unidad, ("tipo", "id", "programa_id"), "unidad evaluada")
    exigir(unidad["tipo"] in ("recurso", "edicion"), "Tipo de unidad no admitido")
    for campo in ("id", "programa_id"):
        _texto(unidad[campo])
    exigir(unidad["tipo"] != "recurso" or unidad["id"] == unidad["programa_id"], "Identidad de recurso incompatible")
    for campo in ("proveedor_id", "titulo_programa", "tipo_unidad"):
        _texto(fila[campo])
    _url(fila["url"], "URL propia de oferta")
    _hechos(fila["hechos"])
    exigir(
        unidad["tipo"] == "edicion"
        or all(fila["hechos"][c]["valor"] is None for c in calendario_entrega.CAMPOS_CALENDARIO),
        "Calendario sin edición propia",
    )
    _referencias(fila["referencias"])
    comprobado, evaluado, proyectado = (
        vigencia.instante_utc(f, "fecha de oferta acreditada")
        for f in (fila["comprobado_el"], fila["corte_evaluacion_utc"], corte)
    )
    exigir(comprobado <= evaluado <= proyectado, "Oferta posterior a su proyección o fechas incoherentes")
    if fila["incidencia_enlace_el"] is not None:
        incidencia = vigencia.instante_utc(fila["incidencia_enlace_el"], "incidencia de enlace")
        # La incidencia puede ser del catálogo y anterior a la última comprobación de la ficha: son canales
        # independientes. Solo se exige que no sea posterior a la evaluación que la registró.
        exigir(incidencia <= evaluado, "Incidencia de enlace posterior a su evaluación")
    if fila["cierra_el"] is not None:
        cierra = vigencia.instante_utc(fila["cierra_el"], "límite publicado de oferta")
        exigir(proyectado < cierra, "Oferta con su límite publicado alcanzado")
    fechas_referencias = {
        vigencia.instante_utc(r["fecha_referencia"], "referencia de hecho") for r in fila["referencias"]
    }
    for hecho in fila["hechos"].values():
        if "vigencia" not in hecho:
            continue
        inicio = vigencia.instante_utc(hecho["vigencia"]["comprobado_el"], "vigencia de hecho")
        exigir(inicio <= proyectado, "Hecho comprobado después de la proyección")
        exigir(inicio in fechas_referencias, "Hecho temporal sin referencia fechada")
    return unidad["tipo"], unidad["id"]


def validar_publico(dato: ValorJson) -> None:
    """Exige ofertas acreditadas, sin estados ocultos o diagnósticos de administración.

    No evalúa la fuente: comprueba estructura, relaciones e intervalo temporal de
    las decisiones ya admitidas. El consumidor retira la oferta cuando su reloj alcanza
    el límite publicado (`cierra_el`); los hechos no caducan con el reloj.
    """
    _campos(
        dato,
        ("schema_version", "revision", "derechos", "corte_proyeccion_utc", "proveedores", "ofertas", "cobertura"),
        "entrega pública",
    )
    exigir(type(dato["schema_version"]) is int and dato["schema_version"] == VERSION, "Versión desconocida")
    exigir(
        dato["derechos"] == DERECHOS and dato["derechos"]["redistribuye_contenidos"] is False,
        "Alcance de redistribución inválido",
    )
    vigencia.instante_utc(dato["corte_proyeccion_utc"], "corte de proyección")
    for nombre in CAMPOS_COLECCIONES:
        exigir(isinstance(dato[nombre], list) and len(dato[nombre]) <= MAX_FILAS, "Límite de filas: " + nombre)
    ids = []
    for fila in dato["proveedores"]:
        _campos(fila, CAMPOS_COLECCIONES["proveedores"], "proveedor")
        _texto(fila["id"])
        _texto(fila["nombre"])
        ids.append(fila["id"])
    exigir(ids == sorted(set(ids)), "Proveedores duplicados o sin orden canónico")
    claves = [_oferta(fila, dato["corte_proyeccion_utc"]) for fila in dato["ofertas"]]
    exigir(claves == sorted(set(claves)), "Ofertas duplicadas o sin orden canónico")
    exigir(set(ids) == {f["proveedor_id"] for f in dato["ofertas"]}, "Proveedor huérfano o sin oferta acreditada")
    _campos(dato["cobertura"], ("recurso", "edicion"), "cobertura pública")
    esperada = {t: sum(c[0] == t for c in claves) for t in ("recurso", "edicion")}
    exigir(
        all(type(n) is int for n in dato["cobertura"].values()) and dato["cobertura"] == esperada,
        "Cobertura pública incoherente",
    )
    exigir(dato["revision"] == sha256_json({k: v for k, v in dato.items() if k != "revision"}), "Revisión distinta")
