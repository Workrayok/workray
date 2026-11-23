"""Las unidades del catálogo de cursos que una instalación sirve: lo que la persona ve en la página de Cursos.

El catálogo servido es el archivo que fija la referencia pública (`web/scripts/catalogo-cursos/referencia.js`, que
escribe `publicar_catalogo.publicar`) por su ruta y su huella. Cada oferta lleva su unidad (`unidad.id`), con el mismo
identificador que usa la lectura de su fuente: `cibernarium-edicion:…`, `fundae:edicion:…`, `fundae:1:…`,
`cibervoluntarios:material:…`, `hp-life:…:<idioma>` y `claude-academy:…`. Solo lee: no cambia nada.
"""

import hashlib
import json
import re
from pathlib import Path

from plataforma_datos.cursos.publicar_catalogo import RUTA_REFERENCIA

WEB = "web"
RUTA = re.compile(r"^  ruta: '(datos/catalogo-cursos/[0-9a-f]{64}\.json)',$", re.MULTILINE)
HUELLA = re.compile(r"^  sha256: '([0-9a-f]{64})',$", re.MULTILINE)


def unidades_servidas(raiz: Path) -> frozenset[str]:
    """Los identificadores de las unidades que sirve el catálogo de cursos de la instalación.

    Returns:
        Los identificadores de todas las fuentes; vacío si la instalación aún no sirve ningún catálogo.

    Raises:
        ValueError: Si la referencia no se entiende o el catálogo no tiene la huella que ella fija.
        OSError: Si el catálogo que fija la referencia no se puede leer.
    """
    referencia = raiz / WEB / RUTA_REFERENCIA
    if not referencia.is_file():
        return frozenset()
    texto = referencia.read_text(encoding="utf-8")
    ruta, huella = RUTA.search(texto), HUELLA.search(texto)
    if ruta is None or huella is None:
        raise ValueError("la referencia del catálogo de cursos no dice su ruta y su huella")
    cuerpo = (raiz / WEB / ruta[1]).read_bytes()
    if hashlib.sha256(cuerpo).hexdigest() != huella[1]:
        raise ValueError("el catálogo de cursos servido no tiene la huella que fija su referencia")
    return frozenset(oferta["unidad"]["id"] for oferta in json.loads(cuerpo)["ofertas"])
