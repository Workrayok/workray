"""Regresiones de entradas defectuosas y aislamiento de los resultados de TIC-H."""

import json
import tempfile
import unittest
from pathlib import Path
from unittest import mock

import plataforma_datos.ia_y_trabajo.fuentes.tich.lector as tich
from plataforma_datos.comun.nucleo import Controles, FormatoInesperado


class PruebaGuardasTich(unittest.TestCase):
    """Los bordes de entrada fallan con motivo y los contenedores devueltos no alteran las reglas."""

    def test_mediana_sin_valores_falla_con_motivo_y_conserva_los_casos_validos(self) -> None:
        """Una lista vacía no tiene mediana; los casos unitario, impar y par mantienen sus cifras."""
        with self.assertRaisesRegex(FormatoInesperado, "no hay valores.*mediana"):
            tich._mediana(iter(()))
        for valores, esperado in (([0.67], 0.67), ([0.25, 0.8, 0.6], 0.6), ([0.7, 0.6], 0.65)):
            with self.subTest(valores=valores):
                self.assertEqual(tich._mediana(iter(valores)), esperado)

    def test_contraste_sin_areas_comunes_falla_con_motivo(self) -> None:
        """No se calculan medianas ni un contraste favorable sin áreas comparables."""
        with self.assertRaisesRegex(FormatoInesperado, "no hay áreas comunes"):
            tich._contraste_errores_ine(Controles(), {}, {tich.TOTAL_NACIONAL: 0.5})

    def test_contraste_no_divide_por_un_error_kish_no_positivo_o_no_finito(self) -> None:
        """Un denominador inutilizable detiene el contraste con su área y sin fabricar una razón."""
        for valor in (0.0, -0.1, float("nan"), float("inf")):
            for campo in ("cv_kish_pct", "error_kish_puntos"):
                calculado = {tich.TOTAL_NACIONAL: {"cv_kish_pct": 1.0, "error_kish_puntos": 1.0}}
                calculado[tich.TOTAL_NACIONAL][campo] = valor
                with (
                    self.subTest(valor=valor, campo=campo),
                    self.assertRaisesRegex(FormatoInesperado, "error de Kish.*finito y positivo"),
                ):
                    tich._contraste_errores_ine(Controles(), calculado, {tich.TOTAL_NACIONAL: 0.5})

    def test_acepta_un_iterador_de_respuestas_afirmativas(self) -> None:
        """La pertenencia se aplica por igual a todas las filas, aunque los códigos lleguen en un iterador."""
        filas = [{"FACTOR_P": "1", "uso": "1"}] * 2
        self.assertEqual(tich.proporcion_ponderada(filas, "uso", iter(["1"])), (1.0, 2.0))

    def test_sin_personas_o_pesos_validos_no_se_estima(self) -> None:
        """Una muestra vacía o un peso no positivo, no finito o no numérico se rechazan con motivo."""
        for filas in ([], *([{"FACTOR_P": peso, "uso": "1"}] for peso in ("0", "-1", "nan", "inf", "x"))):
            with self.subTest(filas=filas), self.assertRaises(FormatoInesperado):
                tich.proporcion_ponderada(filas, "uso")

    def test_csv_corto_se_rechaza_con_archivo_y_fila(self) -> None:
        """Una fila que no trae sus cuatro columnas se rechaza antes de indexarla."""
        with tempfile.TemporaryDirectory() as temporal:
            ruta = Path(temporal) / "tabla.csv"
            ruta.write_text("a;b;c;d\nTotal Nacional;\n", encoding="utf-8")
            with (
                mock.patch.object(tich, "original", return_value=ruta),
                self.assertRaisesRegex(FormatoInesperado, "tabla.csv: fila 2"),
            ):
                tich._tabla_publicada("tabla.csv")

    def test_cifra_no_numerica_se_rechaza_con_su_tabla(self) -> None:
        """Una marca no numérica se explica como error de la tabla, sin un ValueError suelto."""
        for nombre, funcion, fila in (
            (tich.TABLA_ERRORES, tich._publicadas_errores, [tich.TOTAL_NACIONAL, "", tich.FILA_CONTRASTE, ".."]),
            (
                tich.TABLA_USO,
                tich._publicadas_uso,
                [tich.POBLACION_PUBLICADA, "Ocupación principal: Manual", "Total", ".."],
            ),
        ):
            with (
                self.subTest(tabla=nombre),
                mock.patch.object(tich, "_tabla_publicada", return_value=[fila]),
                self.assertRaisesRegex(FormatoInesperado, nombre),
            ):
                funcion()

    def test_jsonstat_denso_y_disperso_dan_la_misma_epa(self) -> None:
        """JSON-stat admite listas densas y objetos dispersos; ambos conservan cifras y orden."""
        base = {
            "extension": {"id": tich.EPA_DATASET},
            "dimension": {"isco08": {"category": {"index": {"OC23": 0, "OC24": 1}}}},
        }
        with tempfile.TemporaryDirectory() as temporal:
            ruta = Path(temporal) / "epa.json"
            for valores in ({"0": 50.0, "1": None}, [50.0, None]):
                ruta.write_text(json.dumps({**base, "value": valores}), encoding="utf-8")
                with self.subTest(valores=valores), mock.patch.object(tich, "original", return_value=ruta):
                    self.assertEqual(tich._epa_por_isco2(), {"23": 50.0})

    def test_grupo_publicado_sin_cifra_registra_el_control_fallido(self) -> None:
        """Si un grupo no alcanza la muestra, el contraste falla con su nombre, sin KeyError."""
        controles = Controles()
        tich._controles_publicadas(
            controles,
            {"espana_grupos": {"manual": {"muestra": 99}}},
            {"uso": {"manual": {"poblacion": 100, "pct": 10}}},
        )
        self.assertEqual(len(controles.fallidos), 1)
        self.assertIn("manual", controles.fallidos[0])

    def test_el_conjunto_no_comparte_el_diccionario_de_bloques(self) -> None:
        """Modificar un conjunto devuelto no cambia la regla que se aplicará a la siguiente preparación."""
        niveles = (
            "espana_isco2",
            "espana_isco1",
            "espana_bloques",
            "espana_grupos",
            "cataluna_isco1",
            "cataluna_grupos",
        )
        preparado = {"estimaciones": dict.fromkeys(niveles, {}), "clases_por_isco2": {}}
        with mock.patch.object(tich, "BLOQUES", {"25": "25+35"}):
            conjunto = tich._conjunto_validado(preparado, {})
            conjunto["bloque_por_isco2"]["25"] = "alterado"
            self.assertEqual(tich.BLOQUES, {"25": "25+35"})


if __name__ == "__main__":
    unittest.main()
