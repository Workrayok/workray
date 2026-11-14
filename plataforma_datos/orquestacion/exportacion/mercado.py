"""Cifras de mercado laboral para el informe breve de cualquier ocupación: empleo, salarios, contratación y comarcas.

Lee originales ya guardados, comprobando su huella con su procedencia, y solo calcula medias, sumas, variaciones y
reconstrucciones hacia atrás sin redondeos intermedios:

- EPA (INE, tabla 65314): personas ocupadas en Cataluña por gran grupo de la CNO-11, media de cuatro trimestres.
- EAES (INE, tabla 28186): ganancia media anual por trabajador en España por grupo de ocupación A a Q y sexo. La
  correspondencia de cada grupo con los subgrupos principales de la CNO-11 de dos cifras («cno2») no se escribe a mano:
  sale de la jerarquía de la variable OCUPACIONES (456) de la API Tempus del INE
  (https://servicios.ine.es/wstempus/js/ES/VALORES_HIJOS/456/<id del grupo>), guardada en originales/eaes/.
- Observatori del Treball: variación anual de personas contratadas (C_P2_MES_IND), contratos por periodos de 12 meses
  reconstruidos al mes del corte con la variación interanual de la media móvil de 12 meses (C_P5_EVOL_2) y contratos por
  comarca (C_P8_IND_COMARQUES).

- Ofertas del SOC y Feina Activa (Observatori del Treball, Excel mensual): puestos ofertados en el acumulado del año
  por ocupación de 4 cifras (solo las 50 más ofertadas), por subgrupo de 2 cifras y por gran grupo, frente al mismo
  periodo del año anterior leído de su propio Excel.
"""

import re
from decimal import ROUND_HALF_UP, Decimal
from pathlib import Path
from typing import Any

from plataforma_datos.comun.entrada_salida import leer_json, original, procedencia, ruta_del_conjunto, ultimo_original
from plataforma_datos.comun.hojas import filas_xlsx_por_nombre
from plataforma_datos.comun.nucleo import exigir
from plataforma_datos.orquestacion.admision import leer_validado
from plataforma_datos.orquestacion.exportacion.comun import Paquete

PREFIJO_EPA = "Ocupados. Ambos sexos. Cataluña. "
SUFIJO_EPA = ". Valor absoluto."
SUFIJO_EAES = ". Salario medio bruto. Total Nacional. Dato base."
SEXOS_EAES = {"Ambos sexos": "total", "Mujeres": "mujeres", "Hombres": "hombres"}
# FK_Periodo de la API Tempus del INE para los trimestres 1 a 4.
TRIMESTRES = {19: 1, 20: 2, 21: 3, 22: 4}
MESES = (
    "enero",
    "febrero",
    "marzo",
    "abril",
    "mayo",
    "junio",
    "julio",
    "agosto",
    "septiembre",
    "octubre",
    "noviembre",
    "diciembre",
)
MIN_COMARCAS = 100
ANIOS_DE_LA_SERIE = 6
# Los grandes grupos de la CNO-11 (0 a 9) y los Excel de ofertas que hacen falta: el del año y el del anterior.
GRANDES_GRUPOS_CNO = 10
LIBROS_DE_OFERTAS = 2


def _redondear(valor: float, paso: int = 1) -> int:
    """Redondea a la mitad hacia arriba (no al par), en múltiplos de `paso`.

    Returns:
        El entero redondeado.
    """
    unidades = (Decimal(repr(valor)) / paso).quantize(Decimal(1), rounding=ROUND_HALF_UP)
    return int(unidades) * paso


def _cita(fuente: str) -> str:
    cita = procedencia(fuente).get("cita")
    exigir(isinstance(cita, str) and bool(cita.strip()), f"{fuente}: la procedencia no trae su cita")
    return cita


def _items(ruta: Path) -> list[dict[str, Any]]:
    contenido = leer_json(ruta)
    exigir(isinstance(contenido, dict) and isinstance(contenido.get("items"), list), f"{ruta.name}: sin «items»")
    return contenido["items"]


def _empleo(series: list[dict[str, Any]], codigos: list[dict[str, Any]]) -> dict[str, Any]:
    """Media de los cuatro últimos trimestres y de los cuatro de un año antes, por gran grupo, en Cataluña.

    Returns:
        El bloque «empleo».
    """
    codigo_de = {valor["Nombre"]: valor.get("Codigo") or "total" for valor in codigos}
    grupos: dict[str, dict[tuple[int, int], float | None]] = {}
    nombres: dict[str, str] = {}
    for serie in series:
        nombre = serie["Nombre"].strip()
        if not (nombre.startswith(PREFIJO_EPA) and nombre.endswith(SUFIJO_EPA)):
            continue
        literal = nombre.removeprefix(PREFIJO_EPA).removesuffix(SUFIJO_EPA)
        exigir(literal in codigo_de, f"EPA: grupo sin código en la tabla: {literal!r}")
        clave = codigo_de[literal]
        nombres[clave] = literal
        grupos[clave] = {(dato["Anyo"], TRIMESTRES[dato["FK_Periodo"]]): dato["Valor"] for dato in serie["Data"]}
    exigir(set(grupos) == set(codigo_de.values()), "EPA: faltan grandes grupos de Cataluña")
    periodos = sorted(grupos["total"])
    actuales = periodos[-4:]
    anteriores = [(anio - 1, trimestre) for anio, trimestre in actuales]
    exigir(all(periodo in grupos["total"] for periodo in anteriores), "EPA: faltan los trimestres de un año antes")

    def media(valores: dict[tuple[int, int], float | None], cuales: list[tuple[int, int]]) -> float | None:
        cifras = [valores.get(periodo) for periodo in cuales]
        return None if any(cifra is None for cifra in cifras) else sum(cifras) / len(cifras)

    salida = {}
    for clave in sorted(grupos, key=lambda c: (c == "total", c)):
        actual, anterior = media(grupos[clave], actuales), media(grupos[clave], anteriores)
        salida[clave] = {
            "nombre": nombres[clave],
            "personas": None if actual is None else _redondear(actual * 1000, 100),
            "anterior": None if anterior is None else _redondear(anterior * 1000, 100),
            "variacion_pct": None
            if actual is None or anterior is None
            else float((Decimal(repr((actual / anterior - 1) * 100))).quantize(Decimal("0.1"), rounding=ROUND_HALF_UP)),
        }
    return {
        "trimestres": [f"{anio}T{trimestre}" for anio, trimestre in actuales],
        "anteriores": [f"{anio}T{trimestre}" for anio, trimestre in anteriores],
        "grandes_grupos": salida,
    }


def _salarios(series: list[dict[str, Any]], grupos: list[dict[str, Any]], hijos: dict[str, list]) -> dict[str, Any]:
    """Ganancia media anual del último año y el anterior, por grupo A a Q y sexo, en euros enteros.

    Según las notas del INE, un signo «-» delante del dato indica entre 100 y 500 observaciones (gran variabilidad):
    se publica su valor absoluto y el sexo se anota en «gran_variabilidad»; un nulo, menos de 100 observaciones.

    Returns:
        El bloque «salarios».
    """
    letra_de = {valor["Nombre"]: valor.get("Codigo") or "" for valor in grupos}
    anios = sorted({dato["Anyo"] for serie in series for dato in serie["Data"]})
    anio, anio_anterior = anios[-1], anios[-2]
    salida: dict[str, dict[str, Any]] = {}
    for serie in series:
        nombre = serie["Nombre"].strip()
        exigir(nombre.endswith(SUFIJO_EAES), f"EAES: serie inesperada {nombre!r}")
        grupo, sexo = nombre.removesuffix(SUFIJO_EAES).rsplit(". ", 1)
        exigir(grupo in letra_de and sexo in SEXOS_EAES, f"EAES: grupo o sexo desconocido en {nombre!r}")
        letra = letra_de[grupo]
        entrada = salida.setdefault(letra, {"nombre": grupo, "gran_variabilidad": []})
        por_anio = {dato["Anyo"]: dato["Valor"] for dato in serie["Data"]}
        campo = SEXOS_EAES[sexo]
        for clave, cual in ((campo, anio), ("anterior" if campo == "total" else None, anio_anterior)):
            if clave is None:
                continue
            valor = por_anio.get(cual)
            if valor is not None and valor < 0:
                entrada["gran_variabilidad"].append(clave)
            entrada[clave] = None if valor is None else _redondear(abs(valor))
    exigir(set(salida) == set(letra_de.values()), "EAES: faltan grupos de ocupación")
    for letra, entrada in salida.items():
        if letra:
            codigos = [valor["Codigo"] for valor in hijos[letra]]
            exigir(all(re.fullmatch(r"\d\d", codigo) for codigo in codigos), f"EAES: subgrupos raros en {letra}")
            entrada["cno2"] = codigos
        if not entrada["gran_variabilidad"]:
            del entrada["gran_variabilidad"]
    orden = ("nombre", "cno2", "total", "anterior", "mujeres", "hombres", "gran_variabilidad")
    ordenada = {letra: {campo: e[campo] for campo in orden if campo in e} for letra, e in sorted(salida.items())}
    todas = ordenada.pop("")
    del todas["nombre"]
    return {"anio": anio, "anio_anterior": anio_anterior, "grupos": ordenada, "todas": todas}


def _anual(
    evolucion: list[dict[str, Any]], contratos: dict[str, int | None], fin: int, mes: int, minimo: int
) -> dict[str, Any]:
    """Contratos de cada periodo de 12 meses al corte, hacia atrás sin redondeos intermedios.

    La variación interanual de la media móvil de 12 meses equivale a la de los contratos de esos mismos 12 meses;
    el original la da como fracción (0,0358 es un 3,58 %). Cada paso usa el mismo mes en el año anterior.

    Returns:
        El bloque «anual».
    """
    cortes = [(fin - atras) * 100 + mes for atras in range(ANIOS_DE_LA_SERIE - 1)]
    variaciones: dict[str, dict[int, float]] = {}
    for item in evolucion:
        if item["c_mes"] in cortes and item["eo_var_cont_mm_12m"] is not None:
            variaciones.setdefault(item["c_grup_primari"], {})[item["c_mes"]] = item["eo_var_cont_mm_12m"]
    series = {}
    for cno4, valor in sorted(contratos.items()):
        variacion = variaciones.get(cno4, {})
        if valor is None or valor < minimo or any(corte not in variacion for corte in cortes):
            continue
        valores = [float(valor)]
        for corte in cortes:
            valores.append(valores[-1] / (1 + variacion[corte]))
        series[cno4] = [_redondear(cifra) for cifra in reversed(valores)]
    inicios = range(fin - ANIOS_DE_LA_SERIE, fin)
    return {
        "etiquetas": [
            str(inicio + 1) if mes == len(MESES) else f"{inicio}-{(inicio + 1) % 100:02d}" for inicio in inicios
        ],
        "publicado": [inicio == fin - 1 for inicio in inicios],
        "cno4": series,
    }


def _demandantes(filas: list[dict[str, Any]], periodo: str) -> dict[str, Any]:
    """Personas que buscan cada empleo sin tenerlo en 12 meses, su variación anual y las contratadas por cada una.

    Salen de C_P2_MES_IND, sin redondear: personas demandantes no ocupadas en 12 meses (eo_per_dno_12m_comanual), su
    variación anual en fracción (eo_per_dno_var_anual) y la ratio de personas contratadas por persona demandante
    (eo_rat_per_cont_dno), la que el informe da como «de cada 10».

    Returns:
        El bloque «demandantes».
    """
    cno4 = {}
    for fila in sorted(filas, key=lambda f: f["c_grup_primari"]):
        if fila.get("eo_per_dno_12m_comanual") is None:
            continue
        cno4[fila["c_grup_primari"]] = {
            "personas_12m": fila["eo_per_dno_12m_comanual"],
            "variacion_exacta": fila.get("eo_per_dno_var_anual"),
            "ratio": fila.get("eo_rat_per_cont_dno"),
        }
    exigir(bool(cno4), "Observatori: C_P2_MES_IND no trae demandantes")
    return {
        "periodo": periodo,
        "medida": "personas demandantes no ocupadas en 12 meses, su variación anual en fracción y la ratio de personas "
        "contratadas por persona demandante",
        "cno4": cno4,
    }


def _comarcas(items: list[dict[str, Any]], periodo: str) -> dict[str, Any]:
    """Contratos por comarca de cada CNO-4: total, comarcas con contratos y la lista completa, de más a menos.

    Returns:
        El bloque «comarcas».
    """
    por_cno4: dict[str, list[tuple[str, int]]] = {}
    for item in items:
        por_cno4.setdefault(item["c_grup_primari"], []).append((item["d_comarca"], item["eo_cont_sum_12m"] or 0))
    salida = {}
    for cno4, filas in sorted(por_cno4.items()):
        total = sum(contratos for _, contratos in filas)
        if total < MIN_COMARCAS:
            continue
        con = sorted(((nombre, contratos) for nombre, contratos in filas if contratos > 0), key=lambda f: (-f[1], f[0]))
        salida[cno4] = {"total": total, "con_contratos": len(con), "todas": [list(fila) for fila in con]}
    return {"periodo": periodo, "cno4": salida}


MESES_CATALAN = (
    "gener",
    "febrer",
    "març",
    "abril",
    "maig",
    "juny",
    "juliol",
    "agost",
    "setembre",
    "octubre",
    "novembre",
    "desembre",
)
HOJA_OCUPACIONES = "2 OCUPACIONS_ANY"
HOJA_GRUPOS = "2 GRUPS_OCUPACIÓ"
HOJA_CARACTERISTICAS = "2 CARACTERÍSTIQUES"
INICIO_GRANDES_GRUPOS = "GRAN GRUP D'OCUPACIÓ (CCO-2011)"
OCUPACIONES_PUBLICADAS = 50


def _entero(valor: str | None, donde: str) -> int:
    texto = (valor or "").strip()
    exigir(re.fullmatch(r"\d+(\.0+)?", texto) is not None, f"Ofertas: cifra inesperada {valor!r} en {donde}")
    return int(float(texto))


def _ofertas_de_un_libro(ruta: Path) -> dict[str, Any]:
    """Lee de un Excel de ofertas el periodo, el total y los puestos por ocupación, subgrupo y gran grupo (acumulado).

    Returns:
        «periodo», «total», «cno4» (código → (puestos, puesto en la lista)), «cno2» y «cno1» (código → puestos).

    Raises:
        FormatoInesperado: Si faltan hojas, filas o las cifras de dos hojas no coinciden.
    """
    hojas = filas_xlsx_por_nombre(ruta, (HOJA_OCUPACIONES, HOJA_GRUPOS, HOJA_CARACTERISTICAS))
    ocupaciones = hojas[HOJA_OCUPACIONES]
    meses = [
        coincide
        for fila in ocupaciones
        if (coincide := re.fullmatch(rf"({'|'.join(MESES_CATALAN)}) de (\d{{4}})", (fila.get("A") or "").strip()))
    ]
    exigir(len(meses) == 1, f"{ruta.name}: no se encuentra el mes de la hoja {HOJA_OCUPACIONES}")
    mes, anio = MESES_CATALAN.index(meses[0][1]), int(meses[0][2])
    periodo = f"enero-{MESES[mes]} de {anio}" if mes else f"enero de {anio}"
    cno4: dict[str, tuple[int, int]] = {}
    for fila in ocupaciones:
        codigo = (fila.get("A") or "").strip()
        if re.fullmatch(r"\d{4}", codigo):
            exigir(codigo not in cno4, f"{ruta.name}: ocupación repetida {codigo}")
            cno4[codigo] = (_entero(fila.get("C"), f"{HOJA_OCUPACIONES} {codigo}"), len(cno4) + 1)
    exigir(len(cno4) == OCUPACIONES_PUBLICADAS, f"{ruta.name}: se esperaban {OCUPACIONES_PUBLICADAS} ocupaciones")
    cno2: dict[str, int] = {}
    cno1: dict[str, int] = {}
    nombres_cno1: dict[str, str] = {}
    total = None
    for fila in hojas[HOJA_GRUPOS]:
        etiqueta = (fila.get("A") or "").strip()
        if etiqueta == "Total":
            total = _entero(fila.get("G"), f"{HOJA_GRUPOS} Total")
        elif coincide := re.fullmatch(r"(\d\d) .+", etiqueta):
            cno2[coincide[1]] = _entero(fila.get("G"), f"{HOJA_GRUPOS} {etiqueta}")
        elif coincide := re.fullmatch(r"(\d) (.+)", etiqueta):
            cno1[coincide[1]] = _entero(fila.get("G"), f"{HOJA_GRUPOS} {etiqueta}")
            nombres_cno1[coincide[2].strip()] = coincide[1]
    exigir(
        total is not None and len(cno1) == GRANDES_GRUPOS_CNO,
        f"{ruta.name}: faltan el total o grandes grupos en {HOJA_GRUPOS}",
    )
    # Los grandes grupos y el total de «2 CARACTERÍSTIQUES» deben ser los mismos que los de «2 GRUPS_OCUPACIÓ».
    caracteristicas = hojas[HOJA_CARACTERISTICAS]
    etiquetas = [(fila.get("A") or "").strip() for fila in caracteristicas]
    exigir(INICIO_GRANDES_GRUPOS in etiquetas, f"{ruta.name}: falta el bloque de grandes grupos")
    inicio = etiquetas.index(INICIO_GRANDES_GRUPOS) + 1
    bloque = {
        etiquetas[i]: _entero(caracteristicas[i].get("G"), f"{HOJA_CARACTERISTICAS} {etiquetas[i]}")
        for i in range(inicio, inicio + GRANDES_GRUPOS_CNO)
    }
    exigir(
        {nombres_cno1.get(nombre): valor for nombre, valor in bloque.items()} == cno1,
        f"{ruta.name}: los grandes grupos de {HOJA_CARACTERISTICAS} y {HOJA_GRUPOS} no coinciden",
    )
    totales = [
        _entero(fila.get("G"), "Total")
        for fila, etiqueta in zip(caracteristicas, etiquetas, strict=True)
        if etiqueta == "Total"
    ]
    exigir(totales == [total], f"{ruta.name}: el total de {HOJA_CARACTERISTICAS} y {HOJA_GRUPOS} no coincide")
    return {"periodo": periodo, "anio": anio, "mes": mes, "total": total, "cno4": cno4, "cno2": cno2, "cno1": cno1}


def _ofertas(actual: Path, anterior: Path) -> dict[str, Any]:
    """Puestos ofertados del año en curso frente a los del mismo periodo del año anterior, de su propio Excel.

    Las variaciones interanuales del Excel nuevo no se usan: la nota CCAE-2025 del libro avisa de una ruptura.

    Returns:
        El bloque «ofertas».
    """
    hoy, antes = _ofertas_de_un_libro(actual), _ofertas_de_un_libro(anterior)
    exigir(
        (antes["anio"], antes["mes"]) == (hoy["anio"] - 1, hoy["mes"]),
        f"Ofertas: los periodos no son comparables: {hoy['periodo']!r} y {antes['periodo']!r}",
    )
    exigir(set(hoy["cno2"]) == set(antes["cno2"]), "Ofertas: los subgrupos de los dos años no coinciden")

    def grupos(nivel: str) -> dict[str, dict[str, int | None]]:
        return {
            codigo: {"puestos": puestos, "anterior": antes[nivel].get(codigo)}
            for codigo, puestos in sorted(hoy[nivel].items())
        }

    return {
        "periodo": hoy["periodo"],
        "periodo_anterior": antes["periodo"],
        "total": hoy["total"],
        "total_anterior": antes["total"],
        "cno4": {
            codigo: {"puestos": puestos, "anterior": antes["cno4"].get(codigo, (None,))[0], "puesto": puesto}
            for codigo, (puestos, puesto) in hoy["cno4"].items()
        },
        "cno2": grupos("cno2"),
        "cno1": grupos("cno1"),
    }


def paquete_mercado() -> Paquete:
    """Compone mercado.json con originales comprobados por su huella y el conjunto validado del Observatori.

    Returns:
        El paquete y los archivos de los que sale, en orden de composición.

    Raises:
        FormatoInesperado: Si un original no trae lo que el contrato necesita o los periodos no cuadran.
    """
    observatori = leer_validado("observatori")
    periodo = observatori.get("periodo")
    coincide = re.fullmatch(r"12 meses a (\w+) de (\d{4})", periodo or "")
    exigir(coincide is not None and coincide[1] in MESES, f"Observatori: periodo inesperado {periodo!r}")
    mes, fin = MESES.index(coincide[1]) + 1, int(coincide[2])
    corte = f"{fin}-{mes:02d}"
    contratos = {cno4: fila["contratos"] for cno4, fila in observatori["cataluna"]["cno4"].items()}

    epa = original("epa", "ine-epa-65314.json")
    epa_codigos = original("epa", "ine-epa-65314-ocupaciones.json")
    eaes = original("eaes", "ine-eaes-28186.json")
    eaes_grupos = original("eaes", "ine-eaes-28186-grupos.json")
    letras = [valor["Codigo"] for valor in leer_json(eaes_grupos) if valor.get("Codigo")]
    eaes_hijos = {letra: original("eaes", f"ine-eaes-cno11-{letra}.json") for letra in letras}
    indicadores = ultimo_original("cataluna", rf"observatori-C_P2_MES_IND-{corte}\.json")
    evolucion = ultimo_original("observatori", rf"observatori-C_P5_EVOL_2-{corte}\.json")
    comarcas = ultimo_original("observatori", rf"observatori-C_P8_IND_COMARQUES-{corte}\.json")

    libros = sorted(
        entrada["archivo"]
        for entrada in procedencia("ofertas")["archivos"]
        if re.fullmatch(r"Ofertes_\d{6}\.xlsx", entrada["archivo"])
    )
    exigir(len(libros) >= LIBROS_DE_OFERTAS, "Ofertas: hacen falta el Excel del año y el del anterior")
    ofertas_actual, ofertas_anterior = original("ofertas", libros[-1]), original("ofertas", libros[-2])
    filas_indicadores = _items(indicadores)
    filas_comarcas = _items(comarcas)
    exigir(
        {fila["c_mes"] for fila in (*filas_indicadores, *filas_comarcas)} == {fin * 100 + mes},
        f"Observatori: indicadores y comarcas deben ser de {corte}",
    )
    datos = {
        "fuentes": {
            "epa": _cita("epa"),
            "eaes": _cita("eaes"),
            "observatori": observatori["fuentes"]["observatori"],
            "ofertas": _cita("ofertas"),
        },
        "empleo": _empleo(leer_json(epa), leer_json(epa_codigos)),
        "salarios": _salarios(
            leer_json(eaes), leer_json(eaes_grupos), {letra: leer_json(ruta) for letra, ruta in eaes_hijos.items()}
        ),
        "contratacion": {
            "periodo": periodo,
            "cno4": {
                fila["c_grup_primari"]: {"variacion_exacta": fila["eo_per_cont_var_anual"]}
                for fila in sorted(filas_indicadores, key=lambda f: f["c_grup_primari"])
            },
        },
        "anual": _anual(_items(evolucion), contratos, fin, mes, observatori["min_serie"]),
        "comarcas": _comarcas(filas_comarcas, periodo),
        "demandantes": _demandantes(filas_indicadores, periodo),
        "ofertas": _ofertas(ofertas_actual, ofertas_anterior),
    }
    origenes = [
        epa,
        epa_codigos,
        eaes,
        eaes_grupos,
        *eaes_hijos.values(),
        ruta_del_conjunto("observatori"),
        indicadores,
        evolucion,
        comarcas,
        ofertas_actual,
        ofertas_anterior,
    ]
    return Paquete(datos, origenes)
