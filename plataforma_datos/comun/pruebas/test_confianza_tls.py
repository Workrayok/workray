"""La confianza TLS se transmite al opener real antes de cualquier envío."""

import hashlib
import os
import shutil
import ssl
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from urllib.request import HTTPSHandler, Request

from plataforma_datos.comun import confianza_tls as tls
from plataforma_datos.comun import red
from plataforma_datos.cursos.fuentes.barcelonactiva import robot_cibernarium as robot


class PruebaEntradasTLS(unittest.TestCase):
    """Los openers propios no pueden volver a confiar implícitamente en el sistema."""

    def test_openers_reciben_contexto_explicito(self) -> None:
        """Los dos transportes reutilizan TLS verificado sin abrir sockets."""
        for modulo in (red, robot):
            with self.subTest(modulo=modulo.__name__), patch.object(modulo, "build_opener") as crear:
                if modulo is red:
                    red.abrir_peticion(Request("https://ejemplo.invalid"), 1)
                else:
                    robot.abrir_serial(Request("https://ejemplo.invalid"), timeout=1, pausa=2)
                handlers = [h for h in crear.call_args.args if isinstance(h, HTTPSHandler)]
                self.assertEqual(len(handlers), 1)
                self.assertIsInstance(handlers[0]._context, ssl.SSLContext)
                self.assertTrue(handlers[0]._context.check_hostname)
                self.assertEqual(handlers[0]._context.verify_mode, ssl.CERT_REQUIRED)


# Raíces de eMudhra que la lista de Mozilla del 20/10/2026 no contiene: el paquete oficial de raíces tampoco las trae.
G3 = "86a1ecba089c4a8d3bbe2734c612ba341d813e043cf9e8a862cd5c57a36bbe6b"
C3 = "bc4d809b15189d78db3e1d8cf4f9726a795da1643ca5f1358e1ddb0edc0d7eb3"
C1 = "125609aa301da0a249b97a8239cb6a34216f44dcac9f3954b14292f2e8c8608f"
RAICES_OFICIALES = 118


def negociar(cliente: ssl.SSLContext, servidor: ssl.SSLContext, hostname: str) -> None:
    """Negocia TLS enteramente en memoria con un certificado sintético público.

    Raises:
        ssl.SSLError: Si la cadena o el hostname no se verifican.
        AssertionError: Si la negociación no termina en las rondas acotadas.
    """
    entrada_cliente, salida_cliente = ssl.MemoryBIO(), ssl.MemoryBIO()
    entrada_servidor, salida_servidor = ssl.MemoryBIO(), ssl.MemoryBIO()
    objetos = (
        (cliente.wrap_bio(entrada_cliente, salida_cliente, server_hostname=hostname), salida_cliente, entrada_servidor),
        (servidor.wrap_bio(entrada_servidor, salida_servidor, server_side=True), salida_servidor, entrada_cliente),
    )
    completos: set[ssl.SSLObject] = set()
    for _ in range(16):
        for objeto, salida, destino in objetos:
            try:
                objeto.do_handshake()
                completos.add(objeto)
            except (ssl.SSLWantReadError, ssl.SSLWantWriteError):
                pass
            if salida.pending:
                destino.write(salida.read())
        if len(completos) == len(objetos):
            return
    raise AssertionError("La negociación TLS sintética no ha terminado.")


class PruebaConfianzaTLS(unittest.TestCase):
    """Una versión y unos bytes oficiales, independientes del Mac y de su configuración ambiental."""

    def test_contextos_runtime_y_bootstrap_son_la_misma_confianza(self) -> None:
        """Las 118 raíces oficiales, sin G3, C1 ni C3, y la misma confianza en runtime y bootstrap."""
        inventarios = []
        for contexto in (tls.contexto_tls(), tls.contexto_tls_bootstrap()):
            huellas = {hashlib.sha256(c).hexdigest() for c in contexto.get_ca_certs(binary_form=True)}
            self.assertTrue(huellas)
            self.assertEqual(len(huellas), RAICES_OFICIALES)
            self.assertFalse({G3, C1, C3} & huellas)
            self.assertTrue(contexto.check_hostname)
            self.assertEqual(contexto.verify_mode, ssl.CERT_REQUIRED)
            self.assertGreaterEqual(contexto.minimum_version, ssl.TLSVersion.TLSv1_2)
            inventarios.append(huellas)
        self.assertEqual(inventarios[0], inventarios[1])
        self.assertEqual(hashlib.sha256(tls.ruta_ca_runtime_verificada().read_bytes()).hexdigest(), tls.CA_SHA256)

    def test_bootstrap_no_importa_certifi_ni_carga_ca_ambientales(self) -> None:
        """Funciona antes del venv; variables hostiles no añaden raíces implícitas."""
        with (
            patch.dict(os.environ, {"SSL_CERT_FILE": "/no-usar", "SSL_CERT_DIR": "/no-usar"}),
            patch.object(ssl.SSLContext, "load_default_certs", side_effect=AssertionError("CA ambiental")),
            patch.object(tls, "_runtime", side_effect=AssertionError("Runtime aún no preparado")),
        ):
            self.assertTrue(tls.contexto_tls_bootstrap().check_hostname)

    def test_runtime_version_ajena_o_ausente_no_usa_semilla(self) -> None:
        """La semilla no funciona como respaldo silencioso de un runtime incompleto."""
        for problema in ("2024.8.30", tls.PackageNotFoundError("certifi")):
            with (
                self.subTest(problema=type(problema).__name__),
                patch.object(tls, "version") as consultar,
                self.assertRaises(tls.ErrorConfianzaTLS),
            ):
                if isinstance(problema, Exception):
                    consultar.side_effect = problema
                else:
                    consultar.return_value = problema
                tls.contexto_tls()

    def test_ca_runtime_alterada_o_enlazada_se_rechaza(self) -> None:
        """Misma versión no acredita bytes diferentes ni una ruta sustituta simbólica."""
        import certifi

        with tempfile.TemporaryDirectory() as nombre:
            ruta = Path(nombre) / "ca.pem"
            ruta.write_bytes(tls.ruta_ca_runtime_verificada().read_bytes() + b"x")
            with patch.object(certifi, "where", return_value=str(ruta)), self.assertRaises(tls.ErrorConfianzaTLS):
                tls.contexto_tls()
            ruta.unlink()
            ruta.symlink_to(tls.RECURSOS / "cacert.pem")
            with patch.object(certifi, "where", return_value=str(ruta)), self.assertRaises(tls.ErrorConfianzaTLS):
                tls.ruta_ca_runtime_verificada()

    def test_semilla_licencia_y_procedencia_faltantes_o_corruptas_fallan(self) -> None:
        """Ningún fichero faltante o alterado permite volver al almacén del sistema."""
        with tempfile.TemporaryDirectory() as nombre:
            copia = Path(nombre) / "confianza"
            shutil.copytree(tls.RECURSOS, copia)
            for archivo in ("cacert.pem", "LICENSE", "procedencia.json"):
                ruta = copia / archivo
                original = ruta.read_bytes()
                for contenido in (None, original + b"x"):
                    with self.subTest(archivo=archivo, ausente=contenido is None):
                        if contenido is None:
                            ruta.unlink()
                        else:
                            ruta.write_bytes(contenido)
                        with patch.object(tls, "RECURSOS", copia), self.assertRaises(tls.ErrorConfianzaTLS):
                            tls.contexto_tls_bootstrap()
                        ruta.write_bytes(original)

    def test_tls_real_rechaza_ca_ajena_y_hostname_incorrecto(self) -> None:
        """Cadena válida solo en fixture; la CA de producción no confía en ese certificado."""
        fixtures = Path(__file__).resolve().parents[3] / "pruebas/navegadores"
        certificado = fixtures / "tls-sintetico.pem"
        servidor = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        servidor.load_cert_chain(certificado, fixtures / "tls-clave-sintetica.pem")
        with self.assertRaises(ssl.SSLCertVerificationError):
            negociar(tls.contexto_tls(), servidor, "localhost")
        confianza_fixture = tls._contexto(certificado.read_bytes())
        negociar(confianza_fixture, servidor, "localhost")
        with self.assertRaises(ssl.SSLCertVerificationError):
            negociar(confianza_fixture, servidor, "otra-identidad.invalid")

    def test_instalacion_runtime_real_cumple_versiones_y_ca_fijadas(self) -> None:
        """El entorno que ejecuta las comprobaciones debe llevar pip y certifi realmente admitidos."""
        tls.comprobar_instalacion()

    def test_comprobacion_final_rechaza_pip_ajeno_o_ausente(self) -> None:
        """La preparación solo admite el instalador fijado junto al certifi verificado."""
        for problema in ("25.0.1", tls.PackageNotFoundError("pip")):

            def consultar(nombre: str, problema_actual: str | Exception = problema) -> str:
                if nombre == "certifi":
                    return tls.CERTIFI_VERSION
                if isinstance(problema_actual, Exception):
                    raise problema_actual
                return problema_actual

            with (
                self.subTest(problema=type(problema).__name__),
                patch.object(tls, "version", side_effect=consultar),
                self.assertRaises(tls.ErrorConfianzaTLS),
            ):
                tls.comprobar_instalacion()

    def test_sslkeylogfile_no_escribe_secretos_ni_configura_contextos(self) -> None:
        """El ambiente no puede habilitar un archivo de secretos TLS."""
        with tempfile.TemporaryDirectory() as nombre:
            ruta = Path(nombre) / "no-crear.log"
            with patch.dict(os.environ, {"SSLKEYLOGFILE": str(ruta)}):
                for crear in (tls.contexto_tls, tls.contexto_tls_bootstrap):
                    contexto = crear()
                    self.assertIsNone(contexto.keylog_filename)
                    self.assertFalse(ruta.exists())

    def test_runtime_no_carga_ca_del_sistema(self) -> None:
        """Un contexto nuevo no incorpora el truststore ambiental aunque exista."""
        with (
            patch.dict(os.environ, {"SSL_CERT_FILE": "/no-usar", "SSL_CERT_DIR": "/no-usar"}),
            patch.object(ssl.SSLContext, "load_default_certs", side_effect=AssertionError("CA ambiental")),
        ):
            self.assertTrue(tls.contexto_tls().check_hostname)


if __name__ == "__main__":
    unittest.main()
