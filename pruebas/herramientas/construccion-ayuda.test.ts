// La ayuda de construcción describe sus dos salidas (la web local y la carpeta que se publica) sin construir ni tocar
// salida. Workray es un sitio estático: la ayuda no ofrece ningún destino de Cloudflare.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

test('la ayuda de construcción describe la web local y la carpeta publicable, sin destinos de Cloudflare', () => {
  const orden = fileURLToPath(new URL('../../herramientas/web/construir.ts', import.meta.url));
  const resultado = spawnSync(process.execPath, [orden, '--ayuda'], { encoding: 'utf8' });
  assert.equal(resultado.status, 0);
  assert.equal(resultado.stderr, '');
  assert.match(resultado.stdout, /--local construye la web que sirve `npm run servir`/u);
  assert.match(resultado.stdout, /--destino <carpeta>/u);
  assert.doesNotMatch(resultado.stdout, /cloudflare/iu);
});
