// Compone datos/ingles.json, la parte inglesa del paquete, solo con fuentes oficiales: las tareas y los títulos de los
// grupos de 4 cifras en inglés de la OIT (datos/oit.json) y las etiquetas inglesas de ESCO de su captura. Lo único
// traducido son los nombres cortos de las tareas (datos/fuentes/ingles/tareas-corto.json, con IA, a partir del castellano); si faltan,
// la tarea va sin `corto` y el dominio enseña el castellano, marcado. Registra su entrada en datos/manifiesto.json con
// las huellas de sus orígenes, como las demás herramientas que escriben en el paquete.
// --comprobar vuelve a componerlo y lo compara byte a byte. La captura (var/) no se versiona: sin ella, comprueba todo
// lo que no es de ESCO, lo dice y no falla.
// Uso: npm run datos:ingles | npm run datos:ingles -- --comprobar

import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { esObjeto, esTexto } from '../../src/comun/json.ts';
import { esDatosIngles } from '../../src/dominio/esquemas-paquete.ts';
import type { DatosIngles, DatosOit } from '../../src/dominio/tipos-paquete.ts';
import { ARCHIVO_DE_CADA_PARTE, MANIFIESTO } from '../../src/plataforma/archivos-del-paquete.ts';
import { type EscoEnIngles, escoEnIngles, type OcupacionesDelPaquete } from './esco.ts';
import { huellaEnFlujo } from './zip.ts';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
const DATOS = join(RAIZ, 'datos');
const ARCHIVO = ARCHIVO_DE_CADA_PARTE.ingles;
const ORIGENES = {
  oit: join(DATOS, ARCHIVO_DE_CADA_PARTE.oit),
  esco: join(DATOS, ARCHIVO_DE_CADA_PARTE.esco),
  cortos: join(DATOS, 'fuentes/ingles/tareas-corto.json'),
  captura: join(RAIZ, 'var/actualizacion/originales/esco/biblioteca-api.zip'),
};
const PROCEDENCIA_DE_LA_CAPTURA = join(RAIZ, 'var/actualizacion/originales/esco/procedencia.json');
const TEXTOS = join(DATOS, ARCHIVO_DE_CADA_PARTE.textos);

/** Lo que se dice de los textos traducidos y del conjunto: veraz, porque todo lo demás es oficial y literal. */
const MARCA = 'traducido con IA';
const ESTADO = 'oficial';
/** La frase de atribución que pide ESCO, el aviso legal de la Comisión y lo que se ha seleccionado de la fuente. */
const LICENCIA_ESCO =
  '© European Union. Reuse is authorised under Commission Decision 2011/833/EU and the legal notice of the European ' +
  'Commission (https://commission.europa.eu/legal-notice_en), provided the source is acknowledged and changes are ' +
  'indicated.';
const MODIFICACIONES_ESCO =
  'Selection: the English preferred label and the English alternative labels of each ESCO occupation, unchanged. ' +
  'Lightkeeper does not edit them.';

const BYTES_POR_KB = 1024;

const sha256 = (bytes: Uint8Array): string => createHash('sha256').update(bytes).digest('hex');
const leerJson = (ruta: string): unknown => JSON.parse(readFileSync(ruta, 'utf8'));
const rutaDelProducto = (ruta: string): string => relative(RAIZ, ruta).split('\\').join('/');

/** Los nombres cortos traducidos, comprobados: cada uno de una tarea de la OIT y con texto. Sin archivo, ninguno. */
export function leerCortos(valor: unknown, tareas: DatosOit['tareas']): Record<string, string> {
  if (valor === undefined) {
    return {};
  }
  if (!esObjeto(valor)) {
    throw new Error('datos/fuentes/ingles/tareas-corto.json no es un objeto { "id de tarea": "nombre corto" }');
  }
  for (const [id, corto] of Object.entries(valor)) {
    if (!Object.hasOwn(tareas, id) || !esTexto(corto) || corto.trim() === '') {
      throw new Error(
        `datos/fuentes/ingles/tareas-corto.json: «${id}» no es una tarea de la OIT con un nombre corto en texto`,
      );
    }
  }
  return valor as Record<string, string>;
}

/**
 * La parte inglesa del paquete, en un orden fijo (el de oit.json y el de esco.json), para que dos composiciones con
 * las mismas fuentes den los mismos bytes.
 *
 * @param oit - Los datos de la OIT del paquete.
 * @param cortos - Los nombres cortos traducidos, por tarea.
 * @param esco - El inglés oficial de ESCO para las ocupaciones del paquete.
 * @returns El contenido de ingles.json, comprobado con su esquema.
 */
export function componerIngles(
  oit: DatosOit,
  cortos: Readonly<Record<string, string>>,
  esco: EscoEnIngles,
): DatosIngles {
  const tareas: DatosIngles['tareas'] = {};
  for (const [id, tarea] of Object.entries(oit.tareas)) {
    const corto = cortos[id];
    tareas[id] = corto === undefined ? { texto: tarea.texto_en } : { corto, texto: tarea.texto_en };
  }
  const grupos = Object.fromEntries(Object.entries(oit.ocupaciones).map(([isco, grupo]) => [isco, grupo.titulo_en]));
  const ingles: DatosIngles = {
    idioma: 'en',
    marca: MARCA,
    estado: ESTADO,
    aviso_traduccion: oit.fuente.aviso_adaptacion,
    tareas,
    grupos,
    ocupaciones: esco.ocupaciones,
    alternativas: esco.alternativas,
    fuentes: {
      oit: { cita: oit.fuente.cita },
      esco: {
        cita: `This service uses the ESCO classification of the European Commission. ESCO ${esco.version}.`,
        licencia: LICENCIA_ESCO,
        modificaciones: MODIFICACIONES_ESCO,
        version: esco.version,
        consultado: esco.consultado,
      },
    },
  };
  if (!esDatosIngles(ingles)) {
    throw new Error('la parte inglesa compuesta no tiene la forma del paquete');
  }
  return ingles;
}

/** Los bytes de ingles.json: JSON compacto, porque el paquete se descarga entero en la copia sin conexión. */
export const bytesDe = (ingles: DatosIngles): Buffer => Buffer.from(`${JSON.stringify(ingles)}\n`);

/** La entrada del manifiesto: la huella del archivo y las de sus orígenes, por su ruta en el producto. */
function entradaDelManifiesto(bytes: Buffer, origenes: Readonly<Record<string, string>>) {
  return { origenes, sha256: sha256(bytes) };
}

/** Las huellas de los orígenes que están en el repositorio; la de la captura se añade aparte. */
function huellasVersionadas(): Record<string, string> {
  const huellas: Record<string, string> = {};
  for (const ruta of [ORIGENES.oit, ORIGENES.esco, ORIGENES.cortos]) {
    if (existsSync(ruta)) {
      huellas[rutaDelProducto(ruta)] = sha256(readFileSync(ruta));
    }
  }
  return huellas;
}

/** Cuántas tareas con nombre corto en castellano no lo tienen aún en inglés, y cuántas no lo tienen en castellano. */
function avisoDeCortos(ingles: DatosIngles): string {
  const textos = leerJson(TEXTOS) as { tareas: Record<string, { corto?: string }> };
  const ids = Object.keys(ingles.tareas);
  const sinCorto = ids.filter((id) => ingles.tareas[id]?.corto === undefined);
  const sinCastellano = sinCorto.filter((id) => textos.tareas[id]?.corto === undefined);
  const faltan = sinCorto.length - sinCastellano.length;
  const aviso = faltan > 0 ? `; aviso: faltan ${faltan} nombres cortos en inglés (se enseñará el castellano)` : '';
  const conCorto = `${ids.length - sinCorto.length} de ${ids.length} tareas con nombre corto en inglés${aviso}`;
  return `${conCorto}; ${sinCastellano.length} solo en inglés de la OIT, sin nombre corto en ningún idioma`;
}

/** El resumen de lo compuesto, con su peso. */
function resumen(ingles: DatosIngles, bytes: Buffer): string {
  const alternativas = Object.values(ingles.alternativas).reduce((total, lista) => total + lista.length, 0);
  return [
    `${Object.keys(ingles.grupos).length} grupos de 4 cifras`,
    `${Object.keys(ingles.ocupaciones).length} ocupaciones ESCO`,
    `${alternativas} denominaciones alternativas en ${Object.keys(ingles.alternativas).length} ocupaciones`,
    avisoDeCortos(ingles),
    `${(bytes.length / BYTES_POR_KB).toFixed(0)} KB`,
  ].join('; ');
}

/** La parte de ESCO leída de la captura, con la huella del zip; falla claro si la captura no está. */
async function escoDeLaCaptura(): Promise<{ esco: EscoEnIngles; huella: string }> {
  const ocupaciones = (leerJson(ORIGENES.esco) as { ocupaciones: OcupacionesDelPaquete }).ocupaciones;
  const huella = await huellaEnFlujo(ORIGENES.captura);
  const esco = escoEnIngles(ORIGENES.captura, leerJson(PROCEDENCIA_DE_LA_CAPTURA), ocupaciones);
  return { esco, huella };
}

/** Compone con la captura, escribe ingles.json y su entrada del manifiesto. */
async function escribir(): Promise<void> {
  if (!existsSync(ORIGENES.captura) || !existsSync(PROCEDENCIA_DE_LA_CAPTURA)) {
    throw new Error(`falta la captura de ESCO (${rutaDelProducto(ORIGENES.captura)} y su procedencia.json)`);
  }
  const oit = leerJson(ORIGENES.oit) as DatosOit;
  const cortos = leerCortos(existsSync(ORIGENES.cortos) ? leerJson(ORIGENES.cortos) : undefined, oit.tareas);
  const { esco, huella } = await escoDeLaCaptura();
  const ingles = componerIngles(oit, cortos, esco);
  const bytes = bytesDe(ingles);
  const origenes = { ...huellasVersionadas(), [rutaDelProducto(ORIGENES.captura)]: huella };
  const manifiesto = leerJson(join(DATOS, MANIFIESTO)) as Record<string, unknown>;
  manifiesto[ARCHIVO] = entradaDelManifiesto(bytes, origenes);
  writeFileSync(join(DATOS, ARCHIVO), bytes);
  writeFileSync(join(DATOS, MANIFIESTO), `${JSON.stringify(manifiesto, null, 2)}\n`);
  console.log(`Escrito datos/${ARCHIVO} y su entrada en ${MANIFIESTO}: ${resumen(ingles, bytes)}`);
}

/** Vuelve a componer y exige los mismos bytes y la misma entrada del manifiesto. */
async function comprobar(): Promise<void> {
  const ruta = join(DATOS, ARCHIVO);
  const escrito = readFileSync(ruta);
  const leido: unknown = JSON.parse(escrito.toString('utf8'));
  if (!esDatosIngles(leido)) {
    throw new Error(`datos/${ARCHIVO} no tiene la forma de la parte inglesa del paquete`);
  }
  const oit = leerJson(ORIGENES.oit) as DatosOit;
  const cortos = leerCortos(existsSync(ORIGENES.cortos) ? leerJson(ORIGENES.cortos) : undefined, oit.tareas);
  const conCaptura = existsSync(ORIGENES.captura) && existsSync(PROCEDENCIA_DE_LA_CAPTURA);
  const manifiesto = leerJson(join(DATOS, MANIFIESTO)) as Record<string, { origenes?: Record<string, string> }>;
  const anotada = manifiesto[ARCHIVO]?.origenes?.[rutaDelProducto(ORIGENES.captura)] ?? '';
  let esco: EscoEnIngles;
  let huella = anotada;
  if (conCaptura) {
    ({ esco, huella } = await escoDeLaCaptura());
  } else {
    // Sin la captura, la parte de ESCO se toma del propio archivo: así se comprueba, byte a byte, todo lo demás.
    const { version, consultado } = leido.fuentes.esco;
    esco = { ocupaciones: leido.ocupaciones, alternativas: leido.alternativas, version, consultado };
    const claves = Object.keys((leerJson(ORIGENES.esco) as { ocupaciones: object }).ocupaciones);
    if (JSON.stringify(Object.keys(leido.ocupaciones)) !== JSON.stringify(claves)) {
      throw new Error(`datos/${ARCHIVO}: sus ocupaciones no son, en orden, las de datos/esco.json`);
    }
  }
  const bytes = bytesDe(componerIngles(oit, cortos, esco));
  if (!bytes.equals(escrito)) {
    throw new Error(`datos/${ARCHIVO} no coincide con sus fuentes: vuelve a componerlo (npm run datos:ingles)`);
  }
  const origenes = { ...huellasVersionadas(), [rutaDelProducto(ORIGENES.captura)]: huella };
  if (JSON.stringify(manifiesto[ARCHIVO]) !== JSON.stringify(entradaDelManifiesto(bytes, origenes))) {
    throw new Error(`la entrada de ${ARCHIVO} en ${MANIFIESTO} no está al día: npm run datos:ingles`);
  }
  const alcance = conCaptura
    ? 'comprobado entero contra sus fuentes, también la captura de ESCO'
    : 'comprobado contra la OIT y los nombres cortos; NO se puede comprobar la parte de ESCO porque falta la ' +
      `captura (${rutaDelProducto(ORIGENES.captura)}), que no se versiona: queda la huella que anota el manifiesto`;
  console.log(`datos/${ARCHIVO}: ${alcance}. ${resumen(leido, escrito)}`);
}

/** Interfaz ejecutable; importar las funciones no lee ni escribe nada. */
async function principal(): Promise<void> {
  const argumentos = process.argv.slice(2);
  if (argumentos.length > 1 || (argumentos.length === 1 && argumentos[0] !== '--comprobar')) {
    throw new Error('Uso: node herramientas/datos-ingles/componer.ts [--comprobar]');
  }
  await (argumentos.length === 1 ? comprobar() : escribir());
}

if (import.meta.main) {
  await principal();
}
