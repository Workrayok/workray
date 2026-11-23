import assert from 'node:assert/strict';
import { test } from 'node:test';
import { avisarBorrado, CANAL_DE_BORRADO, escucharBorrado } from '../../web/scripts/aviso-de-borrado.js';
import { completarAbortSignal } from '../../web/scripts/compatibilidad.js';
import { navegador } from './ayudas.js';

const PLAZO = 5;

test('polyfills: conserva métodos nativos, primer motivo, abortada inicial y timeout', (contexto) => {
  const clase = /** @type {typeof AbortSignal} */ (/** @type {unknown} */ ({}));
  completarAbortSignal(clase);
  const any = clase.any;
  completarAbortSignal(clase);
  assert.equal(clase.any, any);
  const primera = new AbortController();
  const segunda = new AbortController();
  const juntas = clase.any([primera.signal, segunda.signal]);
  const motivo = new Error('primero');
  segunda.abort(motivo);
  primera.abort(new Error('después'));
  assert.equal(juntas.reason, motivo);
  assert.equal(clase.any([segunda.signal]).reason, motivo);
  assert.equal(clase.any([]).aborted, false);
  contexto.mock.timers.enable({ apis: ['setTimeout'] });
  const plazo = clase.timeout(PLAZO);
  assert.equal(plazo.aborted, false);
  contexto.mock.timers.tick(PLAZO);
  assert.equal(plazo.reason.name, 'TimeoutError');
});

test('aviso de borrado llega por el canal y se cierra al soltarlo', async (contexto) => {
  let avisos = 0;
  let cumplir = () => {};
  const llegada = new Promise((resolve) => {
    cumplir = () => resolve(undefined);
  });
  const soltar = escucharBorrado(() => {
    avisos++;
    cumplir();
  });
  contexto.after(soltar);
  avisarBorrado();
  await llegada;
  assert.equal(avisos, 1);
  soltar();
  const testigo = new BroadcastChannel(CANAL_DE_BORRADO);
  const emisor = new BroadcastChannel(CANAL_DE_BORRADO);
  contexto.after(() => {
    testigo.close();
    emisor.close();
  });
  const centinela = new Promise((resolve) => {
    testigo.addEventListener('message', ({ data }) => {
      if (data === 'centinela') {
        resolve(undefined);
      }
    });
  });
  emisor.postMessage('borrar-todo');
  emisor.postMessage('centinela');
  await centinela;
  assert.equal(avisos, 1, 'el oyente cerrado no vuelve a recibir mensajes');
  assert.equal(CANAL_DE_BORRADO, 'faro-borrar');
  navegador(contexto, { BroadcastChannel: undefined });
  assert.doesNotThrow(avisarBorrado);
  assert.doesNotThrow(escucharBorrado(() => assert.fail('sin canal')));
});
