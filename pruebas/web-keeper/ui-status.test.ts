// El estado del Keeper junto a la barra de escritura: qué dice y qué ofrece en cada situación, que con el Keeper
// apagado y sin nada que ofrecer no se ve, y que el permiso de nube se puede retirar desde el propio indicador.
import './ui-isolate.ts';
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { cargarDiccionario } from '../../web/idiomas/cargar.js';
import { TEXTOS_KEEPER } from '../../web/idiomas/en/keeper.js';
import type { Snapshot } from '../../web/scripts/keeper/ui/core.js';
import { fijarIdioma, resolver } from '../../web/scripts/textos.js';
import { Nodo, pagina, prepararDom } from '../web-recorrido-pasos/dom.ts';
import { avanzar, EN_EL_DISPOSITIVO, keeperDoble, SIN_NADA, SOLO_NUBE_SIN_PERMISO } from './ui-keeper-double.ts';

const { keeperCanWork, keeperNow, startKeeper, useKeeper } = await import('../../web/scripts/keeper/ui/core.js');
const { mountKeeperStatus, statusIsEmpty, statusView } = await import('../../web/scripts/keeper/ui/status.js');

/** El nombre visible de la IA, de su única clave: las frases lo siguen si cambia. */
const IA = TEXTOS_KEEPER['marca.ia'];
await cargarDiccionario('en');

/** Un avance de la descarga a medias: el 42 %. */
const AVANCE = 0.42;

const instantanea = (parte: Partial<Snapshot>): Snapshot => ({
  device: 'unavailable',
  cloud: 'not-configured',
  allowed: false,
  progress: null,
  failed: false,
  ...parte,
});
const frase = (parte: Partial<Snapshot>) => {
  const { label } = statusView(instantanea(parte));
  return label ? resolver(label) : null;
};
const acciones = (parte: Partial<Snapshot>) => statusView(instantanea(parte)).actions;

/** El indicador montado en la página de prueba. */
function montar() {
  const lugar = new Nodo('div');
  lugar.id = 'keeper-status';
  pagina.body.append(lugar);
  mountKeeperStatus(lugar as unknown as HTMLElement);
  return lugar;
}
const botones = (lugar: Nodo) => lugar.querySelectorAll('button') as Nodo[];

beforeEach(() => {
  prepararDom();
  useKeeper(null);
  fijarIdioma('en');
});

test('sin estado conocido o sin nada que ofrecer, el indicador no se ve y el Keeper no trabaja', () => {
  assert.equal(statusIsEmpty(statusView(null)), true);
  assert.equal(statusIsEmpty(statusView(instantanea(SIN_NADA))), true);
  assert.equal(statusIsEmpty(statusView(instantanea({ cloud: 'offline' }))), true);
  assert.equal(statusIsEmpty(statusView(instantanea({ cloud: 'disabled' }))), true);
  assert.equal(keeperCanWork(null), false);
  assert.equal(keeperCanWork(instantanea(SIN_NADA)), false);
});

test('con el modelo en el dispositivo dice «{ia} ready on this device» y no ofrece la nube', () => {
  assert.equal(frase(EN_EL_DISPOSITIVO), `${IA} ready on this device`);
  assert.deepEqual(acciones(EN_EL_DISPOSITIVO), []);
  assert.equal(statusView(instantanea(EN_EL_DISPOSITIVO)).on, true);
  assert.equal(keeperCanWork(instantanea(EN_EL_DISPOSITIVO)), true);
});

test('con el modelo descargable ofrece descargarlo, y la nube si espera permiso; el Keeper sigue apagado', () => {
  const descargable = { device: 'downloadable', cloud: 'needs-consent' } as const;
  assert.equal(frase(descargable), null);
  assert.deepEqual(acciones(descargable), ['download', 'allow']);
  assert.equal(statusView(instantanea(descargable)).on, false);
  assert.deepEqual(acciones({ device: 'downloadable', cloud: 'not-configured' }), ['download']);
  assert.equal(keeperCanWork(instantanea(descargable)), false);
});

test('la descarga dice su avance real y no se ofrece otra vez mientras dura', () => {
  const bajando = { device: 'downloadable', cloud: 'needs-consent', progress: AVANCE } as const;
  assert.equal(frase(bajando), 'Getting the on-device model · 42%');
  assert.deepEqual(acciones(bajando), []);
  assert.equal(statusView(instantanea(bajando)).progress, AVANCE);
  assert.equal(
    frase({ device: 'downloadable', failed: true }),
    'The on-device model could not be downloaded. You can try again.',
  );
});

test('sin modelo y con la nube pendiente de permiso, «{ia} is off · allow the cloud»', () => {
  assert.equal(frase(SOLO_NUBE_SIN_PERMISO), null);
  assert.deepEqual(acciones(SOLO_NUBE_SIN_PERMISO), ['allow']);
});

test('con la nube permitida dice dónde trabaja y deja retirar el permiso, también sin conexión', () => {
  const enLaNube = { device: 'unavailable', cloud: 'ready', allowed: true } as const;
  assert.equal(frase(enLaNube), `${IA} ready · Gemini in the cloud`);
  assert.deepEqual(acciones(enLaNube), ['withdraw']);
  assert.deepEqual(acciones({ device: 'unavailable', cloud: 'offline', allowed: true }), ['withdraw']);
  assert.deepEqual(acciones({ device: 'available', cloud: 'ready', allowed: true }), ['withdraw']);
});

test('el indicador montado sigue al Keeper: oculto sin nada que ofrecer y verdadero al cambiar el estado', async () => {
  const { keeper, preparado } = keeperDoble({ estado: SIN_NADA });
  useKeeper(keeper);
  const lugar = montar();
  await startKeeper();
  assert.equal(lugar.hidden, true);
  preparado.estado = EN_EL_DISPOSITIVO;
  await startKeeper();
  assert.equal(lugar.hidden, false);
  assert.equal(lugar.dataset.keeper, 'on');
  assert.match(lugar.textContent, new RegExp(`${IA} ready on this device`));
  assert.equal(botones(lugar).length, 0);
});

test('«Get the on-device model» descarga con el gesto de la persona y el Keeper queda listo', async () => {
  const { keeper, llamadas } = keeperDoble({ estado: { device: 'downloadable', cloud: 'not-configured' } });
  useKeeper(keeper);
  const lugar = montar();
  await startKeeper();
  assert.deepEqual(llamadas, []);
  const [descargar] = botones(lugar);
  assert.equal(descargar?.textContent, 'Get the on-device model');
  descargar?.dispatchEvent(new Event('click'));
  await avanzar();
  assert.deepEqual(
    llamadas.map(({ tarea }) => tarea),
    ['descargar'],
  );
  assert.equal(keeperNow()?.device, 'available');
  assert.match(lugar.textContent, new RegExp(`${IA} ready on this device`));
});

test('el permiso de nube se retira desde el indicador y el Keeper vuelve a quedar apagado', async () => {
  const { keeper, llamadas } = keeperDoble({ estado: { device: 'unavailable', cloud: 'ready' }, permitida: true });
  useKeeper(keeper);
  const lugar = montar();
  await startKeeper();
  const [retirar] = botones(lugar);
  assert.equal(retirar?.textContent, 'Withdraw cloud permission');
  retirar?.dispatchEvent(new Event('click'));
  await avanzar();
  assert.deepEqual(
    llamadas.map(({ tarea }) => tarea),
    ['retirar'],
  );
  assert.equal(keeperNow()?.allowed, false);
  assert.equal(keeperCanWork(), false);
  assert.deepEqual(
    botones(lugar).map((boton) => boton.textContent),
    [`${IA} is off · allow the cloud`],
  );
});
