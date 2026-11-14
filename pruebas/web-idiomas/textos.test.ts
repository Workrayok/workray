import assert from 'node:assert/strict';
import { test } from 'node:test';
import ca from '../../web/idiomas/ca.js';
import es from '../../web/idiomas/es.js';
import {
  conVersiones,
  enIdioma,
  fijarIdioma,
  hayDiccionario,
  idiomaActual,
  registrarDiccionario,
  resolver,
  texto,
  traducible,
} from '../../web/scripts/textos.js';

test('las claves heredadas no son diccionarios ni textos registrados', () => {
  registrarDiccionario('es', es);
  for (const clave of ['toString', 'constructor', '__proto__', 'hasOwnProperty']) {
    assert.equal(hayDiccionario(clave), false);
    assert.equal(texto(clave), clave);
  }
});

test('ES y CA conservan claves, marcadores y valores no vacíos', () => {
  assert.deepEqual(Object.keys(es).sort(), Object.keys(ca).sort());
  const marcas = (valor: string) => [...valor.matchAll(/\{\w+\}/g)].map(([marca]) => marca).sort();
  for (const [clave, valor] of Object.entries(es)) {
    const traduccion = ca[clave];
    assert.equal(typeof traduccion, 'string', clave);
    assert.ok(valor.trim());
    assert.ok(traduccion?.trim());
    assert.deepEqual(marcas(valor), marcas(traduccion ?? ''), clave);
  }
});

test('resuelve marcadores anidados y versiones sin interpretar literales', () => {
  registrarDiccionario('es', { prueba: 'Resumen: {valor}', numero: '{n}', incompleta: 'Solo ES' });
  registrarDiccionario('ca', { prueba: 'Resum: {valor}', numero: '{n}' });
  fijarIdioma('ca');
  assert.equal(resolver(traducible('prueba', { valor: traducible('numero', { n: 3 }) })), 'Resum: 3');
  assert.equal(texto('incompleta'), 'Solo ES');
  assert.equal(resolver(enIdioma('<img onerror=alert(1)>', 'en')), '<img onerror=alert(1)>');
  assert.equal(resolver(conVersiones({ es: 'Dato', ca: null })), 'Dato');
  assert.equal(resolver(conVersiones({ es: 'Dato', ca: 'Dada' }, (valor, idioma) => `${idioma}:${valor}`)), 'ca:Dada');
  assert.equal(fijarIdioma('fr'), 'ca');
  assert.equal(idiomaActual(), 'ca');
  fijarIdioma('es');
});
