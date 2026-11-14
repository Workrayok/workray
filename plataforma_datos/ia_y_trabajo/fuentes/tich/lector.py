"""Uso declarado de la IA generativa en el trabajo por grupo de ocupación: microdatos de la TIC-H 2025 del INE.

La Encuesta sobre Equipamiento y Uso de TIC en los Hogares (TIC-H) 2025 preguntó por primera vez si la persona había
usado alguna herramienta de IA generativa en los tres meses anteriores y para qué. El INE publica el uso por trabajo
solo en tres grupos (ocupaciones manuales, no manuales y TIC, tabla 76444); sus microdatos públicos traen la
ocupación a 2 cifras de la ISCO-08 (`OCUPACION`), con la que aquí se calcula para cada grupo:

- el porcentaje ponderado (factor `FACTOR_P`) de personas ocupadas que usaron IA generativa por motivos de trabajo;
- su intervalo del 95 %: el de Korn–Graubard (proporcion_de_encuesta), Clopper–Pearson con el tamaño efectivo de
  Kish, n_ef = (Σw)² / Σw², ajustado por los grados de libertad del diseño (secciones menos estratos). Recoge la pérdida
  de precisión de los pesos, no la de los conglomerados: el contraste con los errores que publica el INE la mide.

Solo se da un grupo con 100 personas encuestadas o más (`MIN_MUESTRA`) y que pase la regla de publicación de
proporciones del NCHS (proporcion_de_encuesta.regla_nchs); si no, su gran grupo, si pasa. Cataluña
se da aparte en lo que su muestra permite (manuales, no manuales y grandes grupos de 100 o más). Cada grupo lleva su
clase, manual o no manual (`clase_por_isco2`): con ella el informe da, de quienes no la usan, cuántos no saben cómo,
con la cifra de Cataluña del Idescat (`tic_llars`), que exportar_paquete añade al paquete.

El paso desde la CNO-11 sale de la correspondencia oficial del INE que Faro ya tiene (clasificaciones), pero la TIC-H
no llega a la ISCO-08 por ese camino: el entrevistador anota la ocupación directamente a 2 cifras con la lista del
anexo II de la metodología (pregunta 73a). Donde los dos caminos llevan a las mismas personas a grupos distintos, el
paso no usa el grupo de 2 cifras: los grandes grupos 1 y 4 se dan enteros, y el 25 y el 35 forman un bloque
(`GRANDES_GRUPOS_ENTEROS`, `BLOQUES`).

Controles con alarma: los microdatos reproducen las cifras publicadas de la tabla 76444 (población de cada grupo y
7,7 %, 33,7 % y 73,0 % de uso por trabajo); y la regla de los bloques se comprueba
sola con la EPA en la ISCO-08 a 2 cifras (Eurostat `lfsa_egai2d`): con otro año de la TIC-H, un grupo que la entrevista
reparta de otra forma que la correspondencia detiene la validación. Python estándar.

Uso: python3 -m plataforma_datos.ia_y_trabajo.fuentes.tich.lector {descargar,preparar,validar,todo} [--aceptar-cambio]
"""

import csv
import io
import json
import math
import sys
import time
import zipfile
from collections.abc import Callable, Container, Iterable
from typing import Any

from plataforma_datos.comun.entrada_salida import (
    ahora_utc,
    comprobar_originales,
    controles_de_huella,
    guardar_json,
    leer_json,
    original,
)
from plataforma_datos.comun.estadisticas import LICENCIA_INE, LICENCIA_TEXTO_INE
from plataforma_datos.comun.lugares import CODIGO_INE_DE_CATALUNA as CATALUNA
from plataforma_datos.comun.nucleo import ArchivoDescargable, Controles, FormatoInesperado, exigir, leer_del_zip
from plataforma_datos.comun.red import (
    PAUSA_ENTRE_PETICIONES_S,
    descargar_originales,
    descubrir_edicion,
)
from plataforma_datos.comun.textos_y_cifras import numero_con_coma
from plataforma_datos.ia_y_trabajo.fuentes.tich.constantes import (
    ANIO,
    ARCHIVOS,
    BLOQUES,
    CATALOGO,
    CITA,
    CODIFICACION_MICRODATOS,
    COLUMNAS_TABLA_INE,
    CONDICIONES_MICRODATOS,
    DATOS_CUESTIONARIO,
    DISENO_CUESTIONARIO,
    EDAD_CONTRASTE,
    EPA_DATASET,
    EPA_POR_OCUPACION,
    ESTIMACIONES,
    ESTRATO,
    FICHERO_CUESTIONARIO,
    FILA_CONTRASTE,
    FUENTE,
    FUERZAS_ARMADAS,
    GRANDES_GRUPOS_ENTEROS,
    GRUPOS_PUBLICADOS,
    MARGEN_POBLACION,
    MARGEN_PORCENTAJE,
    MAX_MIEMBRO_BYTES,
    MICRODATOS,
    MIN_MUESTRA,
    NO_SABE,
    NOMBRE_FUENTE,
    ORIGINAL,
    POBLACION_PUBLICADA,
    PROCEDENCIA,
    PUBLICADAS,
    RAZON_MAXIMA_DE_CUOTA,
    RESULTADOS,
    SECCIONES_EN_MUESTRA,
    SI,
    SI_CONTRASTE,
    TABLA_ERRORES,
    TABLA_USO,
    TOTAL_DEL_GRUPO,
    TOTAL_NACIONAL,
    USO_POR_TRABAJO,
    VARIABLE_CONTRASTE,
    VARIABLE_USO,
    VARIABLES,
)
from plataforma_datos.ia_y_trabajo.fuentes.tich.ediciones import edicion_del_catalogo
from plataforma_datos.ia_y_trabajo.fuentes.tich.proporcion_de_encuesta import intervalo_korn_graubard, regla_nchs
from plataforma_datos.orquestacion.admision import cerrar_validacion, leer_validado
from plataforma_datos.orquestacion.ordenes import principal_fuente_con_descarga

# ---------------------------------------------------------------------------------------------------------------------
# Lectura
# ---------------------------------------------------------------------------------------------------------------------


def _cuestionario() -> tuple[list[dict[str, str]], dict[str, Any]]:
    """Filas del fichero del cuestionario (solo las variables que se usan) y su diseño de registro.

    Returns:
        Las filas y el diseño de registro.
    """
    with zipfile.ZipFile(original(FUENTE, MICRODATOS)) as externo:
        interno = zipfile.ZipFile(io.BytesIO(leer_del_zip(externo, FICHERO_CUESTIONARIO, MAX_MIEMBRO_BYTES)))
    with interno:
        diseno = json.loads(leer_del_zip(interno, DISENO_CUESTIONARIO, MAX_MIEMBRO_BYTES))
        texto = leer_del_zip(interno, DATOS_CUESTIONARIO, MAX_MIEMBRO_BYTES).decode(CODIFICACION_MICRODATOS)
    lector = csv.DictReader(io.StringIO(texto), delimiter="\t")
    exigir(set(VARIABLES) <= set(lector.fieldnames or ()), f"{DATOS_CUESTIONARIO}: faltan variables de {VARIABLES}")
    return [{variable: fila[variable] for variable in VARIABLES} for fila in lector], diseno


def _tabla_publicada(nombre: str) -> list[list[str]]:
    """Filas de un CSV del INE (UTF-8 con BOM, separado por punto y coma), sin la cabecera.

    Returns:
        Las filas, sin la cabecera.
    """
    texto = original(FUENTE, nombre).read_text(encoding="utf-8-sig")
    filas = list(csv.reader(io.StringIO(texto), delimiter=";"))[1:]
    for numero, fila in enumerate(filas, start=2):
        exigir(len(fila) >= COLUMNAS_TABLA_INE, f"{nombre}: fila {numero} sin las cuatro columnas esperadas")
    return filas


def _epa_por_isco2() -> dict[str, float]:
    """Personas ocupadas de la EPA (miles) por grupo ISCO-08 de 2 cifras, del JSON-stat de Eurostat lfsa_egai2d.

    Returns:
        {grupo ISCO-08 de 2 cifras: miles de personas ocupadas}.
    """
    datos = json.loads(original(FUENTE, EPA_POR_OCUPACION).read_text(encoding="utf-8"))
    exigir(datos.get("extension", {}).get("id") == EPA_DATASET, f"{EPA_POR_OCUPACION}: no es la tabla {EPA_DATASET}")
    posiciones = datos["dimension"]["isco08"]["category"]["index"]
    valores = datos["value"]
    exigir(isinstance(valores, (dict, list)), f"{EPA_POR_OCUPACION}: value no es un objeto ni una lista JSON-stat")
    if isinstance(valores, list):
        valores = {str(posicion): valor for posicion, valor in enumerate(valores)}
    valores = {
        codigo[2:]: valores.get(str(posicion))
        for codigo, posicion in posiciones.items()
        if codigo.startswith("OC") and len(codigo) == len("OC") + 2
    }
    return {grupo: valor for grupo, valor in sorted(valores.items()) if valor is not None}


# ---------------------------------------------------------------------------------------------------------------------
# Estimación
# ---------------------------------------------------------------------------------------------------------------------


def proporcion_ponderada(filas: list[dict[str, str]], variable: str, si: Iterable[str] = (SI,)) -> tuple[float, float]:
    """Proporción ponderada (`FACTOR_P`) de filas con `variable` en `si` y su tamaño efectivo de Kish, (Σw)² / Σw².

    Returns:
        (proporción ponderada, tamaño efectivo de Kish).

    Raises:
        FormatoInesperado: Si no hay personas o un peso no es numérico, finito y positivo.
    """
    exigir(bool(filas), "TIC-H: no hay personas para estimar la proporción")
    try:
        pesos = [float(fila["FACTOR_P"]) for fila in filas]
    except ValueError as error:
        raise FormatoInesperado("TIC-H: FACTOR_P no es numérico") from error
    exigir(all(math.isfinite(peso) and peso > 0 for peso in pesos), "TIC-H: FACTOR_P debe ser finito y positivo")
    respuestas_afirmativas = tuple(si)
    suma = sum(pesos)
    proporcion = (
        sum(peso for peso, fila in zip(pesos, filas, strict=True) if fila[variable] in respuestas_afirmativas) / suma
    )
    return proporcion, suma * suma / sum(peso * peso for peso in pesos)


def estimar(filas: list[dict[str, str]], variable: str, grados: float) -> dict[str, Any]:
    """% ponderado de `variable` = sí, con su intervalo de Korn–Graubard, su muestra, su n de Kish y la regla NCHS.

    Returns:
        El porcentaje, su intervalo, su muestra, su n de Kish y la regla del NCHS.
    """
    proporcion, efectivo = proporcion_ponderada(filas, variable)
    intervalo = intervalo_korn_graubard(proporcion, len(filas), efectivo, grados)
    return {
        "pct": round(100 * proporcion, 1),
        "ic95": [round(100 * intervalo[0], 1), round(100 * intervalo[1], 1)],
        "muestra": len(filas),
        "muestra_efectiva": round(efectivo),
        "poblacion": round(sum(float(fila["FACTOR_P"]) for fila in filas)),
        "regla_nchs": regla_nchs(proporcion, len(filas), efectivo, intervalo, grados),
    }


def grados_del_diseno(filas: Iterable[dict[str, str]], secciones: int) -> int:
    """Grados de libertad del diseño: secciones censales en muestra menos estratos con muestra en el fichero.

    Returns:
        Los grados de libertad.
    """
    return secciones - len({(fila["CCAA"], fila[ESTRATO]) for fila in filas})


def _por(filas: Iterable[dict[str, str]], clave: Callable[[dict[str, str]], str]) -> dict[str, list[dict[str, str]]]:
    """Filas agrupadas por el valor que da `clave` (una función de la fila); sin valor, la fila no entra.

    Returns:
        {valor: filas}.
    """
    grupos: dict[str, list[dict[str, str]]] = {}
    for fila in filas:
        valor = clave(fila)
        if valor:
            grupos.setdefault(valor, []).append(fila)
    return dict(sorted(grupos.items()))


def _isco2(fila: dict[str, str]) -> str:
    """Grupo ISCO-08 de 2 cifras de una persona ocupada («NS/NR» no es un grupo).

    Returns:
        El grupo de 2 cifras.
    """
    return "" if fila["OCUPACION"] == NO_SABE else fila["OCUPACION"]


def _isco1(fila: dict[str, str]) -> str:
    """Gran grupo ISCO-08 (la primera cifra).

    Returns:
        El gran grupo.
    """
    return _isco2(fila)[:1]


def _bloque(fila: dict[str, str]) -> str:
    """Bloque de grupos ISCO-08 de 2 cifras al que pertenece una persona ocupada, si su grupo está en uno.

    Returns:
        El nombre del bloque, o un texto vacío si su grupo no está en ninguno.
    """
    return BLOQUES.get(_isco2(fila), "")


def poblacion_por_isco2(filas: Iterable[dict[str, str]]) -> dict[str, int]:
    """Personas ocupadas que representa cada grupo ISCO-08 de 2 cifras (suma de pesos), con muestra o sin ella.

    Returns:
        {grupo: personas ocupadas}.
    """
    return {
        grupo: round(sum(float(fila["FACTOR_P"]) for fila in del_grupo))
        for grupo, del_grupo in _por(filas, _isco2).items()
    }


def _grupos_publicados(filas: list[dict[str, str]]) -> dict[str, list[dict[str, str]]]:
    """Las personas de los tres grupos que publica el INE: manuales, no manuales y TIC.

    Returns:
        {grupo publicado: sus personas}.
    """
    return {
        grupo: [fila for fila in filas if fila[variable] == valor]
        for grupo, (variable, valor, _) in GRUPOS_PUBLICADOS.items()
    }


def _estimaciones(grupos: dict[str, list[dict[str, str]]], grados: float) -> dict[str, dict[str, Any]]:
    """Uso por trabajo de cada grupo, con su muestra; sin cifra si no llega a MIN_MUESTRA (se dice la muestra).

    Returns:
        {grupo: estimación o solo muestra}.
    """
    resultado = {}
    for codigo, filas in grupos.items():
        resultado[codigo] = (
            estimar(filas, VARIABLE_USO, grados) if len(filas) >= MIN_MUESTRA else {"muestra": len(filas)}
        )
    return resultado


def clases_por_isco2(filas: Iterable[dict[str, str]]) -> dict[str, list[str]]:
    """Cómo clasifica el INE cada grupo ISCO-08 de 2 cifras: manual o no manual (`OCUPACION1` de sus personas).

    La necesita el motivo «no sabe cómo» del informe (del Idescat, tic_llars), que se publica solo para esas dos clases.
    Un grupo con las dos no tendría una.

    Returns:
        {grupo: clases que da el INE a sus personas}.
    """
    nombres = {GRUPOS_PUBLICADOS[clase][1]: clase for clase in ("manual", "no_manual")}
    clases: dict[str, set[str]] = {}
    for fila in filas:
        if _isco2(fila):
            clases.setdefault(_isco2(fila), set()).add(nombres[fila["OCUPACION1"]])
    return {grupo: sorted(clase) for grupo, clase in sorted(clases.items())}


def _calcular(filas: list[dict[str, str]]) -> dict[str, Any]:
    """Todas las estimaciones: España por grupo de 2 y 1 cifras y por grupo publicado; Cataluña, lo que da.

    Returns:
        Las estimaciones por ámbito y grupo.
    """
    ocupadas = [fila for fila in filas if fila["OCUPACION"]]
    de_cataluna = [fila for fila in ocupadas if fila["CCAA"] == CATALUNA]
    espana = grados_del_diseno(filas, SECCIONES_EN_MUESTRA["espana"])
    cataluna = grados_del_diseno((fila for fila in filas if fila["CCAA"] == CATALUNA), SECCIONES_EN_MUESTRA["cataluna"])
    return {
        "espana_isco2": _estimaciones(_por(ocupadas, _isco2), espana),
        "espana_isco1": _estimaciones(_por(ocupadas, _isco1), espana),
        "espana_bloques": _estimaciones(_por(ocupadas, _bloque), espana),
        "espana_grupos": _estimaciones(_grupos_publicados(ocupadas), espana),
        "cataluna_isco1": _estimaciones(_por(de_cataluna, _isco1), cataluna),
        "cataluna_grupos": _estimaciones(_grupos_publicados(de_cataluna), cataluna),
    }


# ---------------------------------------------------------------------------------------------------------------------
# Cifras publicadas
# ---------------------------------------------------------------------------------------------------------------------


def _numero_publicado(valor: str, tabla: str, fila: list[str]) -> float:
    """Convierte una cifra del INE, conservando la tabla y los rótulos en el motivo si no es numérica.

    Returns:
        La cifra con la misma conversión de coma decimal del lector común.

    Raises:
        FormatoInesperado: Si el valor no es numérico.
    """
    try:
        return numero_con_coma(valor)
    except ValueError as error:
        raise FormatoInesperado(f"{tabla}: cifra no numérica {valor!r} en {fila[:3]}") from error


def _publicadas_errores() -> dict[str, float]:
    """De la tabla 76849, el error estándar relativo (%) de la variable de contraste en España y en cada comunidad.

    Ceuta y Melilla van juntas en la tabla y separadas en los microdatos: no se contrastan.

    Returns:
        {ámbito: error estándar relativo en %}.
    """
    errores = {}
    for fila in _tabla_publicada(TABLA_ERRORES):
        if fila[0] == TOTAL_NACIONAL and fila[2] == FILA_CONTRASTE and fila[3]:
            errores[fila[1][:2] if fila[1] else TOTAL_NACIONAL] = _numero_publicado(fila[3], TABLA_ERRORES, fila)
    exigir(TOTAL_NACIONAL in errores, f"{TABLA_ERRORES}: falta «{FILA_CONTRASTE}» en el total nacional")
    return errores


def _publicadas_uso() -> dict[str, dict[str, float]]:
    """De la tabla 76444, para cada grupo publicado: su población y su % de uso por trabajo.

    Returns:
        {grupo publicado: población y % de uso}.
    """
    filas = _tabla_publicada(TABLA_USO)
    cifras = {}
    for grupo, (_, _, rotulo) in GRUPOS_PUBLICADOS.items():
        del_grupo = {
            fila[2]: _numero_publicado(fila[3], TABLA_USO, fila)
            for fila in filas
            if fila[:2] == [POBLACION_PUBLICADA, rotulo]
        }
        exigir({TOTAL_DEL_GRUPO, USO_POR_TRABAJO} <= del_grupo.keys(), f"{TABLA_USO}: falta el grupo «{rotulo}»")
        cifras[grupo] = {"poblacion": del_grupo[TOTAL_DEL_GRUPO], "pct": del_grupo[USO_POR_TRABAJO]}
    return cifras


# ---------------------------------------------------------------------------------------------------------------------
# Validación y conjunto para el motor
# ---------------------------------------------------------------------------------------------------------------------


def _controles_publicadas(controles: Controles, estimaciones: dict[str, Any], publicadas: dict[str, Any]) -> None:
    """Los microdatos reproducen la población y el % de uso por trabajo de la 76444."""
    for grupo, publicada in publicadas["uso"].items():
        calculada = estimaciones["espana_grupos"][grupo]
        if "pct" not in calculada or "poblacion" not in calculada:
            controles.comprobar(False, f"{grupo}: sin cifra con muestra suficiente para contrastar con la tabla 76444")
            continue
        diferencia = calculada["poblacion"] / publicada["poblacion"] - 1
        controles.comprobar(
            abs(diferencia) <= MARGEN_POBLACION and abs(calculada["pct"] - publicada["pct"]) < MARGEN_PORCENTAJE,
            f"{grupo}: los microdatos dan {calculada['pct']} % de uso por trabajo, como la tabla 76444 "
            f"({publicada['pct']} %), con una población un {100 * diferencia:.2f} % distinta de la publicada",
        )


def _controles_grupos(
    controles: Controles, estimaciones: dict[str, Any], grupos_isco: Iterable[str], isco: Container[str]
) -> None:
    """Grupos ISCO-08 del diseño que existen, y cifras solo con muestra suficiente e intervalos coherentes."""
    codigos = set(grupos_isco) - {NO_SABE}
    controles.comprobar(
        all(codigo in isco for codigo in codigos),
        f"los {len(codigos)} grupos ISCO-08 de 2 cifras del diseño de registro existen en la CIUO-08",
    )
    con_cifra = [grupo for grupos in estimaciones.values() for grupo in grupos.values() if "pct" in grupo]
    controles.comprobar(
        all(
            grupo["muestra"] >= MIN_MUESTRA and grupo["ic95"][0] <= grupo["pct"] <= grupo["ic95"][1]
            for grupo in con_cifra
        ),
        f"las {len(con_cifra)} cifras con dato tienen {MIN_MUESTRA} personas encuestadas o más y su intervalo las "
        "contiene",
    )


def cifra_por_isco2(conjunto: dict[str, Any], grupo: str) -> dict[str, Any] | None:
    """La cifra que corresponde a un grupo ISCO-08 de 2 cifras al que se llega desde la CNO-11.

    Por este orden: la de su bloque, si está en uno; la del grupo, si la tiene; la de su gran grupo, si la tiene.

    Returns:
        La cifra del grupo, o None si no tiene.
    """
    bloque = conjunto["bloque_por_isco2"].get(grupo)
    if bloque:
        return conjunto["espana_bloques"].get(bloque)
    return conjunto["espana_isco2"].get(grupo) or conjunto["espana_isco1"].get(grupo[:1])


def _suprimido_por_la_regla(estimaciones: dict[str, Any], grupo: str) -> bool:
    """Si un grupo de 2 cifras se queda sin cifra porque la del último nivel de su cadena no pasa la regla del NCHS.

    Returns:
        True si la regla deja al grupo sin cifra.
    """
    bloque = BLOQUES.get(grupo)
    ultima = estimaciones["espana_bloques"].get(bloque) if bloque else estimaciones["espana_isco1"].get(grupo[:1])
    return bool(ultima) and "pct" in ultima and not ultima["regla_nchs"]["publicable"]


def _controles_correspondencia(controles: Controles, conjunto: dict[str, Any], estimaciones: dict[str, Any]) -> None:
    """Cada código CNO-11 civil llega a una cifra: la de su bloque, su grupo ISCO-08 de 2 cifras o su gran grupo.

    Se quedan sin cifra las fuerzas armadas (ISCO-08 0), sin muestra suficiente en ningún nivel, y los grupos cuyo gran
    grupo tampoco pasa la regla de publicación del NCHS: el informe no da cifra antes que dar una que no se sostiene.
    """
    sin_cifra = sorted(
        {
            grupo
            for grupos in conjunto["isco2_por_cno11"].values()
            for grupo in grupos
            if not grupo.startswith(FUERZAS_ARMADAS) and cifra_por_isco2(conjunto, grupo) is None
        }
    )
    por_otra_razon = [grupo for grupo in sin_cifra if not _suprimido_por_la_regla(estimaciones, grupo)]
    controles.comprobar(
        not por_otra_razon,
        f"los {len(conjunto['isco2_por_cno11'])} códigos CNO-11 de 4 cifras llevan a una cifra: la de su bloque, la "
        "de su grupo ISCO-08 de 2 cifras o la de su gran grupo (salvo las fuerzas armadas"
        + (f" y los grupos {sin_cifra}, cuyo gran grupo no pasa la regla del NCHS)" if sin_cifra else ")")
        + (f"; sin cifra por otra razón: {por_otra_razon[:5]}" if por_otra_razon else ""),
    )


def _cuotas_en_su_gran_grupo(personas: dict[str, float]) -> dict[str, float]:
    """La parte de su gran grupo que es cada grupo de 2 cifras.

    Returns:
        {grupo: parte de su gran grupo, en tanto por 1}.
    """
    por_gran_grupo: dict[str, float] = {}
    for grupo, cuantas in personas.items():
        por_gran_grupo[grupo[:1]] = por_gran_grupo.get(grupo[:1], 0) + cuantas
    return {grupo: cuantas / por_gran_grupo[grupo[:1]] for grupo, cuantas in personas.items() if cuantas}


def razones_de_cuota(poblacion: dict[str, float], epa: dict[str, float]) -> dict[str, float]:
    """Cuota de cada grupo dentro de su gran grupo en la TIC-H, dividida por la de la EPA: 1 si las dos coinciden.

    Las dos usan la ISCO-08; dentro del gran grupo se quita la composición de la muestra y queda cómo se codifica.

    Returns:
        {grupo: razón de cuotas}.
    """
    tich, en_la_epa = _cuotas_en_su_gran_grupo(poblacion), _cuotas_en_su_gran_grupo(epa)
    return {grupo: round(cuota / en_la_epa[grupo], 2) for grupo, cuota in tich.items() if grupo in en_la_epa}


def razon_del_bloque(grupos: Iterable[str], poblacion: dict[str, float], epa: dict[str, float]) -> float:
    """Cuota de un bloque en el total de ocupados en la TIC-H dividida por la de la EPA: cruza grandes grupos.

    Returns:
        La razón de cuotas del bloque.
    """
    del_bloque = list(grupos)
    tich = sum(poblacion.get(grupo, 0) for grupo in del_bloque) / sum(poblacion.values())
    en_la_epa = sum(epa.get(grupo, 0) for grupo in del_bloque) / sum(epa.values())
    return round(tich / en_la_epa, 2)


def _en_la_regla(razon: float) -> bool:
    """Si una razón de cuotas está entre la mitad y el doble (`RAZON_MAXIMA_DE_CUOTA`).

    Returns:
        True si la razón está dentro de la regla.
    """
    return 1 / RAZON_MAXIMA_DE_CUOTA <= razon <= RAZON_MAXIMA_DE_CUOTA


def _controles_regla(controles: Controles, estimaciones: dict[str, Any]) -> dict[str, Any]:
    """La regla del NCHS aplicada: qué cifras no se presentan y por qué; ninguna presentada pide revisión ni nota.

    Returns:
        Las cifras que no se presentan, con su motivo.
    """
    con_cifra = {
        f"{nivel}/{codigo}": grupo for nivel, grupos in estimaciones.items() for codigo, grupo in grupos.items()
    }
    con_cifra = {clave: grupo for clave, grupo in con_cifra.items() if "pct" in grupo}
    presentadas = {clave: grupo["regla_nchs"] for clave, grupo in con_cifra.items() if _publicable(grupo)}
    con_aviso = sorted(
        clave for clave, regla in presentadas.items() if regla["revision"] or not regla["complemento_fiable"]
    )
    controles.comprobar(
        not con_aviso,
        f"ninguna de las {len(presentadas)} cifras que se presentan pide la revisión estadística del NCHS (p = 0 o 1, "
        "o menos de 8 grados de libertad) ni la nota de un complemento poco fiable"
        + (f"; con aviso: {con_aviso}" if con_aviso else ""),
    )
    return {
        "norma": "NCHS Data Presentation Standards for Proportions (Parker y otros, 2017, Vital Health Stat 2(175)): "
        "no se presenta si n < 30 o n efectiva < 30, si el intervalo de Korn–Graubard mide 0,30 o más, o si mide más "
        "de 0,05 y menos de 0,30 con un ancho relativo de más del 130 %",
        "cifras_con_dato": len(con_cifra),
        "se_presentan": len(presentadas),
        "no_se_presentan": {
            clave: {"pct": grupo["pct"], "ic95": grupo["ic95"], "motivos": grupo["regla_nchs"]["motivos"]}
            for clave, grupo in con_cifra.items()
            if clave not in presentadas
        },
    }


def _con_kish(filas: list[dict[str, str]], es_si: Callable[[dict[str, str]], bool]) -> tuple[float, float]:
    """Proporción ponderada de las filas con `es_si` y su error típico de Kish, √(p(1 − p) / n_ef), en tanto por 1.

    Returns:
        (proporción ponderada, error típico de Kish), en tanto por 1.
    """
    marcadas = [{**fila, "_si": SI if es_si(fila) else ""} for fila in filas]
    proporcion, efectivo = proporcion_ponderada(marcadas, "_si")
    return proporcion, math.sqrt(proporcion * (1 - proporcion) / efectivo)


def contraste_por_comunidad(filas: list[dict[str, str]]) -> dict[str, dict[str, float]]:
    """La variable de contraste en España y en cada comunidad, con el error típico de Kish, en dos lecturas.

    La tabla 76849 no dice sobre qué base da su error relativo; se calculan las dos que caben: el coeficiente de
    variación (%) del porcentaje sobre las personas ocupadas y el error típico, en puntos, del porcentaje sobre toda la
    población de 16 a 74 años.

    Returns:
        {ámbito: proporción y error típico en cada lectura}.
    """
    personas = [fila for fila in filas if fila["EDAD"] and EDAD_CONTRASTE[0] <= int(fila["EDAD"]) <= EDAD_CONTRASTE[1]]
    areas = {TOTAL_NACIONAL: personas, **_por(personas, lambda fila: fila["CCAA"])}
    resultado = {}
    for area, del_area in areas.items():
        ocupadas = [fila for fila in del_area if fila["OCUPACION"] and fila[VARIABLE_CONTRASTE]]
        de_ocupadas, error = _con_kish(ocupadas, lambda fila: fila[VARIABLE_CONTRASTE] in SI_CONTRASTE)
        de_todas, error_de_todas = _con_kish(
            del_area, lambda fila: bool(fila["OCUPACION"]) and fila[VARIABLE_CONTRASTE] in SI_CONTRASTE
        )
        resultado[area] = {
            "pct_de_ocupadas": round(100 * de_ocupadas, 1),
            "cv_kish_pct": round(100 * error / de_ocupadas, 2),
            "pct_de_16_a_74": round(100 * de_todas, 1),
            "error_kish_puntos": round(100 * error_de_todas, 2),
        }
    return resultado


def _mediana(valores: Iterable[float]) -> float:
    """La mediana (la media de las dos centrales si son pares).

    Returns:
        La mediana.

    Raises:
        FormatoInesperado: Si no hay valores que comparar.
    """
    orden = sorted(valores)
    exigir(bool(orden), "TIC-H: no hay valores para calcular la mediana del contraste")
    mitad = len(orden) // 2
    return orden[mitad] if len(orden) % 2 else round((orden[mitad - 1] + orden[mitad]) / 2, 2)


def _razon_de_errores(publicado: float, calculado: float, area: str) -> float:
    """Compara el error publicado con uno de Kish utilizable, sin dividir por cero.

    Returns:
        La razón, con los dos decimales del contraste.

    Raises:
        FormatoInesperado: Si el error de Kish no es finito y positivo.
    """
    exigir(math.isfinite(calculado) and calculado > 0, f"TIC-H: error de Kish de {area} no finito y positivo")
    return round(publicado / calculado, 2)


def _contraste_errores_ine(
    controles: Controles, calculado: dict[str, dict[str, float]], publicado: dict[str, float]
) -> dict[str, Any]:
    """Errores del INE (jackknife con las secciones) frente a los de Kish de Faro, en la misma variable y área.

    Returns:
        La comparación de los errores por ámbito.
    """
    areas = [area for area in publicado if area in calculado]
    controles.comprobar(
        len(areas) == len(publicado) and {TOTAL_NACIONAL, CATALUNA} <= set(areas),
        f"los {len(publicado)} errores de la tabla 76849 ({FILA_CONTRASTE.lower()}) tienen su cálculo con los "
        "microdatos, España y Cataluña incluidas",
    )
    exigir(bool(areas), "TIC-H: no hay áreas comunes para contrastar los errores del INE")
    razones = {
        lectura: {area: _razon_de_errores(publicado[area], calculado[area][campo], area) for area in areas}
        for lectura, campo in (("cv_de_ocupadas", "cv_kish_pct"), ("puntos_de_16_a_74", "error_kish_puntos"))
    }
    por_debajo = all(razon < 1 for lectura in razones.values() for razon in lectura.values())
    medianas = {lectura: _mediana(valores.values()) for lectura, valores in razones.items()}
    return {
        "variable": f"{FILA_CONTRASTE} ({VARIABLE_CONTRASTE} 1 o 2)",
        "por_que_esta": "El INE publica errores de muestreo de la TIC-H 2025 solo de unas variables principales, en "
        "España y por comunidad (tablas 76848 a 76851): ninguno del uso de la IA generativa ni por ocupación, ni para "
        "los grupos manuales, no manuales y TIC de la tabla 76444. Se contrasta la única variable de personas "
        "ocupadas que tiene error publicado. Ceuta y Melilla van juntas en la tabla y no se contrastan.",
        "error_ine": publicado,
        "calculado_con_kish": calculado,
        "razon_ine_entre_kish": razones,
        "razon_mediana": medianas,
        "lectura": (
            f"En las {len(areas)} áreas y en las dos lecturas posibles de la tabla, el error del INE es menor que el "
            f"de Kish de Faro (mediana ×{medianas['cv_de_ocupadas']} si es el CV del % de ocupadas; "
            f"×{medianas['puntos_de_16_a_74']} si son puntos del % de 16 a 74 años): el intervalo de Faro no es más "
            "estrecho que el del INE. La tabla no dice su base, así que no sirve para estimar el efecto de diseño de "
            "los conglomerados, y no se usa para corregir el intervalo."
            if por_debajo
            else "En alguna área o lectura el error del INE supera el de Kish de Faro: el intervalo de Faro puede ser "
            "más estrecho de lo que el diseño justifica. Ver las razones por área."
        ),
        "faro_no_mas_estrecho": por_debajo,
    }


def _controles_epa(controles: Controles, preparado: dict[str, Any], conjunto: dict[str, Any]) -> dict[str, Any]:
    """La regla de los bloques se cumple: cada grupo que se da a 2 cifras y cada bloque, con la EPA. Da las razones.

    Returns:
        Las razones de cuota de los grupos y de los bloques.
    """
    poblacion, epa = preparado["poblacion_isco2"], preparado["epa_isco2"]
    razones = razones_de_cuota(poblacion, epa)
    usados = {grupo: razones[grupo] for grupo in conjunto["espana_isco2"] if grupo in razones}
    # Un grupo que se da a 2 cifras sin cuota en la EPA no tiene razón que comprobar: el control falla y lo nombra.
    sin_razon = sorted(set(conjunto["espana_isco2"]) - set(razones))
    fuera = {grupo: razon for grupo, razon in usados.items() if not _en_la_regla(razon)}
    controles.comprobar(
        not sin_razon and not fuera,
        f"los {len(usados)} grupos que se dan a 2 cifras tienen dentro de su gran grupo, en la TIC-H, entre la mitad "
        f"y el doble de la cuota de la EPA (Eurostat lfsa_egai2d): de ×{min(usados.values(), default=None)} a "
        f"×{max(usados.values(), default=None)}"
        + (f"; sin cuota en la EPA: {sin_razon}" if sin_razon else "")
        + (f"; fuera: {fuera}" if fuera else ""),
    )
    bloques: dict[str, float] = {}
    for bloque in sorted(set(BLOQUES.values())):
        bloques[bloque] = razon_del_bloque(
            (grupo for grupo, su_bloque in BLOQUES.items() if su_bloque == bloque), poblacion, epa
        )
        controles.comprobar(
            _en_la_regla(bloques[bloque]),
            f"el bloque {bloque} tiene en la TIC-H ×{bloques[bloque]} la cuota de la EPA en el total de ocupados, "
            "entre la mitad y el doble",
        )
    return {"razon_de_cuota_en_su_gran_grupo": razones, "razon_de_cuota_de_cada_bloque": bloques}


def isco2_por_cno11(correspondencia: dict[str, list[dict[str, str]]]) -> dict[str, list[str]]:
    """Grupos ISCO-08 de 2 cifras de cada código CNO-11 de 4 cifras, según la correspondencia oficial del INE.

    Returns:
        {código CNO-11: grupos ISCO-08 de 2 cifras}.
    """
    grupos: dict[str, set[str]] = {}
    for isco, pares in correspondencia.items():
        for par in pares:
            grupos.setdefault(par["cno11"], set()).add(isco[:2])
    return {cno: sorted(isco) for cno, isco in sorted(grupos.items())}


def _publicable(grupo: dict[str, Any]) -> bool:
    """Si un grupo tiene cifra que se presenta: con MIN_MUESTRA personas o más y pasando la regla del NCHS.

    Returns:
        True si la cifra se presenta.
    """
    return "pct" in grupo and grupo["regla_nchs"]["publicable"]


def _con_cifra(grupos: dict[str, dict[str, Any]]) -> dict[str, dict[str, Any]]:
    """Solo los grupos con cifra que se presenta, con los campos del paquete: los demás no pasan al motor.

    Returns:
        {grupo: campos del paquete} de los que tienen cifra.
    """
    return {
        codigo: {campo: valor for campo, valor in grupo.items() if campo != "regla_nchs"}
        for codigo, grupo in grupos.items()
        if _publicable(grupo)
    }


def _de_paso(grupos: dict[str, dict[str, Any]]) -> dict[str, dict[str, Any]]:
    """Los grupos de 2 cifras con cifra que el paso desde la CNO-11 usa: ni de un gran grupo entero ni de un bloque.

    Returns:
        {grupo: campos del paquete} de los que usa el paso.
    """
    return {
        codigo: grupo
        for codigo, grupo in _con_cifra(grupos).items()
        if codigo[:1] not in GRANDES_GRUPOS_ENTEROS and codigo not in BLOQUES
    }


def _conjunto_validado(preparado: dict[str, Any], correspondencia: dict[str, list[dict[str, str]]]) -> dict[str, Any]:
    """Versión para el motor: uso por trabajo por grupo, la clase de cada grupo y el paso desde la CNO-11.

    Returns:
        El conjunto para el motor.
    """
    estimaciones = preparado["estimaciones"]
    return {
        "fuentes": {"tich": CITA},
        "anio": ANIO,
        "pregunta": "Uso de alguna herramienta de IA generativa por motivos profesionales (trabajo) en los últimos "
        "3 meses",
        "poblacion": "Personas ocupadas de 16 a 74 años",
        "metodo": "Cálculo propio con los microdatos: porcentaje ponderado; intervalo del 95 % de Korn–Graubard "
        "(Clopper–Pearson con el tamaño efectivo de Kish, ajustado por los grados de libertad del diseño: secciones "
        "menos estratos; Korn y Graubard, 1998). No recoge los conglomerados, que el fichero público no identifica: "
        "el contraste con los errores de muestreo del INE lo mide. Solo se dan las cifras que pasan la regla de "
        "presentación de proporciones del NCHS (Parker y otros, 2017). Desde la CNO-11 se llega a un bloque (25+35), "
        "a un grupo de 2 cifras o al gran grupo (enteros, el 1 y el 4).",
        "min_muestra": MIN_MUESTRA,
        "espana_isco2": _de_paso(estimaciones["espana_isco2"]),
        "espana_isco1": _con_cifra(estimaciones["espana_isco1"]),
        "espana_bloques": _con_cifra(estimaciones["espana_bloques"]),
        "bloque_por_isco2": dict(BLOQUES),
        "grandes_grupos_enteros": list(GRANDES_GRUPOS_ENTEROS),
        "espana_grupos": _con_cifra(estimaciones["espana_grupos"]),
        "cataluna_isco1": _con_cifra(estimaciones["cataluna_isco1"]),
        "cataluna_grupos": _con_cifra(estimaciones["cataluna_grupos"]),
        "clase_por_isco2": {grupo: clases[0] for grupo, clases in preparado["clases_por_isco2"].items()},
        "isco2_por_cno11": isco2_por_cno11(correspondencia),
    }


# ---------------------------------------------------------------------------------------------------------------------
# Etapas
# ---------------------------------------------------------------------------------------------------------------------


def comprobar_edicion(edicion: dict[str, int | str]) -> None:
    """Exige la edición cuyo cuestionario, diseño y calibración admite el estimador."""
    exigir(
        edicion["anio_resultados"] == edicion["anio_microdatos"] == int(ANIO)
        and edicion["url_microdatos"] == ARCHIVOS[0]["url"],
        f"TIC-H: el INE anuncia resultados {edicion['anio_resultados']} y microdatos {edicion['anio_microdatos']}; "
        f"el contrato admitido es {ANIO}. Revisar cuestionario, diseño y calibración antes de incorporar otra edición "
        "(también con --aceptar-cambio)",
    )


def _edicion_del_catalogo_utf8(contenido: bytes) -> dict[str, int | str]:
    """Lee la edición del catálogo del INE, que debe llegar en UTF-8 estricto.

    Returns:
        La edición anunciada por el catálogo.

    Raises:
        FormatoInesperado: Si el catálogo no es UTF-8 válido o no identifica una edición.
    """
    try:
        pagina = contenido.decode("utf-8", "strict")
    except UnicodeDecodeError as error:
        raise FormatoInesperado("TIC-H: el catálogo del INE no es UTF-8 válido") from error
    return edicion_del_catalogo(pagina)


def _descubrimiento_previo() -> dict[str, Any] | None:
    """La entrada anterior del catálogo en la procedencia; un catálogo repetido no se normaliza.

    Returns:
        Esa entrada, o None si no la hay.
    """
    procedencia = leer_json(PROCEDENCIA) if PROCEDENCIA.exists() else {}
    previos = [entrada for entrada in procedencia.get("descubrimiento", []) if entrada["archivo"] == CATALOGO]
    exigir(len(previos) <= 1, "TIC-H: catálogo duplicado en la procedencia anterior")
    return previos[0] if previos else None


def descargar(aceptar_cambio: bool = False) -> None:
    """Comprueba la edición del catálogo antes de descargar los cuatro recursos del contrato admitido.

    Otra edición requiere revisar cuestionario, diseño y calibración; aceptar bytes nuevos no la autoriza.
    La preparación y validación de originales históricos conservados no consultan el catálogo.

    Raises:
        FormatoInesperado: Si el catálogo no identifica la edición admitida o no llega del INE en UTF-8.
    """
    archivo_catalogo: ArchivoDescargable = {
        "archivo": CATALOGO,
        "nivel": "oficial",
        "titulo": "INE, TIC-H: catálogo de resultados y microdatos",
        "url": RESULTADOS,
        "licencia": LICENCIA_INE,
    }
    # El índice es una sonda mutable: se guardan los bytes observados, no se usan como contrato del método.
    edicion, registrar = descubrir_edicion(
        archivo_catalogo,
        ORIGINAL,
        redireccion="TIC-H: el catálogo del INE redirige a una dirección inesperada",
        leer=_edicion_del_catalogo_utf8,
        comprobar=comprobar_edicion,
        previo=_descubrimiento_previo,
    )
    time.sleep(PAUSA_ENTRE_PETICIONES_S)
    registros = descargar_originales(ARCHIVOS, ORIGINAL, aceptar_cambio)
    guardar_json(
        PROCEDENCIA,
        {
            "fuente": NOMBRE_FUENTE,
            "cita": CITA,
            "licencia": LICENCIA_INE,
            "licencia_texto": LICENCIA_TEXTO_INE,
            "condiciones_microdatos": CONDICIONES_MICRODATOS,
            "edicion": edicion,
            # Como siempre en TIC-H, el catálogo se registra al completar los originales.
            "descubrimiento": [registrar()],
            "pagina_microdatos": "https://www.ine.es/dyngs/INEbase/es/operacion.htm?c=Estadistica_C&cid="
            "1254736176741&menu=resultados&idp=1254735976608",
            "archivos": registros,
        },
    )


def preparar() -> None:
    """Calcula las estimaciones con los microdatos y lee las cifras publicadas con que se contrastan."""
    comprobar_originales(FUENTE)
    filas, diseno = _cuestionario()
    estimaciones = _calcular(filas)
    guardar_json(
        ESTIMACIONES,
        {
            "variables": list(VARIABLES),
            "grupos_isco": diseno["codelists"]["T_OCUPA"],
            "clases_por_isco2": clases_por_isco2(filas),
            "estimaciones": estimaciones,
            "poblacion_isco2": poblacion_por_isco2(filas),
            "epa_isco2": _epa_por_isco2(),
            "contraste_errores": contraste_por_comunidad(filas),
        },
    )
    guardar_json(PUBLICADAS, {"uso": _publicadas_uso(), "errores": _publicadas_errores()})
    print(f"{len(filas)} cuestionarios · {len(estimaciones['espana_isco2'])} grupos ISCO-08 de 2 cifras")


def validar() -> None:
    """Contrasta las estimaciones con las tablas del INE y guarda la validación y el conjunto para el motor."""
    clasificaciones = leer_validado("clasificaciones")
    preparado, publicadas = leer_json(ESTIMACIONES), leer_json(PUBLICADAS)
    estimaciones = preparado["estimaciones"]
    controles = Controles()
    controles_de_huella(controles, ORIGINAL, leer_json(PROCEDENCIA))
    _controles_publicadas(controles, estimaciones, publicadas)
    _controles_grupos(controles, estimaciones, preparado["grupos_isco"], clasificaciones["isco08_es"])
    mixtos = [grupo for grupo, clases in preparado["clases_por_isco2"].items() if len(clases) != 1]
    controles.comprobar(
        not mixtos,
        f"cada uno de los {len(preparado['clases_por_isco2'])} grupos ISCO-08 de 2 cifras es, entero, manual o no "
        "manual para el INE" + (f"; mixtos: {mixtos}" if mixtos else ""),
    )
    conjunto = _conjunto_validado(preparado, clasificaciones["isco08_a_cno11"])
    _controles_correspondencia(controles, conjunto, estimaciones)
    regla = _controles_regla(controles, estimaciones)
    contraste_ine = _contraste_errores_ine(controles, preparado["contraste_errores"], publicadas["errores"])
    contraste_epa = _controles_epa(controles, preparado, conjunto)
    con_muestra = [grupo for grupo in estimaciones["espana_isco2"].values() if "pct" in grupo]
    presentables = _con_cifra(estimaciones["espana_isco2"])
    informe = {
        "estado": controles.estado,
        "comprobado_utc": ahora_utc(),
        "cobertura": {
            "grupos_isco2_con_cifra": len(conjunto["espana_isco2"]),
            "grupos_isco2_sin_muestra": len(estimaciones["espana_isco2"]) - len(con_muestra),
            "grupos_isco2_fuera_por_la_regla_nchs": len(con_muestra) - len(presentables),
            "grupos_isco2_en_gran_grupo_o_bloque": len(presentables) - len(conjunto["espana_isco2"]),
            "bloques_con_cifra": len(conjunto["espana_bloques"]),
            "cataluna_grupos_con_cifra": len(conjunto["cataluna_grupos"]) + len(conjunto["cataluna_isco1"]),
        },
        "contraste_con_la_epa": contraste_epa,
        "regla_de_publicacion": regla,
        "contraste_con_los_errores_del_ine": contraste_ine,
        "limites": "Uso declarado por las personas del grupo (basta una vez en tres meses), no adopción en las "
        "empresas ni cambio en el empleo. Cálculo propio con microdatos, no una tabla del INE; el intervalo no "
        "recoge los conglomerados del diseño (ver el contraste con los errores del INE). Primer año de la pregunta: no "
        "hay serie. La ocupación la anota el entrevistador a 2 cifras de "
        "la ISCO-08, no se deduce de la CNO-11: el paso desde la CNO-11 da enteros los grandes grupos 1 y 4 y junta "
        "el 25 y el 35. Los propietarios de bares y comercios (CNO 5000 y 5300) reciben la cifra de su grupo de "
        "servicios, aunque la entrevista anota a menudo a los empresarios con asalariados como directores.",
        "controles": controles.lista,
    }
    cerrar_validacion(FUENTE, informe, controles, lambda: conjunto)


def main(argv: list[str] | None = None) -> int:
    """Ejecuta las etapas de la TIC-H del INE desde la línea de órdenes: descargar, preparar, validar o todo.

    Args:
        argv: Los argumentos; None toma los de la línea de órdenes.

    Returns:
        El código de salida del proceso.
    """
    return principal_fuente_con_descarga(
        __doc__,
        descargar=descargar,
        preparacion_y_validacion={"preparar": preparar, "validar": validar},
        argumentos=argv,
    )


if __name__ == "__main__":
    sys.exit(main())
