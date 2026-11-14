// La reserva inglesa del buscador (src/busqueda/ingles.ts): con la página en inglés y sin el Keeper, lo escrito llega
// en inglés. Un banco pequeño de oficios y frases inglesas, con el grupo CIUO-08 (ISCO-08) de 4 cifras de la
// clasificación oficial de la OIT y, cuando el oficio cae en dos grupos según la fuente, los dos (las etiquetas de
// ESCO ponen «delivery driver» en 8332 y la OIT, al repartidor en furgoneta, en 8322). Además, que el texto castellano
// que deja el Keeper siga acertando con la página en inglés y que el castellano y el catalán no lean el inglés.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { cargarDatos } from '../../../src/plataforma/node/datos.ts';
import { buscarConContexto } from '../src/busqueda/analisis.ts';
import { formaInglesa, partirEnIngles } from '../src/busqueda/ingles.ts';
import { pasoDePantalla } from '../src/recorrido/pantalla/servicio.ts';
import { comprobarAtributos } from '../src/recorrido/preguntas/atributos.ts';

const RAIZ = fileURLToPath(new URL('../../../', import.meta.url));
const datos = cargarDatos(join(RAIZ, 'datos'));

/** Cada caso: lo escrito y los grupos ISCO-08 que lo aciertan. */
const BANCO_INGLES: readonly (readonly [string, readonly string[]])[] = [
  ['nurse', ['2221']],
  ['truck driver', ['8332']],
  ['warehouse worker', ['9333']],
  ['primary school teacher', ['2341']],
  ['accountant', ['2411']],
  ['software developer', ['2512']],
  ['cashier', ['5230']],
  ['electrician', ['7411']],
  ['hairdresser', ['5141']],
  ['cleaner', ['9112', '9111']],
  ['waiter', ['5131']],
  ['security guard', ['5414']],
  ['social worker', ['2635']],
  ['lawyer', ['2611']],
  ['receptionist', ['4226']],
  ['call center agent', ['4222']],
  ['delivery driver', ['8332', '8322']],
  ['bricklayer', ['7112']],
  ['farm worker', ['9211', '9212', '9213']],
  ['physiotherapist', ['2264']],
  ['plumber', ['7126']],
  ['carpenter', ['7115']],
  ['cook', ['5120']],
  ['police officer', ['5412']],
  ['firefighter', ['5411']],
  ['pharmacist', ['2262']],
  ['dentist', ['2261']],
  ['midwife', ['2222']],
  ['bus driver', ['8331']],
  ['taxi driver', ['8322']],
  ['shop assistant', ['5223']],
  ['car mechanic', ['7231']],
  ['welder', ['7212']],
  ['gardener', ['6113']],
  ['librarian', ['2622']],
  ['translator', ['2643']],
  ['psychologist', ['2634']],
  ['journalist', ['2642']],
  ['architect', ['2161']],
  ['civil engineer', ['2142']],
  ['butcher', ['7511']],
  ['baker', ['7512']],
  ['bartender', ['5132']],
  ['forklift operator', ['8344']],
  ['flight attendant', ['5111']],
  ['veterinarian', ['2250']],
  ['graphic designer', ['2166']],
  ['web developer', ['2513']],
  ['secondary school teacher', ['2330']],
  ['kindergarten teacher', ['2342']],
  ['I work as a nurse at the hospital', ['2221']],
  ["I'm a truck driver", ['8332']],
  ['My job is cleaning offices', ['9112']],
  ['I am a primary school teacher in Barcelona', ['2341']],
  ['I work as a software developer for a bank', ['2512']],
  ["I'm a cashier at a supermarket", ['5230']],
  ["I'm a waitress in a restaurant", ['5131']],
  ['I work as a security guard at a shopping mall', ['5414']],
  ['I am a social worker for the city council', ['2635']],
  ["I'm a self-employed electrician", ['7411']],
  ['I work as a hairdresser in a salon', ['5141']],
  ['I am a physiotherapist in a private clinic', ['2264']],
  ['I work as an accountant', ['2411']],
  ['I am a receptionist at a hotel', ['4226']],
  ['I work as a warehouse worker', ['9333']],
  ['I work as a bricklayer on construction sites', ['7112']],
  ['I work in a call center', ['4222']],
  ['I am a bus driver', ['8331']],
  ['I work as a lawyer in a law firm', ['2611']],
  ['I work as a plumber', ['7126']],
  ['Nurses', ['2221']],
  ['electricians', ['7411']],
];

/** Texto castellano con la página en inglés (el que deja el Keeper): debe acertar como en castellano. */
const CASTELLANO_CON_EN: readonly (readonly [string, string])[] = [
  ['enfermera en un hospital', '2221'],
  ['camarero', '5131'],
  ['soy conductor de camión', '8332'],
  ['trabajo de cajera en un supermercado', '5230'],
  ['maestra de educación primaria', '2341'],
  ['limpiadora de oficinas', '9112'],
  ['soy electricista', '7411'],
  ['peluquera', '5141'],
];

/** El grupo de la primera candidata con la página en inglés. */
function primerGrupo(texto: string): string | undefined {
  return buscarConContexto(datos, texto, { idioma: 'en' }).candidatas[0]?.isco08;
}

/** Aciertos en la primera candidata: los fallos y la tasa. */
function medir(): { fallos: string[]; tasa: number } {
  const fallos = BANCO_INGLES.filter(([texto, grupos]) => !grupos.includes(primerGrupo(texto) ?? '')).map(
    ([texto, grupos]) => `${texto} → ${primerGrupo(texto) ?? 'ninguna'} (se esperaba ${grupos.join(' o ')})`,
  );
  return { fallos, tasa: 1 - fallos.length / BANCO_INGLES.length };
}

/** Tasa mínima de aciertos del banco inglés en la primera candidata. */
const TASA_MINIMA = 0.9;
/** Casos distintos, como mínimo, del banco inglés. */
const CASOS_MINIMOS = 70;
/** Para escribir la tasa en tanto por ciento. */
const POR_CIENTO = 100;

test('el banco inglés acierta el grupo en la primera candidata', () => {
  assert.ok(new Set(BANCO_INGLES.map(([texto]) => texto)).size >= CASOS_MINIMOS);
  const { fallos, tasa } = medir();
  console.log(`banco inglés: ${BANCO_INGLES.length} casos, acierto ${(tasa * POR_CIENTO).toFixed(1)} %`);
  for (const fallo of fallos) {
    console.log(`  fallo: ${fallo}`);
  }
  assert.ok(tasa >= TASA_MINIMA, fallos.join('\n'));
});

test('el texto castellano con la página en inglés sigue acertando', () => {
  for (const [texto, grupo] of CASTELLANO_CON_EN) {
    assert.equal(primerGrupo(texto), grupo, texto);
    assert.ok(buscarConContexto(datos, texto, { idioma: 'en' }).idiomasBuscados.includes('es'), texto);
  }
});

test('una frase inglesa separa el lugar y no cuenta las palabras de la presentación', () => {
  const busqueda = buscarConContexto(datos, 'I work as a nurse at the hospital', { idioma: 'en' });
  assert.deepEqual(busqueda.idiomasBuscados, ['en']);
  assert.equal(busqueda.lugar, 'at the hospital');
  assert.equal(busqueda.correcciones, undefined);
  assert.deepEqual(partirEnIngles('I work in a warehouse').limpio, { oficio: 'warehouse', lugar: '' });
  assert.deepEqual(partirEnIngles('teacher in primary school').natural, {
    oficio: 'teacher in primary school',
    lugar: '',
  });
});

test('la ortografía británica de ESCO y la americana se leen igual', () => {
  assert.equal(formaInglesa('centre'), formaInglesa('center'));
  assert.equal(formaInglesa('labourer'), formaInglesa('laborer'));
  assert.equal(formaInglesa('paediatrician'), formaInglesa('pediatrician'));
  assert.equal(formaInglesa('organisers'), formaInglesa('organizer'));
  assert.equal(formaInglesa('secretaries'), 'secretary');
});

test('lo que no es un oficio no propone nada', () => {
  for (const texto of ['xyz qwerty', 'the and of']) {
    const busqueda = buscarConContexto(datos, texto, { idioma: 'en' });
    assert.equal(busqueda.candidatas.length, 0, texto);
    assert.equal(busqueda.sinComprension, true, texto);
  }
});

test('en castellano y en catalán el inglés no se lee con la reserva inglesa', () => {
  for (const idioma of ['es', 'ca'] as const) {
    const busqueda = buscarConContexto(datos, 'I work as a nurse at the hospital', { idioma });
    assert.ok(!busqueda.idiomasBuscados.includes('en'), idioma);
  }
});

test('la pantalla en inglés propone la ocupación de una frase inglesa', () => {
  const atributos = comprobarAtributos(
    JSON.parse(readFileSync(join(RAIZ, 'motores/ocupaciones/src/recorrido/preguntas/atributos.json'), 'utf8')),
  );
  for (const [texto, grupo] of [
    ['I work as a nurse at the hospital', '2221'],
    ["I'm a hairdresser", '5141'],
  ] as const) {
    const { paso } = pasoDePantalla(datos, atributos, { texto, idioma: 'en', respuestas: [] });
    assert.notEqual(paso.tipo, 'no_encontrada', texto);
    if (paso.tipo === 'propuesta') {
      const grupos = [paso.mejor.grupo, ...paso.alternativas.map((a) => a.hipotesis.grupo)];
      assert.ok(grupos.includes(grupo), `${texto}: ${grupos.join(', ')}`);
    }
    if (paso.tipo === 'decidida') {
      assert.equal(paso.grupo, grupo, texto);
    }
  }
});
