// Paso 2 con el Keeper: la pregunta que elige el motor, dicha con sus palabras, y la respuesta libre de la persona,
// traducida a una sola de las opciones del motor. Fija la caída a la pregunta original y a los botones (sin IA, con
// fallo, con el tiempo agotado y con una reformulación que el núcleo no da por buena), que «No estoy seguro» no decide
// nada, y que el motor recibe exactamente la opción elegida o confirmada, y ninguna otra: nunca el texto libre.
import './ui-isolate.ts';
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { cargarDiccionario } from '../../web/idiomas/cargar.js';
import type { AnswerChoice, Phrased } from '../../web/scripts/keeper/ui/core.js';
import { fijarIdioma, resolver } from '../../web/scripts/textos.js';
import type { Nodo } from '../web-recorrido-pasos/dom.ts';
import { prepararDom } from '../web-recorrido-pasos/dom.ts';
import { enviar, observadas, reiniciarInterfaz } from '../web-recorrido-pasos/interfaz-doble.ts';
import { enviados, prepararPasos } from '../web-recorrido-pasos/motor-local-doble.ts';
import { avanzar, EN_EL_DISPOSITIVO, keeperDoble, type Preparado, SIN_FIN, SIN_NADA } from './ui-keeper-double.ts';

const { startKeeper, useKeeper } = await import('../../web/scripts/keeper/ui/core.js');
const { KEEPER_WAIT_MS } = await import('../../web/scripts/keeper/ui/question.js');
const { soltarEspera } = await import('../../web/scripts/recorrido/pagina.js');
const { cancelarPeticiones } = await import('../../web/scripts/recorrido/api/transporte.js');
const { empezarConversacion } = await import('../../web/scripts/recorrido/paso-ocupacion.js');
await cargarDiccionario('es');
await cargarDiccionario('en');

const RELATO = 'Soy enfermera de noche en una planta de hospital';
const ORIGINAL = '¿Coordinas al resto del equipo?';
const DICHA: Phrased = {
  source: 'device',
  text: 'Gracias, me ayuda mucho. En tus turnos de noche, ¿eres tú quien coordina al resto del equipo?',
};
const LIBRE = 'A veces, cuando no está la supervisora';
/** Una pregunta del motor con su escala de tres: Sí · No lo sé · No. */
function pasoConPregunta(id: string, texto: string) {
  return {
    lectura: { sinComprension: false },
    paso: {
      tipo: 'pregunta',
      pregunta: {
        id,
        tipo: 'tarea',
        texto,
        opciones: [
          { id: 'si', texto: 'Sí' },
          { id: 'no_lo_se', texto: 'No lo sé' },
          { id: 'no', texto: 'No' },
        ],
      },
      numero: 1,
      maximo: 14,
    },
  };
}
const PRIMERA = pasoConPregunta('tarea:2221-3', ORIGINAL);
const SEGUNDA = pasoConPregunta('tarea:2221-5', '¿Preparas la medicación?');

/** Las vueltas que se dejan pasar para que cada paso del recorrido termine (motor, Keeper y pintado). */
const VUELTAS = 6;
/** Los botones de la escala de tres, en el orden en que se ven. */
const BOTONES = ['Sí', 'No lo sé', 'No'];
/** Las claves de la conversación: espera, pregunta original, barra (2), lectura, línea (3) y «elige». */
const CLAVES_DE_LA_CONVERSACION = 9;

/** Lo que Faro ha dicho como texto, resuelto. */
const dicho = () => observadas.mensajes.map((parte) => resolver(parte));
/** Las respuestas que ha recibido el motor en cada petición, en orden. */
const respuestasEnElMotor = () => enviados.map(({ cuerpo }) => (cuerpo as { respuestas?: unknown }).respuestas);
/** La línea «lo ha entendido como» bajo el último mensaje de la persona, si la hay. */
const lineaEntendida = () => observadas.dichos.at(-1)?.mensaje.querySelector('.kp-taken') as Nodo | null | undefined;

/** Empieza en castellano con el Keeper preparado y cuenta el relato: el motor hace su primera pregunta. */
async function hastaLaPregunta(inicial: Partial<Preparado> = {}) {
  const doble = keeperDoble({ estado: EN_EL_DISPOSITIVO, pregunta: DICHA, ...inicial });
  useKeeper(doble.keeper);
  await startKeeper();
  fijarIdioma('es');
  empezarConversacion();
  void enviar(RELATO);
  for (let vuelta = 0; vuelta < VUELTAS; vuelta += 1) {
    await avanzar();
  }
  return doble;
}

beforeEach(() => {
  cancelarPeticiones();
  soltarEspera();
  prepararDom();
  reiniciarInterfaz();
  useKeeper(null);
  prepararPasos(PRIMERA, SEGUNDA, PRIMERA);
});

test('con el Keeper, la pregunta del motor se dice con sus palabras, con su insignia y la original a un clic', async () => {
  const { llamadas } = await hastaLaPregunta();
  const pedida = llamadas.find(({ tarea }) => tarea === 'decir-pregunta');
  assert.deepEqual(pedida?.preguntada, {
    question: ORIGINAL,
    // Sí, no y no lo sé no son ocupaciones: la pregunta en palabras de la IA no tiene que nombrarlas (named).
    options: [
      { id: 'si', text: 'Sí', named: false },
      { id: 'no_lo_se', text: 'No lo sé', named: false },
      { id: 'no', text: 'No', named: false },
    ],
    story: RELATO,
  });
  assert.ok(dicho().includes(DICHA.text));
  assert.ok(!dicho().includes(ORIGINAL));
  assert.ok(observadas.nodos.some((nodo) => nodo.className === 'kp-asked-source'));
  const original = observadas.nodos.find((nodo) => nodo.className === 'kp-asked-original');
  assert.match(original?.textContent ?? '', /¿Coordinas al resto del equipo\?/);
  // Los botones de siempre siguen ahí, y la barra se abre para responder con palabras.
  assert.deepEqual(
    observadas.sugerencias.slice(0, BOTONES.length).map(({ texto }) => resolver(texto)),
    BOTONES,
  );
  assert.equal(observadas.compositorVisible, true);
});

for (const [caso, inicial] of [
  ['sin IA', { estado: SIN_NADA }],
  ['si el Keeper rechaza la tarea', { pregunta: { off: 'needs-consent' } }],
  ['si el Keeper falla', { pregunta: new Error('fallo del modelo') }],
  // El núcleo devuelve «failed» cuando la reformulación no supera la comprobación (conversation.test.ts).
  ['si la reformulación no pasa la comprobación', { pregunta: { off: 'failed' } }],
] as [string, Partial<Preparado>][]) {
  test(`${caso}, se ve la pregunta original del motor con sus botones`, async (t) => {
    t.mock.method(console, 'warn', () => {});
    await hastaLaPregunta(inicial);
    assert.ok(dicho().includes(ORIGINAL));
    assert.ok(!dicho().includes(DICHA.text));
    assert.equal(observadas.sugerencias.length > 0, true);
  });
}

test('sin IA, la barra no se abre para responder con palabras: el recorrido sigue con los botones, como hoy', async () => {
  const { llamadas } = await hastaLaPregunta({ estado: SIN_NADA });
  assert.deepEqual(llamadas, []);
  assert.equal(observadas.compositorVisible, false);
});

test('con el tiempo agotado, se ve la pregunta original del motor', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  await hastaLaPregunta({ pregunta: SIN_FIN });
  assert.ok(!dicho().includes(ORIGINAL));
  t.mock.timers.tick(KEEPER_WAIT_MS);
  for (let vuelta = 0; vuelta < VUELTAS; vuelta += 1) {
    await avanzar();
  }
  assert.ok(dicho().includes(ORIGINAL));
});

test('una respuesta libre llega al motor como la opción entendida, y solo esa; debajo, cómo se entendió', async () => {
  const lectura: AnswerChoice = { source: 'cloud', option: 'no_lo_se' };
  const { llamadas } = await hastaLaPregunta({ lectura });
  await enviar(LIBRE);
  for (let vuelta = 0; vuelta < VUELTAS; vuelta += 1) {
    await avanzar();
  }
  const leida = llamadas.find(({ tarea }) => tarea === 'leer-respuesta');
  assert.equal(leida?.texto, LIBRE);
  assert.deepEqual(respuestasEnElMotor(), [[], [{ pregunta: 'tarea:2221-3', opcion: 'no_lo_se' }]]);
  // El texto libre no llega nunca al motor: ni como relato ni como añadido.
  assert.ok(enviados.every(({ cuerpo }) => !JSON.stringify(cuerpo).includes('supervisora')));
  const linea = lineaEntendida();
  assert.match(linea?.textContent ?? '', /lo ha entendido como.*«No lo sé».*Gemini en la nube.*Cambiar/);
});

for (const [caso, lectura] of [
  ['no está segura', { source: 'device', option: null }],
  ['devuelve una opción que la pregunta no tiene', { source: 'device', option: 'a_veces' }],
  ['falla', { off: 'failed' }],
  ['no responde a tiempo', SIN_FIN],
] as [string, Preparado['lectura']][]) {
  test(`si la IA ${caso}, no decide: pide elegir una opción y el motor no recibe nada`, async (t) => {
    t.mock.method(console, 'warn', () => {});
    t.mock.timers.enable({ apis: ['setTimeout'] });
    await hastaLaPregunta({ lectura });
    void enviar(LIBRE);
    await avanzar();
    t.mock.timers.tick(KEEPER_WAIT_MS);
    for (let vuelta = 0; vuelta < VUELTAS; vuelta += 1) {
      await avanzar();
    }
    assert.deepEqual(respuestasEnElMotor(), [[]]);
    assert.ok(dicho().includes('No tengo claro qué opción quieres decir. Elige la que mejor encaje.'));
    assert.deepEqual(
      observadas.sugerencias.slice(0, BOTONES.length).map(({ texto }) => resolver(texto)),
      BOTONES,
    );
    assert.equal(lineaEntendida(), null);
  });
}

test('«Cambiar» deshace la opción entendida y vuelve a hacer la pregunta: el motor queda sin esa respuesta', async () => {
  const { llamadas } = await hastaLaPregunta({ lectura: { source: 'device', option: 'si' } });
  await enviar(LIBRE);
  for (let vuelta = 0; vuelta < VUELTAS; vuelta += 1) {
    await avanzar();
  }
  const cambiar = lineaEntendida()?.querySelector('button') as Nodo | null | undefined;
  assert.ok(cambiar);
  cambiar.dispatchEvent(new Event('click'));
  for (let vuelta = 0; vuelta < VUELTAS; vuelta += 1) {
    await avanzar();
  }
  assert.deepEqual(respuestasEnElMotor(), [[], [{ pregunta: 'tarea:2221-3', opcion: 'si' }], []]);
  assert.equal(cambiar.disabled, true);
  // La pregunta vuelve con las palabras del Keeper ya escritas (la primera, la segunda y otra vez la primera), y la
  // primera no se le pide dos veces.
  const vecesDicha = [PRIMERA, SEGUNDA, PRIMERA].length;
  assert.equal(dicho().filter((texto) => texto === DICHA.text).length, vecesDicha);
  const pedidas = llamadas.filter(({ tarea }) => tarea === 'decir-pregunta');
  assert.deepEqual(
    pedidas.map(({ preguntada }) => (preguntada as { question: string }).question),
    [ORIGINAL, '¿Preparas la medicación?'],
  );
});

test('al tocar una opción, el motor recibe esa opción, como siempre, sin pasar por el Keeper', async () => {
  const { llamadas } = await hastaLaPregunta();
  observadas.sugerencias[2]?.accion?.();
  for (let vuelta = 0; vuelta < VUELTAS; vuelta += 1) {
    await avanzar();
  }
  assert.deepEqual(respuestasEnElMotor()[1], [{ pregunta: 'tarea:2221-3', opcion: 'no' }]);
  assert.ok(!llamadas.some(({ tarea }) => tarea === 'leer-respuesta'));
});

test('los textos de la conversación existen en los tres idiomas, con el nombre de la IA siempre desde {ia}', async () => {
  const claves = (textos: Readonly<Record<string, string>>) =>
    Object.keys(textos)
      .filter((clave) => clave.startsWith('keeper.question.'))
      .sort();
  const [en, es, ca] = await Promise.all(
    ['en', 'es', 'ca'].map(async (idioma) => (await import(`../../web/idiomas/${idioma}/keeper.js`)).TEXTOS_KEEPER),
  );
  assert.equal(claves(en).length, CLAVES_DE_LA_CONVERSACION);
  assert.deepEqual(claves(es), claves(en));
  assert.deepEqual(claves(ca), claves(en));
  for (const textos of [en, es, ca]) {
    for (const clave of claves(textos)) {
      assert.ok(textos[clave].trim(), clave);
      assert.ok(!textos[clave].includes('Workray'), `${clave} escribe el nombre en vez de {ia}`);
    }
    for (const clave of ['keeper.question.phrasing', 'keeper.question.reading', 'keeper.question.taken']) {
      assert.match(textos[clave], /\{ia\}/u, clave);
    }
    assert.match(textos['keeper.question.quoted'], /\{option\}/u);
  }
});
