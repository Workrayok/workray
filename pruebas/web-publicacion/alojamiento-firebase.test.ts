// Firebase Hosting sirve la web estática con las cabeceras del servidor de Node (herramientas/web/alojamiento-firebase.ts):
// ruta por ruta, las reglas de firebase.json dan las mismas cabeceras que responde el servidor de Node sobre la misma
// web, salvo las que nombran a un servidor que Hosting no tiene (los avisos del navegador y el catálogo de las API,
// herramientas/web/web-sin-servidor.ts), que no lleva ninguna regla; cada ruta cae en una sola regla, lo que Node reserva no se publica, una dirección que no existe recibe la misma
// página y las mismas cabeceras que en Node, y la salida no lleva el token de depuración de App Check.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { get, type IncomingHttpHeaders } from 'node:http';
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
  copiarPaginaDeError,
  ESTADO_PUBLICADO,
  PAGINA_DE_ERROR_DE_HOSTING,
} from '../../herramientas/web/alojamiento-firebase.ts';
import { ESTADO_HTTP } from '../../src/comun/estados-http.ts';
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

/** Lo que solo lleva una web con servidor: las cabeceras de los avisos del navegador y el enlace al catálogo. */
const DEL_SERVIDOR = ['reporting-endpoints', 'report-to', 'nel', 'link'];
/** La directiva de la CSP que pide avisos al punto del servidor. */
const AVISOS_DE_LA_CSP = '; report-to avisos';

/** Las cabeceras de Node sin lo que nombra al servidor: lo que debe dar Hosting. */
function sinElServidor(cabeceras: Record<string, string>): Record<string, string> {
  const sin = Object.fromEntries(Object.entries(cabeceras).filter(([nombre]) => !DEL_SERVIDOR.includes(nombre)));
  const csp = sin['content-security-policy'];
  return csp === undefined ? sin : { ...sin, 'content-security-policy': csp.replace(AVISOS_DE_LA_CSP, '') };
}

/** Las cabeceras que importan de una respuesta; el tipo de contenido, solo si la ruta tiene uno propio. */
function comparables(cabeceras: Record<string, string>, conTipo: boolean): Record<string, string> {
  return Object.fromEntries(
    Object.entries(cabeceras)
      .filter(([nombre]) => !DEL_TRANSPORTE.has(nombre) && (conTipo || nombre !== 'content-type'))
      .sort(([a], [b]) => (a < b ? -1 : 1)),
  );
}

test('ruta por ruta, firebase.json da las cabeceras del servidor de Node sobre la misma web, sin las del servidor', async () => {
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
        comparables(sinElServidor(Object.fromEntries(respuesta.headers)), conTipo),
        ruta,
      );
      for (const nombre of DEL_SERVIDOR) {
        assert.equal(hosting[nombre], undefined, `${ruta}: ${nombre}`);
      }
      assert.ok(!hosting['content-security-policy']?.includes('report-to'), ruta);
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

/** Una petición GET al servidor local con las cabeceras de un navegador que carga una página. */
function cargarPagina(
  puerto: number,
  ruta: string,
): Promise<{ estado: number; texto: string; cabeceras: IncomingHttpHeaders }> {
  const navegacion = { accept: 'text/html', 'sec-fetch-mode': 'navigate', 'sec-fetch-dest': 'document' };
  return new Promise((ok, mal) => {
    get({ host: '127.0.0.1', port: puerto, path: ruta, headers: navegacion }, (respuesta) => {
      let texto = '';
      respuesta.setEncoding('utf8');
      respuesta.on('data', (trozo: string) => {
        texto += trozo;
      });
      respuesta.on('end', () => ok({ estado: respuesta.statusCode ?? 0, texto, cabeceras: respuesta.headers }));
    }).on('error', mal);
  });
}

test('a una dirección que no existe, Hosting da la página no-existe.html como 404.html, con las cabeceras de Node', async () => {
  const raiz = mkdtempSync(join(tmpdir(), 'faro-hosting-404-'));
  const web = join(raiz, 'web');
  mkdirSync(web);
  assert.throws(() => copiarPaginaDeError(web), /ENOENT/);
  writeFileSync(join(web, 'no-existe.html'), '<h1>Esta página no existe</h1>');
  copiarPaginaDeError(web);
  const pagina = readFileSync(join(web, 'no-existe.html'), 'utf8');
  assert.equal(readFileSync(join(web, PAGINA_DE_ERROR_DE_HOSTING), 'utf8'), pagina);
  // Una web cuya fuente ya trae un 404.html no se publica: la página de error tiene una sola fuente.
  assert.throws(() => copiarPaginaDeError(web), /EEXIST/);
  const publicados = [...ARCHIVOS, 'no-existe.html', PAGINA_DE_ERROR_DE_HOSTING];
  const { hosting } = JSON.parse(
    archivosDeHosting(publicados, HUELLA).get('firebase.json') ?? '',
  ) as ConfiguracionDeHosting;
  const ruta = `/${PAGINA_DE_ERROR_DE_HOSTING}`;
  assert.equal(hosting.headers.filter(({ regex }) => new RegExp(regex, 'u').test(ruta)).length, 1);
  const servidor = crearServidor({
    web,
    puerto: 0,
    anfitrion: '127.0.0.1',
    huellaMapaModulos: HUELLA,
    archivoAutoridadSecciones: join(raiz, 'autoridad.sqlite'),
    api: async () => new Response(null, { status: 404 }),
  });
  try {
    servidor.listen(0, '127.0.0.1');
    await once(servidor, 'listening');
    const direccion = servidor.address();
    assert.ok(direccion && typeof direccion !== 'string');
    const node = await cargarPagina(direccion.port, '/cursoss.html');
    assert.equal(node.estado, ESTADO_HTTP.noEncontrado);
    assert.equal(node.texto, pagina);
    const deNode = Object.fromEntries(Object.entries(node.cabeceras).map(([nombre, valor]) => [nombre, String(valor)]));
    // Hosting aplica a la respuesta las reglas de /404.html (superstatic, middleware/missing.js).
    assert.deepEqual(
      comparables(cabecerasDeHosting(hosting.headers, ruta), false),
      comparables(sinElServidor(deNode), false),
    );
    assert.equal(cabecerasDeHosting(hosting.headers, ruta)['cache-control'], 'no-store');
  } finally {
    servidor.closeAllConnections();
    await new Promise<void>((ok) => servidor.close(() => ok()));
    rmSync(raiz, { recursive: true, force: true });
  }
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
