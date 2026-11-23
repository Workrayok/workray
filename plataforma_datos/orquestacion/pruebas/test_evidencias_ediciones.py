"""Regresión de las ediciones conservadas cuando una fuente devuelve un índice parcial."""

import hashlib
import json
import shutil
import tempfile
import unittest
from pathlib import Path

from plataforma_datos.orquestacion import evidencias_ediciones as pruebas
from plataforma_datos.orquestacion.archivos_de_generacion import GeneracionInvalida


class EvidenciasEdicionesTest(unittest.TestCase):
    """Un informe histórico conserva dos rutas por consulta y contenidos compartidos por varias ediciones."""

    def setUp(self) -> None:
        """Construye originales independientes de la copia sellada incompleta."""
        temporal = tempfile.TemporaryDirectory()
        self.addCleanup(temporal.cleanup)
        self.zona = Path(temporal.name).resolve()
        self.origen = self.zona / "original"
        self.copia = self.zona / "restaurada"
        self.informe = self.copia / pruebas.INFORME
        self.informe.parent.mkdir(parents=True)
        consultas = {}
        for nombre in ("indice", "difusiones", "centro", "colectivos"):
            consulta = {"http": 200, "consultado_utc": "2026-11-18T12:00:00Z"}
            for campo, carpeta, extension in (("cuerpo", "cuerpos", "body"), ("recibo", "recepciones", "json")):
                datos = (nombre + campo).encode()
                huella = hashlib.sha256(datos).hexdigest()
                relativa = f"{carpeta}/{huella}.{extension}"
                consulta[campo] = {"archivo": relativa, "sha256": huella}
                canal = "catalogos" if nombre == "indice" else "ediciones"
                ruta = self.origen / pruebas.BASE / canal / relativa
                ruta.parent.mkdir(parents=True, exist_ok=True)
                ruta.write_bytes(datos)
            consultas[nombre] = consulta
        self.validacion = {"cobertura": {"ediciones": 2}, "evidencias": {"101": consultas, "102": consultas}}
        self.informe.write_text(json.dumps(self.validacion))

    def test_rechaza_una_ruta_ajena_en_el_informe(self) -> None:
        """Una evidencia que apunta fuera de su carpeta no se admite como referencia."""
        self.validacion["evidencias"]["101"]["indice"]["recibo"]["archivo"] = "../desvio"
        self.informe.write_text(json.dumps(self.validacion))
        with self.assertRaises(GeneracionInvalida):
            pruebas.referencias(self.copia)

    def test_una_generacion_nueva_verifica_tambien_la_consulta_reutilizable(self) -> None:
        """Un metadato ya probado por el índice forma parte del inventario aunque no se publique en la ficha."""
        shutil.copytree(self.origen / pruebas.BASE, self.copia / pruebas.BASE)
        base = self.copia / pruebas.BASE / "ediciones"
        sha = hashlib.sha256(b"metadato").hexdigest()
        ruta = base / "metadatos" / f"{sha}.json"
        ruta.parent.mkdir()
        ruta.write_bytes(b"metadato")
        indice = base / "procedencia.json"
        indice.write_text(
            json.dumps(
                {
                    "schema_version": 1,
                    "fuente_id": "fundae",
                    "indice": {},
                    "especialidades": [{"metadatos": {"archivo": f"metadatos/{sha}.json", "sha256": sha}}],
                }
            )
        )
        rutas = pruebas.archivos(self.copia)
        self.assertIn(ruta.relative_to(self.copia).as_posix(), rutas)
        self.assertIn(indice.relative_to(self.copia).as_posix(), rutas)
        ruta.unlink()
        with self.assertRaises(FileNotFoundError):
            pruebas.archivos(self.copia)
