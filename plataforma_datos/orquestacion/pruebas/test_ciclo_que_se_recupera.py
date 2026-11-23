"""Una página de comprobación de Citilab se anota con su causa cerrada, distinta de la etapa rechazada."""

import unittest

from plataforma_datos.comun.nucleo import ErrorFuente
from plataforma_datos.cursos.fuentes.citilab.paginacion import totales_de_pagina
from plataforma_datos.orquestacion.ejecucion_observada import causa_de_salida


class PruebaPaginaDeComprobacion(unittest.TestCase):
    """Citilab responde 202 con una página HTML: causa propia, distinta de la etapa rechazada."""

    def test_pagina_html_con_estado_2xx_tiene_causa_propia(self) -> None:
        """La página se reconoce por su tipo o por su cuerpo y la orquestación la anota con su causa cerrada."""
        for cabeceras, cuerpo in (
            ({"Content-Type": "text/html; charset=UTF-8"}, b"<!DOCTYPE html><title>Un momento</title>"),
            ({}, b"  <html><body>comprobando</body></html>"),
        ):
            with self.subTest(cabeceras=cabeceras), self.assertRaises(ErrorFuente) as fallo:
                totales_de_pagina(cuerpo, cabeceras, 1)
            self.assertEqual(causa_de_salida(1, f"✗ {fallo.exception}"), "pagina-de-comprobacion")

    def test_json_no_valido_sigue_siendo_etapa_rechazada(self) -> None:
        """Un cuerpo que no es HTML ni JSON conserva la causa general."""
        with self.assertRaises(ErrorFuente) as fallo:
            totales_de_pagina(b"{roto", {"Content-Type": "application/json"}, 1)
        self.assertEqual(causa_de_salida(1, str(fallo.exception)), "etapa-rechazada")


if __name__ == "__main__":
    unittest.main()
