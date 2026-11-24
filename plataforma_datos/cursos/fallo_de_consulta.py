"""Clasificación y observación de fallos de consulta de unidades conocidas.

El fallo solo informa del intento: no aporta cuerpo, no retira la oferta y no renueva la última comprobación válida
de la unidad. Cada fuente valida su intento y calcula el `id` con su propio método, que no cambia, porque el
registro de vigencia deduplica por él; aquí solo se ensambla la entrada del evaluador común (`vigencia`), con el
recibo del intento como evidencia de diagnóstico.
"""

from http import HTTPStatus
from typing import Literal

from plataforma_datos.cursos.tipos_json import ObjetoJson

# Respuestas que no contradicen la oferta: el evaluador común las trata como fallo de consulta.
CODIGOS_FALLO_CONSULTA = frozenset(
    {
        HTTPStatus.UNAUTHORIZED,
        HTTPStatus.FORBIDDEN,
        HTTPStatus.PROXY_AUTHENTICATION_REQUIRED,
        HTTPStatus.REQUEST_TIMEOUT,
        HTTPStatus.TOO_MANY_REQUESTS,
    }
)


def codigo_de_fallo(http: int | None) -> bool:
    """Indica si un código HTTP (o su ausencia) es un fallo de consulta, no un hecho de la oferta.

    Returns:
        True ante transporte sin respuesta, 3xx, 5xx o bloqueos de autenticación o ritmo.
    """
    return (
        http is None
        or http in CODIGOS_FALLO_CONSULTA
        or http >= HTTPStatus.INTERNAL_SERVER_ERROR
        or HTTPStatus.MULTIPLE_CHOICES <= http < HTTPStatus.BAD_REQUEST
    )


def fallo_de_consulta(lectura: ObjetoJson) -> bool:
    """Clasifica una lectura de unidad como fallo de su consulta.

    Returns:
        True si no hubo respuesta, fue incompleta o su código es un fallo de consulta.
    """
    return "fallo" in lectura or lectura["completo"] is not True or codigo_de_fallo(lectura["http"])


def observacion_de_fallo(  # noqa: PLR0913 - Cada dato del intento, explícito y con nombre.
    *,
    id: str,
    intentado_el: str,
    terminado_el: str,
    url: str,
    motivo: str,
    sha256: str,
    localizador: Literal["/error", "/http"],
) -> ObjetoJson:
    """Ensambla el fallo de consulta con el intervalo real del intento.

    Args:
        id: Identidad de la observación, calculada por la fuente con su método.
        intentado_el: Inicio del intento, en UTC.
        terminado_el: Fin del intento, en UTC; también es la captura de la evidencia.
        url: Dirección consultada.
        motivo: Motivo del fallo, propio de la fuente.
        sha256: Huella del recibo del intento.
        localizador: `/error` si el intento no tuvo respuesta; `/http` si la tuvo y no era válida.

    Returns:
        Entrada del evaluador común.
    """
    return {
        "id": id,
        "tipo": "ficha",
        "intentado_el": intentado_el,
        "terminado_el": terminado_el,
        "resultado": "fallo",
        "url_consultada": url,
        "detalle": {"motivo": motivo},
        "evidencias": [
            {
                "alcance": "diagnostico",
                "url": url,
                "capturado_utc": terminado_el,
                "sha256": sha256,
                "localizador": {"tipo": "campo", "valor": localizador},
            }
        ],
    }
