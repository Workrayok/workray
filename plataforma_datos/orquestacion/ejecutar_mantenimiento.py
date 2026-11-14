"""Punto de entrada privado del mantenimiento y su activación explícita por fases.

El runner proporciona su identidad y los tres argumentos del despacho. Las credenciales
del almacén y de OIDC permanecen en el supervisor, separadas del proceso candidato.
"""

import argparse
import json
import os
import re
import subprocess
import sys
from collections.abc import Mapping
from pathlib import Path
from typing import Any

from plataforma_datos.comun.nucleo import RAIZ
from plataforma_datos.orquestacion.activacion import ConfiguracionActivacion, activar_trabajo
from plataforma_datos.orquestacion.almacen_generaciones import guardar_generacion
from plataforma_datos.orquestacion.almacen_s3 import AlmacenS3
from plataforma_datos.orquestacion.almacen_trabajos import inicializar_referencia
from plataforma_datos.orquestacion.cliente_mantenimiento import ClienteMantenimientoGitHub
from plataforma_datos.orquestacion.ejecutor_operativo import ConfiguracionEjecutorOperativo, ejecutar_trabajo
from plataforma_datos.orquestacion.transferir_generacion import configuracion_privada

ERROR_GENERICO = "Mantenimiento no confirmado: revisa la configuración y el estado privado del trabajo."
PLAZO_GIT_S = 30


def _checkout_limpio(checkout: Path, revision: str) -> None:
    """Exige el commit del evento y sus archivos versionados intactos en el checkout privado.

    Raises:
        ValueError: Si la raíz o el commit no coinciden con los autorizados.
        subprocess.SubprocessError: Si Git no confirma un árbol versionado intacto a tiempo.
    """
    entorno = {
        "PATH": os.defpath,
        "GIT_CONFIG_NOSYSTEM": "1",
        "GIT_CONFIG_GLOBAL": os.devnull,
        "GIT_NO_REPLACE_OBJECTS": "1",
        "GIT_TERMINAL_PROMPT": "0",
        "GIT_NO_LAZY_FETCH": "1",
    }
    for argumentos, esperado in (
        (["rev-parse", "--show-toplevel"], str(checkout)),
        (["rev-parse", "HEAD"], revision),
        (["diff", "--quiet", "--no-ext-diff", "HEAD", "--"], ""),
    ):
        resultado = subprocess.run(
            ["git", "-C", str(checkout), *argumentos],
            env=entorno,
            capture_output=True,
            check=True,
            text=True,
            timeout=PLAZO_GIT_S,
        )
        if resultado.stdout.rstrip("\n") != esperado:
            raise ValueError(ERROR_GENERICO)


def configuracion_ejecucion(
    checkout: Path, directorio_trabajo: Path, entorno: Mapping[str, str], *, recuperacion: bool = False
) -> ConfiguracionEjecutorOperativo:
    """Valida la identidad del runner y el despacho antes de abrir conexiones privadas.

    Returns:
        Identidad actual real del supervisor, ligada al checkout y al modo explícito.

    Raises:
        ValueError: Si el contexto del runner o los argumentos no corresponden al protocolo.
    """
    if entorno.get("GITHUB_ACTIONS") != "true" or entorno.get("GITHUB_EVENT_NAME") != "workflow_dispatch":
        raise ValueError(ERROR_GENERICO)
    revision = entorno.get("GITHUB_SHA", "")
    reserva = entorno.get("FARO_REVISION_RESERVA", "")
    if re.fullmatch(r"[0-9a-f]{40}", revision) is None or re.fullmatch(r"[1-9][0-9]{0,15}", reserva) is None:
        raise ValueError(ERROR_GENERICO)
    checkout = checkout.resolve(strict=True)
    workspace = entorno.get("GITHUB_WORKSPACE", "")
    if not workspace or Path(workspace).resolve(strict=True) != checkout or checkout != RAIZ.resolve():
        raise ValueError(ERROR_GENERICO)
    configuracion = ConfiguracionEjecutorOperativo(
        checkout=checkout,
        directorio_trabajo=directorio_trabajo,
        revision_codigo=revision,
        solicitud_id=entorno.get("FARO_SOLICITUD_ID", ""),
        revision_reserva=int(reserva),
        run_id=entorno.get("GITHUB_RUN_ID", ""),
        run_attempt=entorno.get("GITHUB_RUN_ATTEMPT", ""),
        accion=entorno.get("FARO_ACCION", ""),
        recuperacion_activacion=recuperacion,
    )
    _checkout_limpio(checkout, revision)
    return configuracion


def _parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description=__doc__)
    acciones = parser.add_subparsers(dest="accion", required=True)
    for nombre in ("ejecutar", "reanudar", "activar", "reconciliar", "recuperar"):
        accion = acciones.add_parser(nombre)
        accion.add_argument("checkout", type=Path)
        accion.add_argument("directorio_trabajo", type=Path)
        if nombre in ("activar", "reconciliar", "recuperar"):
            accion.add_argument("--configuracion-cloudflare", type=Path, required=True)
            accion.add_argument("--origen-publico", required=True)
    inicializar = acciones.add_parser("inicializar")
    inicializar.add_argument("generacion", type=Path)
    inicializar.add_argument("--revision-generacion", required=True)
    inicializar.add_argument("--sha256-manifiesto", required=True)
    return parser


def _ejecutar(argumentos: argparse.Namespace, entorno: Mapping[str, str]) -> dict[str, Any]:
    configuracion = configuracion_ejecucion(
        argumentos.checkout, argumentos.directorio_trabajo, entorno, recuperacion=argumentos.accion == "recuperar"
    )
    almacen_config = configuracion_privada(entorno)
    with (
        ClienteMantenimientoGitHub(
            entorno.get("FARO_ACTUALIZACION_ORIGEN", ""),
            entorno.get("ACTIONS_ID_TOKEN_REQUEST_URL", ""),
            entorno.get("ACTIONS_ID_TOKEN_REQUEST_TOKEN", ""),
        ) as cliente,
        AlmacenS3(almacen_config) as almacen,
    ):
        if argumentos.accion in ("activar", "reconciliar", "recuperar"):
            activacion = ConfiguracionActivacion(
                ejecucion=configuracion,
                configuracion_cloudflare=argumentos.configuracion_cloudflare,
                origen_publico=argumentos.origen_publico,
            )
            return activar_trabajo(
                activacion,
                cliente,
                almacen,
                reconciliar=argumentos.accion == "reconciliar",
                recuperar=argumentos.accion == "recuperar",
            )
        return ejecutar_trabajo(configuracion, cliente, almacen, reanudar=argumentos.accion == "reanudar")


def main(argv: list[str] | None = None) -> int:
    """Imprime solo un resumen confirmado; los errores no revelan rutas, cuerpos ni secretos.

    Returns:
        Cero cuando se confirma la operación; uno ante fallo o resultado incierto.
    """
    argumentos = _parser().parse_args(argv)
    try:
        if argumentos.accion == "inicializar":
            with AlmacenS3(configuracion_privada(os.environ)) as almacen:
                guardar_generacion(
                    argumentos.generacion, argumentos.revision_generacion, argumentos.sha256_manifiesto, almacen
                )
                resumen = inicializar_referencia(
                    {
                        "revisionCodigo": argumentos.revision_generacion,
                        "sha256Manifiesto": argumentos.sha256_manifiesto,
                    },
                    almacen,
                )
        else:
            resumen = _ejecutar(argumentos, os.environ)
    except (OSError, ValueError, RecursionError, subprocess.SubprocessError):
        print(ERROR_GENERICO, file=sys.stderr)
        return 1
    print(json.dumps(resumen, ensure_ascii=False, separators=(",", ":")))
    return 0


if __name__ == "__main__":
    sys.exit(main())
