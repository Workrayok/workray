// Paso 1 en inglés y sin IA (web/scripts/recorrido/pocas-palabras.js): la barra pide el nombre del trabajo o una frase
// corta y, bajo el saludo, se ofrece la clasificación oficial. Con la IA, la persona lo cuenta con sus palabras y el
// saludo no lleva respuestas; en castellano, nada cambia. Si la persona cambia la elección antes de su primer mensaje,
// la barra y la oferta lo siguen.
import './ui-isolate.ts';
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { cargarDiccionario } from '../../web/idiomas/cargar.js';
import { fijarIdioma, resolver } from '../../web/scripts/textos.js';
import { pagina, prepararDom } from '../web-recorrido-pasos/dom.ts';
import { observadas, reiniciarInterfaz } from '../web-recorrido-pasos/interfaz-doble.ts';
import { EN_EL_DISPOSITIVO, keeperDoble } from './ui-keeper-double.ts';

const { chooseKeeper, startKeeper, useKeeper } = await import('../../web/scripts/keeper/ui/core.js');
const { empezarConversacion } = await import('../../web/scripts/recorrido/paso-ocupacion.js');
await cargarDiccionario('en');
await cargarDiccionario('es');

const marcador = () => (observadas.modo?.marcador ? resolver(observadas.modo.marcador) : '');
const sugerencias = () => observadas.sugerencias.map(({ texto }) => resolver(texto));

/** Empieza una conversación en `idioma` con la elección de la persona, en el paso 1 como lo marca la guía. */
async function empezar(idioma: 'en' | 'es', eleccion: 'device' | 'none') {
  useKeeper(keeperDoble({ estado: EN_EL_DISPOSITIVO }).keeper);
  await startKeeper();
  await chooseKeeper(eleccion);
  fijarIdioma(idioma);
  pagina.body.dataset.paso = '1';
  empezarConversacion();
}

beforeEach(() => {
  prepararDom();
  reiniciarInterfaz();
  useKeeper(null);
});

test('en inglés y con la IA, la barra pregunta a qué se dedica y el saludo no lleva respuestas', async () => {
  await empezar('en', 'device');
  assert.equal(marcador(), 'What do you do for a living?');
  assert.deepEqual(sugerencias(), []);
});

test('en inglés y sin IA, la barra pide pocas palabras y la clasificación oficial queda al lado', async () => {
  await empezar('en', 'none');
  assert.equal(marcador(), 'Without AI, write the name of your job or a short sentence');
  assert.deepEqual(sugerencias(), ['Search the official classification']);
});

test('si la persona cambia la elección antes de escribir, la barra y la oferta lo siguen', async () => {
  await empezar('en', 'none');
  await chooseKeeper('device');
  assert.equal(marcador(), 'What do you do for a living?');
  assert.deepEqual(sugerencias(), []);
  await chooseKeeper('none');
  assert.equal(marcador(), 'Without AI, write the name of your job or a short sentence');
  assert.deepEqual(sugerencias(), ['Search the official classification']);
});

test('en castellano, sin IA, nada cambia: la pregunta de siempre y ninguna respuesta', async () => {
  await empezar('es', 'none');
  assert.equal(marcador(), '¿A qué te dedicas?');
  assert.deepEqual(sugerencias(), []);
});
