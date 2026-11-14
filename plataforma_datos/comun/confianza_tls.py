"""CA oficial de certifi, explícita y fijada, para runtime y bootstrap anterior al venv.

El bootstrap usa únicamente la semilla pública íntegra del mismo artefacto. Runtime exige el certifi instalado
correspondiente; nunca recurre al almacén del sistema o a variables de entorno. Las huellas se actualizan juntas
con la versión, los requisitos y el lock tras verificar el nuevo artefacto oficial. El checkout y el venv deben
ser privados, sin escritores concurrentes durante su uso; no se modifica ssl globalmente ni se abre red aquí.
"""

import hashlib
import os
import ssl
import stat
import sys
from importlib.metadata import PackageNotFoundError, version
from pathlib import Path

CERTIFI_VERSION = "2026.10.23"
PIP_VERSION = "26.2.2"
CA_SHA256 = "2ef52ad56b4803e264045c915e55c236cbfa045b84b81efefc218a19eb44bd2b"
CA_BYTES = 235863
PROCEDENCIA_SHA256 = "47f904e14244fb05a7247bc3bf97f1af674e819e3282501ce2b9c89736adc247"
PROCEDENCIA_BYTES = 940
LICENCIA_SHA256 = "e93716da6b9c0d5a4a1df60fe695b370f0695603d21f6f83f053e42cfc10caf7"
LICENCIA_BYTES = 989
RECURSOS = Path(__file__).with_suffix("")
ERROR = "No se ha verificado la confianza TLS de esta instalación."


class ErrorConfianzaTLS(ValueError):
    """CA, procedencia o paquete no verificables; no se permite una confianza alternativa implícita."""


def _leer(ruta: Path, huella: str, cantidad: int) -> bytes:
    try:
        descriptor = os.open(ruta, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK | os.O_CLOEXEC)
        with os.fdopen(descriptor, "rb") as archivo:
            estado = os.fstat(archivo.fileno())
            if not stat.S_ISREG(estado.st_mode) or estado.st_size != cantidad:
                raise ErrorConfianzaTLS(ERROR)
            contenido = archivo.read(cantidad + 1)
        if len(contenido) != cantidad or hashlib.sha256(contenido).hexdigest() != huella:
            raise ErrorConfianzaTLS(ERROR)
    except OSError as error:
        raise ErrorConfianzaTLS(ERROR) from error
    return contenido


def _procedencia() -> None:
    # La huella fija también el esquema y los valores del documento de procedencia, no su interpretación dinámica.
    _leer(RECURSOS / "procedencia.json", PROCEDENCIA_SHA256, PROCEDENCIA_BYTES)


def _runtime() -> tuple[Path, bytes]:
    _procedencia()
    try:
        import certifi

        if version("certifi") != CERTIFI_VERSION:
            raise ErrorConfianzaTLS(ERROR)
        ruta = Path(certifi.where())
    except (ImportError, PackageNotFoundError) as error:
        raise ErrorConfianzaTLS(ERROR) from error
    return ruta, _leer(ruta, CA_SHA256, CA_BYTES)


def _contexto(contenido: bytes) -> ssl.SSLContext:
    try:
        # No usar create_default_context: también interpreta SSLKEYLOGFILE del ambiente.
        contexto = ssl.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
        contexto.minimum_version = ssl.TLSVersion.TLSv1_2
        contexto.load_verify_locations(cadata=contenido.decode("ascii"))
        return contexto
    except (UnicodeError, ssl.SSLError) as error:
        raise ErrorConfianzaTLS(ERROR) from error


def contexto_tls() -> ssl.SSLContext:
    """Construye TLS verificado exclusivamente con el certifi fijado del runtime.

    Returns:
        Contexto con verificación de certificado y hostname, sin CA ambientales.

    Raises:
        ErrorConfianzaTLS: Si el paquete, la versión o sus bytes no coinciden.
    """
    return _contexto(_runtime()[1])


def ruta_ca_runtime_verificada() -> Path:
    """Resuelve la misma CA para SDK que requieren una ruta en vez de un SSLContext.

    Returns:
        Ruta de certifi cuyos bytes se acaban de verificar; no la de una variable ambiental.

    Raises:
        ErrorConfianzaTLS: Si el paquete, la versión o sus bytes no coinciden.
    """
    return _runtime()[0]


def contexto_tls_bootstrap() -> ssl.SSLContext:
    """Usa la semilla del checkout antes de instalar dependencias, sin importar certifi.

    Returns:
        Contexto verificado con el PEM oficial íntegro, idéntico al del runtime admitido.

    Raises:
        ErrorConfianzaTLS: Si la semilla, su licencia o procedencia faltan o cambian.
    """
    _procedencia()
    _leer(RECURSOS / "LICENSE", LICENCIA_SHA256, LICENCIA_BYTES)
    return _contexto(_leer(RECURSOS / "cacert.pem", CA_SHA256, CA_BYTES))


def comprobar_instalacion() -> None:
    """Verifica las dos versiones instaladas después del bootstrap offline.

    Raises:
        ErrorConfianzaTLS: Si certifi, sus bytes o la versión de pip no coinciden.
    """
    ruta_ca_runtime_verificada()
    try:
        if version("pip") != PIP_VERSION:
            raise ErrorConfianzaTLS(ERROR)
    except PackageNotFoundError as error:
        raise ErrorConfianzaTLS(ERROR) from error


if __name__ == "__main__":
    try:
        comprobar_instalacion()
    except ErrorConfianzaTLS:
        sys.exit(ERROR)
