// Lectura de un zip sin dependencias: el directorio central y, de uno en uno, los archivos que se piden. La captura de
// ESCO pesa 83 MB y descomprimida más de 300: se lee un archivo cada vez con lecturas acotadas, nunca entera en memoria.
// Solo admite lo que trae esa captura (zip clásico, sin cifrar, guardado o con deflate); lo demás se rechaza claro.

import { createHash } from 'node:crypto';
import { closeSync, createReadStream, fstatSync, openSync, readSync } from 'node:fs';
import { crc32, inflateRawSync } from 'node:zlib';

/** Un archivo del directorio central: dónde empieza y cómo está guardado. */
interface EntradaDelZip {
  readonly nombre: string;
  readonly metodo: number;
  readonly crc: number;
  readonly comprimido: number;
  readonly descomprimido: number;
  readonly cabecera: number;
  readonly cifrado: boolean;
}

const FIN_DEL_DIRECTORIO = 0x06054b50;
const ENTRADA_CENTRAL = 0x02014b50;
const CABECERA_LOCAL = 0x04034b50;
const TAMANO_DEL_FIN = 22;
// El comentario del zip puede ocupar hasta 65.535 bytes después del registro de fin.
const MAXIMO_DEL_COMENTARIO = 0xffff;
const TAMANO_DE_LA_ENTRADA_CENTRAL = 46;
const TAMANO_DE_LA_CABECERA_LOCAL = 30;
const GUARDADO = 0;
const DEFLATE = 8;
// Un 0xFFFFFFFF en un tamaño o un desplazamiento anuncia ZIP64, que esta lectura no necesita ni admite.
const MARCA_ZIP64 = 0xffffffff;
const BYTES_DE_LA_FIRMA = 4;
/** Dónde está cada campo, en bytes desde el principio de su registro (especificación APPNOTE de PKWARE). */
const CAMPOS = {
  fin: { total: 10, longitud: 12, inicio: 16 },
  central: {
    marcas: 8,
    metodo: 10,
    crc: 16,
    comprimido: 20,
    descomprimido: 24,
    nombre: 28,
    extra: 30,
    comentario: 32,
    cabecera: 42,
  },
  local: { nombre: 26, extra: 28 },
} as const;

/** Lee `longitud` bytes desde `posicion`, o falla si el archivo es más corto. */
function leerBytes(descriptor: number, posicion: number, longitud: number): Buffer {
  const bytes = Buffer.alloc(longitud);
  let leidos = 0;
  while (leidos < longitud) {
    const ahora = readSync(descriptor, bytes, leidos, longitud - leidos, posicion + leidos);
    if (ahora === 0) {
      throw new Error('el zip está cortado');
    }
    leidos += ahora;
  }
  return bytes;
}

/** Las entradas del directorio central, a partir del registro de fin. */
function directorioCentral(descriptor: number): EntradaDelZip[] {
  const tamano = fstatSync(descriptor).size;
  const cola = Math.min(tamano, TAMANO_DEL_FIN + MAXIMO_DEL_COMENTARIO);
  const final = leerBytes(descriptor, tamano - cola, cola);
  const firma = Buffer.alloc(BYTES_DE_LA_FIRMA);
  firma.writeUInt32LE(FIN_DEL_DIRECTORIO);
  const fin = final.lastIndexOf(firma);
  if (fin < 0 || final.readUInt32LE(fin) !== FIN_DEL_DIRECTORIO) {
    throw new Error('no es un zip: falta el registro de fin del directorio');
  }
  const total = final.readUInt16LE(fin + CAMPOS.fin.total);
  const longitud = final.readUInt32LE(fin + CAMPOS.fin.longitud);
  const inicio = final.readUInt32LE(fin + CAMPOS.fin.inicio);
  if (longitud === MARCA_ZIP64 || inicio === MARCA_ZIP64) {
    throw new Error('el zip usa ZIP64, que no se admite');
  }
  const directorio = leerBytes(descriptor, inicio, longitud);
  const entradas: EntradaDelZip[] = [];
  let posicion = 0;
  for (let indice = 0; indice < total; indice += 1) {
    if (directorio.readUInt32LE(posicion) !== ENTRADA_CENTRAL) {
      throw new Error('el directorio central del zip está dañado');
    }
    const largoDelNombre = directorio.readUInt16LE(posicion + CAMPOS.central.nombre);
    const largoDelExtra = directorio.readUInt16LE(posicion + CAMPOS.central.extra);
    const largoDelComentario = directorio.readUInt16LE(posicion + CAMPOS.central.comentario);
    const inicioDelNombre = posicion + TAMANO_DE_LA_ENTRADA_CENTRAL;
    entradas.push({
      nombre: directorio.toString('utf8', inicioDelNombre, inicioDelNombre + largoDelNombre),
      metodo: directorio.readUInt16LE(posicion + CAMPOS.central.metodo),
      crc: directorio.readUInt32LE(posicion + CAMPOS.central.crc),
      comprimido: directorio.readUInt32LE(posicion + CAMPOS.central.comprimido),
      descomprimido: directorio.readUInt32LE(posicion + CAMPOS.central.descomprimido),
      cabecera: directorio.readUInt32LE(posicion + CAMPOS.central.cabecera),
      // El bit 0 de las marcas de propósito general dice que el archivo está cifrado.
      cifrado: (directorio.readUInt16LE(posicion + CAMPOS.central.marcas) & 1) === 1,
    });
    posicion = inicioDelNombre + largoDelNombre + largoDelExtra + largoDelComentario;
  }
  return entradas;
}

/** Los bytes descomprimidos de una entrada, con su CRC y su tamaño comprobados. */
function contenidoDe(descriptor: number, entrada: EntradaDelZip): Buffer {
  if (entrada.cifrado || ![GUARDADO, DEFLATE].includes(entrada.metodo)) {
    throw new Error(`${entrada.nombre}: el zip lo guarda cifrado o con un método que no se admite`);
  }
  const local = leerBytes(descriptor, entrada.cabecera, TAMANO_DE_LA_CABECERA_LOCAL);
  if (local.readUInt32LE(0) !== CABECERA_LOCAL) {
    throw new Error(`${entrada.nombre}: la cabecera local del zip está dañada`);
  }
  const datos =
    entrada.cabecera +
    TAMANO_DE_LA_CABECERA_LOCAL +
    local.readUInt16LE(CAMPOS.local.nombre) +
    local.readUInt16LE(CAMPOS.local.extra);
  const comprimido = leerBytes(descriptor, datos, entrada.comprimido);
  const contenido = entrada.metodo === DEFLATE ? inflateRawSync(comprimido) : comprimido;
  if (contenido.length !== entrada.descomprimido || crc32(contenido) !== entrada.crc) {
    throw new Error(`${entrada.nombre}: el contenido no coincide con su CRC del zip`);
  }
  return contenido;
}

/**
 * Recorre, en el orden del zip, los archivos cuyo nombre cumple `elegir`, de uno en uno: cada uno se descomprime, se
 * entrega y se suelta antes de leer el siguiente.
 *
 * @param ruta - El zip.
 * @param elegir - Qué archivos se leen, por su nombre.
 * @yields El nombre y los bytes descomprimidos de cada archivo elegido.
 */
export function* archivosDelZip(
  ruta: string,
  elegir: (nombre: string) => boolean,
): Generator<{ nombre: string; contenido: Buffer }> {
  const descriptor = openSync(ruta, 'r');
  try {
    for (const entrada of directorioCentral(descriptor)) {
      if (elegir(entrada.nombre)) {
        yield { nombre: entrada.nombre, contenido: contenidoDe(descriptor, entrada) };
      }
    }
  } finally {
    closeSync(descriptor);
  }
}

/**
 * La huella SHA-256 de un archivo grande, leída en flujo.
 *
 * @param ruta - El archivo.
 * @returns La huella en hexadecimal.
 */
export async function huellaEnFlujo(ruta: string): Promise<string> {
  const huella = createHash('sha256');
  for await (const trozo of createReadStream(ruta)) {
    huella.update(trozo as Buffer);
  }
  return huella.digest('hex');
}
