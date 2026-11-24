"""El consenso se recalcula sin los métodos que no se publican, solo si el cálculo de partida se reproduce."""

import copy
import json
import tempfile
import unittest
from datetime import date
from pathlib import Path
from typing import Any

from plataforma_datos.comun.entrada_salida import original, sha256
from plataforma_datos.comun.nucleo import FormatoInesperado
from plataforma_datos.orquestacion.exportacion import consenso_de_metodos as consenso


def ficha(autor: str) -> dict[str, Any]:
    """La ficha de un método de prueba.

    Returns:
        Autor, año y licencia.
    """
    return {"autor": autor, "anio": 2025, "licencia": "CC BY 4.0"}


def calculo_de_partida() -> dict[str, Any]:
    """Un cálculo de partida con la OIT, dos métodos publicados y uno que no se publica.

    Returns:
        El cálculo, coherente con sus percentiles.
    """
    percentiles = {"oit": 58.4, "microsoft": 84.0, "anthropic": 50.0, "cambra_odee": 61.7}
    tercios = {"oit": "medio", "microsoft": "alto", "anthropic": "medio", "cambra_odee": "medio"}
    return {
        "fecha": "2026-10-21",
        "metodos": {metodo: ficha(metodo) for metodo in percentiles},
        "correspondencia": {
            "soc2010_isco08": "IBS",
            "cno11_isco08": "CNO-11",
            "vias_por_metodo": {"microsoft": {"directa": 1}, "cambra_odee": {"directa": 1}},
        },
        "calculo": "Percentil sin ponderar en el fichero de cada autor.",
        "ocupaciones": {
            "1111": {
                "titulo_en": "Legislators",
                "tercio_oit": "medio",
                "percentiles": percentiles,
                "tercios": tercios,
                "coinciden": 2,
                "con_dato": 3,
                "coinciden_sin_cambra": 1,
                "con_dato_sin_cambra": 2,
                "codigos_origen": {"microsoft": ["11-1031"], "anthropic": ["11-1031"], "cambra_odee": ["111"]},
            }
        },
    }


class PruebaRecalculo(unittest.TestCase):
    """Mismo percentil y tercios; el recuento se hace de nuevo con los métodos publicados."""

    def test_quita_el_metodo_no_publicado_y_vuelve_a_contar(self) -> None:
        """Sin cambra_odee: sus percentiles, tercios, códigos y correspondencia se van y el recuento baja."""
        partida = calculo_de_partida()
        antes = copy.deepcopy(partida)
        nuevo = consenso.recalcular(partida)
        fila = nuevo["ocupaciones"]["1111"]
        self.assertEqual((fila["coinciden"], fila["con_dato"]), (1, 2))
        self.assertEqual(set(fila["tercios"]), {"oit", "microsoft", "anthropic"})
        self.assertEqual(fila["percentiles"], {"oit": 58.4, "microsoft": 84.0, "anthropic": 50.0})
        self.assertEqual(set(fila["codigos_origen"]), {"microsoft", "anthropic"})
        self.assertNotIn("coinciden_sin_cambra", fila)
        self.assertEqual(set(nuevo["metodos"]), {"oit", "microsoft", "anthropic"})
        self.assertEqual(
            nuevo["correspondencia"], {"soc2010_isco08": "IBS", "vias_por_metodo": {"microsoft": {"directa": 1}}}
        )
        self.assertNotIn("cambra", json.dumps(nuevo))
        self.assertEqual(partida, antes)

    def test_el_tercio_sale_del_percentil_con_sus_cortes(self) -> None:
        """Alto desde 66,67 y bajo hasta 33,33, ambos incluidos."""
        self.assertEqual([consenso.tercio(p) for p in (66.67, 66.66, 33.34, 33.33)], ["alto", "medio", "medio", "bajo"])

    def test_un_calculo_que_no_se_reproduce_no_se_recalcula(self) -> None:
        """Un recuento o un tercio que no sale de sus datos detiene el recálculo con la ocupación."""
        for campo, valor in (("coinciden", 3), ("tercio_oit", "alto")):
            partida = calculo_de_partida()
            partida["ocupaciones"]["1111"][campo] = valor
            with self.subTest(campo=campo), self.assertRaisesRegex(FormatoInesperado, "1111"):
                consenso.recalcular(partida)
        partida = calculo_de_partida()
        partida["ocupaciones"]["1111"]["percentiles"]["microsoft"] = 10.0
        with self.assertRaisesRegex(FormatoInesperado, "no sale de su percentil"):
            consenso.recalcular(partida)

    def test_un_metodo_sin_motivo_de_retirada_no_desaparece_en_silencio(self) -> None:
        """Un método que no se publica y no tiene motivo declarado detiene el recálculo con su nombre."""
        partida = calculo_de_partida()
        partida["metodos"]["cedido"] = ficha("cedido")
        with self.assertRaisesRegex(FormatoInesperado, "motivo de retirada: cedido"):
            consenso.recalcular(partida)

    def test_escribe_el_calculo_y_su_procedencia_con_las_dos_huellas(self) -> None:
        """La procedencia registra la huella del cálculo escrito y la del de partida, y `original` la comprueba."""
        with tempfile.TemporaryDirectory() as temporal:
            carpeta = Path(temporal)
            partida = carpeta / "partida.json"
            partida.write_text(json.dumps(calculo_de_partida()), encoding="utf-8")
            destino = consenso.escribir(partida, carpeta / "metodos", date(2026, 11, 24))
            documento = json.loads((carpeta / "metodos" / "procedencia.json").read_text(encoding="utf-8"))
            self.assertEqual(documento["partida"]["sha256"], sha256(partida))
            self.assertEqual(documento["archivos"][0]["sha256"], sha256(destino))
            self.assertEqual(documento["archivos"][0]["calculado"], "2026-11-24")
            self.assertIn("cambra_odee: su puntuación", documento["nota"])
            self.assertNotIn("cambra", documento["cita"] + documento["licencia"])
            self.assertEqual(original("metodos", consenso.ARCHIVO, carpeta / "metodos"), destino)
            with self.assertRaisesRegex(FormatoInesperado, "no puede ser el cálculo de partida"):
                consenso.escribir(destino, carpeta / "metodos", date(2026, 11, 24))


if __name__ == "__main__":
    unittest.main()
