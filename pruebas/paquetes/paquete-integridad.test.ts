import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { esObjeto } from '../../src/comun/json.ts';
import {
  ARCHIVO_DE_CADA_PARTE,
  ARCHIVOS_EXTRA_DEL_PAQUETE,
  MANIFIESTO,
} from '../../src/plataforma/archivos-del-paquete.ts';

const CARPETA = new URL('../../datos/', import.meta.url);
const UTF8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });

test('el paquete oficial solo contiene sus datos declarados y cada archivo conserva su huella', () => {
  // Los archivos extra (vectores y clasificador del móvil) también están en el manifiesto: ARCHIVOS_EXTRA_DEL_PAQUETE.
  const esperados = [
    ...Object.values(ARCHIVO_DE_CADA_PARTE),
    ...Object.values(ARCHIVOS_EXTRA_DEL_PAQUETE),
    'nombres.json',
    'derechos.json',
  ].sort();
  const manifiesto: unknown = JSON.parse(UTF8.decode(readFileSync(new URL(MANIFIESTO, CARPETA))));
  assert.ok(esObjeto(manifiesto));
  assert.deepEqual(Object.keys(manifiesto).sort(), esperados);
  // El registro editorial y sus observaciones son entradas de Biblioteca; no viajan en el paquete.
  // Se cotejan con el HTML público y su proyección mínima en las pruebas de construcción y de Biblioteca.
  assert.deepEqual(
    readdirSync(CARPETA).sort(),
    // vectores-movil/: los binarios de la tabla de vectores, de los que sale vectores-movil.json (herramientas/vectores-movil);
    // fuentes/: las entradas verificables de los generadores; no son archivos del paquete descargable.
    [
      ...esperados,
      MANIFIESTO,
      'README.md',
      'globales',
      'lecturas.json',
      'observaciones-lecturas.json',
      'vectores-movil',
      'fuentes',
    ].sort(),
  );
  assert.deepEqual(readdirSync(new URL('globales/', CARPETA)), ['datos-globales.json']);
  for (const archivo of esperados) {
    const entrada: unknown = manifiesto[archivo];
    assert.ok(esObjeto(entrada), archivo);
    const bytes = readFileSync(new URL(archivo, CARPETA));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), entrada.sha256, archivo);
    assert.doesNotThrow(() => JSON.parse(UTF8.decode(bytes)), archivo);
  }
});
