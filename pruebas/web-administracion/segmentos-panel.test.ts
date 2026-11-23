import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { abrirEtapas, Pieza } from '../web-informacion/etapas-doble.ts';

const html = readFileSync(new URL('../../web/administracion/index.html', import.meta.url), 'utf8');
const modulo = new URL('../../web/scripts/etapas.js', import.meta.url);
const IDs = [
  'panel-servicio',
  'panel-conectividad',
  'panel-secciones',
  'panel-instituciones',
  'panel-accesos',
  'panel-fuentes',
  'panel-actualizaciones',
  'panel-historial',
  'panel-piloto',
];

test('panel real mantiene sesión fija y agrupa sus controles en nueve segmentos', (t) => {
  const p = abrirEtapas(t, html);
  assert.deepEqual(
    p.etapas.map((e) => e.id),
    IDs,
  );
  assert.ok(!p.contenedor.contains(p.porId('estado')));
  assert.ok(p.porId('panel-secciones').contains(p.porId('recorrido-publicado')));
  assert.ok(p.porId('panel-actualizaciones').contains(p.porId('vigilante')));
  assert.ok(p.porId('panel-actualizaciones').contains(p.porId('trabajos')));
});

test('la barra real navega, enfoca y conserva elementos al volver', async (t) => {
  const p = abrirEtapas(t, html);
  await import(`${modulo.href}?panel-real`);
  const controles = p.porId('campos-secciones');
  p.enlaces[2]?.dispatchEvent(new Event('click', { cancelable: true }));
  assert.equal(p.enlaces[2]?.getAttribute('aria-current'), 'true');
  assert.equal(Pieza.enfocado?.pieza, p.enlaces[2]);
  p.navegar('#panel-fuentes');
  p.volver('#panel-secciones');
  assert.equal(p.porId('campos-secciones'), controles);
  assert.equal(p.enlaces[2]?.getAttribute('aria-current'), 'true');
});
