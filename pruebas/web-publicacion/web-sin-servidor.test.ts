// La web publicada sin servidor (herramientas/web/web-sin-servidor.ts), en los dos sentidos: el interruptor está en
// falso; sin servidor, las páginas que quedan no nombran nada que necesite el servidor (enlaces, etapas, textos,
// guiones) y el interruptor de los guiones se escribe en falso; con servidor (la web local), las fuentes lo conservan
// todo, y el doctor pregunta su salud. El firebase.json construido lo fija pruebas/web-publicacion/alojamiento-firebase.

import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, posix, relative, sep } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  INTERRUPTOR_DE_LOS_GUIONES,
  interruptorDeLosGuiones,
  LA_WEB_PUBLICADA_TIENE_SERVIDOR,
  MARCA_CON_SERVIDOR,
  SOLO_CON_SERVIDOR,
  sinLoDelServidor,
  soloConServidor,
} from '../../herramientas/web/web-sin-servidor.ts';
import { comprobarTodo, type Entorno } from '../../web/scripts/doctor/comprobaciones.js';

const WEB = fileURLToPath(new URL('../../web/', import.meta.url));
const PAGINAS = readdirSync(WEB).filter((archivo) => archivo.endsWith('.html'));
/** Lo que, en una página, nombra o necesita al servidor. */
const DEL_SERVIDOR = [
  /href="(?:conectividad|encuesta|activar-acceso)\.html/,
  /href="#conectividad"/,
  /scripts\/(?:conectividad|encuesta|activar-acceso)[^"]*"/,
  /estilos\/(?:conectividad|encuesta)\.css/,
  /openapi\.json/,
  /data-texto="informacion-y-creditos\.(?:datos\.(?:avisos|encuesta|invitacion)|servicios\.)/,
  /id="conectividad"/,
];

test('el interruptor de la web publicada está en falso: Firebase Hosting no tiene servidor', () => {
  assert.equal(LA_WEB_PUBLICADA_TIENE_SERVIDOR, false);
});

test('lo que solo funciona con el servidor existe en web/ (ninguna entrada caducada) y su carpeta se excluye entera', () => {
  for (const ruta of SOLO_CON_SERVIDOR) {
    assert.ok(existsSync(join(WEB, ruta)), ruta);
  }
  assert.ok(soloConServidor('scripts/conectividad/estado.js'));
  assert.ok(!soloConServidor('scripts/conectividad-otra.js'));
  // Las usa el panel del modo servidor, que la construcción empaqueta aunque Hosting no lo publique.
  assert.ok(!soloConServidor('scripts/conectividad/invitacion.js'));
  assert.ok(!soloConServidor('scripts/conectividad/cuerpo.js'));
  // La invitación la importa sitio.js en todas las páginas: se queda, apagada por el interruptor de los guiones.
  assert.ok(!soloConServidor('scripts/invitacion.js'));
  assert.ok(!soloConServidor('scripts/encuesta-codigo.js'));
});

/** Todos los archivos de una carpeta de web/, desde web/. */
function todos(carpeta: string): string[] {
  return readdirSync(join(WEB, carpeta), { recursive: true, withFileTypes: true })
    .filter((entrada) => entrada.isFile())
    .map((entrada) => posix.join(relative(WEB, entrada.parentPath).split(sep).join('/'), entrada.name));
}

test('ningún módulo que se queda en la construcción importa lo que se excluye', () => {
  const importacion = /(?:\bfrom\s*|\bimport\s*\(?\s*)['"](\.{1,2}\/[^'"]+)['"]/g;
  const modulos = [...todos('scripts'), ...todos('administracion')].filter(
    (archivo) => archivo.endsWith('.js') && !soloConServidor(archivo),
  );
  const problemas = modulos.flatMap((modulo) =>
    [...readFileSync(join(WEB, modulo), 'utf8').matchAll(importacion)]
      .map(([, relativa = '']) => posix.normalize(posix.join(posix.dirname(modulo), relativa)))
      .filter(soloConServidor)
      .map((importado) => `${modulo} importa ${importado}`),
  );
  assert.deepEqual(problemas, []);
});

test('sin servidor, ninguna página publicada nombra nada del servidor; con él, las fuentes lo conservan', () => {
  const publicadas = PAGINAS.filter((pagina) => !soloConServidor(pagina));
  const conMarcas = publicadas.filter((pagina) => readFileSync(join(WEB, pagina), 'utf8').includes(MARCA_CON_SERVIDOR));
  assert.deepEqual(conMarcas.sort(), ['informacion-y-creditos.html', 'que-es-faro.html']);
  for (const pagina of publicadas) {
    const fuente = readFileSync(join(WEB, pagina), 'utf8');
    const publicada = sinLoDelServidor(fuente);
    assert.ok(!publicada.includes(MARCA_CON_SERVIDOR), pagina);
    for (const patron of DEL_SERVIDOR) {
      assert.doesNotMatch(publicada, patron, `${pagina}: ${patron}`);
    }
  }
  const local = readFileSync(join(WEB, 'que-es-faro.html'), 'utf8');
  for (const patron of [/href="#conectividad"/, /id="conectividad"/, /scripts\/conectividad-etapa\.js/]) {
    assert.match(local, patron);
  }
});

test('sin servidor, «Qué es Workray» queda con tres etapas, cada una con su enlace en la barra', () => {
  const publicada = sinLoDelServidor(readFileSync(join(WEB, 'que-es-faro.html'), 'utf8'));
  const etapas = [...publicada.matchAll(/<div class="etapa" id="([^"]+)" data-etapa/g)].map(([, id]) => id);
  assert.deepEqual(etapas, ['que-es', 'como-funciona', 'tus-datos']);
  const inicioDeLaBarra = publicada.lastIndexOf('<ol', publicada.indexOf('etapas-numero'));
  const barra = /<ol[^>]*>([\s\S]*?)<\/ol/.exec(publicada.slice(inicioDeLaBarra))?.[1] ?? '';
  assert.deepEqual(
    [...barra.matchAll(/href="#([^"]+)"/g)].map(([, id]) => id),
    etapas,
  );
  // La última etapa no ofrece «Siguiente».
  const ultima = publicada.slice(publicada.indexOf('<div class="etapa" id="tus-datos"'));
  assert.doesNotMatch(ultima.slice(0, ultima.indexOf('</nav')), /etapas-siguiente/);
});

test('la retirada es exacta: fuera de los elementos marcados, la página queda byte a byte', () => {
  const html =
    '<!doctype html><html><head><link rel="stylesheet" href="a.css" data-con-servidor /></head><body><ul><li>uno</li><li data-con-servidor\n  >dos <b>y</b></li\n  ><li>tres</li></ul><div data-con-servidor><div data-con-servidor>x</div></div></body></html>';
  assert.equal(
    sinLoDelServidor(html),
    '<!doctype html><html><head></head><body><ul><li>uno</li><li>tres</li></ul></body></html>',
  );
  assert.throws(() => sinLoDelServidor('<p data-con-servidor>sin cierre<p>otro'), /no se cierra/);
});

test('el interruptor de los guiones vale true en las fuentes y la construcción sin servidor lo escribe en falso', () => {
  const fuente = readFileSync(join(WEB, INTERRUPTOR_DE_LOS_GUIONES), 'utf8');
  assert.match(fuente, /^export const CON_SERVIDOR = true;$/m);
  const publicado = interruptorDeLosGuiones(fuente, false);
  assert.match(publicado, /^export const CON_SERVIDOR = false;$/m);
  assert.equal(publicado.replace('false;', 'true;'), fuente);
  assert.throws(() => interruptorDeLosGuiones('export const OTRO = true;', false), /debe declarar/);
});

/** Un navegador en línea que responde el service worker publicado y, si se pide, la salud. */
function entorno(pedidas: string[]): Entorno {
  return {
    fetch: async (direccion: string) => {
      pedidas.push(direccion);
      return new Response(
        direccion === '/api/salud' ? '{"estado":"ok","version":"1.0.0"}' : 'var VERSION = "bbbbbbbbbbbbbbbb";',
      );
    },
    caches: undefined,
    location: { href: 'https://workray.web.app/doctor.html' } as Location,
    enLinea: true,
    idiomaNavegador: 'es',
    controlada: false,
    estimarEspacio: async () => null,
    funciones: {},
  } as unknown as Entorno;
}

test('el doctor sin servidor no pide su salud ni enseña su fila, y la conexión sale del service worker publicado', async () => {
  const pedidas: string[] = [];
  const { resultados, version } = await comprobarTodo(entorno(pedidas), 'es', false);
  assert.deepEqual(pedidas, ['service-worker.js']);
  assert.ok(!resultados.some(({ id }) => id === 'servidor'));
  assert.deepEqual(
    resultados.filter(({ id }) => id === 'conexion').map(({ semaforo }) => semaforo),
    ['bien'],
  );
  assert.equal(version, 'bbbbbbbbbbbbbbbb');
});

test('el doctor con servidor (la web local) pregunta su salud y enseña su fila', async () => {
  const pedidas: string[] = [];
  const { resultados, version } = await comprobarTodo(entorno(pedidas), 'es', true);
  assert.deepEqual(pedidas.sort(), ['/api/salud', 'service-worker.js']);
  assert.ok(resultados.some(({ id }) => id === 'servidor'));
  assert.equal(version, '1.0.0');
});
