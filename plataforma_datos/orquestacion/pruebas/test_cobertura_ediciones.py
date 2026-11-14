"""Catálogos y originales de cada edición deben pertenecer a la misma consulta admitida."""

import copy
import hashlib
import json
import tempfile
import unittest
from pathlib import Path

import plataforma_datos.comun.fuentes.nombres.lector as nombres
import plataforma_datos.ia_y_trabajo.fuentes.ia_nacional_bra.lector as ia_nacional_bra
import plataforma_datos.ia_y_trabajo.fuentes.ia_nacional_gbr.lector as ia_nacional_gbr
import plataforma_datos.ia_y_trabajo.fuentes.tich.lector as tich
import plataforma_datos.ia_y_trabajo.pruebas.test_tic_llars as test_tic_llars
import plataforma_datos.mercado.fuentes.salarios.lector as salarios
from plataforma_datos.comun.observacion_remota import identidad_recurso
from plataforma_datos.comun.pruebas.test_ediciones_nombres import catalogo as catalogo_nombres
from plataforma_datos.ia_y_trabajo.pruebas.test_ediciones_nacionales import CETIC, ONS
from plataforma_datos.ia_y_trabajo.pruebas.test_ediciones_tich import catalogo as catalogo_tich
from plataforma_datos.mercado.pruebas.test_ediciones_salarios import catalogo as catalogo_salarios
from plataforma_datos.orquestacion import cobertura_ediciones as cobertura
from plataforma_datos.orquestacion.pruebas import test_seguimiento_catalogos

CATALOGOS = {
    "tich": catalogo_tich().encode(),
    "salarios": catalogo_salarios(),
    "tic_llars": test_tic_llars.PruebaDescubrimientoTicLlars.CATALOGO.encode(),
    "nombres": catalogo_nombres(),
    "ia_nacional_gbr": ONS,
    "ia_nacional_bra": CETIC,
}
INSTANTE = "2026-10-17T08:00:00Z"


def sha(contenido: bytes) -> str:
    """Identifica el cuerpo conservado por la fixture.

    Returns:
        SHA256 hexadecimal de sus bytes completos.
    """
    return hashlib.sha256(contenido).hexdigest()


class PruebaCoberturaEdiciones(unittest.TestCase):
    """Ejercita los contratos reales sin red ni dependencia de las capturas operativas."""

    def crear(self, fuente: str) -> None:
        """Construye una captura íntegra e independiente para un intento sintético."""
        temporal = tempfile.TemporaryDirectory()
        self.addCleanup(temporal.cleanup)
        self.raiz = Path(temporal.name)
        nombre, catalogo, archivos = cobertura.CONTRATOS[fuente]
        self.carpeta = self.raiz / "var/actualizacion/originales" / nombre
        self.carpeta.mkdir(parents=True)
        self.procedencia = {"descubrimiento": [], "archivos": []}
        self.evidencia = {
            "version": 2,
            "fuente": fuente,
            "intento": "ediciones_93",
            "comienzo_utc": INSTANTE,
            "fin_utc": "2026-10-17T08:02:00Z",
            "peticiones": [],
        }
        if fuente == "tich":
            self.procedencia["edicion"] = tich.edicion_del_catalogo(CATALOGOS[fuente].decode())
        elif fuente == "salarios":
            self.procedencia["edicion"] = salarios.edicion_del_catalogo(CATALOGOS[fuente])
        elif fuente == "nombres":
            self.procedencia["edicion"] = nombres.edicion_del_catalogo(CATALOGOS[fuente])
        elif fuente == "ia_nacional_gbr":
            self.procedencia["edicion"] = ia_nacional_gbr.edicion_del_catalogo(CATALOGOS[fuente])
        elif fuente == "ia_nacional_bra":
            self.procedencia["edicion"] = ia_nacional_bra.edicion_del_catalogo(CATALOGOS[fuente])
        for indice, archivo in enumerate((catalogo, *archivos)):
            contenido = CATALOGOS[fuente] if indice == 0 else f"original {indice}".encode()
            url = archivo["url"]
            final = url.replace("/js/", "/jsCache/", 1) if "/DATOS_TABLA/" in url else url
            (self.carpeta / archivo["archivo"]).write_bytes(contenido)
            grupo = "archivos" if indice else "descubrimiento"
            self.procedencia[grupo].append(
                {
                    "archivo": archivo["archivo"],
                    "url": url,
                    "url_final": final,
                    "bytes": len(contenido),
                    "sha256": sha(contenido),
                    "descargado_utc": "2026-10-01T08:00:00Z",
                }
            )
            self.evidencia["peticiones"].append(
                {
                    "recurso_sha256": identidad_recurso(url),
                    "url_final_sha256": sha(final.encode()),
                    "respuesta_sha256": sha(contenido),
                    "bytes": len(contenido),
                    "original_sha256": sha(contenido),
                    "original_bytes": len(contenido),
                    "completado_utc": INSTANTE,
                }
            )
        self.guardar()

    def guardar(self) -> None:
        """Escribe solo la procedencia de esta fixture."""
        (self.carpeta / "procedencia.json").write_text(json.dumps(self.procedencia), encoding="utf-8")

    def test_consulta_completa_sin_renovar_fechas_de_originales(self) -> None:
        """Unos bytes ya conservados pueden haberse comprobado de nuevo; su antigüedad no se reescribe."""
        for fuente in CATALOGOS:
            with self.subTest(fuente=fuente):
                self.crear(fuente)
                anterior = (self.carpeta / "procedencia.json").read_bytes()
                self.assertTrue(cobertura.comprobada(self.raiz, self.evidencia))
                self.assertEqual((self.carpeta / "procedencia.json").read_bytes(), anterior)

    def test_sin_catalogo_sin_original_o_sin_vinculo_no_se_acredita(self) -> None:
        """Cada recurso es necesario una sola vez, tanto índice como datos de la edición."""
        for fuente in CATALOGOS:
            self.crear(fuente)
            for indice in range(len(self.evidencia["peticiones"])):
                for campo in (None, "respuesta_sha256", "original_sha256", "url_final_sha256", "recurso_sha256"):
                    caso = copy.deepcopy(self.evidencia)
                    if campo is None:
                        caso["peticiones"].pop(indice)
                    else:
                        caso["peticiones"][indice][campo] = "0" * 64
                    with self.subTest(fuente=fuente, indice=indice, campo=campo):
                        self.assertFalse(cobertura.comprobada(self.raiz, caso))
            self.procedencia.pop("descubrimiento")
            self.guardar()
            self.assertFalse(cobertura.comprobada(self.raiz, self.evidencia))

    def test_sucesora_con_huellas_coherentes_no_acredita_contrato_antiguo(self) -> None:
        """No basta con declarar el año conocido ni con recalcular hashes de un catálogo más reciente."""
        for fuente in CATALOGOS:
            with self.subTest(fuente=fuente):
                self.crear(fuente)
                cuerpo = CATALOGOS[fuente].replace(b"2025", b"2026").replace(b"ticll25", b"ticll26")
                if fuente == "salarios":
                    cuerpo = catalogo_salarios(2026, publicado="23/09/2028")
                elif fuente == "ia_nacional_gbr":
                    cuerpo = CATALOGOS[fuente].replace(b"2023to2026", b"2023to2027").replace(b"20260720", b"20270720")
                registro = self.procedencia["descubrimiento"][0]
                (self.carpeta / registro["archivo"]).write_bytes(cuerpo)
                registro.update(bytes=len(cuerpo), sha256=sha(cuerpo))
                self.evidencia["peticiones"][0].update(
                    bytes=len(cuerpo),
                    original_bytes=len(cuerpo),
                    respuesta_sha256=sha(cuerpo),
                    original_sha256=sha(cuerpo),
                )
                self.guardar()
                self.assertFalse(cobertura.comprobada(self.raiz, self.evidencia))

    def test_duplicados_tipos_rutas_y_metodos_no_reciben_cobertura(self) -> None:
        """Ni la ambigüedad del inventario ni otro método HTTP se equiparan a la consulta esperada."""
        for fuente in CATALOGOS:
            self.crear(fuente)
            for cambio in ("duplicada", "extra", "post", "tamano", "version"):
                caso = copy.deepcopy(self.evidencia)
                if cambio == "duplicada":
                    caso["peticiones"][-1] = caso["peticiones"][0]
                elif cambio == "extra":
                    caso["peticiones"].append(caso["peticiones"][0])
                elif cambio == "post":
                    url = cobertura.CONTRATOS[fuente][1]["url"]
                    caso["peticiones"][0]["recurso_sha256"] = identidad_recurso(url, "POST")
                elif cambio == "tamano":
                    caso["peticiones"][0]["original_bytes"] = True
                else:
                    caso["version"] = True
                with self.subTest(fuente=fuente, cambio=cambio):
                    self.assertFalse(cobertura.comprobada(self.raiz, caso))
            for grupo in ("archivos", "descubrimiento"):
                anterior = copy.deepcopy(self.procedencia)
                self.procedencia[grupo].append(self.procedencia[grupo][0])
                self.guardar()
                self.assertFalse(cobertura.comprobada(self.raiz, self.evidencia))
                self.procedencia = anterior
            self.procedencia["descubrimiento"][0]["archivo"] = "../ajeno"
            self.guardar()
            self.assertFalse(cobertura.comprobada(self.raiz, self.evidencia))

    def test_integracion_exige_admision_y_consulta_completa(self) -> None:
        """El registro durable no da fecha nueva a una copia local, parcial o rechazada."""
        control = test_seguimiento_catalogos.PruebaSeguimientoCatalogos()
        for fuente in CATALOGOS:
            for variante in ("completo", "rechazado", "parcial", "local", "etapa-fallida"):
                with self.subTest(fuente=fuente, variante=variante):
                    self.crear(fuente)
                    control.comprobar(fuente, variante, self.raiz, self.evidencia)

    def test_edicion_declarada_conserva_identidad_y_tipos_del_catalogo(self) -> None:
        """Un año igual por coerción numérica no es el registro tipado emitido por el lector."""
        for fuente, campo, valor in (
            ("salarios", "anio", 2022.0),
            ("tich", "anio_resultados", 2025.0),
            ("tich", "anio_microdatos", 2025.0),
            ("salarios", "publicado", "24/09/2024"),
            ("tich", "url_microdatos", "https://ajeno.example/datos_2025.zip"),
            ("nombres", "fecha_datos", "01/01/2026"),
            ("nombres", "publicado", "24/04/2026"),
            ("ia_nacional_gbr", "url", ia_nacional_gbr.ARTICULO + "-otra"),
            ("ia_nacional_gbr", "publicado", "2026-07-21"),
            ("ia_nacional_bra", "anio", 2025.0),
        ):
            with self.subTest(fuente=fuente, campo=campo):
                self.crear(fuente)
                self.procedencia["edicion"][campo] = valor
                self.guardar()
                self.assertFalse(cobertura.comprobada(self.raiz, self.evidencia))


if __name__ == "__main__":
    unittest.main()
