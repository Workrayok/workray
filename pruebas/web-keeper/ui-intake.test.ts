// Paso 1 con el Keeper: en inglés y con el Keeper en marcha, el relato pasa por él y la persona ve «What I understood»
// antes de que el motor reciba nada; al confirmar, el motor recibe los términos oficiales. Con el Keeper apagado, en
// otro idioma o si falla, lo escrito llega al motor tal cual, como hoy, sin tarjeta ni espera.
import './ui-isolate.ts';
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { cargarDiccionario } from '../../web/idiomas/cargar.js';
import type { Story } from '../../web/scripts/keeper/ui/core.js';
import { fijarIdioma, resolver, traducible } from '../../web/scripts/textos.js';
import { type Nodo, prepararDom } from '../web-recorrido-pasos/dom.ts';
import { enviar, observadas, reiniciarInterfaz } from '../web-recorrido-pasos/interfaz-doble.ts';
import { enviados, prepararPasos } from '../web-recorrido-pasos/motor-local-doble.ts';
import { avanzar, EN_EL_DISPOSITIVO, keeperDoble, type Preparado, SIN_NADA } from './ui-keeper-double.ts';

const { startKeeper, useKeeper } = await import('../../web/scripts/keeper/ui/core.js');
const { mentionedTasks } = await import('../../web/scripts/keeper/ui/understood.js');
const { soltarEspera } = await import('../../web/scripts/recorrido/pagina.js');
const { cancelarPeticiones } = await import('../../web/scripts/recorrido/api/transporte.js');
const { empezarConversacion } = await import('../../web/scripts/recorrido/paso-ocupacion.js');
await cargarDiccionario('en');
await cargarDiccionario('es');

const RELATO = 'I wait tables at a small restaurant and take payments';
const ENTENDIDO: Story = {
  source: 'device',
  language: 'en',
  occupation: 'Waiter',
  workplace: 'A small restaurant',
  tasks: ['Serving food and drinks', 'Taking payments'],
  engineText: 'Camarero en un restaurante. Sirve comidas y bebidas y cobra las cuentas.',
};
const PREGUNTA = {
  lectura: { sinComprension: false },
  paso: {
    tipo: 'pregunta',
    pregunta: { id: 'tarea:5131-1', tipo: 'tarea', texto: '¿Sirves comidas?', opciones: [{ id: 'si', texto: 'Sí' }] },
    numero: 1,
    maximo: 14,
  },
};

/** Lo que el motor ha recibido como relato, en orden. */
const relatosEnElMotor = () => enviados.map(({ cuerpo }) => cuerpo.texto);
/** La tarjeta «What I understood» que Faro ha dicho, si la hay. */
const tarjeta = () => observadas.nodos.find((nodo) => nodo.classList.contains('kp-understood'));
/** El botón de la tarjeta con ese rótulo. */
function boton(clave: string): Nodo {
  const rotulo = resolver(traducible(clave));
  const hallado = (tarjeta()?.querySelectorAll('button') as Nodo[] | undefined)?.find(
    (nodo) => nodo.textContent === rotulo,
  );
  assert.ok(hallado, `La tarjeta no tiene el botón «${rotulo}»`);
  return hallado;
}

/** Empieza una conversación en `idioma` con el Keeper preparado. */
async function empezar(idioma: 'en' | 'es', inicial: Parameters<typeof keeperDoble>[0] = {}) {
  const doble = keeperDoble({ estado: EN_EL_DISPOSITIVO, relato: ENTENDIDO, ...inicial });
  useKeeper(doble.keeper);
  await startKeeper();
  fijarIdioma(idioma);
  empezarConversacion();
  return doble;
}

beforeEach(() => {
  cancelarPeticiones();
  soltarEspera();
  prepararDom();
  reiniciarInterfaz();
  useKeeper(null);
  prepararPasos(PREGUNTA, PREGUNTA);
});

test('en inglés y con el Keeper en marcha, el motor no recibe nada hasta que la persona confirma lo entendido', async () => {
  const { llamadas } = await empezar('en');
  void enviar(RELATO);
  await avanzar();
  assert.deepEqual(
    llamadas.map(({ tarea, texto }) => [tarea, texto]),
    [['relato', RELATO]],
  );
  assert.deepEqual((llamadas[0]?.opciones as { uiLanguage: string } | undefined)?.uiLanguage, 'en');
  assert.deepEqual(relatosEnElMotor(), []);
  const texto = tarjeta()?.textContent ?? '';
  for (const parte of ['What I understood', 'Waiter', 'A small restaurant', 'Taking payments', 'On this device']) {
    assert.match(texto, new RegExp(parte));
  }
  // Debajo, lo que recibirá el motor: los términos oficiales, marcados como castellano.
  const paraElMotor = tarjeta()?.querySelector('.kp-understood-engine-text');
  assert.equal(paraElMotor?.textContent, ENTENDIDO.engineText);
  assert.equal(paraElMotor?.lang, 'es');

  boton('keeper.understood.confirm').dispatchEvent(new Event('click'));
  await avanzar();
  assert.deepEqual(relatosEnElMotor(), [ENTENDIDO.engineText]);
  assert.deepEqual(mentionedTasks(), ENTENDIDO.tasks);
  assert.equal(boton('keeper.understood.confirm').disabled, true);
});

test('«Let me rephrase» no manda nada al motor, no recuerda sus tareas y devuelve la barra de escribir', async () => {
  await empezar('en');
  void enviar(RELATO);
  await avanzar();
  observadas.compositorVisible = false;
  boton('keeper.understood.rephrase').dispatchEvent(new Event('click'));
  await avanzar();
  assert.deepEqual(relatosEnElMotor(), []);
  assert.deepEqual(mentionedTasks(), []);
  assert.equal(observadas.compositorVisible, true);
  assert.ok(observadas.mensajes.some((parte) => resolver(parte) === 'Tell me again, in your own words.'));
});

test('escribir otra vez sustituye a la tarjeta pendiente: la confirmación vieja ya no manda nada', async () => {
  await empezar('en');
  void enviar(RELATO);
  await avanzar();
  const vieja = boton('keeper.understood.confirm');
  void enviar('I also manage the bar');
  await avanzar();
  assert.equal(vieja.disabled, true);
  assert.deepEqual(relatosEnElMotor(), []);
});

for (const [caso, inicial] of [
  ['el Keeper apagado sin nada que ofrecer', { estado: SIN_NADA }],
  ['el Keeper que rechaza la tarea', { relato: { off: 'failed' } }],
  ['el Keeper que falla', { relato: new Error('fallo del modelo') }],
  ['una lectura sin términos para el motor', { relato: { ...ENTENDIDO, engineText: '  ' } }],
] as [string, Partial<Preparado>][]) {
  test(`con ${caso}, el texto original sigue su camino al motor sin tarjeta`, async (t) => {
    t.mock.method(console, 'warn', () => {});
    await empezar('en', inicial);
    await enviar(RELATO);
    await avanzar();
    assert.deepEqual(relatosEnElMotor(), [RELATO]);
    assert.equal(tarjeta(), undefined);
    assert.deepEqual(mentionedTasks(), []);
  });
}

test('en castellano el relato no pasa por el Keeper aunque esté en marcha: el motor lo lee tal cual', async () => {
  const { llamadas } = await empezar('es');
  await enviar('Soy camarera en un restaurante');
  await avanzar();
  // El Keeper sí puede decir con sus palabras la pregunta que elige el motor (ui-question.test.ts), pero no lee el relato.
  assert.deepEqual(
    llamadas.filter(({ tarea }) => tarea === 'relato'),
    [],
  );
  assert.deepEqual(relatosEnElMotor(), ['Soy camarera en un restaurante']);
  assert.equal(tarjeta(), undefined);
});

test('una conversación nueva olvida la tarjeta pendiente y las tareas mencionadas', async () => {
  await empezar('en');
  void enviar(RELATO);
  await avanzar();
  boton('keeper.understood.confirm').dispatchEvent(new Event('click'));
  await avanzar();
  assert.equal(mentionedTasks().length, ENTENDIDO.tasks.length);
  empezarConversacion({ borrado: true });
  assert.deepEqual(mentionedTasks(), []);
});
