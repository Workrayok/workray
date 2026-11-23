// La salida publicable: la web estática construida, en web/, la configuración de su alojamiento (firebase.json y
// .firebaserc, alojamiento-firebase.ts) y su descriptor artefacto.json, que acredita integridad (bytes, paquete y
// manifiesto del dispositivo), no autenticidad. Su promoción sustituye la salida con reserva y respaldo.
import { createHash } from 'node:crypto';
import fs, { type Stats } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { ARCHIVO_EXCLUSIONES_WEB, exclusionesDeArchivos } from '../../src/comun/exclusiones-de-archivos.ts';
import { paqueteDeManifiesto } from '../../src/plataforma/node/paquete-publicado.ts';
import { versionDelPaquete } from '../../src/plataforma/paquete-publicado.ts';
import { leerManifiesto } from '../../web/scripts/firmas/manifiesto-firmado.js';
import { CONFIGURACION_DE_HOSTING, PROYECTOS_DE_FIREBASE } from './alojamiento-firebase.ts';

/** El descriptor de la salida, junto a web/: lo que se publica es solo la carpeta web/. */
export const DESCRIPTOR_SALIDA = 'artefacto.json';
const SOLO_PROPIETARIO = 0o700;
const MAX_DESCRIPTOR = 8_388_608;
const MAX_ARCHIVO = 26_214_400;
const MAX_TOTAL = 1_073_741_824;
const MAX_ARCHIVOS = 20_000;
const MAX_RUTA = 512;
const HEX64 = /^[0-9a-f]{64}$/;
const HEX40 = /^[0-9a-f]{40}$/;
const HEX16 = /^[0-9a-f]{16}$/;
const ERROR = 'Salida construida no verificable';
const ERROR_PROMOCION = 'No se puede promover la salida construida';
/** Los únicos archivos fuera de web/: la configuración del alojamiento, que no se publica como parte de la web. */
const ARCHIVOS_DEL_ALOJAMIENTO: ReadonlySet<string> = new Set([PROYECTOS_DE_FIREBASE, CONFIGURACION_DE_HOSTING]);

interface Archivo {
  readonly ruta: string;
  readonly bytes: number;
  readonly sha256: string;
}
export interface DescriptorSalida {
  readonly version: 1;
  readonly revisionCodigo: string;
  readonly huellaPaquete: string;
  readonly sha256ManifiestoPaquete: string;
  readonly sha256ManifiestoDispositivo: string;
  readonly archivos: readonly Archivo[];
}
export interface ResumenSalida {
  readonly version: 1;
  readonly revisionCodigo: string;
  readonly huellaPaquete: string;
  readonly sha256Artefacto: string;
  readonly archivos: number;
  readonly bytesTotales: number;
}
class FalloSalida extends Error {}

function exigir(condicion: unknown, mensaje = ERROR): asserts condicion {
  if (!condicion) {
    throw new FalloSalida(mensaje);
  }
}
const sha = (bytes: Uint8Array): string => createHash('sha256').update(bytes).digest('hex');
const estado = (ruta: string): Stats | undefined => fs.lstatSync(ruta, { throwIfNoEntry: false });
const mismo = (actual: Stats | undefined, esperado: Stats): boolean =>
  !!actual && actual.dev === esperado.dev && actual.ino === esperado.ino;
const mismos = (a: readonly string[], b: readonly string[]): void =>
  exigir(a.length === b.length && a.every((valor, i) => valor === b[i]));

/** Solo archivos ordinarios, sin enlaces ni nombres compartidos, dentro de su tope. */
function leer(ruta: string, limite: number): Buffer {
  const info = fs.lstatSync(ruta);
  exigir(info.isFile() && !info.isSymbolicLink() && info.nlink === 1 && info.size <= limite);
  const bytes = fs.readFileSync(ruta);
  exigir(bytes.byteLength <= limite);
  return bytes;
}
/** Los archivos de una carpeta, con «/» y en orden; un enlace o cualquier entrada que no sea archivo la invalida. */
function inventario(raiz: string): string[] {
  const archivos: string[] = [];
  for (const entrada of fs.readdirSync(raiz, { recursive: true, withFileTypes: true })) {
    exigir(entrada.isFile() || entrada.isDirectory());
    if (entrada.isFile()) {
      archivos.push(relative(raiz, join(entrada.parentPath, entrada.name)).split(sep).join('/'));
    }
  }
  exigir(archivos.length <= MAX_ARCHIVOS + 1);
  return archivos.sort();
}
function objeto(valor: unknown, campos: string): Record<string, unknown> {
  exigir(typeof valor === 'object' && valor !== null && !Array.isArray(valor));
  exigir(Object.keys(valor).sort().join(',') === campos.split(',').sort().join(','));
  return valor as Record<string, unknown>;
}
function archivoDe(entrada: unknown): Archivo {
  const a = objeto(entrada, 'ruta,bytes,sha256');
  // biome-ignore lint/suspicious/noControlCharactersInRegex: las rutas rechazan explícitamente caracteres de control.
  exigir(typeof a.ruta === 'string' && a.ruta.length <= MAX_RUTA && !/[\\:\x00-\x1f\x7f]/u.test(a.ruta));
  exigir(
    (a.ruta.startsWith('web/') || ARCHIVOS_DEL_ALOJAMIENTO.has(a.ruta)) &&
      a.ruta.split('/').every((p) => p !== '' && p !== '.' && p !== '..'),
  );
  exigir(typeof a.bytes === 'number' && Number.isSafeInteger(a.bytes) && a.bytes >= 0 && a.bytes <= MAX_ARCHIVO);
  exigir(typeof a.sha256 === 'string' && HEX64.test(a.sha256));
  return { ruta: a.ruta, bytes: a.bytes, sha256: a.sha256 };
}
function descriptorDe(valor: unknown): DescriptorSalida {
  const o = objeto(
    valor,
    'version,revisionCodigo,huellaPaquete,sha256ManifiestoPaquete,sha256ManifiestoDispositivo,archivos',
  );
  exigir(o.version === 1 && typeof o.revisionCodigo === 'string' && HEX40.test(o.revisionCodigo));
  exigir(typeof o.huellaPaquete === 'string' && HEX16.test(o.huellaPaquete));
  exigir(typeof o.sha256ManifiestoPaquete === 'string' && HEX64.test(o.sha256ManifiestoPaquete));
  exigir(typeof o.sha256ManifiestoDispositivo === 'string' && HEX64.test(o.sha256ManifiestoDispositivo));
  exigir(versionDelPaquete(o.sha256ManifiestoPaquete) === o.huellaPaquete);
  exigir(Array.isArray(o.archivos) && o.archivos.length > 0 && o.archivos.length <= MAX_ARCHIVOS);
  let anterior = '';
  let total = 0;
  const alias = new Set<string>();
  for (const entrada of o.archivos) {
    const a = archivoDe(entrada);
    const plegada = a.ruta.normalize('NFC').toLowerCase();
    exigir(a.ruta > anterior && !alias.has(plegada));
    anterior = a.ruta;
    alias.add(plegada);
    total += a.bytes;
  }
  exigir(total <= MAX_TOTAL);
  return o as unknown as DescriptorSalida;
}

/** Valida la identidad externa, el esquema cerrado y las rutas sin abrir los archivos del inventario. */
export function leerDescriptorSalida(archivo: string, sha256Esperado: string): DescriptorSalida {
  exigir(typeof sha256Esperado === 'string' && HEX64.test(sha256Esperado));
  const bytes = leer(archivo, MAX_DESCRIPTOR);
  exigir(sha(bytes) === sha256Esperado, `${ERROR}: la huella del descriptor no coincide`);
  try {
    return descriptorDe(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)));
  } catch (error) {
    if (error instanceof FalloSalida || error instanceof SyntaxError || error instanceof TypeError) {
      throw new FalloSalida(`${ERROR}: descriptor no válido`);
    }
    throw error;
  }
}

/** El paquete y el motor publicados son exactamente los que declaran su manifiesto y el del dispositivo. */
function comprobarManifiestos(raiz: string, d: DescriptorSalida): void {
  const paquete = `web/paquete/${d.huellaPaquete}/`;
  const bytesPaquete = leer(join(raiz, paquete, 'manifiesto.json'), MAX_ARCHIVO);
  const bytesDispositivo = leer(join(raiz, 'web/firmas/manifiesto.json'), MAX_ARCHIVO);
  exigir(sha(bytesPaquete) === d.sha256ManifiestoPaquete && sha(bytesDispositivo) === d.sha256ManifiestoDispositivo);
  const publicado = paqueteDeManifiesto(paquete, bytesPaquete);
  exigir(publicado.version === d.huellaPaquete);
  const contenido = JSON.parse(bytesPaquete.toString('utf8')) as Record<string, { sha256: string }>;
  const archivos = new Map(d.archivos.map((a) => [a.ruta, a]));
  mismos(
    d.archivos.filter((a) => a.ruta.startsWith('web/paquete/')).map((a) => a.ruta),
    publicado.archivos.map((a) => paquete + a).sort(),
  );
  for (const nombre of publicado.archivos.slice(1)) {
    exigir(archivos.get(paquete + nombre)?.sha256 === contenido[nombre]?.sha256);
  }
  const dispositivo = leerManifiesto(bytesDispositivo, d.huellaPaquete).archivos;
  const motorYPaquete = d.archivos.filter((a) => a.ruta.startsWith('web/motor/') || a.ruta.startsWith('web/paquete/'));
  exigir(motorYPaquete.some((a) => a.ruta.startsWith('web/motor/')));
  mismos(
    motorYPaquete.map((a) => a.ruta),
    [...dispositivo.keys()].map((a) => `web/${a}`).sort(),
  );
  for (const archivo of motorYPaquete) {
    exigir(dispositivo.get(archivo.ruta.slice('web/'.length)) === archivo.sha256);
  }
}

/** Comprueba la identidad externa y cada byte de la salida; no reconstruye ni necesita la candidata de origen. */
export function comprobarSalidaConstruida(destino: string, sha256Esperado: string): ResumenSalida {
  const raiz = resolve(destino);
  const info = fs.lstatSync(raiz);
  exigir(info.isDirectory() && !info.isSymbolicLink());
  const d = leerDescriptorSalida(join(raiz, DESCRIPTOR_SALIDA), sha256Esperado);
  mismos(inventario(raiz), [DESCRIPTOR_SALIDA, ...d.archivos.map((a) => a.ruta)].sort());
  for (const a of d.archivos) {
    const bytes = leer(join(raiz, a.ruta), MAX_ARCHIVO);
    exigir(bytes.byteLength === a.bytes && sha(bytes) === a.sha256);
  }
  comprobarManifiestos(raiz, d);
  return {
    version: 1,
    revisionCodigo: d.revisionCodigo,
    huellaPaquete: d.huellaPaquete,
    sha256Artefacto: sha256Esperado,
    archivos: d.archivos.length,
    bytesTotales: d.archivos.reduce((suma, a) => suma + a.bytes, 0),
  };
}

/**
 * Escribe en `destino`, que no debe existir, los archivos publicables de la web comprobada (sin lo que excluye su
 * .assetsignore, como hace el servidor local), la configuración de su alojamiento, si se pide, y su descriptor, y la
 * comprueba antes de devolver su resumen. La revisión la declara quien construye: aquí no se acredita Git ni una firma
 * digital. `contexto.alojamiento` da los archivos del alojamiento (ARCHIVOS_DEL_ALOJAMIENTO) para las rutas publicadas
 * de la web.
 */
export function exportarSalidaConstruida(
  destino: string,
  revisionCodigo: string,
  huellaPaquete: string,
  contexto: {
    readonly web: string;
    readonly paquete: string;
    readonly alojamiento?: (archivos: readonly string[]) => ReadonlyMap<string, string>;
  },
): ResumenSalida {
  exigir(HEX40.test(revisionCodigo) && HEX16.test(huellaPaquete));
  exigir(!estado(destino));
  const excluidas = exclusionesDeArchivos(fs.readFileSync(join(contexto.web, ARCHIVO_EXCLUSIONES_WEB), 'utf8'));
  fs.mkdirSync(destino, { mode: SOLO_PROPIETARIO });
  const archivos: Archivo[] = [];
  for (const ruta of inventario(contexto.web).filter((r) => !excluidas.some((patron) => patron.test(r)))) {
    const bytes = leer(join(contexto.web, ruta), MAX_ARCHIVO);
    fs.mkdirSync(dirname(join(destino, 'web', ruta)), { recursive: true });
    fs.writeFileSync(join(destino, 'web', ruta), bytes, { flag: 'wx' });
    archivos.push({ ruta: `web/${ruta}`, bytes: bytes.byteLength, sha256: sha(bytes) });
  }
  const deLaWeb = archivos.map(({ ruta }) => ruta.slice('web/'.length));
  for (const [nombre, texto] of [...(contexto.alojamiento?.(deLaWeb) ?? [])].sort(([a], [b]) => (a < b ? 1 : -1))) {
    exigir(ARCHIVOS_DEL_ALOJAMIENTO.has(nombre));
    const bytes = Buffer.from(texto);
    fs.writeFileSync(join(destino, nombre), bytes, { flag: 'wx' });
    archivos.unshift({ ruta: nombre, bytes: bytes.byteLength, sha256: sha(bytes) });
  }
  const descriptor: DescriptorSalida = {
    version: 1,
    revisionCodigo,
    huellaPaquete,
    sha256ManifiestoPaquete: sha(leer(join(contexto.paquete, 'manifiesto.json'), MAX_ARCHIVO)),
    sha256ManifiestoDispositivo: sha(leer(join(contexto.web, 'firmas/manifiesto.json'), MAX_ARCHIVO)),
    archivos,
  };
  const contenido = Buffer.from(`${JSON.stringify(descriptor, null, 2)}\n`);
  exigir(contenido.byteLength <= MAX_DESCRIPTOR);
  fs.writeFileSync(join(destino, DESCRIPTOR_SALIDA), contenido, { flag: 'wx' });
  return comprobarSalidaConstruida(destino, sha(contenido));
}

interface Promocion {
  readonly destino: string;
  readonly etapa: string;
  readonly nuevo: string;
  readonly respaldo: string;
  readonly anterior: { readonly estado: Stats; readonly sha256: string } | undefined;
  reserva: Stats | undefined;
  publicada: Stats | undefined;
  trasladado: boolean;
  conservar: boolean;
}
function promocionPosible(condicion: unknown): asserts condicion {
  exigir(condicion, ERROR_PROMOCION);
}
function dentro(padre: string, hijo: string): boolean {
  const ruta = relative(padre, hijo);
  return ruta === '' || (ruta !== '..' && !ruta.startsWith(`..${sep}`) && !isAbsolute(ruta));
}
function rutas(origen: string, destino: string): { fuente: string; final: string } {
  const fuente = resolve(origen);
  const final = resolve(destino);
  promocionPosible(fs.realpathSync(fuente) === fuente && fs.realpathSync(dirname(final)) === dirname(final));
  promocionPosible(fs.lstatSync(dirname(final)).isDirectory() && !dentro(fuente, final) && !dentro(final, fuente));
  return { fuente, final };
}
function anterior(destino: string): Promocion['anterior'] {
  const info = estado(destino);
  if (!info) {
    return undefined;
  }
  promocionPosible(info.isDirectory() && !info.isSymbolicLink());
  const sha256 = sha(leer(join(destino, DESCRIPTOR_SALIDA), MAX_DESCRIPTOR));
  comprobarSalidaConstruida(destino, sha256);
  promocionPosible(mismo(estado(destino), info));
  return { estado: info, sha256 };
}
function copiar(fuente: string, nuevo: string, sha256: string): void {
  const d = leerDescriptorSalida(join(fuente, DESCRIPTOR_SALIDA), sha256);
  fs.mkdirSync(nuevo, { mode: SOLO_PROPIETARIO });
  const tamanos = new Map(d.archivos.map((a) => [a.ruta, a.bytes]));
  for (const ruta of [DESCRIPTOR_SALIDA, ...d.archivos.map((a) => a.ruta)]) {
    const info = fs.lstatSync(join(fuente, ruta));
    const tamano = ruta === DESCRIPTOR_SALIDA ? MAX_DESCRIPTOR : tamanos.get(ruta);
    promocionPosible(info.isFile() && info.nlink === 1 && tamano !== undefined && info.size <= tamano);
    fs.mkdirSync(dirname(join(nuevo, ruta)), { recursive: true });
    fs.copyFileSync(join(fuente, ruta), join(nuevo, ruta), fs.constants.COPYFILE_EXCL);
  }
  comprobarSalidaConstruida(nuevo, sha256);
  comprobarSalidaConstruida(fuente, sha256);
}
function publicar(p: Promocion, sha256: string): void {
  if (p.anterior) {
    promocionPosible(mismo(estado(p.destino), p.anterior.estado));
    comprobarSalidaConstruida(p.destino, p.anterior.sha256);
    fs.renameSync(p.destino, p.respaldo);
    p.trasladado = true;
  } else {
    promocionPosible(!estado(p.destino));
  }
  // La carpeta vacía propia impide reemplazar una carpeta que aparezca durante la preparación.
  fs.mkdirSync(p.destino, { mode: SOLO_PROPIETARIO });
  p.reserva = fs.lstatSync(p.destino);
  promocionPosible(mismo(estado(p.destino), p.reserva));
  const nueva = fs.lstatSync(p.nuevo);
  fs.renameSync(p.nuevo, p.destino);
  p.reserva = undefined;
  p.publicada = nueva;
  comprobarSalidaConstruida(p.destino, sha256);
}
function restaurar(p: Promocion): void {
  if (p.publicada) {
    promocionPosible(mismo(estado(p.destino), p.publicada));
    fs.renameSync(p.destino, p.nuevo);
  } else if (p.reserva && mismo(estado(p.destino), p.reserva)) {
    fs.rmdirSync(p.destino);
  }
  if (p.trasladado && p.anterior) {
    promocionPosible(!estado(p.destino));
    comprobarSalidaConstruida(p.respaldo, p.anterior.sha256);
    fs.renameSync(p.respaldo, p.destino);
    p.trasladado = false;
  }
}
function promover(p: Promocion, sha256: string): void {
  try {
    publicar(p, sha256);
  } catch (error) {
    try {
      restaurar(p);
    } catch (restauracion) {
      p.conservar = true;
      throw new AggregateError(
        [error, restauracion],
        `${ERROR_PROMOCION}; se conserva la etapa de recuperación: ${p.etapa}`,
      );
    }
    throw error;
  }
  if (p.anterior) {
    try {
      comprobarSalidaConstruida(p.respaldo, p.anterior.sha256);
    } catch (error) {
      p.conservar = true;
      throw new Error(`${ERROR_PROMOCION}; se conserva la etapa de recuperación: ${p.etapa}`, { cause: error });
    }
  }
}
function conEtapa(fuente: string, final: string, sha256: string): void {
  const previo = anterior(final);
  const etapa = fs.mkdtempSync(join(dirname(final), `.${basename(final)}.etapa-`));
  fs.chmodSync(etapa, SOLO_PROPIETARIO);
  const p: Promocion = {
    destino: final,
    etapa,
    nuevo: join(etapa, 'nuevo'),
    respaldo: join(etapa, 'anterior'),
    anterior: previo,
    reserva: undefined,
    publicada: undefined,
    trasladado: false,
    conservar: false,
  };
  try {
    copiar(fuente, p.nuevo, sha256);
    promover(p, sha256);
  } finally {
    if (!p.conservar) {
      fs.rmSync(etapa, { recursive: true });
    }
  }
}

/**
 * Copia una salida verificada y sustituye solo una salida ausente o íntegra según su descriptor propio.
 * Exige padres canónicos existentes y rutas disjuntas. La reserva hermana excluye otras promociones cooperantes;
 * una reserva abandonada requiere revisión manual. No borra el origen ni acredita la autenticidad de la salida previa.
 * Ante un fallo intenta restaurar la salida anterior; si no puede, conserva su respaldo e indica la etapa en el error.
 * No garantiza recuperación automática tras terminar el proceso o perder alimentación.
 */
export function promoverSalidaConstruida(origen: string, destino: string, sha256: string): void {
  const { fuente, final } = rutas(origen, destino);
  comprobarSalidaConstruida(fuente, sha256);
  const bloqueo = join(dirname(final), `.${basename(final)}.promocion`);
  fs.mkdirSync(bloqueo, { mode: SOLO_PROPIETARIO });
  const propia = fs.lstatSync(bloqueo);
  try {
    conEtapa(fuente, final, sha256);
  } finally {
    if (mismo(estado(bloqueo), propia)) {
      fs.rmdirSync(bloqueo);
    }
  }
}

if (import.meta.main) {
  const { ejecutar, orden } = await import('../comun/opciones.ts');
  await ejecutar(() => {
    const { positionals, values } = orden(
      'node herramientas/web/salida-construida.ts <carpeta> --sha256 <huella>\nComprueba una salida construida (dist/) contra la huella de su artefacto.json que dio la construcción.',
    ).leer({ allowPositionals: true, options: { sha256: { type: 'string' } } });
    const [carpeta] = positionals;
    if (positionals.length !== 1 || carpeta === undefined || values.sha256 === undefined) {
      throw new Error('Indica la carpeta y --sha256');
    }
    console.log(JSON.stringify(comprobarSalidaConstruida(carpeta, values.sha256)));
  }, 'Comprobación de la salida');
}
