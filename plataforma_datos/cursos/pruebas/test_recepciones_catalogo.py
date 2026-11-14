"""Cortes de proceso y errores HTTP: nunca acreditan un cuerpo parcial o un cierre."""

import hashlib
import io
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from urllib.error import HTTPError

from plataforma_datos.comun.nucleo import FormatoInesperado
from plataforma_datos.cursos import recepciones_catalogo as recepciones
from plataforma_datos.cursos.contrato_entrega_catalogo import ErrorEntregaCatalogo
from plataforma_datos.cursos.fuentes.hp_life import adquisicion as hp
from plataforma_datos.cursos.pruebas import test_hp_life_observaciones as fixtures

CODIGO_CORTE = 23
CUERPO = b"Recepcion completa repetible " * 100


class RecepcionesCatalogoPruebas(unittest.TestCase):
    """Solo servidores simulados, hijos propios y archivos de la prueba."""

    def setUp(self) -> None:
        """Reserva un directorio exclusivo que no contiene datos del producto."""
        temporal = tempfile.TemporaryDirectory(prefix="Corte recepción ñ ")
        self.addCleanup(temporal.cleanup)
        self.area = Path(temporal.name)

    def test_corte_real_durante_escritura_y_despues_de_promover_recupera(self) -> None:
        """El nombre final nunca tiene bytes parciales; un enlace pendiente se cierra sin renovar mtime."""
        codigo = """
import contextlib,os,sys
from pathlib import Path
from plataforma_datos.cursos import recepciones_catalogo as m
body=b"Recepcion completa repetible "*100
if sys.argv[2]=='escritura':
 real=m.temporal_hermano
 @contextlib.contextmanager
 def archivo(*args,**opts):
  with real(*args,**opts) as f:
   class Corte:
    def __getattr__(self,k):return getattr(f,k)
    def write(self,b):
     f.write(b[:len(b)//2]);f.flush();os.fsync(f.fileno());os._exit(23)
   yield Corte()
 m.temporal_hermano=archivo
else:
 real=m.os.link
 def enlazar(*args,**opts):
  real(*args,**opts);os._exit(23)
 m.os.link=enlazar
m.conservar_bytes(Path(sys.argv[1]),body,'.body')
"""
        sha = hashlib.sha256(CUERPO).hexdigest()
        for fase in ("escritura", "promocion"):
            with self.subTest(fase=fase):
                area = self.area / fase
                proceso = subprocess.run(
                    [sys.executable, "-B", "-c", codigo, str(area), fase], capture_output=True, timeout=10, check=False
                )
                self.assertEqual(proceso.returncode, CODIGO_CORTE, proceso.stderr.decode())
                final = area / (sha + ".body")
                if fase == "escritura":
                    self.assertFalse(final.exists())
                else:
                    self.assertEqual(final.read_bytes(), CUERPO)
                    self.assertEqual(final.stat().st_nlink, 2)
                antes = final.stat().st_mtime_ns if final.exists() else None
                referencia = recepciones.conservar_bytes(area, CUERPO, ".body")
                self.assertEqual(referencia.ruta.read_bytes(), CUERPO)
                self.assertEqual(referencia.ruta.stat().st_nlink, 1)
                if antes is not None:
                    self.assertEqual(referencia.ruta.stat().st_mtime_ns, antes)
                self.assertEqual(list(area.glob(".recepcion-*.tmp")), [])
                archivos = {p.name: (p.read_bytes(), p.stat().st_mtime_ns) for p in area.iterdir()}
                self.assertEqual(recepciones.conservar_bytes(area, CUERPO, ".body"), referencia)
                self.assertEqual({p.name: (p.read_bytes(), p.stat().st_mtime_ns) for p in area.iterdir()}, archivos)

    def test_destino_distinto_no_se_sobrescribe(self) -> None:
        """Un nombre ocupado por otros bytes se conserva exactamente."""
        destino = self.area / (hashlib.sha256(CUERPO).hexdigest() + ".body")
        destino.write_bytes(b"contenido distinto")
        with self.assertRaises(ErrorEntregaCatalogo):
            recepciones.conservar_bytes(self.area, CUERPO, ".body")
        self.assertEqual(destino.read_bytes(), b"contenido distinto")

    def test_error_leyendo_respuesta_negativa_conserva_intento_no_cierre(self) -> None:
        """HTTP503 incompleto no se pierde ni se transforma en recibo completo."""
        error = HTTPError(fixtures.URL, 503, "fallo sintético", {"Content-Length": "100"}, io.BytesIO(b"corto"))
        reloj = iter(("2026-10-23T01:00:00Z", "2026-10-23T01:00:01Z"))
        with patch.object(recepciones.red, "descargar_url", side_effect=error):
            resultado = hp.recibir(fixtures.URL, id=fixtures.OFERTA["id"], area=self.area, reloj=lambda: next(reloj))
        self.assertIsNone(resultado.recepcion)
        intento = json.loads(resultado.intento.ruta.read_bytes())
        self.assertEqual(intento["resultado"], "fallo")
        self.assertEqual(intento["http_observado"], 503)
        self.assertEqual(intento["error"], "FormatoInesperado")
        self.assertEqual(list(self.area.glob("*.body")), [])

    def test_error_de_programacion_se_propaga(self) -> None:
        """Una excepción interna al leer no se atribuye al proveedor."""
        error = HTTPError(fixtures.URL, 503, "fallo sintético", {}, io.BytesIO(b"cuerpo"))
        with (
            patch.object(recepciones.red, "descargar_url", side_effect=error),
            patch.object(recepciones.red, "leer_respuesta_con_plazo", side_effect=TypeError("defecto interno")),
            self.assertRaisesRegex(TypeError, "defecto interno"),
        ):
            hp.recibir(fixtures.URL, id=fixtures.OFERTA["id"], area=self.area)
        self.assertEqual(list(self.area.iterdir()), [])

    def test_configuracion_rechazada_antes_de_http_no_se_atribuye_a_fuente(self) -> None:
        """Un formato/configuración local inválidos se propagan sin fabricar intento remoto."""
        with (
            patch.object(recepciones.red, "descargar_url", side_effect=FormatoInesperado("configuración local")),
            self.assertRaisesRegex(FormatoInesperado, "configuración local"),
        ):
            hp.recibir(fixtures.URL, id=fixtures.OFERTA["id"], area=self.area)
        self.assertEqual(list(self.area.iterdir()), [])
