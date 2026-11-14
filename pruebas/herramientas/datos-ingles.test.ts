// La herramienta que compone ingles.json: lee el zip de la captura sin cargarlo entero, empareja ESCO por URI y código,
// compone siempre los mismos bytes con las fuentes oficiales y no inventa lo que falta.

import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { crc32, deflateRawSync } from 'node:zlib';
import { bytesDe, componerIngles, leerCortos } from '../../herramientas/datos-ingles/componer.ts';
import { escoEnIngles } from '../../herramientas/datos-ingles/esco.ts';
import { archivosDelZip } from '../../herramientas/datos-ingles/zip.ts';
import type { DatosOit } from '../../src/dominio/tipos-paquete.ts';

/** Cada registro del zip: su firma, su tamaño fijo y dónde va cada campo (especificación APPNOTE de PKWARE). */
const LOCAL = { firma: 0x04034b50, tamano: 30, metodo: 8, crc: 14, comprimido: 18, descomprimido: 22, nombre: 26 };
const CENTRAL = { firma: 0x02014b50, tamano: 46, metodo: 10, crc: 16, comprimido: 20, descomprimido: 24, nombre: 28 };
const DESPLAZAMIENTO_DE_LA_CABECERA = 42;
const FIN = { firma: 0x06054b50, tamano: 22, enEsteDisco: 8, total: 10, longitud: 12, inicio: 16 };
const GUARDADO = 0;
const DEFLATE = 8;

/** Un archivo del zip: su contenido, sus bytes guardados y su nombre. */
interface ArchivoDelZip {
  readonly contenido: Buffer;
  readonly datos: Buffer;
  readonly nombre: Buffer;
}

/** Un registro con su firma y los campos comunes de un archivo: método, CRC, tamaños y largo del nombre. */
function registro(forma: typeof LOCAL | typeof CENTRAL, metodo: number, archivo: ArchivoDelZip): Buffer {
  const bytes = Buffer.alloc(forma.tamano);
  bytes.writeUInt32LE(forma.firma, 0);
  bytes.writeUInt16LE(metodo, forma.metodo);
  bytes.writeUInt32LE(crc32(archivo.contenido), forma.crc);
  bytes.writeUInt32LE(archivo.datos.length, forma.comprimido);
  bytes.writeUInt32LE(archivo.contenido.length, forma.descomprimido);
  bytes.writeUInt16LE(archivo.nombre.length, forma.nombre);
  return bytes;
}

/** Un zip mínimo: cada archivo con deflate salvo el último, guardado, para probar los dos métodos. */
function zipCon(archivos: Record<string, string>): Buffer {
  const locales: Buffer[] = [];
  const centrales: Buffer[] = [];
  let posicion = 0;
  const nombres = Object.keys(archivos);
  for (const [indice, nombre] of nombres.entries()) {
    const contenido = Buffer.from(archivos[nombre] as string);
    const metodo = indice === nombres.length - 1 ? GUARDADO : DEFLATE;
    const datos = metodo === GUARDADO ? contenido : deflateRawSync(contenido);
    const nombreEnBytes = Buffer.from(nombre);
    const local = registro(LOCAL, metodo, { contenido, datos, nombre: nombreEnBytes });
    const central = registro(CENTRAL, metodo, { contenido, datos, nombre: nombreEnBytes });
    central.writeUInt32LE(posicion, DESPLAZAMIENTO_DE_LA_CABECERA);
    locales.push(local, nombreEnBytes, datos);
    centrales.push(central, nombreEnBytes);
    posicion += local.length + nombreEnBytes.length + datos.length;
  }
  const directorio = Buffer.concat(centrales);
  const fin = Buffer.alloc(FIN.tamano);
  fin.writeUInt32LE(FIN.firma, 0);
  fin.writeUInt16LE(nombres.length, FIN.enEsteDisco);
  fin.writeUInt16LE(nombres.length, FIN.total);
  fin.writeUInt32LE(directorio.length, FIN.longitud);
  fin.writeUInt32LE(posicion, FIN.inicio);
  return Buffer.concat([...locales, directorio, fin]);
}

const URI = 'http://data.europa.eu/esco/occupation/';

function pagina(conceptos: unknown[]): string {
  return JSON.stringify({ _embedded: { results: conceptos } });
}

function captura(archivos: Record<string, string>): string {
  const ruta = join(mkdtempSync(join(tmpdir(), 'datos-ingles-')), 'captura.zip');
  writeFileSync(ruta, zipCon(archivos));
  return ruta;
}

const PROCEDENCIA = {
  version_solicitada: 'v1.2.1',
  entradas: [
    { tipo: 'skill', descargado_utc: '2026-09-25T10:00:00+00:00' },
    { tipo: 'occupation', descargado_utc: '2026-09-26T21:09:53+00:00' },
    { tipo: 'occupation', descargado_utc: '2026-09-26T21:09:26+00:00' },
  ],
};

test('el zip se lee archivo a archivo, con deflate y guardado, y solo los elegidos', () => {
  const ruta = captura({ 'occupation-000.json': 'uno', 'skill-000.json': 'dos', 'occupation-001.json': 'tres' });
  const leidos = [...archivosDelZip(ruta, (nombre) => nombre.startsWith('occupation-'))];
  assert.deepEqual(
    leidos.map(({ nombre, contenido }) => [nombre, contenido.toString()]),
    [
      ['occupation-000.json', 'uno'],
      ['occupation-001.json', 'tres'],
    ],
  );
});

test('ESCO en inglés se empareja por URI y código, con sus alternativas, y no rellena huecos', () => {
  const ruta = captura({
    'occupation-000.json': pagina([
      { uri: `${URI}a`, code: '1111.1', preferredLabel: { es: 'legislador', en: 'legislator' } },
      {
        uri: `${URI}b`,
        code: '2611.1.1',
        preferredLabel: { en: 'corporate lawyer' },
        alternativeLabel: { en: ['business lawyer'], es: ['abogado'] },
      },
    ]),
    'skill-000.json': pagina([{ uri: 'http://data.europa.eu/esco/skill/x' }]),
  });
  const delPaquete = { '1111.1': { uri: `${URI}a` }, '2611.1.1': { uri: `${URI}b` } };
  assert.deepEqual(escoEnIngles(ruta, PROCEDENCIA, delPaquete), {
    ocupaciones: { '1111.1': 'legislator', '2611.1.1': 'corporate lawyer' },
    alternativas: { '2611.1.1': ['business lawyer'] },
    version: 'v1.2.1',
    consultado: '2026-09-26',
  });
  assert.throws(() => escoEnIngles(ruta, PROCEDENCIA, { '9999.1': { uri: `${URI}a` } }), /no trae la ocupación/);
  assert.throws(() => escoEnIngles(ruta, PROCEDENCIA, { '1111.1': { uri: `${URI}z` } }), /no trae la ocupación/);
  const sinIngles = captura({
    'occupation-000.json': pagina([{ uri: `${URI}a`, code: '1111.1', preferredLabel: {} }]),
  });
  assert.throws(() => escoEnIngles(sinIngles, PROCEDENCIA, { '1111.1': { uri: `${URI}a` } }), /título en inglés/);
});

/** Una nota y su margen cualesquiera: la composición no los lee. */
const NOTA_DE_PRUEBA = 0.3;
const MARGEN_DE_PRUEBA = 0.4;
const NOTA = { nota: NOTA_DE_PRUEBA, margen: [NOTA_DE_PRUEBA, MARGEN_DE_PRUEBA] };
const OIT: DatosOit = {
  fuente: { cita: 'ILO citation', aviso_adaptacion: 'This is an adaptation.' },
  ocupaciones: { '1111': { titulo_en: 'Legislators', media: NOTA.nota, sd: NOTA.nota, gradiente: 'no_expuesta' } },
  tareas: {
    '1111-1': { isco08: '1111', indice: 1, texto_en: 'presiding over sessions', ...NOTA },
    '1111-2': { isco08: '1111', indice: 2, texto_en: 'determining policies', ...NOTA },
  },
} as unknown as DatosOit;
const ESCO = { ocupaciones: { '1111.1': 'legislator' }, alternativas: {}, version: 'v1.2.1', consultado: '2026-09-26' };

test('la composición es literal, marca lo traducido, deja sin corto lo que falta y da siempre los mismos bytes', () => {
  const ingles = componerIngles(OIT, { '1111-1': 'Preside over sessions' }, ESCO);
  assert.equal(ingles.idioma, 'en');
  assert.equal(ingles.estado, 'oficial');
  assert.equal(ingles.marca, 'traducido con IA');
  assert.equal(ingles.aviso_traduccion, 'This is an adaptation.');
  assert.deepEqual(ingles.tareas, {
    '1111-1': { corto: 'Preside over sessions', texto: 'presiding over sessions' },
    '1111-2': { texto: 'determining policies' },
  });
  assert.deepEqual(ingles.grupos, { '1111': 'Legislators' });
  assert.equal(ingles.fuentes.oit.cita, 'ILO citation');
  assert.match(ingles.fuentes.esco.cita, /^This service uses the ESCO classification of the European Commission\./);
  assert.match(ingles.fuentes.esco.licencia, /2011\/833\/EU/);
  assert.ok(bytesDe(ingles).equals(bytesDe(componerIngles(OIT, { '1111-1': 'Preside over sessions' }, ESCO))));
});

test('los nombres cortos son opcionales, pero los que hay tienen que ser de una tarea y con texto', () => {
  assert.deepEqual(leerCortos(undefined, OIT.tareas), {});
  assert.deepEqual(leerCortos({ '1111-1': 'Preside' }, OIT.tareas), { '1111-1': 'Preside' });
  assert.throws(() => leerCortos({ '9999-1': 'Nada' }, OIT.tareas), /no es una tarea/);
  assert.throws(() => leerCortos({ '1111-1': ' ' }, OIT.tareas), /no es una tarea/);
  assert.throws(() => leerCortos(['Preside'], OIT.tareas), /no es un objeto/);
});
