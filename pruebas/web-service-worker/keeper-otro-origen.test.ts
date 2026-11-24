// Las peticiones del Keeper a sus orígenes de Google pasan a la red sin el service worker: no las responde, no las
// guarda y no sirve nada de la copia en su lugar, aunque la copia tuviera algo con esa dirección.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ORIGENES_DEL_KEEPER } from '../../src/plataforma/politica-de-contenidos.ts';
import { BASES, pedir, servicio } from './ayudas.ts';

const PETICIONES = [
  { method: 'POST', mode: 'cors' },
  { method: 'GET', mode: 'cors' },
];

for (const base of BASES) {
  test(`el service worker no intercepta ni guarda las peticiones a los orígenes del Keeper: ${base}`, async () => {
    const sw = servicio(base);
    sw.conectar();
    const destinos = ORIGENES_DEL_KEEPER.map((origen) => `${origen}/v1/recurso`);
    sw.guardadas.set(sw.nombreCopia, new Map(destinos.map((url) => [url, new Response('RESIDUAL')])));
    const guardadasAntes = [...sw.guardadas.keys()].map((nombre) => [
      nombre,
      [...(sw.guardadas.get(nombre)?.keys() ?? [])],
    ]);
    for (const destino of destinos) {
      for (const opciones of PETICIONES) {
        const respuesta = await pedir(sw, destino, opciones);
        const caso = `${opciones.method} ${destino}`;
        assert.equal(respuesta.interceptada, false, caso);
        assert.equal(respuesta.aperturas, 0, caso);
      }
    }
    assert.deepEqual(sw.peticiones, [], 'el service worker no pidió nada por su cuenta');
    assert.deepEqual(
      [...sw.guardadas.keys()].map((nombre) => [nombre, [...(sw.guardadas.get(nombre)?.keys() ?? [])]]),
      guardadasAntes,
      'la copia no cambió',
    );
    assert.equal((await pedir(sw, 'inicio.html')).interceptada, true, 'una página propia sí la atiende');
  });
}
