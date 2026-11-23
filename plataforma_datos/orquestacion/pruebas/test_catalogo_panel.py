"""Metadatos del panel procedentes de fichas, separados de la ejecución y de la entrega activa."""

import tempfile
import unittest
from datetime import UTC, datetime
from pathlib import Path

from plataforma_datos.orquestacion import estado_panel
from plataforma_datos.orquestacion.modulos import PRODUCTORES_CANDIDATOS, PRODUCTORES_LOCALES
from plataforma_datos.orquestacion.piezas_de_la_actualizacion import FUENTES


class PruebaCatalogoPanel(unittest.TestCase):
    """La observación añade identidad sin inventar consultas ni promover candidatas."""

    def test_v4_sin_registro_conserva_desconocidos_y_candidatos_separados(self) -> None:
        """Un directorio vacío no tiene fallos remotos ni comprobaciones positivas implícitas."""
        with tempfile.TemporaryDirectory() as temporal:
            raiz = Path(temporal)
            fichas = raiz / "var/actualizacion/preparados/abierta/fichas.json"
            fichas.parent.mkdir(parents=True)
            fichas.write_text('{"fichas": [], "plataformas": {}}')
            datos = estado_panel.estado_panel(raiz, datetime(2026, 10, 23, tzinfo=UTC))
        self.assertEqual(datos["version"], 5)
        activos = {f["id"] for f in datos["catalogoFuentes"] if f["modalidad"] == "operativa"}
        self.assertEqual(activos, set(FUENTES))
        candidatos = {f["id"] for f in datos["catalogoFuentes"] if f["modalidad"] == "candidata"}
        self.assertEqual(candidatos, {p.id for p in PRODUCTORES_CANDIDATOS})
        locales = {f["id"] for f in datos["catalogoFuentes"] if f["modalidad"] == "productor-local"}
        self.assertEqual(locales, {p.productor.id for p in PRODUCTORES_LOCALES})
        self.assertTrue(all(f["nombre"] and f["tema"] for f in datos["catalogoFuentes"]))
        self.assertTrue(all(f["ultimaOperacion"] is None for f in datos["fuentes"]))
        self.assertTrue(all(c["ultimaComprobacion"] is None for c in datos["comprobaciones"]["conjuntos"]))
