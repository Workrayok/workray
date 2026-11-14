"""Procedencia, archivos y reglas declaradas de la TIC-H del INE para el cálculo de uso de IA por ocupación.

Los nombres de variables y rótulos son los publicados por el INE. Las magnitudes fijan la muestra mínima y las alarmas
que contrastan la entrevista con las tablas oficiales y la EPA; las etapas de lectura y cálculo viven en
`ia_y_trabajo/fuentes/tich/lector.py`.
"""

from collections.abc import Mapping
from typing import Final

from plataforma_datos.comun.entrada_salida import carpetas
from plataforma_datos.comun.estadisticas import API_EUROSTAT as EUROSTAT
from plataforma_datos.comun.estadisticas import CITA_INE, LICENCIA_EUROSTAT, LICENCIA_INE
from plataforma_datos.comun.nucleo import ARCHIVO_DE_PROCEDENCIA, ArchivoDescargable

FUENTE: Final[str] = "tich"
ORIGINAL, PREPARADO, VALIDADO = carpetas(FUENTE)
PROCEDENCIA: Final = ORIGINAL / ARCHIVO_DE_PROCEDENCIA
RESULTADOS: Final[str] = (
    "https://www.ine.es/dyngs/INEbase/es/operacion.htm?c=Estadistica_C&cid=1254736176741&menu=resultados&idp=1254735976608"
)
CATALOGO: Final[str] = "ine-tich-resultados.html"
# Lo que escribe preparar y lee validar.
ESTIMACIONES: Final = PREPARADO / "uso-ia-por-ocupacion.json"
PUBLICADAS: Final = PREPARADO / "cifras-publicadas.json"

MICRODATOS: Final[str] = "tich-2025-microdatos.zip"
TABLA_USO: Final[str] = "ine-76444.csv"
TABLA_ERRORES: Final[str] = "ine-76849.csv"
# Ambas tablas leídas traen tres rótulos y la cifra en la cuarta columna.
COLUMNAS_TABLA_INE: Final[int] = 4
EPA_DATASET: Final[str] = "LFSA_EGAI2D"
EPA_POR_OCUPACION: Final[str] = f"eurostat-{EPA_DATASET.lower()}-ES-2025.json"
# Dentro del ZIP de microdatos, otro ZIP con el fichero del cuestionario: los datos en CSV y su diseño de registro.
FICHERO_CUESTIONARIO: Final[str] = "FicheroCuestionario.zip"
DATOS_CUESTIONARIO: Final[str] = "CSV/TICHcuestionario_2025.tab"
DISENO_CUESTIONARIO: Final[str] = "dr_TICHcuestionario_2025.json"
CODIFICACION_MICRODATOS: Final[str] = "latin-1"
# Lo más que se descomprime de un archivo dentro de los ZIP: el mayor que se lee, el fichero del
# cuestionario, pesa 7,9 MB.
MAX_MIEMBRO_BYTES: Final = 64 * 1024 * 1024
CSV_INE: Final[str] = "https://www.ine.es/jaxi/files/tpx/es/csv_bdsc"
ARCHIVOS: list[ArchivoDescargable] = [
    {
        "archivo": MICRODATOS,
        "nivel": "oficial",
        "titulo": "INE, TIC-H 2025: microdatos (fichero del cuestionario y de miembros)",
        "url": "https://www.ine.es/ftp/microdatos/tich/datos_2025.zip",
        "licencia": LICENCIA_INE,
    },
    {
        "archivo": TABLA_USO,
        "nivel": "oficial",
        "titulo": "INE, TIC-H 2025, tabla 76444: uso de IA generativa por características socioeconómicas",
        "url": f"{CSV_INE}/76444.csv",
        "licencia": LICENCIA_INE,
    },
    {
        "archivo": TABLA_ERRORES,
        "nivel": "oficial",
        "titulo": "INE, TIC-H 2025, tabla 76849: errores estándar relativos de la utilización de TIC y del teletrabajo "
        "de las personas de 16 a 74 años, por comunidad autónoma; contraste del intervalo, no se publica",
        "url": f"{CSV_INE}/76849.csv",
        "licencia": LICENCIA_INE,
    },
    {
        "archivo": EPA_POR_OCUPACION,
        "nivel": "oficial",
        "titulo": "Eurostat, EPA 2025 (lfsa_egai2d): personas ocupadas de 15 a 74 años en España por grupo ISCO-08 de "
        "2 cifras, en miles; control del paso desde la CNO-11, no se publica",
        "url": f"{EUROSTAT}/{EPA_DATASET.lower()}?format=JSON&lang=EN&geo=ES&time=2025&age=Y15-74&sex=T&unit=THS_PER",
        "licencia": LICENCIA_EUROSTAT,
    },
]
NOMBRE_FUENTE: Final[str] = "INE · TIC-H 2025: uso de IA generativa por ocupación (microdatos y tabla 76444)"
# Fechas: resultados publicados el 20/11/2025 (nota de prensa TICH2025) y fichero de microdatos del 10/06/2026
# (cabecera Last-Modified del servidor del INE, consultada el 06/10/2026).
PUBLICADO: Final[str] = "20/11/2025"
MICRODATOS_DEL: Final[str] = "10/06/2026"
CONDICIONES_MICRODATOS: Final[str] = (
    "El INE no se responsabiliza de los resultados que los receptores de los datos obtengan a partir de estos "
    "ficheros basados en sus propios cálculos. Además, los receptores se comprometen a citar, en cualquier "
    "publicación obtenida a partir de ellos, al INE como fuente del dato primario (fuente: INE, www.ine.es), así como "
    "a que el grado de exactitud o fiabilidad de la información derivada por elaboración propia de los autores es de "
    "la exclusiva responsabilidad de estos."
)
CITA: Final[str] = (
    f"{CITA_INE}. Encuesta sobre Equipamiento y Uso de Tecnologías de Información y Comunicación en los Hogares "
    f"(TIC-H) 2025: cálculo propio con sus microdatos (fichero del {MICRODATOS_DEL}) y tabla 76444 (resultados "
    f"publicados el {PUBLICADO}). Fuente del dato primario: INE, www.ine.es."
)

ANIO: Final[str] = "2025"
# Número mínimo de entrevistas sin ponderar en cada grupo cuyo porcentaje se calcula.
MIN_MUESTRA: Final[int] = 100
# Grados de libertad del diseño para el intervalo de Korn–Graubard: secciones censales en muestra (unidades primarias)
# menos estratos. Las secciones las da la metodología de la TIC-H 2025 (INE, febrero de 2026, IV.2: 2.500 en España y
# 216 en Cataluña); el fichero público no identifica la sección, pero sí el estrato (`HABITAT_ESTRATO`, el tamaño del
# municipio dentro de cada comunidad, IV.1), y los estratos se cuentan en él. Una cifra de un subgrupo usa los grados
# del diseño de su territorio, como hacen por omisión Stata y SUDAAN con los dominios.
SECCIONES_EN_MUESTRA: Final[Mapping[str, int]] = {"espana": 2500, "cataluna": 216}
# Códigos del diseño de registro del INE (dr_TICHcuestionario_2025.json): no sabe, fuerzas armadas, sí y no.
NO_SABE: Final[str] = "99"
FUERZAS_ARMADAS: Final[str] = "0"
SI: Final[str] = "1"
NO: Final[str] = "6"
VARIABLE_USO: Final[str] = "IAG_TRAB"
ESTRATO: Final[str] = "HABITAT_ESTRATO"
# Contraste con los errores de muestreo que publica el INE (tabla 76849, método jackknife con las secciones): el INE no
# los publica para el uso de la IA ni por ocupación, así que se contrasta la variable de personas ocupadas que sí tiene,
# la posibilidad de teletrabajar (`TELETRAB` 1 o 2), en España y en cada comunidad.
VARIABLE_CONTRASTE: Final[str] = "TELETRAB"
SI_CONTRASTE: Final = ("1", "2")
FILA_CONTRASTE: Final[str] = "Personas ocupadas que tienen la posibilidad de teletrabajar parcial o totalmente"
TOTAL_NACIONAL: Final[str] = "Total Nacional"
EDAD_CONTRASTE: Final = (16, 74)
VARIABLES: Final = (
    "CCAA",
    ESTRATO,
    "EDAD",
    "OCUPACION",
    "OCUPACION1",
    "OCUPACION2",
    VARIABLE_USO,
    VARIABLE_CONTRASTE,
    "FACTOR_P",
)
# Grupos que publica el INE (tabla 76444) y la variable del microdato que los define.
GRUPOS_PUBLICADOS: Final[Mapping[str, tuple[str, str, str]]] = {
    "manual": ("OCUPACION1", SI, "Ocupación principal: Manual"),
    "no_manual": ("OCUPACION1", NO, "Ocupación principal: No Manual"),
    "tic": ("OCUPACION2", SI, "Ocupación principal: Trabajadores TIC"),
}
POBLACION_PUBLICADA: Final[str] = "Total Personas"
USO_POR_TRABAJO: Final[str] = "Uso de herramienta de IA generativa: por motivos profesionales (trabajo)"
TOTAL_DEL_GRUPO: Final[str] = "Total"
# El INE publica porcentajes con un decimal: el cálculo los reproduce al decimal.
MARGEN_PORCENTAJE: Final[float] = 0.05
# Los microdatos públicos suman unos 25.000 ocupados más que la tabla 76444 (el 0,1 %; la población TIC coincide al
# entero): la población de cada grupo se acepta con un 0,2 % de margen, y la diferencia se dice en el control.
MARGEN_POBLACION: Final[float] = 0.002
# La EPA codifica en la CNO-11, y su reparto en la ISCO-08 es el que da la correspondencia oficial, el camino de Faro;
# la TIC-H anota la ISCO-08 a 2 cifras en la entrevista. Contraste de la cuota de cada grupo dentro de su gran grupo,
# TIC-H frente a la EPA (Eurostat lfsa_egai2d, 2025): fuera de la mitad al doble, el grupo describe a otra gente que la
# que llega por la correspondencia, y el paso usa algo más amplio:
# - gran grupo 1, entero: la entrevista anota como directores generales (11, ×5,9) a empresarios con asalariados
#   que la correspondencia deja en el 14 (×0,49) o entre los propietarios del gran grupo 5;
# - gran grupo 4, entero: «administrativo» va a oficinistas (41, ×3,1), y la correspondencia lleva el CNO 4500 al 42
#   (×0,30) y los CNO 41xx al 43 (×0,28);
# - 25 y 35, en un bloque: «programador» va al 25 (×1,7), y la correspondencia lleva el CNO 3820 al 35 (×0,33); el
#   bloque cuadra (×1,05 en el total de ocupados).
GRANDES_GRUPOS_ENTEROS: Final = ("1", "4")
BLOQUES: Final[Mapping[str, str]] = {"25": "25+35", "35": "25+35"}
# La regla, con su alarma: un grupo que se da a 2 cifras, y cada bloque en el total de ocupados, tienen en la TIC-H
# entre la mitad y el doble de la cuota que tienen en la EPA.
RAZON_MAXIMA_DE_CUOTA: Final[float] = 2.0
