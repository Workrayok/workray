"""Pruebas de fundae.py: los hechos de una edición, sin contactos, y los controles de la validación."""

import copy
import io
import unittest
from contextlib import redirect_stdout

import plataforma_datos.cursos.fuentes.fundae.lector as fundae
from plataforma_datos.comun.nucleo import Controles, FormatoInesperado

EDICION = 3177
CODIGO = "IFCT0049"
PROGRAMA = "https://www.fundae.es/docs/default-source/especialidades/IFCT0049.pdf"


def fila(edicion: int = EDICION) -> dict[str, object]:
    """Una difusión como la publica la API, con los contactos que Faro no guarda.

    Returns:
        La fila de la difusión.
    """
    return {
        "cifEntidadFormadora": "B00000000",
        "entidadFormadora": "ESCUELA  DE PRUEBA, SL",
        "telefonoContacto": "910000000",
        "emailContactoEntidad": "persona@ejemplo.es",
        "domicilio": "CL DE PRUEBA 1",
        "idDifusionAccionFormativa": edicion,
        "fechaPreinscripcionInicio": "2026-09-01T00:00:00",
        "fechaPreinscripcionFin": "2026-10-31T00:00:00",
    }


def centro() -> dict[str, object]:
    """La respuesta de la entidad: su difusión y la ficha del curso, con el sector de la entidad.

    Returns:
        La respuesta, como la publica la API.
    """
    return {
        "centrosRFO": [fila()],
        "curso": {
            "codigoTitulacion": CODIGO,
            "idModalidad": fundae.TELEFORMACION,
            "denominacion": "CHATGPT E  INTELIGENCIA ARTIFICAL",
            "descripcionEstructurasSectoriales": "INTERSECTORIAL",
            "descripcionNivelDigitalizacion": "Intermedio",
            "duracion": 60,
            "url": [{"item1": CODIGO, "item2": PROGRAMA}],
        },
    }


COLECTIVOS = [
    {"idColectivo": 1, "descripcionColectivos": "Soy trabajador asalariado"},
    {"idColectivo": 2, "descripcionColectivos": "Soy autónomo"},
]


class PruebaEdicion(unittest.TestCase):
    """Lo que se lee de las tres respuestas de una edición."""

    def test_los_hechos_de_una_edicion_sin_sus_contactos(self) -> None:
        """Nombre y entidad con espacios simples, plazo en días, colectivos con su nombre y ningún contacto."""
        leida = fundae.edicion(CODIGO, EDICION, {"centrosRFO": [fila(1), fila()]}, centro(), COLECTIVOS)
        self.assertEqual(
            leida,
            {
                "id": "3177",
                "especialidad": CODIGO,
                "nombre": "CHATGPT E INTELIGENCIA ARTIFICAL",
                "horas": 60,
                "nivel_digital": "Intermedio",
                "entidad": "ESCUELA DE PRUEBA, SL",
                "preinscripcion": {"inicio": "2026-09-01", "fin": "2026-10-31"},
                "colectivos": ["asalariados", "autonomos"],
                "sector": "INTERSECTORIAL",
                "programa": PROGRAMA,
            },
        )

    def test_lo_que_no_tiene_la_forma_publicada_se_para(self) -> None:
        """Otra modalidad, otra especialidad, una difusión que no está, un colectivo nuevo o una fecha distinta."""
        otra_modalidad = centro()
        otra_modalidad["curso"]["idModalidad"] = 1  # type: ignore[index]
        otra_especialidad = centro()
        otra_especialidad["curso"]["codigoTitulacion"] = "IFCT0050"  # type: ignore[index]
        casos = {
            "otra modalidad": (otra_modalidad, COLECTIVOS, {"centrosRFO": [fila()]}),
            "otra especialidad": (otra_especialidad, COLECTIVOS, {"centrosRFO": [fila()]}),
            "sin la difusión": (centro(), COLECTIVOS, {"centrosRFO": [fila(1)]}),
            "colectivo nuevo": (
                centro(),
                [{"idColectivo": 7, "descripcionColectivos": "Otro"}],
                {"centrosRFO": [fila()]},
            ),
            "texto cambiado": (
                centro(),
                [{"idColectivo": 1, "descripcionColectivos": "Asalariado"}],
                {"centrosRFO": [fila()]},
            ),
        }
        for caso, (de_la_entidad, lista, difusiones) in casos.items():
            with self.subTest(caso), self.assertRaises(FormatoInesperado):
                fundae.edicion(CODIGO, EDICION, difusiones, de_la_entidad, lista)
        with self.assertRaises(FormatoInesperado):
            fundae.fecha_api("31/10/2026")


class PruebaControles(unittest.TestCase):
    """Los controles de la validación sobre las ediciones leídas."""

    def ediciones(self) -> list[dict[str, object]]:
        """Una edición por especialidad comprobada, como las deja preparar.

        Returns:
            Las ediciones leídas.
        """
        base = fundae.edicion(CODIGO, EDICION, {"centrosRFO": [fila()]}, centro(), COLECTIVOS)
        return [
            {**copy.deepcopy(base), "id": str(identificador), "especialidad": codigo}
            for codigo, identificador in fundae.EDICIONES.items()
        ]

    def test_las_ediciones_comprobadas_pasan(self) -> None:
        """Con las 24 especialidades, plazos en orden y sin contactos, todo se admite."""
        controles = Controles()
        with redirect_stdout(io.StringIO()):
            fundae._controles(controles, self.ediciones())
        self.assertTrue(controles.admitido)

    def test_un_correo_o_un_telefono_paran_la_validacion(self) -> None:
        """Si un contacto se cuela en cualquier campo, la validación no se admite."""
        for contacto in ("persona@ejemplo.es", "Llama al 910000000"):
            ediciones = self.ediciones()
            ediciones[0]["entidad"] = contacto
            controles = Controles()
            with redirect_stdout(io.StringIO()):
                fundae._controles(controles, ediciones)
            with self.subTest(contacto):
                self.assertFalse(controles.admitido)

    def test_falta_una_especialidad_o_el_plazo_va_al_reves(self) -> None:
        """Una especialidad de menos o un plazo que acaba antes de empezar no se admiten."""
        de_menos = self.ediciones()[1:]
        al_reves = self.ediciones()
        al_reves[0]["preinscripcion"] = {"inicio": "2026-11-01", "fin": "2026-10-31"}
        for caso, ediciones in {"de menos": de_menos, "al revés": al_reves}.items():
            controles = Controles()
            with redirect_stdout(io.StringIO()):
                fundae._controles(controles, ediciones)
            with self.subTest(caso):
                self.assertFalse(controles.admitido)


if __name__ == "__main__":
    unittest.main()
