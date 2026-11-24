"""Forma cerrada del parte de salud de la base de datos que lleva el informe de cada actualización.

No depende de ningún otro módulo: así lo pueden importar a la vez quien compone el parte y quien lo comprueba, sin
ciclos.
"""

import re
from collections.abc import Callable

# Por qué el parte de salud no se pudo calcular.
MOTIVOS_NO_CALCULADO = ("sin-almacen", "almacen-ilegible")
# Única causa que una etapa de fuente puede llevar al parte; la anota el motor al terminar la etapa.
CAUSA_DE_ETAPA = re.compile(
    r"http-[45][0-9]{2}|etapa-rechazada|certificado-no-verificable|plazo-agotado|proceso-no-disponible|"
    r"evidencias-ediciones-incompletas|pagina-de-comprobacion|entrada-ausente"
)


# Forma cerrada del bloque `salud`: el parte de cómo está la base de datos tras la actualización. Solo lleva
# identificadores y recuentos: ningún título de curso ni dato personal.
NOMBRE = re.compile(r"[a-z][a-z0-9-]{0,47}")
FUENTE_DE_SALUD = re.compile(r"[a-z0-9]+(?:[_-][a-z0-9]+)*")
AMBITO_DE_SALUD = re.compile(r"[a-z0-9]+(?:[_:-][a-z0-9]+)*")
# El veredicto del día sale solo de lo observado en este ciclo; «sana-parcial» dice que las fuentes con lectura están
# sanas pero otras aún no registran o no se leyeron, y «no-calculado» que el parte no se pudo componer.
VEREDICTOS_DE_SALUD = ("sana", "sana-parcial", "anomala", "sin-lectura", "sin-observaciones", "no-calculado")
# «lee»: dejó lectura en este ciclo; «sin-lectura»: se leyó y no dejó lectura; «no-registra-todavia»: su adquisición
# aún no emite lecturas; «no-leida»: este ciclo no la descargó.
REGISTROS_DE_FUENTE = ("lee", "sin-lectura", "no-registra-todavia", "no-leida")
ESTADOS_DE_LECTURA = ("sana", "anomala", "incompleta", "reconstruida")
MOTIVOS_DE_LECTURA = (
    "forma_cambiada",
    "total_declarado_distinto",
    "valor_desconocido",
    "salidas_no_explicadas_en_bloque",
)
MOTIVOS_DE_CENSO_INCOMPLETO = ("sin_censo", "consulta_fallida", "limite_alcanzado")
EXPLICACIONES_DE_SALIDA = ("fin_publicado", "fuente_declara_baja")
GRUPOS_DE_RETIRADA = ("fuente", "censo_y_pagina", "censo_repetido")
ESTADOS_DEL_ERROR = ("medido", "sin-retiradas-comprobables", "sin-medida")
NATURALEZA_DEL_ERROR = "limite_inferior"
MAX_RECUENTO = 2**53 - 1


def _de(admitidos: tuple[str, ...], *, o_nulo: bool = False) -> Callable[[object], bool]:
    return lambda valor: (valor is None and o_nulo) or (isinstance(valor, str) and valor in admitidos)


def _patron(patron: re.Pattern[str], *, o_nulo: bool = False) -> Callable[[object], bool]:
    return lambda valor: (valor is None and o_nulo) or (isinstance(valor, str) and patron.fullmatch(valor) is not None)


def _entero(valor: object) -> bool:
    return type(valor) is int and 0 <= valor <= MAX_RECUENTO


def _entero_o_nulo(valor: object) -> bool:
    return valor is None or _entero(valor)


def _proporcion(valor: object) -> bool:
    return valor is None or (type(valor) is float and 0 <= valor <= 1)


def _causa_o_nula(valor: object) -> bool:
    return valor is None or (isinstance(valor, str) and CAUSA_DE_ETAPA.fullmatch(valor) is not None)


def _objeto(esquema: dict[str, Callable[[object], bool]]) -> Callable[[object], bool]:
    return lambda valor: (
        isinstance(valor, dict) and valor.keys() == esquema.keys() and all(p(valor[c]) for c, p in esquema.items())
    )


def _lista(prueba: Callable[[object], bool]) -> Callable[[object], bool]:
    return lambda valor: isinstance(valor, list) and all(prueba(elemento) for elemento in valor)


_LECTURA = _objeto(
    {
        "ambito": _patron(AMBITO_DE_SALUD),
        "estado": _de(ESTADOS_DE_LECTURA),
        "motivos": _lista(_de(MOTIVOS_DE_LECTURA)),
        "motivoIncompleta": _de(MOTIVOS_DE_CENSO_INCOMPLETO, o_nulo=True),
        "bruto": _entero,
        "vigente": _entero,
        "declarado": _entero_o_nulo,
        "entradas": _entero,
        "salidasExplicadas": _objeto(dict.fromkeys(EXPLICACIONES_DE_SALIDA, _entero)),
        "salidasSinExplicar": _entero,
        "valoresNuevos": _entero,
        "formaCambiada": lambda valor: type(valor) is bool,
    }
)
_DECISIONES = _objeto(
    {
        "registros": _entero,
        "retirar": _objeto(dict.fromkeys(GRUPOS_DE_RETIRADA, _entero)),
        "pendientes": _entero,
        "mantenidas": _entero,
    }
)
_ERROR = _objeto(
    {
        "estado": _de(ESTADOS_DEL_ERROR),
        "retiradas": _entero,
        "comprobables": _entero,
        "reaparecidas": _entero,
        "tasa": _proporcion,
        "cota95": _proporcion,
        "naturaleza": _de((NATURALEZA_DEL_ERROR,)),
    }
)
_FUENTE = _objeto(
    {
        "fuente": _patron(FUENTE_DE_SALUD),
        "registro": _de(REGISTROS_DE_FUENTE),
        "descarga": _objeto({"estado": _patron(NOMBRE, o_nulo=True), "causa": _causa_o_nula}),
        "estado": _de(ESTADOS_DE_LECTURA, o_nulo=True),
        "lecturas": _lista(_LECTURA),
        "decisiones": _DECISIONES,
        "error": _ERROR,
    }
)
_SALUD = _objeto(
    {
        "veredicto": _de(VEREDICTOS_DE_SALUD),
        "motivo": _de(MOTIVOS_NO_CALCULADO, o_nulo=True),
        "cuenta": _objeto(dict.fromkeys(("sanas", "anomalas", "sinLectura", "noRegistran", "noLeidas"), _entero)),
        "fuentes": _lista(_FUENTE),
    }
)


def es_salud_valida(salud: object) -> bool:
    """Indica si un bloque `salud` tiene exactamente la forma cerrada del parte.

    Returns:
        Verdadero si los campos son los del contrato y cada uno tiene su forma; falso en otro caso.
    """
    return _SALUD(salud)
