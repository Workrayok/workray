// Las tres acciones heredadas que Workray no tiene («Actualizar datos», la publicación de los datos y «Avisos») están
// apagadas en un único módulo y, apagadas, el panel no las monta: ni las enseña, ni registra sus manejadores, ni pide
// nada suyo. Cada comprobación del panel montado se repite con las acciones encendidas, para que no pase en vacío.
import './idiomas.ts';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { type TestContext, test } from 'node:test';
import { ACCIONES_DEL_PANEL, retirarAccionesApagadas } from '../../web/administracion/acciones-del-panel.js';
import type { EstadoClientePanel } from '../../web/administracion/cliente.js';
import { resumirTablero } from '../../web/administracion/tablero-real.js';
import { pintarLecturaVigilante, pintarVigilante } from '../../web/administracion/vista-vigilante.js';
import { Elemento, instalar, nodo } from '../web-informe-lectura/dom-doble.ts';
import { activarIdiomaPanel } from './idiomas.ts';
import { ACCIONES_ENCENDIDAS, prepararPanel } from './panel-dom.ts';

const TARJETAS = ['trabajos', 'activacion', 'avisos'];
const BOTONES = [
  'consultar-trabajo',
  'actualizar-datos',
  'reintentar-pendientes',
  'retirar-trabajo',
  'reconciliar-trabajo',
  'consultar-activacion',
  'avisos-guardar',
  'avisos-probar',
  'avisos-quitar',
  'avisos-reintentar',
];
const TARJETAS_SIN_PUBLICACION = 3;

function activa(): Extract<EstadoClientePanel, { estado: 'activa' }> {
  return {
    estado: 'activa',
    ocupado: false,
    conflicto: false,
    aviso: null,
    datos: null,
    trabajos: null,
    activacion: { version: 1, revision: 0, ultimaActivacion: null },
    sesion: { estado: 'activa', iniciadaEn: 1, ultimaActividadEn: 1, caducaPorInactividadEn: 2, caducaAbsolutaEn: 3 },
    controles: { version: 2, revision: 1, api: 'habilitada', mcp: true, a2a: false },
  };
}

test('los tres interruptores valen false y no se pueden cambiar en ejecución', () => {
  assert.deepEqual({ ...ACCIONES_DEL_PANEL }, { actualizacion: false, activacion: false, avisos: false });
  assert.equal(Object.isFrozen(ACCIONES_DEL_PANEL), true);
});

test('el documento del panel lleva las tres tarjetas, y la publicación sola en su apartado', () => {
  const html = readFileSync(new URL('../../web/administracion/index.html', import.meta.url), 'utf8');
  for (const id of TARJETAS) {
    assert.match(html, new RegExp(`<section id="${id}"`), id);
  }
  const historial = html.slice(html.indexOf('<div id="panel-historial"'), html.indexOf('<div id="panel-piloto"'));
  assert.equal(historial.match(/<section\b/g)?.length, 1);
  assert.match(historial, /<section id="activacion"/);
  assert.match(html, /<a href="#panel-historial"/);
});

/** Una réplica de los apartados del panel con las piezas que retira el montaje. */
function apartados() {
  const enlace = (id: string) => nodo('li', {}, nodo('a', { href: `#${id}` }, id));
  const barra = nodo(
    'nav',
    { 'data-etapas-barra': '' },
    nodo('ol', {}, enlace('panel-actualizaciones'), enlace('panel-historial')),
  );
  const actualizaciones = nodo(
    'div',
    { id: 'panel-actualizaciones', 'data-etapa': '' },
    nodo('h2', {}, 'Actualizaciones'),
    nodo('section', { id: 'vigilante' }),
    nodo('section', { id: 'avisos' }),
    nodo('section', { id: 'trabajos' }),
  );
  const historial = nodo(
    'div',
    { id: 'panel-historial', 'data-etapa': '' },
    nodo('h2', {}, 'Historial'),
    nodo('section', { id: 'activacion' }),
  );
  const raiz = nodo('div', { 'data-etapas': 'segmentos' }, barra, actualizaciones, historial);
  const documento = { getElementById: (id: string) => raiz.querySelector(`#${id}`) };
  return { raiz, barra, documento };
}
const enlaces = (barra: Elemento) => barra.querySelectorAll('a').map((a) => a.getAttribute('href'));

test('al montar, las tarjetas apagadas salen del documento y un apartado vacío sale con su entrada de la barra', () => {
  const { raiz, barra, documento } = apartados();
  assert.deepEqual(retirarAccionesApagadas(documento as unknown as Document), TARJETAS);
  for (const id of TARJETAS) {
    assert.equal(documento.getElementById(id), null, id);
  }
  assert.equal(documento.getElementById('panel-historial'), null);
  assert.ok(documento.getElementById('vigilante'), 'el apartado con otras tarjetas se queda');
  assert.deepEqual(enlaces(barra), ['#panel-actualizaciones']);
  assert.equal(raiz.querySelectorAll('[data-etapa]').length, 1);
});

test('con las acciones encendidas, el montaje no retira nada', () => {
  const { barra, documento } = apartados();
  assert.deepEqual(retirarAccionesApagadas(documento as unknown as Document, ACCIONES_ENCENDIDAS), []);
  for (const id of TARJETAS) {
    assert.ok(documento.getElementById(id), id);
  }
  assert.deepEqual(enlaces(barra), ['#panel-actualizaciones', '#panel-historial']);
});

/** Monta el panel, abre la sesión y pulsa cada botón de las tres acciones. */
async function montarYPulsar(t: TestContext, acciones: typeof ACCIONES_ENCENDIDAS | null) {
  const retiradas: string[] = [];
  t.mock.method(Elemento.prototype, 'remove', function (this: Elemento) {
    retiradas.push(this.id);
  });
  const p = await prepararPanel(t, { controles: true, actualizacion: true, vigilante: true }, acciones);
  for (const id of TARJETAS) {
    p.campo(id).hidden = true;
  }
  p.publicar(activa());
  p.campo('abrir').dispatchEvent(new Event('click'));
  await new Promise((resolver) => setImmediate(resolver));
  const tablero = p
    .campo('tablero-salud')
    .querySelectorAll('a')
    .map((a) => a.getAttribute('href'));
  const llamadasAlAbrir = [...p.llamadas];
  p.llamadas.length = 0;
  for (const id of BOTONES) {
    p.campo(id).disabled = false;
    p.campo(id).dispatchEvent(new Event('click'));
  }
  await new Promise((resolver) => setImmediate(resolver));
  return { p, retiradas, tablero, llamadasAlAbrir };
}

test('con los interruptores en falso, el panel no monta ninguna de las tres acciones ni pide nada suyo', async (t) => {
  activarIdiomaPanel('es');
  const { p, retiradas, tablero, llamadasAlAbrir } = await montarYPulsar(t, null);
  assert.deepEqual(retiradas.filter((id) => TARJETAS.includes(id)).sort(), [...TARJETAS].sort());
  for (const id of TARJETAS) {
    assert.equal(p.campo(id).hidden, true, `${id} no se enseña`);
  }
  assert.equal(p.campo('estado-trabajos').childNodes.length, 0);
  assert.equal(p.campo('estado-activacion').childNodes.length, 0);
  assert.equal(p.campo('avisos-resumen').textContent, '');
  assert.equal(p.campo('avisos').getAttribute('aria-busy'), null, 'no se lee la dirección de los avisos');
  assert.ok(llamadasAlAbrir.includes('datos'), 'la apertura sí lee los datos');
  assert.ok(!llamadasAlAbrir.includes('trabajo') && !llamadasAlAbrir.includes('activacion'), llamadasAlAbrir.join());
  assert.deepEqual(p.llamadas, [], 'ningún botón de las acciones apagadas tiene manejador');
  assert.equal(p.campo('tablero-salud').children.length, TARJETAS_SIN_PUBLICACION, 'sin tarjeta de la publicación');
  assert.ok(!tablero.includes('#panel-historial'));
  assert.doesNotMatch(p.campo('tablero-salud').textContent, /sin registro/i);
});

test('con las acciones encendidas, las mismas comprobaciones ven las tres piezas montadas', async (t) => {
  activarIdiomaPanel('es');
  const { p, retiradas, tablero, llamadasAlAbrir } = await montarYPulsar(t, ACCIONES_ENCENDIDAS);
  assert.deepEqual(
    retiradas.filter((id) => TARJETAS.includes(id)),
    [],
  );
  for (const id of TARJETAS) {
    assert.equal(p.campo(id).hidden, false, `${id} se enseña`);
  }
  assert.equal(p.campo('avisos').getAttribute('aria-busy') !== null, true);
  assert.ok(llamadasAlAbrir.includes('trabajo') && llamadasAlAbrir.includes('activacion'), llamadasAlAbrir.join());
  assert.ok(tablero.includes('#panel-historial'));
});

test('el tablero y el vigilante no anuncian las acciones apagadas', (t) => {
  instalar(t);
  activarIdiomaPanel('es');
  assert.equal(resumirTablero(activa()).length, TARJETAS_SIN_PUBLICACION);
  assert.ok(resumirTablero(activa()).every((tarjeta) => tarjeta.enlace !== '#panel-historial'));
  assert.equal(resumirTablero({ estado: 'inicial', aviso: null }).length, TARJETAS_SIN_PUBLICACION);
  const destino = document.createElement('div');
  const vigilante = {
    areas: [],
    version: 1,
    origenDatos: 'recibo',
    evaluadoEn: 2000,
    pulsoContinuo: 'no-instrumentado',
    entregaActiva: 'sin-observacion-actual',
    revision: 1,
    incidencias: [],
    fechaDatos: [],
    ultimoTrabajo: null,
    eventosProgramados: [],
  } as const;
  pintarVigilante(destino, vigilante, null, null);
  assert.doesNotMatch(destino.textContent ?? '', /aviso/iu);
  pintarLecturaVigilante(destino, { vigilante, historial: null, aviso: null, conAvisos: true });
  assert.match(destino.textContent ?? '', /«Avisos»/u, 'encendida, la misma lectura sí cuenta los avisos');
});
