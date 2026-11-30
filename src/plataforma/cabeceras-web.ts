// Cabeceras de seguridad de la web, las mismas en el servidor de Node, en el Worker y en Firebase Hosting, y las
// direcciones propias que nombran: la portada a la que redirige la raíz del sitio, el catálogo de las API y las reglas
// de preprocesado de la navegación. Viven con las cabeceras que las citan; los módulos que las sirven las importan de
// aquí. La CSP de cada página está en politica-de-contenidos.ts, y las cabeceras de los avisos del navegador, en
// cabeceras-de-avisos.ts. Este archivo no depende de la API. La activación de credenciales excluye caché, precarga e
// informes del navegador para proteger sus secretos. Lo que lleva la huella de su contenido en el nombre se guarda un
// año sin volver a preguntar (conHuellaEnElNombre).

import { SEGUNDOS_POR_DIA } from '../comun/tiempo.ts';
import { CABECERAS_DE_AVISOS } from './cabeceras-de-avisos.ts';
import { HUELLA_DEL_MAPA_DE_MODULOS } from './mapa-de-modulos.ts';
import { archivoDelPaquetePublicado, CACHE_DEL_PAQUETE } from './paquete-publicado.ts';
import { montaLaIa, POLITICA_DE_CONTENIDOS, politicaDeContenidos } from './politica-de-contenidos.ts';

/** Días de un año. */
const DIAS_DE_UN_ANO = 365;
/** Segundos que el navegador recuerda que la web solo se sirve por https: un año. */
const VIGENCIA_DEL_HSTS_S = DIAS_DE_UN_ANO * SEGUNDOS_POR_DIA;

/**
 * Lo que ninguna página puede pedir al navegador: cámara, micrófono, ubicación, pantalla, sensores, dispositivos
 * conectados ni pagos. Faro no usa nada de eso; si un guion lo intentara, el navegador lo niega sin preguntar a la
 * persona. El dictado del teclado y la lectura en voz alta del sistema no pasan por aquí. Cada navegador aplica los
 * nombres que conoce: Chromium, todos los de la lista; WebKit y Firefox, solo una parte (hid, serial, usb, bluetooth,
 * idle-detection, local-fonts, screen-wake-lock o xr-spatial-tracking pueden no conocerlos) y pueden dejar un aviso en
 * la consola por cada uno que ignoran. Ninguno impide cargar la página. browsing-topics no está: en Brave era un error
 * en la consola de cada página. language-model no está: es el permiso de la Prompt API de Chrome (LanguageModel), con
 * la que el Keeper usa Gemini Nano en el dispositivo; sin nombrarlo, el navegador lo concede al propio sitio y a nadie
 * más.
 */
const PERMISOS_DENEGADOS = [
  'accelerometer',
  'bluetooth',
  'camera',
  'display-capture',
  'geolocation',
  'gyroscope',
  'hid',
  'idle-detection',
  'local-fonts',
  'magnetometer',
  'microphone',
  'midi',
  'payment',
  'screen-wake-lock',
  'serial',
  'usb',
  'xr-spatial-tracking',
] as const;

/** La página a la que redirige la raíz del sitio. */
export const PORTADA = '/inicio.html';

/**
 * El recorrido activo (web/scripts/menu-recorrido.js): el servidor de Node lo responde en esta ruta, y la web estática
 * lo lleva como archivo con el mismo contenido (herramientas/web/alojamiento-firebase.ts), porque allí siempre es el
 * real. No se guarda en ninguna caché: el modo lo puede cambiar el panel sin publicar otra versión.
 */
export const RUTA_DEL_MODO_DEL_RECORRIDO = '/modo-recorrido.json';
/** El estado del recorrido real, el único de la web estática. */
export const MODO_DEL_RECORRIDO_REAL = Object.freeze({ version: 1, revision: 0, modo: 'real' });
/**
 * La disponibilidad de las secciones de la web (web/scripts/secciones.js, src/service-worker/secciones.js): el servidor
 * de Node la lee de su autoridad (node/secciones-v3.ts) y la web estática la lleva como archivo, con la política inicial
 * (herramientas/web/alojamiento-firebase.ts). Tampoco se guarda en ninguna caché.
 */
export const RUTA_DE_LAS_SECCIONES = '/secciones-v3.json';
/** Lo que no se guarda: el modo del recorrido, las secciones y las respuestas que no son archivos de la web. */
export const SIN_CACHE = 'no-store';

/** Un archivo de la web se puede guardar, pero antes de usarlo hay que preguntar al servidor si sigue valiendo. */
export const CACHE_DE_LA_WEB = 'no-cache';

/**
 * El catálogo de las API del sitio (RFC 9727), que sirve plataforma/catalogo-de-apis.ts. Las páginas lo enlazan con
 * rel="api-catalog" (RFC 8288) para que un programa encuentre la API sin conocerla de antemano.
 */
export const RUTA_CATALOGO_DE_APIS = '/.well-known/api-catalog';
/** El enlace al catálogo: en cada página y en el propio catálogo, que lo exige en GET y en HEAD (RFC 9727, 2). */
export const ENLACE_AL_CATALOGO = `<${RUTA_CATALOGO_DE_APIS}>; rel="api-catalog"`;

/**
 * Las reglas de preprocesado de la navegación (Speculation Rules, HTML, 7.6): un archivo de la web que nombra la
 * cabecera Speculation-Rules. Por cabecera y no con un guion en línea, la CSP no cambia: su carga no pasa por ella
 * (HTML, 7.6.5.2). El navegador solo las aplica si llegan con su tipo propio, que la extensión .json no dice.
 */
export const RUTA_REGLAS_DE_ESPECULACION = '/reglas-de-especulacion.json';
/** El tipo que exige el navegador para leer las reglas (HTML, 7.6.3). */
export const TIPO_REGLAS_DE_ESPECULACION = 'application/speculationrules+json';

/**
 * Cross-Origin-Embedder-Policy: la página solo carga de otro origen lo que ese origen declara que se puede incrustar
 * (CORP o CORS). Con COOP same-origin, la página queda aislada de otros orígenes (`crossOriginIsolated`): el navegador
 * la protege de los ataques de canal lateral tipo Spectre y le daría SharedArrayBuffer, que hoy no usa ninguna pieza
 * de la web. require-corp mantiene el aislamiento de los recursos propios también en Safari.
 */
const AISLAMIENTO_DE_ORIGEN = 'require-corp';

/** Las cabeceras de aislamiento y de permisos, comunes a toda respuesta de la web. */
export function cabecerasAislamiento(): Readonly<Record<string, string>> {
  return {
    'x-content-type-options': 'nosniff',
    'x-frame-options': 'DENY',
    'referrer-policy': 'no-referrer',
    'permissions-policy': PERMISOS_DENEGADOS.map((permiso) => `${permiso}=()`).join(', '),
    'cross-origin-opener-policy': 'same-origin',
    'cross-origin-resource-policy': 'same-origin',
    'cross-origin-embedder-policy': AISLAMIENTO_DE_ORIGEN,
    'origin-agent-cluster': '?1',
  };
}

/**
 * Cabeceras de seguridad de toda respuesta para una CSP dada (el constructor puede pasar la del mapa de módulos que
 * está preparando): el aislamiento, la CSP y, si la web tiene quien los reciba, los avisos del navegador. Van en toda
 * respuesta porque la CSP, que cita el punto de avisos, también rige los Workers que arranca la web.
 *
 * @param politica - La política de contenidos.
 * @param conAvisos - Si la web tiene el punto de avisos (cabeceras-de-avisos.ts).
 * @returns Las cabeceras.
 */
export function cabecerasWeb(politica: string, conAvisos = true): Readonly<Record<string, string>> {
  return { ...cabecerasAislamiento(), 'content-security-policy': politica, ...(conAvisos ? CABECERAS_DE_AVISOS : {}) };
}

/** Las de toda respuesta de la web publicada que no es una página con la IA, con los avisos. */
export const CABECERAS_WEB = cabecerasWeb(POLITICA_DE_CONTENIDOS);

/**
 * Integrity-Policy: el navegador avisa de todo guion de la página que llegue sin su huella (SRI). Va solo en las
 * páginas: los Workers del motor importan el motor compilado, que no tiene mapa de módulos.
 */
export const POLITICA_DE_INTEGRIDAD = 'blocked-destinations=(script)';

/**
 * La cabecera de integridad de una ruta: solo las páginas .html llevan la regla, y en modo informe. Las huellas se
 * comprueban igual (la de cada etiqueta y las del mapa de módulos), pero no se bloquea un guion por llegar sin huella:
 * - WebKit (Safari) aplica la regla a los módulos importados y no lee las huellas del mapa de módulos, así que con la
 *   regla aplicada no carga ningún módulo que no sea el de la etiqueta: ni el idioma ni «Borrar todo»;
 * - la limpieza del motor compilado (recorrido/minimizar.js) no tiene mapa de módulos.
 * La CSP sigue restringiendo los guiones a los orígenes admitidos y al mapa en línea por su huella, aunque la política
 * de integridad solo informe.
 *
 * @param ruta - La ruta de la página.
 * @returns La cabecera de integridad que le toca, o ninguna.
 */
function cabeceraDeIntegridad(ruta: string): Readonly<Record<string, string>> {
  if (!ruta.endsWith('.html')) {
    return {};
  }
  return { 'integrity-policy-report-only': POLITICA_DE_INTEGRIDAD };
}

/**
 * Las cabeceras que solo lee un documento, en las páginas .html: la de integridad, las reglas de preprocesado de la
 * navegación (una lista de cadenas de campos estructurados, HTML 7.6.3) y, si hay servidor, el enlace al catálogo de
 * las API, que sirve él.
 *
 * @param ruta - La ruta de la página.
 * @param conServidor - Si la web tiene el servidor que sirve el catálogo; por omisión, sí.
 * @returns Sus cabeceras de documento.
 */
export function cabecerasDePagina(ruta: string, conServidor = true): Readonly<Record<string, string>> {
  if (!ruta.endsWith('.html')) {
    return {};
  }
  return {
    ...cabeceraDeIntegridad(ruta),
    'speculation-rules': `"${RUTA_REGLAS_DE_ESPECULACION}"`,
    ...(conServidor ? { link: ENLACE_AL_CATALOGO } : {}),
  };
}

/**
 * Las carpetas públicas donde la construcción deja guiones con la huella de su contenido en el nombre: la zona de las
 * páginas públicas del paquete (herramientas/web/empaquetado/zonas.ts) y los trozos del motor (motor/trozos/). No
 * entran las zonas de las extensiones (<carpeta>/js/ y <carpeta>-js/), que sirven tras su autoridad de recorrido o
 * de su panel, ni la del panel privado: una caché compartida no debe guardar lo que pide una autoridad.
 */
export const CARPETAS_PUBLICAS_CON_HUELLA: readonly string[] = Object.freeze(['js/', 'motor/trozos/']);

/**
 * El nombre con huella que emite la construcción (empaquetado/construccion.ts): las entradas de página,
 * `pagina-<nombre>-<16 cifras hexadecimales>.js` (o `paginas-<nombre>-…` cuando varias páginas comparten la misma
 * entrada), y los trozos de esbuild, `<nombre>-<8 letras de su huella>.js`. Los
 * guiones estables de la zona (`scripts-recorrido-paso-informe.js`) no la llevan y no entran.
 */
export const NOMBRE_CON_HUELLA = /^[a-z0-9-]+-(?:[0-9a-f]{16}|[A-Z2-7]{8})\.js$/;

/** Un guion con la huella de su contenido en el nombre, en una carpeta pública: otro contenido, otro nombre. */
export function conHuellaEnElNombre(ruta: string): boolean {
  const carpeta = CARPETAS_PUBLICAS_CON_HUELLA.find((publica) => ruta.startsWith(`/${publica}`));
  return carpeta !== undefined && NOMBRE_CON_HUELLA.test(ruta.slice(carpeta.length + 1));
}

/** Las cabeceras de una web cuyas páginas llevan unos mapas de módulos concretos, calculadas una vez. */
export interface CabecerasDeLaWeb {
  /** Las de toda respuesta, con la CSP de esos mapas. */
  readonly web: Readonly<Record<string, string>>;
  /** Las de cada ruta de esa web (cabecerasParaRuta). */
  readonly paraRuta: (ruta: string) => Readonly<Record<string, string>>;
}

/** Lo que cambia entre las webs que se sirven. */
export interface OpcionesDeLaWeb {
  /**
   * Si la web tiene un servidor detrás, con el punto que recibe los avisos del navegador (cabeceras-de-avisos.ts) y el
   * catálogo de las API: el servidor de Node y el Worker, sí; Firebase Hosting, no (herramientas/web/web-sin-servidor.ts).
   * Sin él, ninguna cabecera los nombra.
   */
  readonly conServidor: boolean;
}

/** La ruta de la activación de credenciales, la única que no admite nada ajeno ni avisos ni caché. */
const ACTIVACION_DE_CREDENCIALES = '/activar-acceso.html';
/** Lo que la activación de credenciales no lleva: precarga, avisos e integridad. */
const SIN_EN_LA_ACTIVACION: readonly string[] = Object.freeze([
  'speculation-rules',
  ...Object.keys(CABECERAS_DE_AVISOS),
  'integrity-policy-report-only',
]);

/**
 * Las cabeceras de la web cuyas páginas llevan los mapas de estas huellas: la publicada (las de mapa-de-modulos.ts, que
 * la construcción del Worker sustituye por las de la web construida) o la que sirva el servidor local. Las páginas que
 * montan la IA (PAGINAS_CON_LA_IA) llevan su CSP; el resto de la web, la que no admite ningún origen ajeno.
 *
 * @param huellaDelMapa - Las huellas CSP de los mapas de módulos de sus páginas.
 * @param opciones - Si la web tiene un servidor detrás; por omisión, sí.
 * @returns Las cabeceras de toda respuesta y las de cada ruta.
 */
export function cabecerasDeLaWeb(
  huellaDelMapa: string,
  { conServidor }: OpcionesDeLaWeb = { conServidor: true },
): CabecerasDeLaWeb {
  const conAvisos = conServidor;
  const web = cabecerasWeb(politicaDeContenidos(huellaDelMapa, { conLaIa: false, conAvisos }), conAvisos);
  const conLaIa = politicaDeContenidos(huellaDelMapa, { conLaIa: true, conAvisos });
  // La activación de credenciales no carga la IA: su CSP no admite ningún origen ajeno ni el punto de avisos.
  const privada = politicaDeContenidos(huellaDelMapa, { conLaIa: false, conAvisos: false });
  // Lo que lleva cada página .html y lo que lleva un guion con la huella de su contenido en el nombre (inmutable).
  const deLaPagina: Readonly<Record<string, string>> = { ...web, ...cabecerasDePagina('.html', conServidor) };
  const deLaPaginaConLaIa: Readonly<Record<string, string>> = { ...deLaPagina, 'content-security-policy': conLaIa };
  const conHuella: Readonly<Record<string, string>> = { ...web, 'cache-control': CACHE_DEL_PAQUETE };
  return {
    web,
    paraRuta: (ruta) => cabecerasDeRuta(ruta, { privada, web, deLaPagina, deLaPaginaConLaIa, conHuella }),
  };
}

/**
 * Las cabeceras de una ruta de la web. Las páginas con la IA llevan su CSP; las de credenciales no se precargan ni se
 * guardan en caché; lo que lleva la huella de su contenido en el nombre se guarda sin volver a preguntar; el resto deja
 * la caché al alojamiento.
 */
function cabecerasDeRuta(
  ruta: string,
  de: {
    readonly privada: string;
    readonly web: Readonly<Record<string, string>>;
    readonly deLaPagina: Readonly<Record<string, string>>;
    readonly deLaPaginaConLaIa: Readonly<Record<string, string>>;
    readonly conHuella: Readonly<Record<string, string>>;
  },
): Readonly<Record<string, string>> {
  if (conHuellaEnElNombre(ruta)) {
    return de.conHuella;
  }
  if (montaLaIa(ruta)) {
    return de.deLaPaginaConLaIa;
  }
  const cabeceras = ruta.endsWith('.html') ? de.deLaPagina : de.web;
  if (ruta !== ACTIVACION_DE_CREDENCIALES) {
    return cabeceras;
  }
  const privadas: Record<string, string> = { ...cabeceras, 'cache-control': 'no-store', pragma: 'no-cache' };
  for (const nombre of SIN_EN_LA_ACTIVACION) {
    delete privadas[nombre];
  }
  privadas['content-security-policy'] = de.privada;
  return privadas;
}

/** Las de la web publicada: las huellas de mapa-de-modulos.ts. */
const DE_LA_WEB_PUBLICADA = cabecerasDeLaWeb(HUELLA_DEL_MAPA_DE_MODULOS);

/**
 * Las cabeceras con que se sirve un archivo de la web en esa ruta, salvo el tipo de contenido de su extensión: las de
 * la ruta con la caché de la web; el paquete, con las de toda respuesta y guardado sin volver a preguntar; y el modo del
 * recorrido y las secciones, sin guardar. Las usan el servidor de Node y la configuración de Firebase Hosting, que así
 * coinciden.
 *
 * @param cabeceras - Las cabeceras de la web que se sirve (cabecerasDeLaWeb).
 * @param ruta - La ruta del archivo.
 * @returns Sus cabeceras.
 */
export function cabecerasDeArchivo(cabeceras: CabecerasDeLaWeb, ruta: string): Readonly<Record<string, string>> {
  if (archivoDelPaquetePublicado(ruta) !== null) {
    return { ...cabeceras.web, 'cache-control': CACHE_DEL_PAQUETE };
  }
  if (ruta === RUTA_DEL_MODO_DEL_RECORRIDO || ruta === RUTA_DE_LAS_SECCIONES) {
    return { ...cabeceras.web, 'cache-control': SIN_CACHE };
  }
  const propio = tipoPropioDe(ruta);
  return {
    'cache-control': CACHE_DE_LA_WEB,
    ...cabeceras.paraRuta(ruta),
    ...(propio === null ? {} : { 'content-type': propio }),
  };
}

/**
 * Las cabeceras de una ruta de la web publicada; para otra web, `cabecerasDeLaWeb(huella).paraRuta`.
 *
 * @param ruta - La ruta pedida.
 * @returns Sus cabeceras.
 */
export function cabecerasParaRuta(ruta: string): Readonly<Record<string, string>> {
  return DE_LA_WEB_PUBLICADA.paraRuta(ruta);
}

/** El tipo de un archivo de la web sin extensión: las licencias de terceros (LICENSE), que son texto. */
export const TIPO_SIN_EXTENSION = 'text/plain; charset=utf-8';
/** Una ruta cuyo último tramo no tiene extensión. */
const SIN_EXTENSION = /\/[^./]+$/u;

/**
 * El tipo de contenido de una ruta de la web cuando su extensión no lo dice: las reglas de preprocesado, que el
 * navegador ignora como application/json, y los archivos sin extensión, que un alojamiento estático sirve con el tipo
 * que elige (Firebase Hosting, como text/html, y la copia en el dispositivo no guarda una página en lugar de otro
 * archivo). Para las demás, null: vale el de su extensión.
 *
 * @param ruta - La ruta del archivo.
 * @returns Su tipo de contenido, o null.
 */
export function tipoPropioDe(ruta: string): string | null {
  if (ruta === RUTA_REGLAS_DE_ESPECULACION) {
    return TIPO_REGLAS_DE_ESPECULACION;
  }
  return SIN_EXTENSION.test(ruta) ? TIPO_SIN_EXTENSION : null;
}

/**
 * HSTS: el navegador no vuelve a entrar por http durante un año. Solo en el Worker, que se sirve siempre por https (en
 * local, por http, el navegador la ignora). Sin includeSubDomains ni lista de precarga: cada host que la sirve fija
 * su propia vigencia, que no desaparece del navegador por dejar de enviar la cabecera.
 */
export const VALOR_HSTS = `max-age=${VIGENCIA_DEL_HSTS_S}`;

/**
 * Añade las cabeceras de seguridad a una respuesta del Worker (archivos estáticos y redirecciones), con HSTS y, si es
 * una página (`ruta`), con las de las páginas.
 *
 * @param respuesta - La respuesta del Worker.
 * @param ruta - La ruta, si es una página; vacía si no.
 * @returns Una respuesta nueva con el mismo cuerpo, estado y texto de estado, y las cabeceras añadidas.
 */
export function conCabecerasWeb(respuesta: Response, ruta = ''): Response {
  const cabeceras = new Headers(respuesta.headers);
  if (ruta === ACTIVACION_DE_CREDENCIALES) {
    for (const nombre of SIN_EN_LA_ACTIVACION) {
      cabeceras.delete(nombre);
    }
  }
  for (const [nombre, valor] of Object.entries(cabecerasParaRuta(ruta))) {
    cabeceras.set(nombre, valor);
  }
  cabeceras.set('strict-transport-security', VALOR_HSTS);
  return new Response(respuesta.body, {
    status: respuesta.status,
    statusText: respuesta.statusText,
    headers: cabeceras,
  });
}
