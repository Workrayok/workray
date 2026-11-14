/** Adaptador del CLI oficial. La autorización y la exclusión de efectos pertenecen al consumidor privado. */
import { type SpawnSyncOptionsWithBufferEncoding, type SpawnSyncReturns, spawnSync } from 'node:child_process';
import { chmodSync, lstatSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { leerCronDiario } from '../../src/administracion/configuracion-programada.ts';
import { RUTAS } from '../../src/plataforma/node/rutas.ts';
import { comprobarArtefactoCloudflare } from './artefacto.ts';
import { usaFetchPublico } from './compatibilidad.ts';

const MAX_SOLICITUD = 16_384;
const MAX_CONFIGURACION = 1_048_576;
const MAX_SALIDA = 16_777_216;
const MAX_VERSIONES = 10;
const MAX_TAG = 256;
const MAX_MENSAJE = 1_024;
const PORCENTAJE_TOTAL = 100;
const PLAZO_MS = 120_000;
const PLAZO_LECTURA_MS = 30_000;
const PRIVADO = 0o600;
const DIRECTORIO_PRIVADO = 0o700;
const MASCARA_PERMISOS = 0o777;
const ARGUMENTOS_CLI = 3;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const SHA40 = /^[0-9a-f]{40}$/;
const SHA64 = /^[0-9a-f]{64}$/;
const HEX16 = /^[0-9a-f]{16}$/;
const PERFIL_WRANGLER = fileURLToPath(new URL('../red/identidad-wrangler.cjs', import.meta.url));
const WRANGLER = fileURLToPath(new URL('../../node_modules/wrangler/bin/wrangler.js', import.meta.url));
const CAMPOS_CONFIGURACION = new Set([
  '$schema',
  'name',
  'account_id',
  'main',
  'base_dir',
  'compatibility_date',
  'compatibility_flags',
  'workers_dev',
  'preview_urls',
  'version_metadata',
  'assets',
  'rules',
  'durable_objects',
  'migrations',
  'vars',
  'secrets',
  'kv_namespaces',
  'd1_databases',
  'r2_buckets',
  'services',
  'queues',
  'send_email',
  'analytics_engine_datasets',
  'ai',
  'browser',
  'images',
  'vectorize',
  'hyperdrive',
  'limits',
  'placement',
  'observability',
  'logpush',
  'tail_consumers',
  'streaming_tail_consumers',
  'routes',
  'route',
  'triggers',
]);
type CodigoError =
  | 'entrada-invalida'
  | 'configuracion-incompatible'
  | 'artefacto-invalido'
  | 'wrangler-incierto'
  | 'resultado-invalido'
  | 'deployment-distinto';
type Operacion = 'subir' | 'estado' | 'desplegar' | 'versiones';
interface IdentidadArtefacto {
  readonly revisionCodigo: string;
  readonly huellaPaquete: string;
  readonly sha256Artefacto: string;
}
interface Solicitud {
  readonly version: 1;
  readonly operacion: Operacion;
  readonly intencionId: string;
  readonly configuracion: string;
  readonly artefacto: IdentidadArtefacto & { readonly ruta: string };
  readonly versionId?: string;
  readonly anteriorDeploymentId?: string;
}
interface Deployment {
  readonly deploymentId: string;
  readonly versiones: readonly { readonly versionId: string; readonly porcentaje: number }[];
}
interface Versiones {
  readonly versiones: readonly {
    readonly versionId: string;
    readonly tag: string | null;
    readonly message: string | null;
  }[];
}
export interface RespuestaVersionesCloudflare {
  readonly version: 1;
  readonly operacion: Operacion;
  readonly intencionId: string;
  readonly artefacto: IdentidadArtefacto;
  readonly resultado: Deployment | Versiones | { readonly versionId: string };
}
export interface OrdenWrangler {
  readonly argumentos: readonly string[];
  readonly cwd: string;
  readonly entorno: NodeJS.ProcessEnv;
  readonly stdout: string;
  readonly stderr: string;
  readonly ndjson: string;
}
/** Punto de sustitución para pruebas: la CLI siempre utiliza el ejecutor oficial, nunca una ruta del solicitante. */
export type EjecutorWrangler = (orden: OrdenWrangler) => { readonly status: number | null };
type LanzadorWrangler = (
  argumentos: readonly string[],
  opciones: SpawnSyncOptionsWithBufferEncoding,
) => SpawnSyncReturns<Buffer>;
export class ErrorVersionesCloudflare extends Error {
  readonly codigo: CodigoError;
  constructor(codigo: CodigoError) {
    super(codigo);
    this.codigo = codigo;
  }
}
function exigir(condicion: unknown, codigo: CodigoError): asserts condicion {
  if (!condicion) {
    throw new ErrorVersionesCloudflare(codigo);
  }
}
function objeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}
function cerrado(valor: unknown, campos: string): valor is Record<string, unknown> {
  return objeto(valor) && Object.keys(valor).sort().join(',') === campos.split(',').sort().join(',');
}
function texto(valor: unknown, patron: RegExp): valor is string {
  return typeof valor === 'string' && patron.test(valor);
}
function ruta(valor: unknown): valor is string {
  return typeof valor === 'string' && isAbsolute(valor) && !valor.includes('\0');
}
function identidad(valor: unknown): asserts valor is Solicitud['artefacto'] {
  exigir(cerrado(valor, 'ruta,revisionCodigo,huellaPaquete,sha256Artefacto'), 'entrada-invalida');
  exigir(ruta(valor.ruta) && texto(valor.revisionCodigo, SHA40), 'entrada-invalida');
  exigir(texto(valor.huellaPaquete, HEX16) && texto(valor.sha256Artefacto, SHA64), 'entrada-invalida');
}
function solicitudDe(valor: unknown): Solicitud {
  exigir(objeto(valor), 'entrada-invalida');
  const campos = 'version,operacion,intencionId,configuracion,artefacto';
  exigir(
    cerrado(valor, valor.operacion === 'desplegar' ? `${campos},versionId,anteriorDeploymentId` : campos),
    'entrada-invalida',
  );
  exigir(valor.version === 1 && texto(valor.intencionId, UUID) && ruta(valor.configuracion), 'entrada-invalida');
  exigir(['subir', 'estado', 'desplegar', 'versiones'].includes(String(valor.operacion)), 'entrada-invalida');
  identidad(valor.artefacto);
  if (valor.operacion === 'desplegar') {
    exigir(texto(valor.versionId, UUID) && texto(valor.anteriorDeploymentId, UUID), 'entrada-invalida');
  }
  return valor as unknown as Solicitud;
}
function leerPrivado(archivo: string, maximo: number): Buffer {
  const estado = lstatSync(archivo);
  exigir(estado.isFile() && !estado.isSymbolicLink() && estado.nlink === 1, 'entrada-invalida');
  exigir((estado.mode & MASCARA_PERMISOS) === PRIVADO && estado.size <= maximo, 'entrada-invalida');
  exigir(realpathSync(archivo) === resolve(archivo), 'entrada-invalida');
  const bytes = readFileSync(archivo);
  exigir(bytes.byteLength <= maximo, 'entrada-invalida');
  return bytes;
}
function json(bytes: Uint8Array): unknown {
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
}
function comprobarAssets(valor: unknown): void {
  exigir(
    cerrado(valor, 'directory,binding,run_worker_first,html_handling,not_found_handling'),
    'configuracion-incompatible',
  );
  exigir(typeof valor.directory === 'string' && valor.binding === 'ASSETS', 'configuracion-incompatible');
  exigir(
    valor.run_worker_first === true && valor.html_handling === 'none' && valor.not_found_handling === 'none',
    'configuracion-incompatible',
  );
}
function comprobarDurables(valor: unknown): void {
  exigir(cerrado(valor, 'bindings') && Array.isArray(valor.bindings), 'configuracion-incompatible');
  const esperados = new Map([['REGISTRO_SOCIOS', 'AccesoPublicoDurable']]);
  exigir(valor.bindings.length === esperados.size, 'configuracion-incompatible');
  for (const binding of valor.bindings) {
    exigir(cerrado(binding, 'name,class_name') && typeof binding.name === 'string', 'configuracion-incompatible');
    exigir(
      esperados.get(binding.name) === binding.class_name && esperados.delete(binding.name),
      'configuracion-incompatible',
    );
  }
}
function comprobarReglas(valor: unknown): void {
  exigir(Array.isArray(valor) && valor.length === 1, 'configuracion-incompatible');
  const regla: unknown = valor[0];
  exigir(cerrado(regla, 'type,globs,fallthrough'), 'configuracion-incompatible');
  exigir(regla.type === 'Data' && regla.fallthrough === true, 'configuracion-incompatible');
  exigir(
    Array.isArray(regla.globs) && regla.globs.length === 1 && regla.globs[0] === '**/datos/*.json',
    'configuracion-incompatible',
  );
}
function configuracionDe(valor: unknown): Record<string, unknown> {
  exigir(objeto(valor) && Object.keys(valor).every((k) => CAMPOS_CONFIGURACION.has(k)), 'configuracion-incompatible');
  exigir(
    texto(valor.name, /^[a-z0-9][a-z0-9_-]{0,62}$/) && texto(valor.account_id, /^[0-9a-f]{32}$/),
    'configuracion-incompatible',
  );
  exigir(
    typeof valor.main === 'string' && texto(valor.compatibility_date, /^\d{4}-\d{2}-\d{2}$/),
    'configuracion-incompatible',
  );
  exigir(valor.workers_dev === false && valor.preview_urls === false, 'configuracion-incompatible');
  exigir(
    cerrado(valor.version_metadata, 'binding') && valor.version_metadata.binding === 'CF_VERSION_METADATA',
    'configuracion-incompatible',
  );
  comprobarReglas(valor.rules);
  exigir(usaFetchPublico(valor.compatibility_flags), 'configuracion-incompatible');
  comprobarAssets(valor.assets);
  comprobarDurables(valor.durable_objects);
  if (valor.triggers !== undefined) {
    exigir(
      cerrado(valor.triggers, 'crons') && Array.isArray(valor.triggers.crons) && valor.triggers.crons.length <= 1,
      'configuracion-incompatible',
    );
    try {
      if (valor.triggers.crons.length === 1) {
        leerCronDiario(valor.triggers.crons[0]);
      }
    } catch {
      throw new ErrorVersionesCloudflare('configuracion-incompatible');
    }
  }
  return valor;
}
function comprobarArtefacto(solicitud: Solicitud): void {
  try {
    const resumen = comprobarArtefactoCloudflare(solicitud.artefacto.ruta, solicitud.artefacto.sha256Artefacto);
    exigir(
      resumen.revisionCodigo === solicitud.artefacto.revisionCodigo &&
        resumen.huellaPaquete === solicitud.artefacto.huellaPaquete,
      'artefacto-invalido',
    );
  } catch {
    throw new ErrorVersionesCloudflare('artefacto-invalido');
  }
}
function dentro(raiz: string, destino: string): boolean {
  const desde = relative(realpathSync(raiz), realpathSync(destino));
  return desde === '' || (!isAbsolute(desde) && desde !== '..' && !desde.startsWith(`..${sep}`));
}
function temporalExterno(solicitud: Solicitud): string {
  const padre = realpathSync(tmpdir());
  exigir(!dentro(RUTAS.raiz, padre) && !dentro(solicitud.artefacto.ruta, padre), 'entrada-invalida');
  return mkdtempSync(join(padre, 'cloudflare-versiones-'));
}
function entornoPrivado(temporal: string): NodeJS.ProcessEnv {
  const entorno: NodeJS.ProcessEnv = {};
  for (const nombre of ['PATH', 'SYSTEMROOT', 'CLOUDFLARE_API_TOKEN']) {
    if (process.env[nombre] !== undefined) {
      entorno[nombre] = process.env[nombre];
    }
  }
  return {
    ...entorno,
    HOME: temporal,
    TMPDIR: temporal,
    CI: 'true',
    WRANGLER_SEND_METRICS: 'false',
    WRANGLER_LOG_PATH: join(temporal, 'wrangler.log'),
    CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: 'false',
  };
}
function lanzarOficial(argumentos: readonly string[], opciones: SpawnSyncOptionsWithBufferEncoding) {
  return spawnSync(process.execPath, ['--require', PERFIL_WRANGLER, WRANGLER, ...argumentos], opciones);
}
/** Los dobles sustituyen solo el lanzamiento; la CLI nunca acepta un ejecutable ni opciones libres. */
export function crearEjecutorWrangler(lanzar: LanzadorWrangler = lanzarOficial): EjecutorWrangler {
  return (orden) => {
    const mutacion = orden.argumentos[0] === 'versions' && ['upload', 'deploy'].includes(orden.argumentos[1] ?? '');
    const resultado = lanzar(orden.argumentos, {
      cwd: orden.cwd,
      env: orden.entorno,
      timeout: mutacion ? PLAZO_MS : PLAZO_LECTURA_MS,
      maxBuffer: MAX_SALIDA,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    writeFileSync(orden.stdout, (resultado.stdout ?? Buffer.alloc(0)).subarray(0, MAX_SALIDA), {
      flag: 'wx',
      mode: PRIVADO,
    });
    writeFileSync(orden.stderr, (resultado.stderr ?? Buffer.alloc(0)).subarray(0, MAX_SALIDA), {
      flag: 'wx',
      mode: PRIVADO,
    });
    return { status: resultado.error ? null : resultado.status };
  };
}
function leerSalida(archivo: string): Buffer {
  const estado = lstatSync(archivo);
  exigir(estado.isFile() && !estado.isSymbolicLink() && estado.size <= MAX_SALIDA, 'resultado-invalido');
  const bytes = readFileSync(archivo);
  exigir(bytes.byteLength <= MAX_SALIDA, 'resultado-invalido');
  return bytes;
}
function registroNDJSON(archivo: string, tipo: string, nombre: unknown): Record<string, unknown> {
  const registros = new TextDecoder('utf-8', { fatal: true })
    .decode(leerSalida(archivo))
    .trim()
    .split('\n')
    .map((linea) => json(Buffer.from(linea)));
  const encontrados = registros.filter((r) => objeto(r) && r.type === tipo);
  exigir(encontrados.length === 1, 'resultado-invalido');
  const registro = encontrados[0];
  exigir(objeto(registro) && registro.version === 1 && registro.worker_name === nombre, 'resultado-invalido');
  return registro;
}
function migracionPendiente(orden: OrdenWrangler, status: number | null): boolean {
  if (status !== 1 || orden.argumentos[0] !== 'versions' || orden.argumentos[1] !== 'upload') {
    return false;
  }
  return leerSalida(orden.stderr).includes(
    Buffer.from('This Worker has a pending Durable Object migration, which cannot be applied by'),
  );
}
function deploymentDe(valor: unknown): Deployment {
  exigir(objeto(valor) && texto(valor.id, UUID) && Array.isArray(valor.versions), 'resultado-invalido');
  exigir(valor.versions.length > 0 && valor.versions.length <= MAX_VERSIONES, 'resultado-invalido');
  const versiones = valor.versions.map((v: unknown) => {
    exigir(objeto(v) && texto(v.version_id, UUID), 'resultado-invalido');
    exigir(
      typeof v.percentage === 'number' &&
        Number.isFinite(v.percentage) &&
        v.percentage > 0 &&
        v.percentage <= PORCENTAJE_TOTAL,
      'resultado-invalido',
    );
    return { versionId: v.version_id, porcentaje: v.percentage };
  });
  exigir(new Set(versiones.map((v) => v.versionId)).size === versiones.length, 'resultado-invalido');
  exigir(versiones.reduce((s, v) => s + v.porcentaje, 0) === PORCENTAJE_TOTAL, 'resultado-invalido');
  return { deploymentId: valor.id, versiones };
}
function anotacion(valor: unknown, maximo: number): string | null {
  exigir(valor === undefined || (typeof valor === 'string' && valor.length <= maximo), 'resultado-invalido');
  return valor ?? null;
}
function versionesDe(valor: unknown): Versiones {
  exigir(Array.isArray(valor) && valor.length <= MAX_VERSIONES, 'resultado-invalido');
  const versiones = valor.map((v: unknown) => {
    exigir(objeto(v) && texto(v.id, UUID), 'resultado-invalido');
    exigir(v.annotations === undefined || objeto(v.annotations), 'resultado-invalido');
    const annotations = v.annotations as Record<string, unknown> | undefined;
    return {
      versionId: v.id,
      tag: anotacion(annotations?.['workers/tag'], MAX_TAG),
      message: anotacion(annotations?.['workers/message'], MAX_MENSAJE),
    };
  });
  exigir(new Set(versiones.map((v) => v.versionId)).size === versiones.length, 'resultado-invalido');
  return { versiones };
}
interface Contexto {
  readonly solicitud: Solicitud;
  readonly configuracion: Record<string, unknown>;
  readonly temporal: string;
  readonly ejecutar: EjecutorWrangler;
  contador: number;
}
function invocar(contexto: Contexto, argumentos: string[]): OrdenWrangler {
  const prefijo = join(contexto.temporal, `salida-${contexto.contador++}`);
  const ndjson = `${prefijo}.ndjson`;
  writeFileSync(ndjson, '', { flag: 'wx', mode: PRIVADO });
  const orden: OrdenWrangler = {
    argumentos: [
      ...argumentos,
      '--config',
      join(contexto.temporal, 'wrangler.json'),
      '--env-file',
      join(contexto.temporal, 'vacio.env'),
    ],
    cwd: contexto.temporal,
    entorno: { ...entornoPrivado(contexto.temporal), WRANGLER_OUTPUT_FILE_PATH: ndjson },
    stdout: `${prefijo}.stdout`,
    stderr: `${prefijo}.stderr`,
    ndjson,
  };
  let status: number | null = null;
  try {
    status = contexto.ejecutar(orden).status;
  } catch {
    throw new ErrorVersionesCloudflare('wrangler-incierto');
  }
  if (status !== 0) {
    exigir(!migracionPendiente(orden, status), 'configuracion-incompatible');
    throw new ErrorVersionesCloudflare('wrangler-incierto');
  }
  return orden;
}
function estado(contexto: Contexto): Deployment {
  const salida = invocar(contexto, ['deployments', 'status', '--json']);
  return deploymentDe(json(leerSalida(salida.stdout)));
}
function subir(contexto: Contexto): { versionId: string } {
  const { solicitud } = contexto;
  const salida = invocar(contexto, [
    'versions',
    'upload',
    '--no-bundle',
    '--keep-vars',
    '--tag',
    solicitud.intencionId,
    '--message',
    solicitud.artefacto.sha256Artefacto,
  ]);
  const registro = registroNDJSON(salida.ndjson, 'version-upload', contexto.configuracion.name);
  exigir(texto(registro.version_id, UUID), 'resultado-invalido');
  return { versionId: registro.version_id };
}
function desplegar(contexto: Contexto): Deployment {
  const { solicitud } = contexto;
  exigir(estado(contexto).deploymentId === solicitud.anteriorDeploymentId, 'deployment-distinto');
  const salida = invocar(contexto, ['versions', 'deploy', `${solicitud.versionId}@100%`, '--yes']);
  const registro = registroNDJSON(salida.ndjson, 'version-deploy', contexto.configuracion.name);
  exigir(texto(registro.deployment_id, UUID), 'resultado-invalido');
  const actual = estado(contexto);
  exigir(actual.deploymentId === registro.deployment_id && actual.versiones.length === 1, 'resultado-invalido');
  const unica = actual.versiones[0];
  exigir(
    unica && unica.versionId === solicitud.versionId && unica.porcentaje === PORCENTAJE_TOTAL,
    'resultado-invalido',
  );
  return actual;
}
function operar(contexto: Contexto): RespuestaVersionesCloudflare['resultado'] {
  switch (contexto.solicitud.operacion) {
    case 'estado':
      return estado(contexto);
    case 'subir':
      return subir(contexto);
    case 'desplegar':
      return desplegar(contexto);
    case 'versiones':
      return versionesDe(json(leerSalida(invocar(contexto, ['versions', 'list', '--json']).stdout)));
  }
}
function prepararConfiguracion(temporal: string, configuracion: Record<string, unknown>, artefacto: string): void {
  const copia = {
    ...configuracion,
    main: join(artefacto, 'worker/worker.mjs'),
    base_dir: join(artefacto, 'worker'),
    assets: { ...(configuracion.assets as Record<string, unknown>), directory: join(artefacto, 'web') },
  };
  writeFileSync(join(temporal, 'wrangler.json'), JSON.stringify(copia), { flag: 'wx', mode: PRIVADO });
  writeFileSync(join(temporal, 'vacio.env'), '', { flag: 'wx', mode: PRIVADO });
}
function operarComprobado(contexto: Contexto): RespuestaVersionesCloudflare['resultado'] {
  try {
    const resultado = operar(contexto);
    comprobarArtefacto(contexto.solicitud);
    return resultado;
  } catch (error) {
    if (error instanceof ErrorVersionesCloudflare) {
      throw error;
    }
    throw new ErrorVersionesCloudflare('resultado-invalido');
  }
}
/** Verifica los bytes antes y después. No reconstruye ni modifica configuración, artefacto o secretos remotos. */
export function ejecutarVersionesCloudflare(
  valor: unknown,
  ejecutar: EjecutorWrangler = crearEjecutorWrangler(),
): RespuestaVersionesCloudflare {
  const solicitud = solicitudDe(valor);
  const configuracion = configuracionDe(json(leerPrivado(solicitud.configuracion, MAX_CONFIGURACION)));
  comprobarArtefacto(solicitud);
  const temporal = temporalExterno(solicitud);
  chmodSync(temporal, DIRECTORIO_PRIVADO);
  try {
    prepararConfiguracion(temporal, configuracion, solicitud.artefacto.ruta);
    const resultado = operarComprobado({ solicitud, configuracion, temporal, ejecutar, contador: 0 });
    const { revisionCodigo, huellaPaquete, sha256Artefacto } = solicitud.artefacto;
    const respuesta: RespuestaVersionesCloudflare = {
      version: 1,
      operacion: solicitud.operacion,
      intencionId: solicitud.intencionId,
      artefacto: { revisionCodigo, huellaPaquete, sha256Artefacto },
      resultado,
    };
    exigir(Buffer.byteLength(JSON.stringify(respuesta)) <= MAX_SOLICITUD, 'resultado-invalido');
    return respuesta;
  } finally {
    rmSync(temporal, { recursive: true, force: true });
  }
}
if (import.meta.main) {
  try {
    exigir(process.argv.length === ARGUMENTOS_CLI && ruta(process.argv[2]), 'entrada-invalida');
    console.log(JSON.stringify(ejecutarVersionesCloudflare(json(leerPrivado(process.argv[2], MAX_SOLICITUD)))));
  } catch (error) {
    console.log(
      JSON.stringify({
        version: 1,
        error: error instanceof ErrorVersionesCloudflare ? error.codigo : 'entrada-invalida',
      }),
    );
    process.exitCode = 1;
  }
}
