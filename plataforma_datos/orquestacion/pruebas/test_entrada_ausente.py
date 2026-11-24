"""Un dato de partida ausente se explica solo: en inglés y en una línea, con su ruta y qué hacer."""

import contextlib
import io
import pickle
import tempfile
import unittest
from pathlib import Path

from plataforma_datos.comun import entrada_salida, red
from plataforma_datos.comun.nucleo import (
    GUIA_DE_ENTRADAS,
    MARCA_DE_ENTRADA_AUSENTE,
    EntradaAusente,
    FormatoInesperado,
    motivo_de_entrada_ausente,
)
from plataforma_datos.cursos import operacion_fuente
from plataforma_datos.orquestacion import actualizar, ordenes
from plataforma_datos.orquestacion.ejecucion_observada import causa_de_salida
from plataforma_datos.orquestacion.formas_del_diario import CAUSA_DE_ETAPA

PROCEDENCIA = "var/actualizacion/originales/fuente-sin-originales/procedencia.json"


class PruebaMotivoComun(unittest.TestCase):
    """Las fuentes y el catálogo de cursos dicen qué falta con el mismo mensaje."""

    def test_el_motivo_dice_que_falta_que_hacer_y_donde_leerlo(self) -> None:
        """Empieza por la marca común, nombra lo que falta y termina en la guía de datos."""
        self.assertEqual(
            motivo_de_entrada_ausente("var/x.json", "Save it."),
            f"missing input: var/x.json. Save it. See {GUIA_DE_ENTRADAS}.",
        )

    def test_el_error_se_copia_y_se_reconstruye_como_cualquier_excepcion(self) -> None:
        """Con otro prefijo (`type(error)(texto)`) o desde sus `args` conserva su clase y la marca común."""
        error = EntradaAusente("var/x.json", "Save it.")
        for copia in (type(error)(f"enlaces: {error}"), pickle.loads(pickle.dumps(error))):
            with self.subTest(copia=str(copia)):
                self.assertIsInstance(copia, EntradaAusente)
                self.assertIn(f"{MARCA_DE_ENTRADA_AUSENTE}var/x.json. Save it.", str(copia))
        self.assertEqual(str(pickle.loads(pickle.dumps(error))), str(error))

    def test_un_original_guardado_a_mano_ausente_dice_como_guardarlo(self) -> None:
        """Sin la procedencia de una fuente de descarga manual, el error dice cuál falta y cómo se guarda a mano."""
        salida = io.StringIO()
        with contextlib.redirect_stdout(salida), self.assertRaises(EntradaAusente) as fallo:
            red.aviso_descarga_manual("fuente-sin-originales", "Se guardan a mano.")
        motivo = str(fallo.exception)
        self.assertTrue(motivo.startswith(f"{MARCA_DE_ENTRADA_AUSENTE}{PROCEDENCIA}, the record of the originals"))
        self.assertIn("saved by hand", motivo)
        self.assertIn("record its address, date and SHA-256", motivo)
        self.assertIn("restore var/ from an operating generation", motivo)
        self.assertNotIn("\n", motivo)

    def test_una_ruta_de_var_ausente_dice_como_recuperarla(self) -> None:
        """`requerir` nombra la ruta relativa y las tres maneras de que exista; fuera de var/, revisar la ruta."""
        with self.assertRaises(EntradaAusente) as fallo:
            entrada_salida.requerir(entrada_salida.carpetas("fuente-sin-originales").original / "procedencia.json")
        self.assertEqual(
            str(fallo.exception),
            motivo_de_entrada_ausente(PROCEDENCIA, entrada_salida.que_hacer_si_falta(PROCEDENCIA)),
        )
        self.assertIn("generacion_operativa restaurar", str(fallo.exception))
        self.assertIn("restore the file from the repository", entrada_salida.que_hacer_si_falta("config/x.json"))

    def test_el_catalogo_sin_admitir_dice_que_falta_su_admision(self) -> None:
        """El catálogo conserva su tipo de error (lo leen como admisión que no se reproduce) y el motivo común."""
        with tempfile.TemporaryDirectory() as temporal, self.assertRaises(FormatoInesperado) as fallo:
            operacion_fuente.conocidos("fundae", Path(temporal))
        motivo = str(fallo.exception)
        self.assertTrue(motivo.startswith(MARCA_DE_ENTRADA_AUSENTE))
        self.assertIn("var/actualizacion/validados/catalogo-cursos/validacion.json, the explicit admission", motivo)
        self.assertIn("never creates it", motivo)


class PruebaSalidaEnVivo(unittest.TestCase):
    """La actualización dice en vivo la causa real de un paso que falla, y no repite lo que esperar no arregla."""

    ORDEN = actualizar.Orden("consorci · descargar", ["x"], "consorci", "descargar")

    def ejecutar(self, salida_de_la_orden: str) -> tuple[str, int]:
        """Ejecuta una descarga que siempre falla con esa salida.

        Returns:
            Lo que la actualización escribió en vivo y cuántas veces ejecutó la orden.
        """
        llamadas = []

        def falla(orden: list[str], _area: Path) -> actualizar.Resultado:
            llamadas.append(orden)
            return actualizar.Resultado(1, salida_de_la_orden)

        vivo = io.StringIO()
        with contextlib.redirect_stdout(vivo):
            actualizar.ejecutar_pasos(Path(), falla, [self.ORDEN], actualizar.Opciones(pausa=0, reintento=0))
        return vivo.getvalue(), len(llamadas)

    def test_la_etapa_sin_su_dato_de_partida_lo_dice_en_vivo_y_no_se_repite(self) -> None:
        """La línea de error de la etapa llega entera a la salida en vivo, y la descarga no se repite."""
        ruta = entrada_salida.carpetas("fuente-sin-originales").original / "procedencia.json"
        error = io.StringIO()
        with contextlib.redirect_stderr(error):
            self.assertEqual(ordenes.con_motivo(lambda: entrada_salida.requerir(ruta)), 1)
        vivo, veces = self.ejecutar(f"consorci: se guarda a mano.\n{error.getvalue()}")
        self.assertEqual(veces, 1)
        self.assertEqual(
            vivo.splitlines()[-1], f"   red (exit code 1): {error.getvalue().strip().removeprefix('Error: ')}"
        )
        self.assertIn(f"red (exit code 1): {MARCA_DE_ENTRADA_AUSENTE}{PROCEDENCIA}.", vivo)
        self.assertNotIn("retrying", vivo)

    def test_otro_fallo_se_repite_diciendo_su_ultima_linea_de_error(self) -> None:
        """Un fallo de red se repite una vez y cada intento dice su última línea de error."""
        vivo, veces = self.ejecutar("Descargando…\nError: HTTP Error 503: Service Unavailable\n")
        self.assertEqual(veces, 2)
        self.assertEqual(
            vivo.splitlines()[1:],
            [
                "   fails: HTTP Error 503: Service Unavailable (retrying in 0 s)",
                "   red (exit code 1): HTTP Error 503: Service Unavailable",
            ],
        )

    def test_sin_linea_de_error_vale_la_ultima_y_una_salida_vacia_lo_dice(self) -> None:
        """La causa es la última línea si la etapa no escribe «Error: », y se recorta a su cota."""
        self.assertEqual(actualizar.causa_en_una_linea("uno\ndos\n\n"), "dos")
        self.assertEqual(actualizar.causa_en_una_linea(""), "the stage wrote no error line")
        larga = actualizar.causa_en_una_linea("Error: " + "x" * 2000)
        self.assertEqual(len(larga), actualizar.MAX_CAUSA_EN_VIVO)
        self.assertTrue(larga.endswith("…"))


class PruebaRegistro(unittest.TestCase):
    """El registro anota la entrada ausente con su causa cerrada, sin la ruta."""

    def test_la_causa_cerrada_es_entrada_ausente(self) -> None:
        """«entrada-ausente», distinta de la etapa rechazada, y admitida por la forma del diario."""
        causa = causa_de_salida(1, f"Error: {EntradaAusente(PROCEDENCIA, 'Save it.')}")
        self.assertEqual(causa, "entrada-ausente")
        self.assertIsNotNone(CAUSA_DE_ETAPA.fullmatch(causa))
        self.assertEqual(causa_de_salida(1, "Error: otra cosa"), "etapa-rechazada")


if __name__ == "__main__":
    unittest.main()
