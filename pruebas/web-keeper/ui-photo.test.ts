// Paso 1, «Photo of your CV or a job offer» (web/scripts/keeper/ui/photo.js). Fija que sin Gemini Nano el botón dice
// por qué no lee fotos y ofrece pegar el texto, sin pedir nada al núcleo; que con Nano pregunta si es el currículum o
// una oferta y dice los formatos; que un PDF o una foto demasiado grande se rechazan con su frase antes de leer; que
// lo leído se enseña editable y solo entra en el recorrido si la persona lo confirma, tal como lo dejó, por el camino
// de lo escrito; que descartarlo no envía nada; que una lectura que tarda más de su plazo propio se para y lo dice;
// que en catalán se avisa de que se lee en castellano; que la interfaz no guarda nada en el navegador; y la paridad de
// las claves en los tres idiomas.
import './ui-isolate.ts';
import assert from 'node:assert/strict';
import { after, beforeEach, mock, test } from 'node:test';
import { TEXTOS_KEEPER as CA } from '../../web/idiomas/ca/keeper.js';
import { cargarDiccionario } from '../../web/idiomas/cargar.js';
import { TEXTOS_KEEPER as EN } from '../../web/idiomas/en/keeper.js';
import { TEXTOS_KEEPER as ES } from '../../web/idiomas/es/keeper.js';
import { fijarIdioma, type Parte } from '../../web/scripts/textos.js';
import type { Nodo } from '../web-recorrido-pasos/dom.ts';
import { prepararDom } from '../web-recorrido-pasos/dom.ts';
import { cambiarModo, observadas, reiniciarInterfaz } from '../web-recorrido-pasos/interfaz-doble.ts';
import { avanzar, EN_EL_DISPOSITIVO, keeperDoble, type Preparado, SIN_FIN } from './ui-keeper-double.ts';

const { startKeeper, useKeeper } = await import('../../web/scripts/keeper/ui/core.js');
const { forgetPhoto, offerPhoto, PHOTO_WAIT_MS } = await import('../../web/scripts/keeper/ui/photo.js');
const { MAX_PHOTO_BYTES } = await import('../../web/scripts/keeper/photo.js');
await cargarDiccionario('es');
await cargarDiccionario('en');
await cargarDiccionario('ca');

/** Los primeros bytes de un JPEG (FF D8 FF E0 00 10), en base64, como empieza su dirección data:. */
const JPEG = Uint8Array.from(atob('/9j/4AAQ'), (letra) => letra.charCodeAt(0));
/** Las vueltas que se dejan pasar para que la lectura y su tarjeta terminen. */
const VUELTAS = 6;
/** El plazo de la foto, en milisegundos: 30 s, no los 8 s de las demás tareas. */
const PLAZO_DE_LA_FOTO = 30_000;
/** Las claves de la foto: botón, pregunta, formatos, idioma, dos tipos, dos rechazos, lectura (3), leído (2), tres botones, descarte, sin enviar, lenta, fallo, sin modelo (2) y pegar. */
const CLAVES_DE_LA_FOTO = 23;

const PDF = new TextEncoder().encode('%PDF-1.7');
const LEIDO = 'Nurse\n- Give patients their medication\n- Write the care notes';
const CORREGIDO = `${LEIDO}\n- Train new staff`;

/** El almacén del navegador, vigilado: la interfaz de la foto no debe escribir nada en él. */
const escrituras: string[] = [];
const almacenAnterior = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: () => null,
    setItem: (clave: string) => void escrituras.push(clave),
    removeItem: (clave: string) => void escrituras.push(clave),
  },
});
after(() => {
  if (almacenAnterior) {
    Object.defineProperty(globalThis, 'localStorage', almacenAnterior);
  } else {
    Reflect.deleteProperty(globalThis, 'localStorage');
  }
});

/** Lo que llega al recorrido como si la persona lo hubiera escrito en la barra. */
let enviados: string[] = [];

beforeEach(() => {
  forgetPhoto();
  prepararDom();
  reiniciarInterfaz();
  fijarIdioma('en');
  enviados = [];
  escrituras.length = 0;
  cambiarModo({ alEnviar: (texto) => void enviados.push(texto), limite: 4000 });
});

async function preparar(inicial: Partial<Preparado>) {
  const doble = keeperDoble({ estado: EN_EL_DISPOSITIVO, ...inicial });
  useKeeper(doble.keeper);
  await startKeeper();
  return doble;
}

/** Las claves que ha dicho la IA, en orden. */
function claves(): string[] {
  return observadas.mensajes.map((parte: Parte) =>
    typeof parte === 'object' && parte && 'clave' in parte ? parte.clave : String(parte),
  );
}

/** El último nodo que la IA ha dicho con esta clase. */
function ultimo(clase: string): Nodo {
  const nodo = observadas.nodos.findLast((candidato) => candidato.classList.contains(clase));
  assert.ok(nodo, clase);
  return nodo;
}

/** Pulsa «My CV» o «A job offer» y elige `foto` en el selector de archivos. */
async function elegir(foto: File, indice = 0) {
  const acciones = ultimo('kp-card-actions');
  const selector = acciones.querySelector('input') as Nodo & { click: () => void; files: File[] };
  let abierto = 0;
  selector.click = () => {
    abierto += 1;
  };
  const botones = acciones.querySelectorAll('button') as Nodo[];
  botones[indice]?.dispatchEvent(new Event('click'));
  assert.equal(abierto, 1, 'el botón abre el selector de archivos');
  selector.files = [foto];
  selector.dispatchEvent(new Event('change'));
  assert.equal(selector.value, '', 'el selector suelta el archivo en el acto');
  for (let vuelta = 0; vuelta < VUELTAS; vuelta += 1) {
    await avanzar();
  }
}

/** La tarjeta con lo leído: su texto y sus tres botones. */
function tarjetaLeida() {
  const tarjeta = ultimo('kp-photo-result');
  const texto = tarjeta.querySelector('textarea') as Nodo;
  const [confirmar, corregir, descartar] = tarjeta.querySelectorAll('button') as Nodo[];
  assert.ok(confirmar && corregir && descartar);
  return { tarjeta, texto, confirmar, corregir, descartar };
}

test('sin Gemini Nano, el botón dice que leer fotos necesita el modelo y ofrece pegar el texto; no pide ninguna lectura', async () => {
  const { llamadas } = await preparar({
    rutaDeLaFoto: { off: 'no-model' },
    estado: { device: 'unavailable', cloud: 'ready' },
  });
  await offerPhoto();
  assert.deepEqual(claves(), ['keeper.photo.no-model', 'keeper.photo.paste']);
  assert.equal(observadas.compositorVisible, true);
  assert.deepEqual(llamadas, []);
  assert.deepEqual(enviados, []);
});

test('sin Gemini Nano pero con la descarga posible, dice dónde conseguirlo', async () => {
  await preparar({ rutaDeLaFoto: { off: 'no-model' }, estado: { device: 'downloadable', cloud: 'needs-consent' } });
  await offerPhoto();
  assert.deepEqual(claves(), ['keeper.photo.no-model.download', 'keeper.photo.paste']);
});

test('con Gemini Nano: pregunta currículum u oferta, lee en el dispositivo y nada entra sin confirmar', async () => {
  const { llamadas } = await preparar({ foto: { source: 'device', text: LEIDO, language: 'en' } });
  await offerPhoto();
  assert.deepEqual(claves(), ['keeper.photo.ask', 'keeper.photo.formats']);
  assert.deepEqual(observadas.mensajes[1], { clave: 'keeper.photo.formats', valores: { mb: 10 } });
  const selector = ultimo('kp-card-actions').querySelector('input') as Nodo & { accept: string };
  assert.equal(selector.accept, 'image/jpeg,image/png');
  await elegir(new File([JPEG], 'cv.jpg', { type: 'image/jpeg' }));
  const lectura = ultimo('kp-photo-reading');
  assert.equal(lectura.querySelector('.kp-photo-reading-title')?.dataset.texto, 'keeper.photo.reading.cv');
  assert.equal(lectura.querySelector('.kp-badge')?.dataset.source, 'device');
  assert.deepEqual(
    llamadas.map(({ tarea, opciones }) => [tarea, (opciones as { kind: string }).kind]),
    [['leer-foto', 'cv']],
  );
  assert.deepEqual(
    observadas.dichos.map(({ parte }) => parte),
    [{ clave: 'keeper.photo.kind.cv', valores: {} }],
  );
  const { texto, tarjeta } = tarjetaLeida();
  assert.equal(texto.value, LEIDO);
  assert.equal(tarjeta.querySelector('.kp-photo-note')?.dataset.texto, 'keeper.photo.read.left-out');
  assert.deepEqual(enviados, [], 'sin confirmar, no entra en el recorrido');
});

test('confirmado, entra en el recorrido tal como la persona lo dejó, por el camino de lo escrito, una sola vez', async () => {
  await preparar({ foto: { source: 'device', text: LEIDO, language: 'en' } });
  await offerPhoto();
  await elegir(new File([JPEG], 'offer.jpg', { type: 'image/jpeg' }), 1);
  const { texto, confirmar, corregir } = tarjetaLeida();
  corregir.dispatchEvent(new Event('click'));
  texto.value = CORREGIDO;
  texto.dispatchEvent(new Event('input'));
  confirmar.dispatchEvent(new Event('click'));
  assert.deepEqual(enviados, [CORREGIDO]);
  assert.equal(confirmar.disabled, true);
  assert.equal(texto.disabled, true);
  confirmar.dispatchEvent(new Event('click'));
  assert.deepEqual(enviados, [CORREGIDO]);
});

test('cerrar el selector sin elegir no dice nada en nombre de la persona ni lee nada', async () => {
  const { llamadas } = await preparar({ foto: { source: 'device', text: LEIDO, language: 'en' } });
  await offerPhoto();
  const acciones = ultimo('kp-card-actions');
  const selector = acciones.querySelector('input') as Nodo & { click: () => void };
  selector.click = () => {};
  (acciones.querySelectorAll('button') as Nodo[])[0]?.dispatchEvent(new Event('click'));
  await avanzar();
  assert.deepEqual(observadas.dichos, []);
  assert.deepEqual(llamadas, []);
});

test('un texto vaciado no se puede confirmar', async () => {
  await preparar({ foto: { source: 'device', text: LEIDO, language: 'en' } });
  await offerPhoto();
  await elegir(new File([JPEG], 'cv.jpg', { type: 'image/jpeg' }));
  const { texto, confirmar } = tarjetaLeida();
  texto.value = '   ';
  texto.dispatchEvent(new Event('input'));
  assert.equal(confirmar.disabled, true);
});

test('descartado, no envía nada y lo dice', async () => {
  await preparar({ foto: { source: 'device', text: LEIDO, language: 'en' } });
  await offerPhoto();
  await elegir(new File([JPEG], 'cv.jpg', { type: 'image/jpeg' }));
  tarjetaLeida().descartar.dispatchEvent(new Event('click'));
  assert.deepEqual(enviados, []);
  assert.equal(claves().at(-1), 'keeper.photo.discarded');
});

test('un PDF o una foto de más de 10 MB se rechazan con su frase, sin pedir la lectura', async () => {
  const { llamadas } = await preparar({ foto: { source: 'device', text: LEIDO, language: 'en' } });
  await offerPhoto();
  await elegir(new File([PDF], 'cv.pdf', { type: 'application/pdf' }));
  assert.equal(claves().at(-1), 'keeper.photo.format');
  // Un byte más que el máximo (10 MB, que fija photo.test.ts).
  const grande = new Uint8Array(MAX_PHOTO_BYTES + 1);
  grande.set(JPEG);
  await elegir(new File([grande], 'cv.jpg', { type: 'image/jpeg' }));
  assert.equal(claves().at(-1), 'keeper.photo.too-large');
  assert.deepEqual(llamadas, []);
});

/** Un archivo que dice ser JPEG y cuyos bytes llegan cuando `abrir` lo decide: o no llegan nunca. */
function archivoQueTarda(abrir: Promise<ArrayBuffer>): File {
  return { type: 'image/jpeg', size: JPEG.length, slice: () => ({ arrayBuffer: () => abrir }) } as unknown as File;
}

test('un archivo que ya no se puede abrir dice que no se leyó, y la foto se puede volver a pedir', async () => {
  const { llamadas } = await preparar({ foto: { source: 'device', text: LEIDO, language: 'en' } });
  await offerPhoto();
  await elegir(archivoQueTarda(Promise.reject(new Error('El archivo ya no está.'))));
  assert.deepEqual(claves().slice(-2), ['keeper.photo.failed', 'keeper.photo.paste']);
  assert.deepEqual(llamadas, []);
  const antes = claves().length;
  await offerPhoto();
  assert.ok(claves().length > antes, 'la foto se vuelve a ofrecer');
});

test('una conversación que vuelve a empezar mientras se comprueba la foto no recibe nada de ella', async () => {
  const { llamadas } = await preparar({ foto: { source: 'device', text: LEIDO, language: 'en' } });
  await offerPhoto();
  let abrir: (bytes: ArrayBuffer) => void = () => {};
  await elegir(archivoQueTarda(new Promise((resolver) => (abrir = resolver))));
  const antes = claves().length;
  forgetPhoto();
  abrir(JPEG.slice().buffer);
  for (let vuelta = 0; vuelta < VUELTAS; vuelta += 1) {
    await avanzar();
  }
  assert.equal(claves().length, antes, 'nada se dice en la conversación nueva');
  assert.deepEqual(llamadas, []);
});

test('una lectura que pasa de su plazo propio (30 s, no los 8 s de las demás tareas) se para y ofrece pegar el texto', async () => {
  assert.equal(PHOTO_WAIT_MS, PLAZO_DE_LA_FOTO);
  await preparar({ foto: SIN_FIN });
  await offerPhoto();
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    await elegir(new File([JPEG], 'cv.jpg', { type: 'image/jpeg' }));
    mock.timers.tick(PHOTO_WAIT_MS - 1);
    await avanzar();
    assert.ok(!claves().includes('keeper.photo.slow'), 'aún dentro del plazo');
    mock.timers.tick(1);
    await avanzar();
    await avanzar();
  } finally {
    mock.timers.reset();
  }
  assert.deepEqual(claves().slice(-2), ['keeper.photo.slow', 'keeper.photo.paste']);
  assert.deepEqual(enviados, []);
});

test('con la interfaz en catalán, avisa de que lo leerá en castellano', async () => {
  fijarIdioma('ca');
  await preparar({ rutaDeLaFoto: { route: 'device', language: 'es' } });
  await offerPhoto();
  assert.deepEqual(claves(), ['keeper.photo.ask', 'keeper.photo.formats', 'keeper.photo.language']);
});

test('la interfaz de la foto no escribe nada en el almacén del navegador', async () => {
  await preparar({ foto: { source: 'device', text: LEIDO, language: 'en' } });
  await offerPhoto();
  await elegir(new File([JPEG], 'cv.jpg', { type: 'image/jpeg' }));
  tarjetaLeida().confirmar.dispatchEvent(new Event('click'));
  assert.deepEqual(escrituras, []);
});

test('paridad: las claves de la foto existen en los tres idiomas, con los mismos marcadores y el nombre desde {ia}', () => {
  const deLaFoto = (textos: Readonly<Record<string, string>>) =>
    Object.keys(textos)
      .filter((clave) => clave.startsWith('keeper.photo.'))
      .sort();
  assert.deepEqual(deLaFoto(ES), deLaFoto(EN));
  assert.deepEqual(deLaFoto(CA), deLaFoto(EN));
  assert.equal(deLaFoto(EN).length, CLAVES_DE_LA_FOTO);
  const marcadores = (texto = '') => [...texto.matchAll(/\{(\w+)\}/gu)].map(([, nombre]) => nombre).sort();
  for (const clave of deLaFoto(EN)) {
    for (const textos of [ES, CA]) {
      assert.deepEqual(marcadores(textos[clave]), marcadores(EN[clave]), clave);
    }
    for (const textos of [EN, ES, CA]) {
      assert.doesNotMatch(textos[clave] ?? '', /Workray AI|Gemini Nano/u, `${clave}: el nombre sale de {ia}`);
    }
  }
});
