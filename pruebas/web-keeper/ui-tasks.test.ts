// Paso 3 con el Keeper: las tareas oficiales que la persona mencionó quedan marcadas como propuestas, con su etiqueta y
// su origen, y llevan procedencia de IA aunque para el motor sean una tarea marcada más. Desmarcarla la olvida; volver a
// marcarla a mano no es del Keeper. Con el Keeper apagado o sin tareas mencionadas, la tarjeta es la de siempre.
import './ui-isolate.ts';
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { cargarDiccionario } from '../../web/idiomas/cargar.js';
import { TEXTOS_KEEPER } from '../../web/idiomas/en/keeper.js';
import type { Story } from '../../web/scripts/keeper/ui/core.js';
import { estado, reiniciarEstado } from '../../web/scripts/recorrido/estado.js';
import { hechoSinAporteInferido } from '../../web/scripts/recorrido/traduccion-api.js';
import { fijarIdioma, resolver } from '../../web/scripts/textos.js';
import { ficha, ocupacion } from '../web-recorrido-modelo/datos.ts';
import { buscar, type Nodo, prepararDom } from '../web-recorrido-pasos/dom.ts';
import { enviar, observadas, reiniciarInterfaz } from '../web-recorrido-pasos/interfaz-doble.ts';
import { prepararPasos } from '../web-recorrido-pasos/motor-local-doble.ts';
import { avanzar, EN_EL_DISPOSITIVO, keeperDoble, type Preparado, SIN_NADA } from './ui-keeper-double.ts';

const { startKeeper, useKeeper } = await import('../../web/scripts/keeper/ui/core.js');
const { anySuggestedByKeeper } = await import('../../web/scripts/keeper/ui/provenance.js');
const { cancelarPeticiones } = await import('../../web/scripts/recorrido/api/transporte.js');
const { soltarEspera } = await import('../../web/scripts/recorrido/pagina.js');
const { empezarConversacion } = await import('../../web/scripts/recorrido/paso-ocupacion.js');
const { mostrarPasoTareas } = await import('../../web/scripts/recorrido/paso-tareas.js');

/** El nombre visible de la IA, de su única clave: las frases lo siguen si cambia. */
const IA = TEXTOS_KEEPER['marca.ia'] ?? assert.fail('El diccionario inglés no tiene el nombre de la IA');
await cargarDiccionario('en');

const SIN_RETIRADAS = { retiradas: { cuantas: 0, de: '' } };
const OFICIAL = '8331-1';
const ENTENDIDO: Story = {
  source: 'device',
  occupation: 'Bus driver',
  workplace: 'City buses',
  tasks: ['Driving the bus'],
  engineText: 'Conductor de autobús urbano. Conduce el autobús.',
};

/** La casilla de la tarea oficial y la etiqueta del Keeper en su fila, si la lleva. */
const casilla = () => buscar(`marca-${OFICIAL}`);
const etiqueta = () => buscar('bloques-oficiales').querySelector('.kp-suggested') as Nodo | null;
const notas = () => observadas.mensajes.map((parte) => resolver(parte));

/** La persona cuenta su trabajo en inglés, confirma lo entendido y llega a las tareas de su ocupación. */
async function llegarALasTareas(inicial: Parameters<typeof keeperDoble>[0] = {}) {
  const doble = keeperDoble({
    estado: EN_EL_DISPOSITIVO,
    relato: ENTENDIDO,
    tareas: { source: 'device', ids: [OFICIAL] },
    ...inicial,
  });
  useKeeper(doble.keeper);
  await startKeeper();
  empezarConversacion();
  void enviar('I drive a city bus');
  await avanzar();
  const confirmar = observadas.nodos
    .find((nodo) => nodo.classList.contains('kp-understood'))
    ?.querySelector('.rc-boton-principal');
  confirmar?.dispatchEvent(new Event('click'));
  await avanzar();
  estado.ocupacion = ocupacion();
  estado.grupos.principal = ficha();
  mostrarPasoTareas(SIN_RETIRADAS);
  await avanzar();
  return doble;
}

beforeEach(() => {
  cancelarPeticiones();
  soltarEspera();
  prepararDom();
  reiniciarInterfaz();
  reiniciarEstado();
  useKeeper(null);
  fijarIdioma('en');
  prepararPasos({ lectura: { sinComprension: true }, paso: { tipo: 'no_encontrada' } });
});

test('la tarea oficial que la persona mencionó queda marcada, con «Suggested by {ia}» y su origen', async () => {
  const { llamadas } = await llegarALasTareas();
  const pedida = llamadas.find(({ tarea }) => tarea === 'tareas');
  assert.deepEqual(pedida?.mencionadas, ENTENDIDO.tasks);
  assert.deepEqual(pedida?.oficiales, [{ id: OFICIAL, text: 'Drive' }]);
  assert.equal(estado.tareas.length, 1);
  assert.equal(estado.tareas[0]?.oficial, OFICIAL);
  assert.equal(estado.tareas[0]?.marcada, true);
  assert.equal(casilla().checked, true);
  assert.equal(etiqueta()?.textContent, `Suggested by ${IA}On this device`);
  assert.equal(etiqueta()?.dataset.source, 'device');
  assert.ok(notas().includes(`${IA} marked one task you mentioned. Keep it if it is yours, or untick it.`));
});

test('lo propuesto por el Keeper lleva procedencia de IA aunque el motor lo vea como una tarea marcada', async () => {
  await llegarALasTareas();
  // Para el motor es una tarea marcada, sin aporte inferido: por eso la procedencia se guarda aparte.
  assert.equal(hechoSinAporteInferido(ocupacion(), estado.tareas), true);
  assert.equal(anySuggestedByKeeper(estado.tareas), true);
});

test('desmarcar la propuesta la quita, y marcarla después a mano ya no es del Keeper', async () => {
  await llegarALasTareas();
  casilla().checked = false;
  casilla().dispatchEvent(new Event('change'));
  assert.equal(estado.tareas.length, 0);
  assert.equal(anySuggestedByKeeper(estado.tareas), false);
  casilla().checked = true;
  casilla().dispatchEvent(new Event('change'));
  assert.equal(estado.tareas.length, 1);
  assert.equal(anySuggestedByKeeper(estado.tareas), false);
  assert.equal(etiqueta(), null);
});

test('una propuesta desmarcada no se vuelve a proponer al volver a las tareas', async () => {
  const { llamadas } = await llegarALasTareas();
  casilla().checked = false;
  casilla().dispatchEvent(new Event('change'));
  mostrarPasoTareas(SIN_RETIRADAS);
  await avanzar();
  assert.equal(llamadas.filter(({ tarea }) => tarea === 'tareas').length, 2);
  assert.equal(estado.tareas.length, 0);
});

test('la tarea que la persona ya marcó no se duplica ni pasa a ser del Keeper', async () => {
  const doble = await llegarALasTareas({ tareas: { source: 'device', ids: [] } });
  casilla().checked = true;
  casilla().dispatchEvent(new Event('change'));
  doble.preparado.tareas = { source: 'cloud', ids: [OFICIAL] };
  mostrarPasoTareas(SIN_RETIRADAS);
  await avanzar();
  assert.equal(estado.tareas.length, 1);
  assert.equal(anySuggestedByKeeper(estado.tareas), false);
});

for (const [caso, inicial] of [
  ['el Keeper rechaza la tarea', { tareas: { off: 'failed' } }],
  ['el Keeper falla', { tareas: new Error('fallo del modelo') }],
  ['el Keeper no reconoce ninguna', { tareas: { source: 'device', ids: [] } }],
] as [string, Partial<Preparado>][]) {
  test(`si ${caso}, nada queda marcado y Workray no dice nada de su IA`, async (t) => {
    t.mock.method(console, 'warn', () => {});
    await llegarALasTareas(inicial);
    assert.equal(estado.tareas.length, 0);
    assert.equal(etiqueta(), null);
    assert.ok(!notas().some((nota) => nota.includes(IA)));
  });
}

test('sin tareas mencionadas o con el Keeper apagado, no se le pregunta nada', async () => {
  const { keeper, llamadas } = keeperDoble({ estado: SIN_NADA });
  useKeeper(keeper);
  await startKeeper();
  empezarConversacion();
  estado.ocupacion = ocupacion();
  estado.grupos.principal = ficha();
  mostrarPasoTareas(SIN_RETIRADAS);
  await avanzar();
  assert.deepEqual(llamadas, []);
  assert.equal(estado.tareas.length, 0);
});
