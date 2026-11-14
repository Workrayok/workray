// El plazo de cada descarga del paquete, con temporizadores falsos: una descarga que deja de recibir datos se corta (y
// se repite una vez), una que sigue recibiendo trozos no se corta aunque tarde minutos, como vectores-movil.json (unos
// 15 MB) en una red lenta, y mientras llegan datos el service worker cuenta a las páginas que sigue (el latido).
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { type TestContext, test } from 'node:test';
import { servicioPublicado } from '../ayudas/web-construida.ts';
import { prepararPaquete, servicio } from './ayudas.ts';

const CIFRAS_VERSION = 16;
/** Los plazos de service-worker.js. */
const DESCARGA_PARADA_MS = 20_000;
const LATIDO_MS = 5000;
const CASI = 1;
/** Una descarga lenta: un trozo cada 15 s durante 4 minutos, por debajo del plazo de descarga parada. */
const CADA_TROZO_MS = 15_000;
const TROZOS = 16;
const FUENTE = servicioPublicado();
const huella = (texto: string) => createHash('sha256').update(texto).digest('hex');
const vuelta = () => new Promise((listo) => setImmediate(listo));
/** Las vueltas que se dejan para que la copia acabe de guardar y conteste. */
const VUELTAS_PARA_ACABAR = 10;

/** Un paquete de un archivo cuyo contenido son `trozos` letras «x». */
function paquete(trozos: number) {
  const contenido = 'x'.repeat(trozos);
  const manifiesto = JSON.stringify({ 'grande.json': { sha256: huella(contenido) } });
  return { contenido, manifiesto, version: huella(manifiesto).slice(0, CIFRAS_VERSION) };
}

/** El service worker real, con una página que apunta los avisos y el reloj de la prueba para el latido. */
function conUnaPagina(t: TestContext, version: string) {
  const prefijo =
    'self.registration.recibidos = [];\n' +
    'self.clients.matchAll = async () => [{ postMessage: (m) => self.registration.recibidos.push(m) }];\n';
  const fuente = prefijo + FUENTE.replaceAll('Date.now()', 'self.registration.reloj.now()');
  const sw = servicio('https://ejemplo.invalid/', { paquete: version, fuente });
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  Object.assign(sw.registro, { reloj: Date });
  sw.conectar();
  const recibidos = () =>
    JSON.parse(JSON.stringify((sw.registro as { recibidos?: unknown }).recibidos ?? [])) as Record<string, unknown>[];
  return { sw, recibidos };
}

/** Una respuesta que no llega nunca, salvo que se corte la descarga. */
function sinRespuesta(opciones?: RequestInit): Promise<Response> {
  return new Promise((_, rechazar) => {
    opciones?.signal?.addEventListener('abort', () => rechazar(opciones.signal?.reason));
  });
}

/** Un cuerpo que manda `trozos` letras, una cada `cadaMs` con los temporizadores de la prueba, y se corta si se aborta. */
function cuerpoLento(trozos: number, cadaMs: number, opciones?: RequestInit): Response {
  const cuerpo = new ReadableStream<Uint8Array>({
    start(control) {
      opciones?.signal?.addEventListener('abort', () => control.error(opciones.signal?.reason));
      let enviados = 0;
      const siguiente = () => {
        control.enqueue(new TextEncoder().encode('x'));
        enviados += 1;
        if (enviados === trozos) {
          control.close();
        } else {
          setTimeout(siguiente, cadaMs);
        }
      };
      setTimeout(siguiente, cadaMs);
    },
  });
  return new Response(cuerpo);
}

test('una descarga que no recibe nada se corta a los 20 s, se repite una vez y la copia queda incompleta', async (t) => {
  const { manifiesto, version } = paquete(1);
  const { sw } = conUnaPagina(t, version);
  let pedidas = 0;
  sw.red.respuesta = (url, opciones) => {
    if (url.endsWith('/manifiesto.json')) {
      return new Response(manifiesto);
    }
    pedidas += 1;
    return sinRespuesta(opciones);
  };
  let estado: unknown = 'pendiente';
  void prepararPaquete(sw).then((mensaje) => {
    estado = JSON.parse(JSON.stringify(mensaje));
  });
  for (let intento = 1; intento <= 2; intento += 1) {
    await vuelta();
    await vuelta();
    assert.equal(pedidas, intento);
    t.mock.timers.tick(DESCARGA_PARADA_MS - CASI);
    await vuelta();
    assert.equal(estado, 'pendiente');
    t.mock.timers.tick(CASI);
  }
  for (let turno = 0; turno < VUELTAS_PARA_ACABAR; turno += 1) {
    await vuelta();
  }
  assert.deepEqual(estado, { type: 'ESTADO_DEL_PAQUETE', version, completo: false });
  assert.equal(pedidas, 2);
});

test('una descarga lenta que sigue recibiendo trozos no se corta, y la página recibe el latido', async (t) => {
  const { contenido, manifiesto, version } = paquete(TROZOS);
  const { sw, recibidos } = conUnaPagina(t, version);
  sw.red.respuesta = (url, opciones) =>
    url.endsWith('/manifiesto.json') ? new Response(manifiesto) : cuerpoLento(TROZOS, CADA_TROZO_MS, opciones);
  let estado: unknown = 'pendiente';
  void prepararPaquete(sw).then((mensaje) => {
    estado = JSON.parse(JSON.stringify(mensaje));
  });
  for (let trozo = 0; trozo < TROZOS; trozo += 1) {
    await vuelta();
    await vuelta();
    t.mock.timers.tick(CADA_TROZO_MS);
  }
  for (let turno = 0; turno < VUELTAS_PARA_ACABAR; turno += 1) {
    await vuelta();
  }
  assert.deepEqual(estado, { type: 'ESTADO_DEL_PAQUETE', version, completo: true });
  assert.equal(contenido.length, TROZOS);
  const latidos = recibidos().filter((m) => m.type === 'PROGRESO_DEL_PAQUETE' && m.archivos === undefined);
  // Un latido por trozo, como mucho uno cada LATIDO_MS: los trozos llegan cada 15 s.
  assert.ok(CADA_TROZO_MS >= LATIDO_MS);
  assert.ok(latidos.length >= TROZOS - 1, `latidos: ${latidos.length}`);
  assert.deepEqual(latidos[0], { type: 'PROGRESO_DEL_PAQUETE', version });
});
