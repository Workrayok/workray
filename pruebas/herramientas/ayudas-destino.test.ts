import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const construir = fileURLToPath(new URL('../../herramientas/web/construir.ts', import.meta.url));
const salida = fileURLToPath(new URL('../../herramientas/web/salida-construida.ts', import.meta.url));
const cli = (programa: string, ...args: string[]) =>
  spawnSync(process.execPath, [programa, ...args], { encoding: 'utf8' });

test('la ayuda de la construcción dice qué carpeta se publica y rechaza las opciones de otros destinos', () => {
  const ayuda = cli(construir, '--ayuda');
  assert.equal(ayuda.status, 0);
  assert.match(ayuda.stdout, /--destino indica la carpeta \(dist\/ por omisión; se publica su web\/\)/u);
  assert.doesNotMatch(ayuda.stdout, /cloudflare/iu);
  const ajena = cli(construir, '--destino-cloudflare', 'oficial');
  assert.notEqual(ajena.status, 0);
});

test('la comprobación de una salida exige su carpeta y la huella de su descriptor', () => {
  const ayuda = cli(salida, '--ayuda');
  assert.equal(ayuda.status, 0);
  assert.match(ayuda.stdout, /<carpeta> --sha256 <huella>/u);
  const sinHuella = cli(salida, 'dist');
  assert.notEqual(sinHuella.status, 0);
  assert.match(sinHuella.stderr, /Indica la carpeta y --sha256/u);
});
