#!/usr/bin/env bash
# Preparación del runner Linux: herramientas explícitas, sin credenciales ni scripts de instalación.
set -euo pipefail
umask 077

cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.."
: "${RUNNER_TOOL_CACHE:?Falta la caché de herramientas del runner}"
: "${RUNNER_TEMP:?Falta el directorio temporal del runner}"
: "${GITHUB_PATH:?Falta el registro de PATH del job}"
: "${GITHUB_ENV:?Falta el registro del entorno del job}"

agente='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36'
pista_1='sec-ch-ua: "Not:A-Brand";v="8", "Chromium";v="156", "Google Chrome";v="156"'
pista_2='sec-ch-ua-mobile: ?0'
pista_3='sec-ch-ua-platform: "Windows"'
# 24.22.1 corrige los avisos de seguridad de Node.js del 21/10/2026.
node_version=24.22.1
node_paquete="node-v$node_version-linux-x64"
node_origen="https://nodejs.org/dist/v$node_version"
python_bin="$RUNNER_TOOL_CACHE/Python/3.12.15/x64/bin"
python_lib="$RUNNER_TOOL_CACHE/Python/3.12.15/x64/lib"
if [[ "$(uname -s)" != Linux || "$(uname -m)" != x86_64 ]] || [[ ! -x "$python_bin/python3.12" ]]; then
  echo 'El runner requiere Linux x86_64 y Python 3.12.15 preinstalado.' >&2
  exit 1
fi

# env -i evita que npm, pip, curl o sus imports reciban OIDC, claves, proxies o configuración ambiental.
privado="$(mktemp -d "$RUNNER_TEMP/entorno.XXXXXX")"
mkdir "$privado/home" "$privado/tmp"

# Node de la caché si GitHub ya trae la versión; si no, descarga oficial verificada con SHASUMS256.txt.
node_bin="$RUNNER_TOOL_CACHE/node/$node_version/x64/bin"
if [[ ! -x "$node_bin/node" ]]; then
  descarga="$privado/descarga"
  mkdir "$descarga"
  descargar() {
    env -i PATH="$PATH" HOME="$privado/home" TMPDIR="$privado/tmp" LANG=C.UTF-8 \
      curl -q --fail --silent --show-error --location --proto '=https' --proto-redir '=https' --tlsv1.2 \
      --max-redirs 3 --connect-timeout 15 --max-time 300 --retry 2 \
      --user-agent "$agente" --header "$pista_1" --header "$pista_2" --header "$pista_3" --output "$descarga/$1" "$node_origen/$1"
  }
  descargar SHASUMS256.txt
  descargar "$node_paquete.tar.xz"
  esperada="$(awk -v n="$node_paquete.tar.xz" '$2 == n { print $1 }' "$descarga/SHASUMS256.txt")"
  obtenida="$(sha256sum "$descarga/$node_paquete.tar.xz" | awk '{ print $1 }')"
  if [[ ! "$esperada" =~ ^[0-9a-f]{64}$ || "$obtenida" != "$esperada" ]]; then
    echo "La suma SHA-256 de $node_paquete.tar.xz no coincide con el SHASUMS256.txt oficial." >&2
    exit 1
  fi
  tar -xJf "$descarga/$node_paquete.tar.xz" -C "$privado" --no-same-owner
  node_bin="$privado/$node_paquete/bin"
fi

herramientas="$node_bin:$python_bin:/usr/bin:/bin"
limpio() {
  env -i PATH="$herramientas" HOME="$privado/home" TMPDIR="$privado/tmp" LANG=C.UTF-8 \
    LD_LIBRARY_PATH="$python_lib" "$@"
}
[[ "$(limpio node -p process.versions.node)" == "$node_version" ]]
[[ "$(limpio python3.12 -c 'import platform; print(platform.python_version())')" == 3.12.15 ]]

limpio node --require "$PWD/herramientas/red/identidad-http.cjs" "$node_bin/../lib/node_modules/npm/bin/npm-cli.js" ci --ignore-scripts --no-audit --no-fund --include=dev --include=optional \
  --user-agent="$agente" --update-notifier=false --registry=https://registry.npmjs.org --cache "$privado/npm-cache"
limpio python3.12 -m plataforma_datos.orquestacion.preparar_dependencias "$PWD"
# esbuild necesita su paquete binario opcional: comprobarlo antes de abrir el almacén privado.
limpio node --input-type=module -e \
  "import {transformSync} from 'esbuild'; transformSync('const n: number = 1', {loader: 'ts'});"

printf '%s\n' "$node_bin" "$python_bin" >> "$GITHUB_PATH"
printf 'TMPDIR=%s\n' "$privado/tmp" >> "$GITHUB_ENV"
printf 'LD_LIBRARY_PATH=%s\n' "$python_lib" >> "$GITHUB_ENV"
