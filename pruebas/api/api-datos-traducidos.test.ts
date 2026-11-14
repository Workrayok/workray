// Proyecciones de datos oficiales: texto original y traducción al lado, sin API central ni IA.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { buscarOcupaciones } from '../../motores/ocupaciones/src/index.ts';
import {
  candidataTraducida,
  fichaGrupoTraducida,
  fichaOcupacionTraducida,
  ocupacionTraducida,
  tituloIscoTraducido,
} from '../../src/api/datos-traducidos.ts';
import { conTareasTipicas, fichaGrupo, fichaOcupacion } from '../../src/api/fichas.ts';
import type { Datos } from '../../src/dominio/tipos-paquete.ts';
import { cargarDatos } from '../../src/plataforma/node/datos.ts';

const datos = cargarDatos(fileURLToPath(new URL('../../datos/', import.meta.url)));

/** Exige una ficha o traducción presente en el paquete actual. */
function definido<T>(valor: T | null | undefined, nombre: string): T {
  if (valor === undefined || valor === null) {
    assert.fail(nombre);
  }
  return valor;
}

/** Los campos de acompañamiento: los `_ca` y los `_en`, salvo `texto_en`, que es el texto oficial de la OIT. */
function esCampoAlLado(clave: string): boolean {
  return clave.endsWith('_ca') || (clave.endsWith('_en') && clave !== 'texto_en');
}

/** Quita solo los campos de acompañamiento para comparar el dato original completo. */
function sinCamposCa(valor: unknown): unknown {
  return JSON.parse(JSON.stringify(valor, (clave, dato) => (esCampoAlLado(clave) ? undefined : dato)));
}

/** Los campos de acompañamiento de un objeto, con su valor. */
function camposAlLado(valor: object): Record<string, unknown> {
  return Object.fromEntries(Object.entries(valor).filter(([clave]) => esCampoAlLado(clave)));
}

/** Paquete sin la parte opcional de catalán, sin modificar el que comparte la prueba. */
function sinCatalan(): Datos {
  const { catalan: _catalan, ...resto } = datos;
  return resto;
}

test('la ficha catalana mantiene originales y añade la denominación oficial y los textos actuales', () => {
  const ficha = fichaGrupo(datos, '4226', 'ocupacion');
  const antes = structuredClone(ficha);
  const traducida = fichaGrupoTraducida(datos, ficha, 'ca');
  assert.equal(traducida.titulo, 'Recepcionistas (general)');
  assert.equal(traducida.titulo_ca, 'Recepcionistes (general)');
  assert.equal(traducida.tareas.find(({ id }) => id === '4226-2')?.corto_ca, 'Concertar cites');
  assert.equal(traducida.titulo_en, null);
  assert.ok(traducida.tareas.every(({ corto_en }) => corto_en === null));
  assert.ok(traducida.ocupaciones.every(({ titulo_en }) => titulo_en === null));
  assert.deepEqual(sinCamposCa(traducida), ficha);
  assert.deepEqual(ficha, antes);
  assert.notEqual(traducida.tareas, ficha.tareas);
  assert.notEqual(traducida.ocupaciones, ficha.ocupaciones);
});

test('la ficha inglesa lleva los nombres oficiales de la OIT y de ESCO en los campos _en y deja los _ca en null', () => {
  const ficha = fichaGrupo(datos, '4226', 'ocupacion');
  const ingles = definido(datos.ingles, 'inglés del catálogo');
  const traducida = fichaGrupoTraducida(datos, ficha, 'en');
  assert.equal(traducida.titulo_en, 'Receptionists (general)');
  assert.equal(traducida.titulo_ca, null);
  const tarea = definido(
    traducida.tareas.find(({ id }) => id === '4226-2'),
    'tarea inglesa',
  );
  assert.equal(tarea.corto_en, 'Make appointments');
  assert.equal(tarea.corto_ca, null);
  assert.equal(tarea.texto_ca, null);
  assert.equal(tarea.texto_en, datos.oit.tareas['4226-2']?.texto_en);
  const ocupacion = definido(traducida.ocupaciones[0], 'ocupación del grupo');
  assert.equal(ocupacion.titulo_en, ingles.ocupaciones[ocupacion.esco] ?? null);
  assert.equal(ocupacion.titulo_ca, null);
  assert.deepEqual(sinCamposCa(traducida), ficha);
});

test('con castellano, cada campo de acompañamiento existe y vale null', () => {
  const ficha = fichaGrupo(datos, '4226', 'ocupacion');
  const traducida = fichaGrupoTraducida(datos, ficha, 'es');
  assert.deepEqual(camposAlLado(traducida), { titulo_ca: null, titulo_en: null });
  for (const tarea of traducida.tareas) {
    assert.deepEqual(camposAlLado(tarea), { corto_ca: null, corto_en: null, texto_ca: null });
  }
  for (const ocupacion of traducida.ocupaciones) {
    assert.deepEqual(camposAlLado(ocupacion), { titulo_ca: null, titulo_en: null });
  }
});

test('una traducción que falta deja null al lado y conserva la tarea oficial', () => {
  const catalan = definido(datos.catalan, 'catalán del catálogo');
  const parcial = {
    ...datos,
    catalan: {
      ...catalan,
      tareas: Object.fromEntries(Object.entries(catalan.tareas).filter(([id]) => id !== '4226-3')),
    },
  };
  const ficha = fichaGrupo(parcial, '4226', 'ocupacion');
  const traducida = fichaGrupoTraducida(parcial, ficha, 'ca');
  const falta = definido(
    traducida.tareas.find(({ id }) => id === '4226-3'),
    'tarea sin traducción',
  );
  assert.equal(falta.corto_ca, null);
  assert.equal(falta.texto_ca, null);
  assert.equal(falta.corto, datos.textos.tareas['4226-3']?.corto);
  assert.deepEqual(sinCamposCa(traducida), ficha);
  assert.equal(
    fichaGrupoTraducida(datos, fichaGrupo(datos, '4226', 'ocupacion'), 'ca').tareas.find(({ id }) => id === '4226-3')
      ?.corto_ca,
    catalan.tareas['4226-3']?.corto,
  );
});

test('sin catalán o con traducciones vacías se conserva el original sin simular una traducción', () => {
  const sin = sinCatalan(),
    ficha = fichaGrupo(sin, '4226', 'ocupacion');
  const traducida = fichaGrupoTraducida(sin, ficha, 'ca');
  assert.equal(traducida.titulo_ca, null);
  assert.ok(traducida.tareas.every(({ corto_ca, texto_ca }) => corto_ca === null && texto_ca === null));
  assert.ok(traducida.ocupaciones.every(({ titulo_ca }) => titulo_ca === null));
  assert.deepEqual(sinCamposCa(traducida), ficha);
  const catalan = definido(datos.catalan, 'catalán');
  const vacia = { ...datos, catalan: { ...catalan, grupos: { '4226': '' } } };
  assert.equal(tituloIscoTraducido(vacia, '4226', 'ca'), null);
  assert.equal(tituloIscoTraducido(datos, '9999', 'ca'), null);
  assert.equal(tituloIscoTraducido(datos, '4226', 'es'), null);
});

test('la ocupación conserva ESCO, grupo, descripción, notas y tareas, con traducciones separadas', () => {
  const ficha = definido(fichaOcupacion(datos, '4226.1'), 'ficha ESCO actual');
  const traducida = fichaOcupacionTraducida(datos, ficha, 'ca');
  const catalan = definido(datos.catalan, 'catalán');
  assert.equal(traducida.titulo_ca, catalan.ocupaciones[ficha.esco]);
  assert.equal(traducida.tituloIsco_ca, catalan.grupos[ficha.isco08]);
  assert.deepEqual(sinCamposCa(traducida), ficha);
  assert.equal(traducida.titulo_en, null);
  assert.equal(traducida.tituloIsco_en, null);
  const ingles = definido(datos.ingles, 'inglés');
  const inglesa = fichaOcupacionTraducida(datos, ficha, 'en');
  assert.equal(inglesa.titulo_en, ingles.ocupaciones[ficha.esco]);
  assert.equal(inglesa.tituloIsco_en, ingles.grupos[ficha.isco08]);
  assert.equal(inglesa.titulo_ca, null);
  assert.equal(inglesa.tituloIsco_ca, null);
  assert.deepEqual(sinCamposCa(inglesa), ficha);
  const castellano = fichaOcupacionTraducida(datos, ficha, 'es');
  assert.deepEqual(camposAlLado(castellano), {
    titulo_ca: null,
    titulo_en: null,
    tituloIsco_ca: null,
    tituloIsco_en: null,
  });
  assert.deepEqual(sinCamposCa(castellano), ficha);
});

test('ocupaciones y candidatas traducidas conservan campos adicionales y orden de búsqueda', () => {
  const ocupacion = { esco: '4226.1', titulo: 'Original conservado', adicional: 'dato' };
  const traducida = ocupacionTraducida(datos, ocupacion, 'ca');
  assert.deepEqual(sinCamposCa(traducida), ocupacion);
  const candidatas = conTareasTipicas(datos, buscarOcupaciones(datos, 'recepcionista'));
  assert.ok(candidatas.length > 0);
  const traducidas = candidatas.map((candidata) => candidataTraducida(datos, candidata, 'ca'));
  assert.deepEqual(sinCamposCa(traducidas), candidatas);
  assert.deepEqual(
    traducidas.map(({ esco }) => esco),
    candidatas.map(({ esco }) => esco),
  );
  const ingles = definido(datos.ingles, 'inglés');
  for (const candidata of candidatas) {
    const castellano = candidataTraducida(datos, candidata, 'es');
    assert.deepEqual(camposAlLado(castellano), {
      titulo_ca: null,
      titulo_en: null,
      tituloIsco_ca: null,
      tituloIsco_en: null,
    });
    assert.deepEqual(sinCamposCa(castellano), candidata);
    const inglesa = candidataTraducida(datos, candidata, 'en');
    assert.equal(inglesa.titulo_en, ingles.ocupaciones[candidata.esco] ?? null);
    assert.equal(inglesa.tituloIsco_en, ingles.grupos[candidata.isco08] ?? null);
    assert.equal(inglesa.titulo_ca, null);
    assert.deepEqual(sinCamposCa(inglesa), candidata);
  }
});

test('una tarea sin texto original mantiene el inglés y no ofrece una traducción huérfana', () => {
  const sinOriginal = {
    ...datos,
    textos: {
      ...datos.textos,
      tareas: Object.fromEntries(Object.entries(datos.textos.tareas).filter(([id]) => id !== '4226-2')),
    },
  };
  const ficha = fichaGrupo(sinOriginal, '4226', 'ocupacion');
  const traducida = fichaGrupoTraducida(sinOriginal, ficha, 'ca');
  const ausente = definido(
    traducida.tareas.find(({ id }) => id === '4226-2'),
    'tarea inglesa',
  );
  assert.equal(ausente.corto, null);
  assert.equal(ausente.texto_es, null);
  assert.equal(ausente.corto_ca, null);
  assert.equal(ausente.texto_ca, null);
  assert.equal(ausente.texto_en, datos.oit.tareas['4226-2']?.texto_en);
  assert.equal(ausente.traduccionPendiente, true);
});
