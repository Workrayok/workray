// Firebase Hosting sirve la web estática con las cabeceras del servidor de Node (herramientas/web/alojamiento-firebase.ts):
// ruta por ruta, las reglas de firebase.json dan las mismas cabeceras que responde el servidor de Node sobre la misma
// web, cada ruta cae en una sola regla, lo que Node reserva no se publica, y la salida no lleva el token de depuración
// de App Check.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import {
  ALOJAMIENTO,
  archivosDeHosting,
  type ConfiguracionDeHosting,
  cabecerasDeHosting,
  comprobarSinTokenDeDepuracion,
  configuracionPublicadaDelKeeper,
  ESTADO_PUBLICADO,
} from '../../herramientas/web/alojamiento-firebase.ts';
import { crearServidor } from '../../src/plataforma/node/servidor.ts';
import { CACHE_DEL_PAQUETE } from '../../src/plataforma/paquete-publicado.ts';
import { leerSeccionesPublicas } from '../../web/scripts/secciones-publicas.js';

const HUELLA = "'sha256-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA='";
/** Una web con un archivo de cada clase de cabeceras que sirve Node, y lo que Node reserva. */
const ARCHIVOS = [
  'inicio.html',
  'recorrido.html',
  'panel-muestra.html',
  'activar-acceso.html',
  'js/pagina-recorrido-0123456789abcdef.js',
  'js/chunk-ABCDEFG2.js',
  'js/scripts-recorrido-paso-informe.js',
  'motor/trozos/motor-ABCDEFG2.js',
  'motor/trozos/otro-HIJKLMN3.js',
  'paquete/0123456789abcdef/manifiesto.json',
  'reglas-de-especulacion.json',
  'estilos/base.css',
  'datos/oit.json',
  'manifest.webmanifest',
  'keeper.config.json',
  ...ESTADO_PUBLICADO.map(([archivo]) => archivo),
  'administracion/index.html',
  'administracion/js/pagina-administracion-index-0123456789abcdef.js',
];
const RESERVADOS = ARCHIVOS.filter((archivo) => archivo.startsWith('administracion/'));
/** Lo que pone el transporte o depende del archivo, no de la configuración: no se compara. */
const DEL_TRANSPORTE = new Set([
  'date',
  'connection',
  'keep-alive',
  'content-length',
  'transfer-encoding',
  'last-modified',
  'etag',
  'accept-ranges',
  'location',
]);

function configuracion(): ConfiguracionDeHosting {
  return JSON.parse(archivosDeHosting(ARCHIVOS, HUELLA).get('firebase.json') ?? '') as ConfiguracionDeHosting;
}

/** Las cabeceras que importan de una respuesta; el tipo de contenido, solo si la ruta tiene uno propio. */
function comparables(cabeceras: Record<string, string>, conTipo: boolean): Record<string, string> {
  return Object.fromEntries(
    Object.entries(cabeceras)
      .filter(([nombre]) => !DEL_TRANSPORTE.has(nombre) && (conTipo || nombre !== 'content-type'))
      .sort(([a], [b]) => (a < b ? -1 : 1)),
  );
}

test('ruta por ruta, firebase.json da las mismas cabeceras que el servidor de Node sobre la misma web', async () => {
  const raiz = mkdtempSync(join(tmpdir(), 'faro-hosting-'));
  const web = join(raiz, 'web');
  for (const archivo of ARCHIVOS) {
    mkdirSync(dirname(join(web, archivo)), { recursive: true });
    writeFileSync(join(web, archivo), archivo.endsWith('.json') ? '{}' : 'x');
  }
  const servidor = crearServidor({
    web,
    puerto: 0,
    anfitrion: '127.0.0.1',
    huellaMapaModulos: HUELLA,
    // La autoridad de las secciones, fuera de la web y de la copia de trabajo.
    archivoAutoridadSecciones: join(raiz, 'autoridad.sqlite'),
    api: async () => new Response(null, { status: 404 }),
  });
  const { headers: reglas } = configuracion().hosting;
  try {
    servidor.listen(0, '127.0.0.1');
    await once(servidor, 'listening');
    const direccion = servidor.address();
    assert.ok(direccion && typeof direccion !== 'string');
    const servidos = ARCHIVOS.filter((archivo) => !RESERVADOS.includes(archivo)).map((a) => `/${a}`);
    for (const ruta of servidos) {
      const respuesta: Response = await fetch(`http://127.0.0.1:${direccion.port}${ruta}`, { redirect: 'manual' });
      await respuesta.arrayBuffer();
      const hosting = cabecerasDeHosting(reglas, ruta);
      const conTipo = 'content-type' in hosting;
      assert.deepEqual(
        comparables(hosting, conTipo),
        comparables(Object.fromEntries(respuesta.headers), conTipo),
        ruta,
      );
      assert.equal(reglas.filter(({ regex }) => new RegExp(regex, 'u').test(ruta)).length, 1, ruta);
    }
  } finally {
    servidor.closeAllConnections();
    await new Promise<void>((ok) => servidor.close(() => ok()));
    rmSync(raiz, { recursive: true, force: true });
  }
});

test('la caché larga es solo de lo que lleva la huella en el nombre, y lo reservado por Node no se publica', () => {
  const { hosting } = configuracion();
  const cache = (ruta: string) => cabecerasDeHosting(hosting.headers, ruta)['cache-control'];
  for (const ruta of ['/js/pagina-recorrido-0123456789abcdef.js', '/motor/trozos/motor-ABCDEFG2.js']) {
    assert.equal(cache(ruta), CACHE_DEL_PAQUETE, ruta);
  }
  assert.equal(cache('/paquete/0123456789abcdef/manifiesto.json'), CACHE_DEL_PAQUETE);
  for (const ruta of ['/inicio.html', '/js/scripts-recorrido-paso-informe.js', '/keeper.config.json']) {
    assert.equal(cache(ruta), 'no-cache', ruta);
  }
  assert.equal(cache('/modo-recorrido.json'), 'no-store');
  assert.equal(cache('/secciones-v3.json'), 'no-store');
  assert.equal(cache('/activar-acceso.html'), 'no-store');
  assert.deepEqual(hosting.ignore, ['administracion/**']);
  for (const ruta of RESERVADOS) {
    assert.deepEqual(cabecerasDeHosting(hosting.headers, `/${ruta}`), {}, ruta);
  }
});

test('el alojamiento es el sitio workray del proyecto rewire-2, con la raíz redirigida a la portada', () => {
  const archivos = archivosDeHosting(ARCHIVOS, HUELLA);
  assert.deepEqual([...archivos.keys()].sort(), ['.firebaserc', 'firebase.json']);
  assert.deepEqual(JSON.parse(archivos.get('.firebaserc') ?? ''), { projects: { default: 'rewire-2' } });
  const { hosting } = configuracion();
  assert.equal(hosting.site, 'workray');
  assert.equal(hosting.public, 'web');
  assert.deepEqual(hosting.redirects, [{ source: '/', destination: '/inicio.html', type: 302 }]);
  const [modo, secciones] = ESTADO_PUBLICADO;
  assert.deepEqual(modo, ['modo-recorrido.json', JSON.stringify({ version: 1, revision: 0, modo: 'real' })]);
  assert.equal(secciones?.[0], 'secciones-v3.json');
  const documento = JSON.parse(secciones?.[1] ?? '');
  // La web y su service worker la leen con su lector de la política pública v3, que la acepta tal cual.
  assert.deepEqual(leerSeccionesPublicas(documento), {
    version: 2,
    revision: 0,
    secciones: documento.secciones,
    autoridad: ALOJAMIENTO.autoridadDeLasSecciones,
  });
});

const LOCAL = JSON.stringify({
  firebase: { apiKey: 'test-key', projectId: ALOJAMIENTO.proyecto, appId: 'test-app', authDomain: 'x.example' },
  appCheckDebugToken: 'test-debug-token-1234',
});

test('la configuración publicada del Keeper lleva el proyecto y la clave del sitio, nunca el token de depuración', () => {
  const publicada = JSON.parse(configuracionPublicadaDelKeeper(LOCAL));
  assert.deepEqual(publicada, { firebase: JSON.parse(LOCAL).firebase, appCheckSiteKey: ALOJAMIENTO.claveDelSitio });
  const otro = JSON.stringify({ firebase: { apiKey: 'k', projectId: 'otro', appId: 'a' }, appCheckDebugToken: 't' });
  assert.throws(() => configuracionPublicadaDelKeeper(otro), /rewire-2/);
});

test('una salida con el token de depuración, en su campo o en cualquier archivo, no se acepta', () => {
  const salida = mkdtempSync(join(tmpdir(), 'faro-sin-token-'));
  try {
    mkdirSync(join(salida, 'web', 'js'), { recursive: true });
    writeFileSync(join(salida, 'web', 'keeper.config.json'), configuracionPublicadaDelKeeper(LOCAL));
    writeFileSync(join(salida, 'web', 'js', 'keeper.js'), 'config.appCheckDebugToken');
    assert.doesNotThrow(() => comprobarSinTokenDeDepuracion(salida, LOCAL));
    writeFileSync(join(salida, 'web', 'js', 'keeper.js'), 'const t="test-debug-token-1234"');
    assert.throws(() => comprobarSinTokenDeDepuracion(salida, LOCAL), /keeper\.js/);
    writeFileSync(join(salida, 'web', 'js', 'keeper.js'), '');
    writeFileSync(join(salida, 'web', 'keeper.config.json'), LOCAL);
    assert.throws(() => comprobarSinTokenDeDepuracion(salida), /keeper\.config\.json/);
  } finally {
    rmSync(salida, { recursive: true, force: true });
  }
});
