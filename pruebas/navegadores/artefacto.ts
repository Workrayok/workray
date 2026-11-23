/** La construcción publicable que se ensaya (dist/): su web estática, comprobada byte a byte contra su descriptor. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  comprobarSalidaConstruida,
  DESCRIPTOR_SALIDA,
  leerDescriptorSalida,
} from '../../herramientas/web/salida-construida.ts';

export const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
const DIST = join(RAIZ, 'dist');
export const huella = (bytes: Uint8Array): string => createHash('sha256').update(bytes).digest('hex');

/**
 * Carga y comprueba la construcción de `directorio`. `leer` devuelve los bytes de una ruta de su inventario (web/…),
 * comprobados de nuevo en cada lectura, y falla con cualquier ruta que no esté en él.
 */
export async function cargarArtefacto(directorio = DIST) {
  const sha256 = huella(readFileSync(join(directorio, DESCRIPTOR_SALIDA)));
  const resumen = comprobarSalidaConstruida(directorio, sha256);
  const descriptor = leerDescriptorSalida(join(directorio, DESCRIPTOR_SALIDA), sha256);
  const fichas = new Map(descriptor.archivos.map((archivo) => [archivo.ruta, archivo]));
  const leer = (ruta: string): Buffer<ArrayBuffer> => {
    const ficha = fichas.get(ruta);
    assert(ficha, `Recurso fuera de la construcción: ${ruta}`);
    const bytes = readFileSync(join(directorio, ruta));
    assert.equal(bytes.length, ficha.bytes);
    assert.equal(huella(bytes), ficha.sha256);
    return bytes;
  };
  return { resumen, fichas, leer, directorio, web: join(directorio, 'web') };
}

export type Artefacto = Awaited<ReturnType<typeof cargarArtefacto>>;
