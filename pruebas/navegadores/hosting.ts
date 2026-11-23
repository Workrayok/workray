/**
 * La web estática en el emulador de Firebase Hosting, sin el servidor de Node (npm run probar:hosting): la prueba de
 * lo que se publica. Sirve la salida publicable (dist/, con su firebase.json) y comprueba:
 * - las cabeceras reales de cada archivo publicado, las de firebase.json, y que lo que el servidor de Node reserva no
 *   se sube: lo dice la lista de archivos con que despliega firebase-tools (listFiles), porque el emulador no aplica el
 *   «ignore» de firebase.json y sirve la carpeta entera;
 * - que la salida no lleva el token de depuración de App Check y que la configuración publicada lleva la clave del sitio;
 * - en Chromium, la portada, el panel de muestra y el recorrido hasta la primera respuesta del motor y el informe, sin
 *   ninguna violación de CSP ni de Trusted Types, y la recarga desde la copia sin conexión con el emulador apagado.
 * Nada sale del Mac: el navegador corta toda petición a otro origen, y el emulador arranca con un proyecto de
 * demostración (demo-*, que Firebase trata como sin conexión) y una carpeta de configuración vacía, sin sesión ni
 * estadísticas de uso.
 */
import assert from 'node:assert/strict';
import { type ChildProcess, spawn } from 'node:child_process';
import { createWriteStream, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { type BrowserContext, chromium, type Page } from 'playwright-core';
import {
  ALOJAMIENTO,
  CONFIGURACION_DEL_KEEPER,
  type ConfiguracionDeHosting,
  cabecerasDeHosting,
  comprobarSinTokenDeDepuracion,
  PAGINA_DE_ERROR_DE_HOSTING,
} from '../../herramientas/web/alojamiento-firebase.ts';
import { ESTADO_HTTP } from '../../src/comun/estados-http.ts';
import { IDENTIDAD_WEB } from '../../src/comun/identidad-web.ts';
import {
  esRutaAdministrativa,
  esRutaApiAdministrada,
  esRutaMantenimiento,
} from '../../src/plataforma/administracion.ts';
import { MODO_DEL_RECORRIDO_REAL } from '../../src/plataforma/cabeceras-web.ts';
import { cargarArtefacto, RAIZ } from './artefacto.ts';
import type { Fixture, PeticionObservada } from './fixture.ts';
import { comprobarObservacion, estabilizar, observar, prepararContexto } from './observacion.ts';
import { probarRecorrido } from './recorrido.ts';

const ORIGEN = `http://127.0.0.1:${ALOJAMIENTO.puertoDelEmulador}`;
/** El proyecto con que arranca el emulador: con el prefijo demo-, Firebase no usa ningún recurso real. */
const PROYECTO_DE_DEMOSTRACION = 'demo-workray';
const PLAZO_ARRANQUE_MS = 90_000;
const PAUSA_MS = 500;
const PETICIONES_A_LA_VEZ = 8;
const PLAZO_ACCION_MS = 30_000;
/** La identidad anotada en una petición cuyas cabeceras Playwright no deja leer (registrarPeticiones). */
const NAVEGADOR_SIN_CABECERAS = 'sin cabeceras legibles';
/** Lo que pone el transporte o depende del archivo, no de firebase.json. */
const DEL_TRANSPORTE =
  /^(date|connection|keep-alive|content-length|transfer-encoding|last-modified|etag|accept-ranges|location|vary|x-powered-by)$/;
/** Un aviso de la consola que delata un bloqueo de CSP o de Trusted Types. */
const AVISO_DE_SEGURIDAD = /Content Security Policy|Trusted ?Type|Refused to (load|execute|connect|frame)/i;

/** Arranca el emulador de Hosting sobre la salida, aislado de la sesión de Firebase de este equipo. */
function arrancarEmulador(salida: string, temporal: string): ChildProcess {
  const casa = join(temporal, 'casa');
  mkdirSync(join(casa, 'config'), { recursive: true });
  const registro = createWriteStream(join(temporal, 'emulador.log'));
  const emulador = spawn(
    process.execPath,
    [
      join(RAIZ, 'node_modules/firebase-tools/lib/bin/firebase.js'),
      'emulators:start',
      '--only',
      'hosting',
      '--project',
      PROYECTO_DE_DEMOSTRACION,
    ],
    {
      cwd: salida,
      detached: true,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: {
        PATH: process.env.PATH,
        TMPDIR: process.env.TMPDIR,
        HOME: casa,
        XDG_CONFIG_HOME: join(casa, 'config'),
        NO_UPDATE_NOTIFIER: '1',
      },
    },
  );
  emulador.stdout?.pipe(registro);
  emulador.stderr?.pipe(registro);
  return emulador;
}

/** Apaga el emulador y sus hijos (su grupo de procesos) y espera a que deje de responder. */
async function apagarEmulador(emulador: ChildProcess): Promise<void> {
  if (emulador.exitCode === null && emulador.pid !== undefined) {
    process.kill(-emulador.pid, 'SIGINT');
    await new Promise<void>((listo) => emulador.once('exit', () => listo()));
  }
}

async function esperarAlEmulador(emulador: ChildProcess): Promise<void> {
  const limite = Date.now() + PLAZO_ARRANQUE_MS;
  while (Date.now() < limite) {
    assert.equal(emulador.exitCode, null, 'El emulador de Hosting terminó al arrancar (ver emulador.log)');
    const listo = await fetch(`${ORIGEN}/inicio.html`, { method: 'HEAD' }).then(
      (respuesta) => respuesta.ok,
      () => false,
    );
    if (listo) {
      return;
    }
    await new Promise((pausa) => setTimeout(pausa, PAUSA_MS));
  }
  throw new Error('El emulador de Hosting no respondió a tiempo');
}

/**
 * Cada archivo publicado responde con las cabeceras de firebase.json: 200, salvo la página de error de Hosting
 * (PAGINA_DE_ERROR_DE_HOSTING), que Hosting sirve con 404 también cuando se pide por su nombre. Una dirección que no
 * existe da esa misma página, con 404 y sus cabeceras. La raíz redirige a la portada.
 */
async function comprobarCabeceras(rutas: readonly string[], reglas: ConfiguracionDeHosting, web: string) {
  const pendientes = [...rutas];
  const distintas: string[] = [];
  const trabajar = async () => {
    for (let ruta = pendientes.pop(); ruta !== undefined; ruta = pendientes.pop()) {
      const respuesta = await fetch(`${ORIGEN}${ruta}`, { method: 'HEAD', redirect: 'manual' });
      const esperadas = cabecerasDeHosting(reglas.hosting.headers, ruta);
      const servidas = Object.fromEntries([...respuesta.headers].filter(([nombre]) => !DEL_TRANSPORTE.test(nombre)));
      const faltan = Object.entries(esperadas).filter(([nombre, valor]) => servidas[nombre] !== valor);
      const estado = ruta === `/${PAGINA_DE_ERROR_DE_HOSTING}` ? ESTADO_HTTP.noEncontrado : ESTADO_HTTP.correcto;
      if (respuesta.status !== estado || faltan.length > 0) {
        distintas.push(`${ruta} (${respuesta.status}): ${faltan.map(([nombre]) => nombre).join(', ')}`);
      }
    }
  };
  await Promise.all(Array.from({ length: PETICIONES_A_LA_VEZ }, trabajar));
  assert.deepEqual(distintas, [], 'Hosting sirve estas rutas sin las cabeceras de firebase.json');
  const inexistente = await fetch(`${ORIGEN}/no-hay-tal-pagina`, { redirect: 'manual' });
  assert.equal(inexistente.status, ESTADO_HTTP.noEncontrado, 'Una dirección que no existe da 404');
  const deError = cabecerasDeHosting(reglas.hosting.headers, `/${PAGINA_DE_ERROR_DE_HOSTING}`);
  const sinSusCabeceras = Object.entries(deError).filter(
    ([nombre, valor]) => inexistente.headers.get(nombre) !== valor,
  );
  assert.deepEqual(sinSusCabeceras, [], 'La 404 lleva las cabeceras de la página de error');
  assert.equal(
    await inexistente.text(),
    readFileSync(join(web, PAGINA_DE_ERROR_DE_HOSTING), 'utf8'),
    'La 404 es la página propia de la web (no-existe.html), no la genérica de Hosting',
  );
  const raiz = await fetch(`${ORIGEN}/`, { method: 'HEAD', redirect: 'manual' });
  assert.equal(raiz.status, ESTADO_HTTP.encontradoEnOtraDireccion);
  assert.equal(new URL(raiz.headers.get('location') ?? '', ORIGEN).pathname, '/inicio.html');
}

/** La lista de archivos con que `firebase deploy` sube la carpeta pública (firebase-tools, lib/listFiles.js). */
const { listFiles } = createRequire(import.meta.url)('firebase-tools/lib/listFiles.js') as {
  listFiles: (carpeta: string, ignore: readonly string[]) => string[];
};

/** Lo que no se sube: solo lo que el servidor de Node reserva y nunca sirve como archivo. */
function noSubidas(deLaWeb: readonly string[], configuracion: ConfiguracionDeHosting): string[] {
  const subidas = new Set(listFiles(join(directorio, 'web'), configuracion.hosting.ignore).map((ruta) => `/${ruta}`));
  assert.ok(
    [...subidas].every((ruta) => deLaWeb.includes(ruta)),
    'El despliegue subiría archivos fuera de la salida',
  );
  const fuera = deLaWeb.filter((ruta) => !subidas.has(ruta));
  const reservada = (ruta: string) =>
    esRutaAdministrativa(ruta) || esRutaMantenimiento(ruta) || esRutaApiAdministrada(ruta);
  assert.deepEqual(fuera, deLaWeb.filter(reservada), 'El despliegue no sube exactamente lo que el servidor reserva');
  return fuera;
}

/** La configuración del Keeper y el modo del recorrido, tal como los sirve Hosting. */
async function comprobarConfiguracion(): Promise<void> {
  const keeper = (await (await fetch(`${ORIGEN}/${CONFIGURACION_DEL_KEEPER}`)).json()) as Record<string, unknown>;
  assert.deepEqual(Object.keys(keeper).sort(), ['appCheckSiteKey', 'firebase']);
  assert.equal(keeper.appCheckSiteKey, ALOJAMIENTO.claveDelSitio);
  assert.deepEqual(await (await fetch(`${ORIGEN}/modo-recorrido.json`)).json(), MODO_DEL_RECORRIDO_REAL);
}

/** Abre una página por su dirección: 200, en la dirección final esperada, y espera a que se asiente. */
async function abrir(pagina: Page, ruta: string, final: string): Promise<void> {
  const respuesta = await pagina.goto(`${ORIGEN}${ruta}`, { waitUntil: 'load' });
  assert.equal(respuesta?.status(), ESTADO_HTTP.correcto, ruta);
  assert.equal(new URL(pagina.url()).pathname, final, ruta);
  await estabilizar(pagina);
}

/**
 * Anota cada petición al emulador con las cabeceras que de verdad salen (allHeaders): headers() no trae todas, como
 * las de las peticiones del service worker. Devuelve las lecturas, que se esperan antes de comprobar la observación.
 * La única cuya identidad Playwright no ve es la del guion del service worker, que pide el propio navegador para
 * buscar una versión nueva (sin user-agent en lo que muestra): queda con NAVEGADOR_SIN_CABECERAS y se comprueba
 * aparte.
 */
function registrarPeticiones(contexto: BrowserContext, peticiones: PeticionObservada[]): Promise<void>[] {
  const lecturas: Promise<void>[] = [];
  contexto.on('request', (peticion) => {
    const url = new URL(peticion.url());
    if (url.origin !== ORIGEN) {
      return;
    }
    const vista: PeticionObservada = { ruta: url.pathname, metodo: peticion.method(), ua: undefined };
    peticiones.push(vista);
    lecturas.push(
      peticion.allHeaders().then(
        (cabeceras) => {
          vista.ua = cabeceras['user-agent'] ?? NAVEGADOR_SIN_CABECERAS;
        },
        () => {
          vista.ua = NAVEGADOR_SIN_CABECERAS;
        },
      ),
    );
  });
  return lecturas;
}

async function recorrerEnChromium(emulador: ChildProcess, temporal: string): Promise<unknown> {
  const navegador = await chromium.launch({ headless: true });
  const peticiones: PeticionObservada[] = [];
  const fixture = {
    origen: ORIGEN,
    errores: [] as string[],
    peticiones,
    apagar: () => apagarEmulador(emulador),
    cerrar: () => apagarEmulador(emulador),
  } as unknown as Fixture;
  try {
    const contexto = await navegador.newContext({
      userAgent: IDENTIDAD_WEB['User-Agent'],
      locale: 'es',
      serviceWorkers: 'allow',
      reducedMotion: 'reduce',
      extraHTTPHeaders: { ...IDENTIDAD_WEB },
    });
    contexto.setDefaultTimeout(PLAZO_ACCION_MS);
    const lecturas = registrarPeticiones(contexto, peticiones);
    const observacion = observar(contexto, fixture, { motor: 'chromium', contexto: 'recorrido' });
    await prepararContexto(contexto, fixture, observacion);
    const pagina = await contexto.newPage();
    await abrir(pagina, '/', '/inicio.html');
    await abrir(pagina, '/panel-muestra.html', '/panel-muestra.html');
    const recorrido = await probarRecorrido({ pagina, fixture, idioma: 'es', salida: temporal });
    await Promise.all(lecturas);
    const ilegibles = peticiones.filter(({ ua }) => ua === NAVEGADOR_SIN_CABECERAS);
    assert.ok(
      ilegibles.every(({ ruta }) => ruta === '/service-worker.js'),
      'Peticiones sin cabeceras legibles',
    );
    const legibles = peticiones.filter((peticion) => !ilegibles.includes(peticion));
    const otras = legibles
      .filter(({ ua }) => ua !== IDENTIDAD_WEB['User-Agent'])
      .map(({ ruta, ua }) => `${ruta} ${ua}`);
    assert.deepEqual(otras, [], 'Peticiones con otra identidad de navegador');
    comprobarObservacion(observacion, { ...fixture, peticiones: legibles });
    const avisos = (observacion.consola as { texto: string }[]).filter(({ texto }) => AVISO_DE_SEGURIDAD.test(texto));
    assert.deepEqual(avisos, [], 'La consola avisa de un bloqueo de CSP o de Trusted Types');
    return recorrido;
  } finally {
    await navegador.close();
  }
}

const { values } = parseArgs({ options: { artefacto: { type: 'string', default: join(RAIZ, 'dist') } } });
const directorio = resolve(values.artefacto ?? join(RAIZ, 'dist'));
const artefacto = await cargarArtefacto(directorio);
const local = join(RAIZ, 'web', CONFIGURACION_DEL_KEEPER);
comprobarSinTokenDeDepuracion(directorio, existsSync(local) ? readFileSync(local, 'utf8') : undefined);
const configuracion = JSON.parse(artefacto.leer('firebase.json').toString('utf8')) as ConfiguracionDeHosting;
const deLaWeb = [...artefacto.fichas.keys()]
  .filter((ruta) => ruta.startsWith('web/'))
  .map((ruta) => ruta.slice('web'.length));
const ocultas = noSubidas(deLaWeb, configuracion);
const temporal = mkdtempSync(join(realpathSync(tmpdir()), 'workray-hosting-'));
const emulador = arrancarEmulador(directorio, temporal);
try {
  await esperarAlEmulador(emulador);
  const publicadas = deLaWeb.filter((ruta) => !ocultas.includes(ruta));
  await comprobarCabeceras(publicadas, configuracion, join(directorio, 'web'));
  await comprobarConfiguracion();
  const recorrido = await recorrerEnChromium(emulador, temporal);
  console.log(
    JSON.stringify({
      correcto: true,
      rutasComprobadas: publicadas.length,
      ocultas: ocultas.length,
      recorrido,
      registro: temporal,
    }),
  );
} catch (error) {
  console.error(`probar:hosting falló (registro en ${temporal}):`, error);
  process.exitCode = 1;
} finally {
  await apagarEmulador(emulador);
}
