// La elección de dónde trabaja la IA al abrir el recorrido (web/scripts/keeper/ui/choice.js): se ve antes de escribir,
// preselecciona el modelo listo en el dispositivo, ofrece la descarga con su avance real y, al lado, la nube, que pasa
// por el diálogo de permiso de siempre; «Continue without AI» deja el recorrido a mano; la elección se recuerda y se
// cambia desde el estado.
import './ui-isolate.ts';
import assert from 'node:assert/strict';
import { after, beforeEach, test } from 'node:test';
import { cargarDiccionario } from '../../web/idiomas/cargar.js';
import { TEXTOS_KEEPER } from '../../web/idiomas/en/keeper.js';
import { fijarIdioma } from '../../web/scripts/textos.js';
import { Nodo, pagina, prepararDom } from '../web-recorrido-pasos/dom.ts';
import { observadas, reiniciarInterfaz } from '../web-recorrido-pasos/interfaz-doble.ts';
import { avanzar, EN_EL_DISPOSITIVO, keeperDoble, SIN_NADA, SOLO_NUBE_SIN_PERMISO } from './ui-keeper-double.ts';

/** El almacén del navegador, en memoria: lo que la elección guarda se puede leer después. */
const guardado = new Map<string, string>();
const almacenAnterior = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (clave: string) => guardado.get(clave) ?? null,
    setItem: (clave: string, valor: string) => void guardado.set(clave, String(valor)),
    removeItem: (clave: string) => void guardado.delete(clave),
  },
});

/** El <dialog> nativo que consent.js crea y reutiliza: se abre, se cierra con un valor y avisa al cerrarse. */
class DialogoDoble extends Nodo {
  open = false;
  returnValue = '';
  showModal() {
    this.open = true;
  }
  close() {
    this.open = false;
    this.dispatchEvent(new Event('close'));
  }
}
const crearAnterior = pagina.createElement;
pagina.createElement = (nombre: string) => (nombre === 'dialog' ? new DialogoDoble(nombre) : new Nodo(nombre));
Object.defineProperty(globalThis, 'HTMLDialogElement', { configurable: true, writable: true, value: DialogoDoble });
after(() => {
  pagina.createElement = crearAnterior;
  Reflect.deleteProperty(globalThis, 'HTMLDialogElement');
  if (almacenAnterior) {
    Object.defineProperty(globalThis, 'localStorage', almacenAnterior);
  } else {
    Reflect.deleteProperty(globalThis, 'localStorage');
  }
});

const { CHOICE_KEY, keeperCanWork, keeperChoice, keeperNow, setCloudAllowed, startKeeper, useKeeper } = await import(
  '../../web/scripts/keeper/ui/core.js'
);
const { CONSENT_KEY } = await import('../../web/scripts/keeper/keeper.js');
const { startKeeperUi } = await import('../../web/scripts/keeper/ui/start.js');
const { keeperReadsStories } = await import('../../web/scripts/keeper/ui/understood.js');
await cargarDiccionario('en');

/** El nombre visible de la IA, de su única clave. */
const IA = TEXTOS_KEEPER['marca.ia'];
/** Un avance de la descarga a medias: el 42 %. */
const AVANCE = 0.42;

/** La elección y el estado montados como en recorrido.html, y el Keeper arrancado. */
async function abrirRecorrido(doble: ReturnType<typeof keeperDoble>) {
  useKeeper(doble.keeper);
  const eleccion = new Nodo('section');
  eleccion.id = 'keeper-choice';
  const estado = new Nodo('div');
  estado.id = 'keeper-status';
  pagina.body.append(eleccion, estado);
  startKeeperUi();
  await startKeeper();
  return { eleccion, estado };
}
const botones = (lugar: Nodo) => lugar.querySelectorAll('button') as Nodo[];
const rotulos = (lugar: Nodo) => botones(lugar).map((boton) => boton.textContent);
/** Una opción de la elección: «device», «cloud» o «none». */
function opcion(eleccion: Nodo, nombre: string): Nodo {
  const hallada = (eleccion.querySelectorAll('div') as Nodo[]).find((nodo) => nodo.dataset.option === nombre);
  assert.ok(hallada, `La elección no tiene la opción «${nombre}»`);
  return hallada;
}
function pulsar(lugar: Nodo, rotulo: string) {
  const boton = botones(lugar).find((nodo) => nodo.textContent === rotulo);
  assert.ok(boton, `No está el botón «${rotulo}»`);
  boton.dispatchEvent(new Event('click'));
  return boton;
}
const dialogos = () => pagina.body.querySelectorAll('dialog') as DialogoDoble[];

beforeEach(() => {
  guardado.clear();
  prepararDom();
  reiniciarInterfaz();
  useKeeper(null);
  fijarIdioma('en');
});

test('con el modelo listo, la elección se ve antes de escribir y «On this device» está preseleccionada', async () => {
  const { eleccion, estado } = await abrirRecorrido(keeperDoble({ estado: EN_EL_DISPOSITIVO }));
  assert.equal(eleccion.hidden, false);
  assert.match(eleccion.textContent, new RegExp(`Where should ${IA} work\\?`));
  for (const parte of [
    'On this device',
    'Gemini in the cloud',
    'Without AI',
    'Nothing you write leaves this device.',
  ]) {
    assert.match(eleccion.textContent, new RegExp(parte));
  }
  assert.equal(opcion(eleccion, 'device').dataset.selected, 'true');
  assert.equal(opcion(eleccion, 'cloud').dataset.selected, 'false');
  assert.deepEqual(
    botones(eleccion).map((boton) => [boton.textContent, boton.getAttribute('aria-pressed')]),
    [
      ['Use this device', 'true'],
      ['Use the cloud', 'false'],
      ['Continue without AI', 'false'],
    ],
  );
  // La elección ya lo dice todo: el estado calla mientras se ve. Nada está decidido, pero la IA ya puede trabajar.
  assert.equal(estado.hidden, true);
  assert.equal(guardado.has(CHOICE_KEY), false);
  assert.equal(keeperCanWork(), true);
});

test('si el modelo se puede descargar, la descarga enseña su avance real y, al lado, la nube mientras tanto', async () => {
  const doble = keeperDoble({ estado: { device: 'downloadable', cloud: 'needs-consent' } });
  let terminar = () => {};
  doble.keeper.downloadDeviceModel = async (progreso) => {
    doble.llamadas.push({ tarea: 'descargar' });
    progreso(AVANCE);
    await new Promise<void>((resolve) => {
      terminar = resolve;
    });
    progreso(1);
    doble.preparado.estado = { ...doble.preparado.estado, device: 'available' };
  };
  const { eleccion, estado } = await abrirRecorrido(doble);
  assert.equal(opcion(eleccion, 'device').dataset.selected, 'false');
  assert.match(opcion(eleccion, 'cloud').textContent, /You can use it while the model downloads\./);
  pulsar(opcion(eleccion, 'device'), 'Get the on-device model');
  await avanzar();
  const dispositivo = opcion(eleccion, 'device');
  assert.match(dispositivo.textContent, /Getting the on-device model · 42%/);
  assert.ok(dispositivo.querySelector('.kp-progress'));
  assert.deepEqual(rotulos(dispositivo), []);
  assert.deepEqual(rotulos(opcion(eleccion, 'cloud')), ['Use the cloud']);

  terminar();
  await avanzar();
  await avanzar();
  // Descargar el modelo es elegir este dispositivo: queda guardado y la persona vuelve a la barra.
  assert.equal(guardado.get(CHOICE_KEY), 'device');
  assert.equal(eleccion.hidden, true);
  assert.equal(estado.hidden, false);
  assert.match(estado.textContent, new RegExp(`${IA} ready on this device`));
  assert.equal(observadas.compositorVisible, true);
});

test('la nube abre el diálogo de permiso de siempre y solo queda elegida con «Allow the cloud»', async () => {
  const doble = keeperDoble({ estado: SOLO_NUBE_SIN_PERMISO });
  const { eleccion, estado } = await abrirRecorrido(doble);
  assert.match(opcion(eleccion, 'device').textContent, /This browser does not offer a model on this device\./);
  assert.match(opcion(eleccion, 'cloud').textContent, /only with your permission/);

  pulsar(opcion(eleccion, 'cloud'), 'Use the cloud');
  const [dialogo] = dialogos();
  assert.ok(dialogo?.open);
  assert.equal(dialogo.id, 'keeper-consent');
  // Con la nube, la web publicada carga reCAPTCHA, que oculta su distintivo: su aviso y sus dos enlaces van aquí.
  assert.match(
    dialogo.textContent,
    /This site is protected by reCAPTCHA and the Google Privacy Policy and Terms of Service apply\./,
  );
  assert.deepEqual(
    // crear() pone href como propiedad del enlace, no como atributo, también en el DOM doble.
    [...dialogo.querySelectorAll('.kp-consent-recaptcha a')].map(
      (enlace) => (enlace as unknown as { href: string }).href,
    ),
    ['https://policies.google.com/privacy', 'https://policies.google.com/terms'],
  );
  dialogo.returnValue = 'decline';
  dialogo.close();
  await avanzar();
  assert.deepEqual(doble.llamadas, []);
  assert.equal(eleccion.hidden, false);
  assert.equal(keeperChoice(), null);

  pulsar(opcion(eleccion, 'cloud'), 'Use the cloud');
  assert.equal(dialogos().length, 1);
  dialogo.returnValue = 'allow';
  dialogo.close();
  await avanzar();
  await avanzar();
  assert.deepEqual(
    doble.llamadas.map(({ tarea }) => tarea),
    ['permitir'],
  );
  // La nube elegida es el propio permiso: no se guarda otra clave que pueda contradecirlo.
  assert.equal(keeperChoice(), 'cloud');
  assert.equal(guardado.has(CHOICE_KEY), false);
  assert.equal(eleccion.hidden, true);
  assert.match(estado.textContent, new RegExp(`${IA} ready · Gemini in the cloud`));
});

test('sin modelo aquí, la tarjeta dice dónde sí lo hay, y el permiso enlaza a «Your data» (nivel gratuito)', async () => {
  const { eleccion } = await abrirRecorrido(keeperDoble({ estado: SOLO_NUBE_SIN_PERMISO }));
  // Los requisitos que publica Chrome, sin prometer que este equipo los cumpla.
  assert.match(opcion(eleccion, 'device').textContent, /Available in Chrome on a computer, not yet on phones\./);
  assert.match(opcion(eleccion, 'device').textContent, /Chrome needs Windows 10 or 11, macOS 13 or later/);
  pulsar(opcion(eleccion, 'cloud'), 'Use the cloud');
  const [dialogo] = dialogos();
  assert.ok(dialogo?.open);
  // B27: «Your data» cuenta el nivel gratuito de la API de Gemini; se abre aparte para no perder el recorrido.
  const datos = dialogo.querySelector('.kp-consent-data a') as unknown as { href: string; target: string } | null;
  assert.equal(datos?.href, 'informacion-y-creditos.html#t-keeper');
  assert.equal(datos?.target, '_blank');
  assert.match(dialogo.textContent, new RegExp(`Read “Your data”: ${IA} and the cloud`));
  dialogo.returnValue = 'decline';
  dialogo.close();
});

test('«Continue without AI» deja el recorrido a mano aunque el modelo esté listo', async () => {
  const { eleccion, estado } = await abrirRecorrido(keeperDoble({ estado: EN_EL_DISPOSITIVO }));
  pulsar(eleccion, 'Continue without AI');
  await avanzar();
  assert.equal(guardado.get(CHOICE_KEY), 'none');
  assert.equal(eleccion.hidden, true);
  assert.equal(keeperCanWork(), false);
  // En inglés, el relato iría al Keeper si pudiera trabajar: ahora llega al motor tal cual.
  assert.equal(keeperReadsStories(), false);
  assert.equal(estado.hidden, false);
  assert.match(estado.textContent, new RegExp(`${IA} is off · the journey works by hand`));
  assert.deepEqual(rotulos(estado), [`Change where ${IA} works`]);
  assert.equal(observadas.compositorVisible, true);
});

test('la elección se recuerda: al volver al recorrido no se pregunta otra vez', async () => {
  guardado.set(CHOICE_KEY, 'device');
  const { eleccion, estado } = await abrirRecorrido(keeperDoble({ estado: EN_EL_DISPOSITIVO }));
  assert.equal(eleccion.hidden, true);
  assert.deepEqual(rotulos(estado), [`Change where ${IA} works`]);

  // Un permiso de nube dado antes de que existiera la elección ya es la elección de la nube.
  prepararDom();
  guardado.clear();
  guardado.set(CONSENT_KEY, 'allowed');
  const otra = await abrirRecorrido(
    keeperDoble({ estado: { device: 'unavailable', cloud: 'ready' }, permitida: true }),
  );
  assert.equal(otra.eleccion.hidden, true);
  assert.equal(keeperChoice(), 'cloud');
});

test('desde el estado se vuelve a elegir: se abre con la actual marcada y lo nuevo se guarda', async () => {
  guardado.set(CHOICE_KEY, 'none');
  const { eleccion, estado } = await abrirRecorrido(keeperDoble({ estado: EN_EL_DISPOSITIVO }));
  pulsar(estado, `Change where ${IA} works`);
  assert.equal(eleccion.hidden, false);
  assert.equal(estado.hidden, true);
  assert.equal(opcion(eleccion, 'none').dataset.selected, 'true');
  assert.equal(opcion(eleccion, 'device').dataset.selected, 'false');
  assert.equal(pagina.activeElement?.textContent, 'Continue without AI');

  pulsar(eleccion, 'Use this device');
  await avanzar();
  assert.equal(guardado.get(CHOICE_KEY), 'device');
  assert.equal(eleccion.hidden, true);
  assert.equal(keeperCanWork(), true);
});

test('elegir este dispositivo o seguir sin IA retira el permiso de nube que hubiera', async () => {
  const doble = keeperDoble({ estado: { device: 'available', cloud: 'ready' }, permitida: true });
  const { eleccion, estado } = await abrirRecorrido(doble);
  assert.equal(eleccion.hidden, true);
  pulsar(estado, `Change where ${IA} works`);
  assert.equal(opcion(eleccion, 'cloud').dataset.selected, 'true');
  pulsar(eleccion, 'Use this device');
  await avanzar();
  await avanzar();
  assert.deepEqual(
    doble.llamadas.map(({ tarea }) => tarea),
    ['retirar'],
  );
  assert.equal(keeperNow()?.allowed, false);
  assert.equal(keeperChoice(), 'device');
});

test('con «este dispositivo» elegido, aceptar la nube para el resumen la hace la elección, y la elección lo dice', async () => {
  guardado.set(CHOICE_KEY, 'device');
  const { eleccion, estado } = await abrirRecorrido(keeperDoble({ estado: EN_EL_DISPOSITIVO }));
  assert.equal(keeperChoice(), 'device');
  // El diálogo del resumen completo registra el permiso así (consent.js, askCloudConsent).
  await setCloudAllowed(true);
  await avanzar();
  assert.equal(guardado.has(CHOICE_KEY), false, '«device» ya no queda guardado junto al permiso');
  assert.equal(keeperChoice(), 'cloud');
  pulsar(estado, `Change where ${IA} works`);
  assert.equal(opcion(eleccion, 'cloud').dataset.selected, 'true');
  assert.equal(opcion(eleccion, 'device').dataset.selected, 'false');
});

test('un «device» guardado junto a un permiso de nube anterior no se dice: la elección es la nube', async () => {
  guardado.set(CHOICE_KEY, 'device');
  await abrirRecorrido(keeperDoble({ estado: { device: 'available', cloud: 'ready' }, permitida: true }));
  assert.equal(keeperChoice(), 'cloud');
});

test('sin nada que elegir (ni modelo ni nube), la elección no se ve y el recorrido es el de siempre', async () => {
  const { eleccion, estado } = await abrirRecorrido(keeperDoble({ estado: SIN_NADA }));
  assert.equal(eleccion.hidden, true);
  assert.equal(estado.hidden, true);
  assert.equal(keeperChoice(), null);
});
