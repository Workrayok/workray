// Firebase Hosting de la web estática: la configuración que acompaña a la salida publicable (dist/firebase.json y
// dist/.firebaserc) y lo que solo lleva la web publicada (la configuración del Keeper sin su token de depuración y el
// modo del recorrido). Las cabeceras no se escriben a mano: salen, archivo por archivo, de cabecerasDeArchivo
// (src/plataforma/cabeceras-web.ts), las mismas del servidor de Node salvo las que nombran a un servidor que Hosting no
// tiene: los avisos del navegador y el catálogo de las API (web-sin-servidor.ts). Cada archivo de la web cae en un
// único grupo de cabeceras y cada grupo es una regla; las reglas no se solapan, así que lo servido no depende del
// orden en que Hosting las aplica, y ninguna ruta necesita quitar una cabecera que otra regla haya puesto. Al generarla se comprueba ruta por ruta (comprobarHosting). Lo que el servidor de Node
// nunca sirve como archivo (el panel real, el mantenimiento y las rutas de la API) Hosting tampoco lo publica. A una
// dirección que no existe, Hosting responde con la misma página que Node, no-existe.html, publicada también como su
// 404.html (PAGINA_DE_ERROR_DE_HOSTING).

import { constants, copyFileSync, existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { politicaSeccionesInicial } from '../../src/administracion/secciones-web.js';
import {
  esRutaAdministrativa,
  esRutaApiAdministrada,
  esRutaMantenimiento,
} from '../../src/plataforma/administracion.ts';
import {
  type CabecerasDeLaWeb,
  cabecerasDeArchivo,
  cabecerasDeLaWeb,
  MODO_DEL_RECORRIDO_REAL,
  PORTADA,
  RUTA_DE_LAS_SECCIONES,
  RUTA_DEL_MODO_DEL_RECORRIDO,
} from '../../src/plataforma/cabeceras-web.ts';
import { cabecerasDeLaPaginaNoExiste, PAGINA_NO_EXISTE } from '../../src/plataforma/pagina-no-existe.ts';
import { filled } from '../../web/scripts/keeper/config.js';
import { LA_WEB_PUBLICADA_TIENE_SERVIDOR } from './web-sin-servidor.ts';

/**
 * El proyecto de Firebase, el sitio de Hosting de Workray y lo que la web publicada necesita de ellos. `rewire-2` es el
 * identificador fijo del proyecto de Firebase que aloja el sitio `workray`: Firebase no permite renombrar un proyecto.
 * Para publicar con otro, se cambian aquí `proyecto`, `sitio` y `claveDelSitio` (README, «Publishing on Firebase Hosting»).
 */
export const ALOJAMIENTO = Object.freeze({
  proyecto: 'rewire-2',
  sitio: 'workray',
  /**
   * La clave del sitio de reCAPTCHA Enterprise (Fraud Defense) con que App Check protege la nube en la web publicada.
   * Es pública por diseño: la lee cualquier navegador que cargue reCAPTCHA. No hay clave secreta que guardar.
   */
  claveDelSitio: '6LckJy4uAAAAAOfujQbWXOwFesHqddhfmjmwKJGU',
  /**
   * La autoridad de las secciones de la web publicada (un UUID v4, como las del servidor de Node): fija, porque su
   * política es la inicial y no cambia sin publicar otra versión. La copia del dispositivo guarda la política por
   * autoridad (web/scripts/secciones-publicas.js).
   */
  autoridadDeLasSecciones: 'e5e85a37-8ca0-4584-89f6-4578ba0c7723',
  /** El puerto del emulador de Hosting (npm run probar:hosting): el 5000 por omisión lo ocupa AirPlay en macOS. */
  puertoDelEmulador: 5057,
});

/** Los archivos del alojamiento, junto a web/ en la salida publicable. */
export const CONFIGURACION_DE_HOSTING = 'firebase.json';
export const PROYECTOS_DE_FIREBASE = '.firebaserc';
/** La configuración del Keeper (web/scripts/keeper/config.js), en la raíz de la web. */
export const CONFIGURACION_DEL_KEEPER = 'keeper.config.json';

type Cabeceras = Readonly<Record<string, string>>;
/** Una regla de cabeceras de firebase.json: una expresión RE2 sobre la ruta y sus cabeceras. */
export interface ReglaDeCabeceras {
  readonly regex: string;
  readonly headers: readonly { readonly key: string; readonly value: string }[];
}
/** Lo que se escribe en firebase.json. */
export interface ConfiguracionDeHosting {
  readonly hosting: {
    readonly site: string;
    readonly public: string;
    readonly ignore: readonly string[];
    readonly redirects: readonly { readonly source: string; readonly destination: string; readonly type: number }[];
    readonly headers: readonly ReglaDeCabeceras[];
  };
  readonly emulators: {
    readonly hosting: { readonly host: string; readonly port: number };
    readonly ui: { readonly enabled: boolean };
  };
}

/**
 * La raíz del sitio, que Hosting redirige a la portada como Node. Es la única respuesta sin las cabeceras de la web:
 * Hosting no aplica las reglas de cabeceras a una redirección (comprobado en su emulador), y la redirección no tiene
 * cuerpo que proteger; la portada a la que lleva sí las lleva todas.
 */
const RAIZ_DEL_SITIO = '/';
/** El código de la redirección de la raíz, el mismo del servidor de Node (encontradoEnOtraDireccion). */
const REDIRECCION_TEMPORAL = 302;

/** Un texto como literal de una expresión que entienden RE2 (Hosting) y RegExp con «u» (su emulador). */
function literal(texto: string): string {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** La clave de un juego de cabeceras, igual sea cual sea el orden de sus nombres. */
function claveDe(cabeceras: Cabeceras): string {
  return JSON.stringify(Object.entries(cabeceras).sort(([a], [b]) => (a < b ? -1 : 1)));
}

/**
 * La página que Hosting da, con 404, a una dirección sin archivo. Su nombre es fijo y no se configura. Hosting le aplica
 * las reglas de cabeceras de ese nombre, no las de la dirección pedida (superstatic, middleware/missing.js), así que
 * su regla lleva las cabeceras con que Node responde la página no-existe.html.
 */
export const PAGINA_DE_ERROR_DE_HOSTING = '404.html';

/**
 * Las cabeceras de la web que sirve Hosting: las del servidor de Node para esos mapas de módulos, salvo lo que nombra a
 * un servidor que Hosting no tiene (web-sin-servidor.ts): los avisos del navegador y el catálogo de las API.
 *
 * @param huella - Las huellas CSP de los mapas de módulos de sus páginas.
 */
export function cabecerasDeHostingParaLaWeb(huella: string): CabecerasDeLaWeb {
  return cabecerasDeLaWeb(huella, { conServidor: LA_WEB_PUBLICADA_TIENE_SERVIDOR });
}

/** Las cabeceras de un archivo: las del servidor de Node para esa ruta, o las de su 404 para la página de error. */
function esperadas(cabeceras: CabecerasDeLaWeb, ruta: string): Cabeceras {
  return ruta === `/${PAGINA_DE_ERROR_DE_HOSTING}`
    ? cabecerasDeLaPaginaNoExiste(cabeceras)
    : cabecerasDeArchivo(cabeceras, ruta);
}

/**
 * Escribe en la web publicable la página de error de Hosting: la no-existe.html ya construida y comprobada, copiada
 * byte a byte, de modo que su única fuente sigue siendo web/no-existe.html. Va antes de exportar la salida, que así la
 * cuenta en su descriptor y en las reglas de cabeceras.
 *
 * @param web - La carpeta de la web construida.
 * @throws {Error} Si falta no-existe.html o la web ya tiene un 404.html.
 */
export function copiarPaginaDeError(web: string): void {
  copyFileSync(join(web, PAGINA_NO_EXISTE.slice(1)), join(web, PAGINA_DE_ERROR_DE_HOSTING), constants.COPYFILE_EXCL);
}

/** Una carpeta de la web: sus archivos directos, sus subcarpetas y todos los archivos que contiene. */
interface Carpeta {
  readonly ruta: string;
  readonly archivos: string[];
  readonly carpetas: Map<string, Carpeta>;
  readonly todos: string[];
}

/** El árbol de carpetas de unas rutas relativas a web/. */
function arbolDe(archivos: readonly string[]): Carpeta {
  const raiz: Carpeta = { ruta: '', archivos: [], carpetas: new Map(), todos: [] };
  for (const archivo of archivos) {
    let carpeta = raiz;
    carpeta.todos.push(archivo);
    for (const parte of archivo.split('/').slice(0, -1)) {
      const sub = carpeta.carpetas.get(parte) ?? {
        ruta: carpeta.ruta === '' ? parte : `${carpeta.ruta}/${parte}`,
        archivos: [],
        carpetas: new Map(),
        todos: [],
      };
      carpeta.carpetas.set(parte, sub);
      carpeta = sub;
      carpeta.todos.push(archivo);
    }
    carpeta.archivos.push(archivo);
  }
  return raiz;
}

/**
 * Los patrones de un grupo: una carpeta entera (`carpeta/.*`) cuando todos sus archivos son del grupo, o sus archivos
 * uno a uno. Así la regla es corta sin alcanzar nunca un archivo de otro grupo.
 */
function patronesDelGrupo(carpeta: Carpeta, delGrupo: (archivo: string) => boolean): string[] {
  if (carpeta.ruta !== '' && carpeta.todos.every(delGrupo)) {
    return [`${literal(carpeta.ruta)}/.*`];
  }
  const sueltos = carpeta.archivos.filter(delGrupo).map(literal);
  const dentro = [...carpeta.carpetas.values()]
    .filter((sub) => sub.todos.some(delGrupo))
    .flatMap((sub) => patronesDelGrupo(sub, delGrupo));
  return [...sueltos, ...dentro];
}

/**
 * Las reglas de cabeceras de una web: un grupo por juego de cabeceras, en el orden en que aparece su primer archivo.
 *
 * @param archivos - Las rutas de la web publicada, relativas a web/ y con «/».
 * @param cabeceras - Las cabeceras de esa web (cabecerasDeLaWeb con las huellas de sus mapas de módulos).
 */
export function reglasDeCabeceras(archivos: readonly string[], cabeceras: CabecerasDeLaWeb): ReglaDeCabeceras[] {
  const ordenados = [...archivos].sort();
  const juegos = new Map<string, Cabeceras>();
  const grupoDe = new Map<string, string>();
  for (const archivo of ordenados) {
    const juego = esperadas(cabeceras, `/${archivo}`);
    const clave = claveDe(juego);
    juegos.set(clave, juego);
    grupoDe.set(archivo, clave);
  }
  const arbol = arbolDe(ordenados);
  return [...juegos].map(([clave, juego]) => ({
    regex: `^/(?:${patronesDelGrupo(arbol, (archivo) => grupoDe.get(archivo) === clave).join('|')})$`,
    headers: Object.entries(juego).map(([key, value]) => ({ key, value })),
  }));
}

/**
 * Las cabeceras que Hosting pone en una ruta con estas reglas: las de todas las que coinciden, en su orden, como hace
 * su emulador (superstatic, middleware/headers.js).
 */
export function cabecerasDeHosting(reglas: readonly ReglaDeCabeceras[], ruta: string): Record<string, string> {
  const puestas: Record<string, string> = {};
  for (const regla of reglas.filter(({ regex }) => new RegExp(regex, 'u').test(ruta))) {
    for (const { key, value } of regla.headers) {
      puestas[key] = value;
    }
  }
  return puestas;
}

/**
 * Comprueba que cada archivo de la web cae en una sola regla y recibe las cabeceras del servidor de Node, sin las que
 * nombran al servidor (cabecerasDeHostingParaLaWeb).
 *
 * @throws {Error} Con la primera ruta que no coincide.
 */
export function comprobarHosting(reglas: readonly ReglaDeCabeceras[], archivos: readonly string[], huella: string) {
  const cabeceras = cabecerasDeHostingParaLaWeb(huella);
  for (const ruta of archivos.map((archivo) => `/${archivo}`)) {
    const coinciden = reglas.filter(({ regex }) => new RegExp(regex, 'u').test(ruta)).length;
    if (coinciden !== 1 || claveDe(cabecerasDeHosting(reglas, ruta)) !== claveDe(esperadas(cabeceras, ruta))) {
      throw new Error(`Firebase Hosting no serviría ${ruta} con las cabeceras del servidor de Node`);
    }
  }
}

/** Una ruta que el servidor de Node reserva y nunca sirve como archivo de la web. */
function reservada(archivo: string): boolean {
  const ruta = `/${archivo}`;
  return esRutaAdministrativa(ruta) || esRutaMantenimiento(ruta) || esRutaApiAdministrada(ruta);
}

/**
 * Lo que Hosting no publica (su «ignore», relativo a web/): cada carpeta reservada entera, o el archivo reservado.
 * Sustituye a la lista por omisión de Hosting, que dejaría fuera las carpetas que empiezan por punto.
 */
function noPublicados(archivos: readonly string[]): string[] {
  const patrones = archivos.filter(reservada).map((archivo) => {
    const barra = archivo.indexOf('/');
    return barra === -1 ? archivo : `${archivo.slice(0, barra)}/**`;
  });
  return [...new Set(patrones)].sort();
}

/**
 * La configuración de Hosting de una web publicada, comprobada ruta por ruta. Publica la carpeta web/, que ya es
 * exactamente lo publicable (sin lo que excluye su .assetsignore), salvo lo que el servidor de Node reserva.
 *
 * @param archivos - Las rutas de la web publicada, relativas a web/.
 * @param huella - Las huellas CSP de los mapas de módulos de sus páginas.
 * @returns El contenido de firebase.json y de .firebaserc.
 */
export function archivosDeHosting(archivos: readonly string[], huella: string): ReadonlyMap<string, string> {
  const ignore = noPublicados(archivos);
  const servidos = archivos.filter((archivo) => !reservada(archivo));
  const reglas = reglasDeCabeceras(servidos, cabecerasDeHostingParaLaWeb(huella));
  comprobarHosting(reglas, servidos, huella);
  const configuracion: ConfiguracionDeHosting = {
    hosting: {
      site: ALOJAMIENTO.sitio,
      public: 'web',
      ignore,
      redirects: [{ source: RAIZ_DEL_SITIO, destination: PORTADA, type: REDIRECCION_TEMPORAL }],
      headers: reglas,
    },
    emulators: { hosting: { host: '127.0.0.1', port: ALOJAMIENTO.puertoDelEmulador }, ui: { enabled: false } },
  };
  const proyectos = { projects: { default: ALOJAMIENTO.proyecto } };
  return new Map([
    [PROYECTOS_DE_FIREBASE, `${JSON.stringify(proyectos, null, 2)}\n`],
    [CONFIGURACION_DE_HOSTING, `${JSON.stringify(configuracion, null, 2)}\n`],
  ]);
}

/**
 * La configuración del Keeper que se publica: el proyecto de Firebase de la configuración local, con la clave del
 * sitio de App Check y sin el token de depuración, que solo sirve en el entorno local y no puede salir de él (la
 * documentación de App Check: «Do not … ship it in production builds of your app»).
 *
 * @param texto - El keeper.config.json local.
 * @returns El keeper.config.json de la web publicada.
 * @throws {Error} Si no es el proyecto de Workray o le falta una clave de Firebase.
 */
export function configuracionPublicadaDelKeeper(texto: string): string {
  const local = JSON.parse(texto) as { firebase?: Record<string, unknown> };
  const firebase = local.firebase ?? {};
  if (!filled(firebase.apiKey) || !filled(firebase.appId) || firebase.projectId !== ALOJAMIENTO.proyecto) {
    throw new Error(`${CONFIGURACION_DEL_KEEPER} no es la del proyecto ${ALOJAMIENTO.proyecto} de Firebase`);
  }
  return `${JSON.stringify({ firebase, appCheckSiteKey: ALOJAMIENTO.claveDelSitio }, null, 2)}\n`;
}

/** El nombre del campo del token de depuración en la configuración local del Keeper (web/scripts/keeper/config.js). */
const CAMPO_DEL_TOKEN = 'appCheckDebugToken';

/**
 * Comprueba que la salida no lleva el token de depuración de App Check: su configuración del Keeper (web/) no tiene el
 * campo, y ningún archivo contiene su valor, el de la configuración local si la hay. El nombre del campo sí aparece en
 * el código del Keeper, que lo lee. Lo llama la construcción antes de promover la salida, y la prueba del alojamiento
 * sobre la salida que ensaya.
 *
 * @param salida - La carpeta de la salida (dist/ o su etapa).
 * @param local - El keeper.config.json local, si existe.
 * @throws {Error} Con el primer archivo que lo lleva.
 */
export function comprobarSinTokenDeDepuracion(salida: string, local?: string): void {
  const publicada = join(salida, 'web', CONFIGURACION_DEL_KEEPER);
  if (existsSync(publicada) && CAMPO_DEL_TOKEN in (JSON.parse(readFileSync(publicada, 'utf8')) as object)) {
    throw new Error(`La salida publicable lleva el token de depuración de App Check en ${CONFIGURACION_DEL_KEEPER}`);
  }
  const token = local === undefined ? undefined : (JSON.parse(local) as Record<string, unknown>)[CAMPO_DEL_TOKEN];
  if (typeof token !== 'string' || token.trim() === '') {
    return;
  }
  for (const entrada of readdirSync(salida, { recursive: true, withFileTypes: true })) {
    if (entrada.isFile() && readFileSync(join(entrada.parentPath, entrada.name)).includes(token.trim())) {
      throw new Error(`La salida publicable lleva el token de depuración de App Check: ${entrada.name}`);
    }
  }
}

/**
 * Lo que en local responde el servidor de Node y en la web estática es un archivo, con el mismo contenido: el modo del
 * recorrido (siempre el real) y la disponibilidad de las secciones (la política inicial, como la de un servidor sin
 * panel, con la autoridad del sitio publicado). Ruta relativa a web/ y contenido.
 */
export const ESTADO_PUBLICADO: readonly (readonly [string, string])[] = [
  [RUTA_DEL_MODO_DEL_RECORRIDO.slice(1), JSON.stringify(MODO_DEL_RECORRIDO_REAL)],
  [
    RUTA_DE_LAS_SECCIONES.slice(1),
    JSON.stringify({
      version: 3,
      autoridad: ALOJAMIENTO.autoridadDeLasSecciones,
      revision: 0,
      secciones: politicaSeccionesInicial(),
    }),
  ],
];
