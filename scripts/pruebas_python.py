"""Ejecuta las pruebas Python del producto y rechaza una suite sin casos ejecutados."""

import os
import sys
import tempfile
import unittest
from pathlib import Path
from types import TracebackType
from typing import override

type ErrorDePrueba = tuple[type[BaseException], BaseException, TracebackType | None]


class ResultadoConEjecuciones(unittest.TextTestResult):
    """Resultado de unittest que distingue éxitos reales de omisiones y fallos esperados."""

    hay_casos_aprobados = False
    _subcaso_aprobado = False

    @override
    def startTest(self, test: unittest.TestCase) -> None:
        """Aísla el resultado provisional de los subcasos de cada método."""
        self._subcaso_aprobado = False
        super().startTest(test)

    @override
    def stopTest(self, test: unittest.TestCase) -> None:
        """Admite los subcasos una vez conocido el resultado completo del método."""
        self.hay_casos_aprobados |= self._subcaso_aprobado
        super().stopTest(test)

    @override
    def addSuccess(self, test: unittest.TestCase) -> None:
        """Registra un método completo que ha terminado correctamente."""
        self.hay_casos_aprobados = True
        super().addSuccess(test)

    @override
    def addSubTest(self, test: unittest.TestCase, subtest: unittest.TestCase, err: ErrorDePrueba | None) -> None:
        """Registra un subcaso aprobado sin confundirlo con los métodos que lo contienen."""
        if err is None:
            self._subcaso_aprobado = True
        super().addSubTest(test, subtest, err)

    @override
    def addExpectedFailure(self, test: unittest.TestCase, err: ErrorDePrueba) -> None:
        """Un fallo esperado no acredita el método ni los subcasos que lo precedieron."""
        self._subcaso_aprobado = False
        super().addExpectedFailure(test, err)


CARPETA_GUARDIA = Path(__file__).resolve().parent / "sin_red"


def preparar_guardia_red() -> None:
    """Pone la guardia de red en este proceso y la deja preparada para los intérpretes hijos.

    Los hijos la heredan por `FARO_PRUEBAS_SIN_RED=1` y por `sitecustomize.py` en `PYTHONPATH`; uno lanzado con `-I`
    ignora `PYTHONPATH` y no la hereda.
    """
    sys.path.insert(0, str(CARPETA_GUARDIA))
    import guardia_red

    guardia_red.aplicar()
    os.environ[guardia_red.VARIABLE] = "1"
    previo = os.environ.get("PYTHONPATH")
    os.environ["PYTHONPATH"] = os.pathsep.join([str(CARPETA_GUARDIA), *([previo] if previo else [])])


def principal() -> int:
    """Descubre los casos desde la raíz del producto, independiente del directorio actual.

    Returns:
        Cero si hay pruebas ejecutadas y la suite pasa; uno si falla o queda vacía.
    """
    raiz = Path(__file__).resolve().parents[1]
    sys.path.insert(0, str(raiz))
    preparar_guardia_red()
    # macOS puede ofrecer /var como alias de /private/var; los fixtures que prohíben enlaces usan la ruta real.
    temporal_pruebas = str(Path(tempfile.gettempdir()).resolve(strict=True))
    tempfile.tempdir = temporal_pruebas
    os.environ["TMPDIR"] = temporal_pruebas
    carpetas = (raiz / "plataforma_datos",)
    pruebas = unittest.TestSuite(
        unittest.TestLoader().discover(str(carpeta), top_level_dir=str(raiz)) for carpeta in carpetas
    )
    resultado = unittest.TextTestRunner(verbosity=1, resultclass=ResultadoConEjecuciones).run(pruebas)
    if not resultado.hay_casos_aprobados:
        print("No hay pruebas Python ejecutadas sin omisión ni fallo esperado", file=sys.stderr)
        return 1
    return 0 if resultado.wasSuccessful() else 1


if __name__ == "__main__":
    sys.exit(principal())
