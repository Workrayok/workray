// La política de seguridad de contenidos (CSP) de la web: recursos del propio sitio, imágenes data: y el mapa de
// módulos en línea por su huella, y conexiones solo al propio sitio. Lo que necesita la IA (Firebase AI Logic, App
// Check con reCAPTCHA y la foto, que se lee como dirección data:) entra solo en las páginas que la montan
// (PAGINAS_CON_LA_IA); las demás no admiten ningún origen ajeno.

import { PUNTO_DE_AVISOS } from './cabeceras-de-avisos.ts';
import { HUELLA_DEL_MAPA_DE_MODULOS } from './mapa-de-modulos.ts';

/**
 * Las páginas que montan la IA (web/scripts/keeper/): el recorrido, que también pinta el informe y su conversación.
 * Ninguna otra la carga; una prueba lo coteja con los módulos que importa cada página
 * (pruebas/plataforma/csp-origenes-del-keeper.test.ts). Los Workers solo llevan el motor, y el service worker deja
 * pasar sin tocarlas las peticiones a otros orígenes: tampoco las necesitan.
 */
export const PAGINAS_CON_LA_IA: readonly string[] = Object.freeze(['/recorrido.html']);

/** Si la página de esa ruta monta la IA y su CSP debe admitirla. */
export function montaLaIa(ruta: string): boolean {
  return PAGINAS_CON_LA_IA.includes(ruta);
}

/**
 * Las políticas de Trusted Types de la web (web/scripts/confianza.js): las únicas que pueden convertir texto en HTML o
 * en la dirección de un guion. Una con otro nombre no se puede crear.
 */
export const POLITICAS_DE_CONFIANZA = ['faro-guiones', 'faro-informe'] as const;

/**
 * Los orígenes de las API de la IA a los que puede conectarse una página que la monta (connect-src), todos de Google:
 * el SDK de Firebase (web/terceros/firebase/) solo los llama cuando la persona ha permitido la nube; sin ese permiso,
 * la web no pide nada a otro origen. Son conexiones (fetch con CORS), no guiones ni marcos; lo que App Check carga en
 * la web publicada (reCAPTCHA) está en RECAPTCHA_DEL_KEEPER.
 * - firebasevertexai: la puerta de Firebase AI Logic, que lleva el texto ya limpio de datos personales a Gemini y
 *   devuelve su respuesta.
 * - content-firebaseappcheck: App Check cambia el token de reCAPTCHA (en la web publicada) o el de depuración (en
 *   local) por el token que esa puerta exige en cada petición, para que nadie más use el proyecto.
 * - firebaseremoteconfig: Remote Config da el modelo de la nube, si la nube está encendida y el tamaño que cabe en el
 *   dispositivo, sin publicar otra versión de la web.
 * - firebaseinstallations: Remote Config pide antes la identidad de instalación con la que se lee su configuración.
 * No entra firebaseremoteconfigrealtime: solo lo usa la escucha de cambios en directo (onConfigUpdate), que la web no
 * emplea.
 */
export const ORIGENES_DEL_KEEPER: readonly string[] = Object.freeze([
  'https://firebasevertexai.googleapis.com',
  'https://content-firebaseappcheck.googleapis.com',
  'https://firebaseremoteconfig.googleapis.com',
  'https://firebaseinstallations.googleapis.com',
]);

/**
 * Lo que la foto necesita en connect-src: el SDK de Firebase AI Logic pasa la imagen a Gemini Nano pidiéndola como
 * dirección data: (fetch) y convirtiéndola en un mapa de bits. El navegador responde esa petición con los propios
 * bytes de la dirección, sin salir a la red; admitir data: no abre ningún origen.
 */
export const IMAGEN_DEL_KEEPER = 'data:';

/**
 * Lo que carga App Check en la web publicada, donde su proveedor es reCAPTCHA Enterprise (Fraud Defense): solo las
 * rutas /recaptcha/ que da la documentación de reCAPTCHA para una CSP sin nonce
 * (https://docs.cloud.google.com/recaptcha/docs/faq, «Content Security Policy»). Su guion se carga de www.google.com y
 * su versión de www.gstatic.com; su marco invisible es de www.google.com o recaptcha.google.com; y sus peticiones van a
 * www.google.com. Los tres sirven CORP cross-origin y el marco, COEP require-corp: el aislamiento de origen no cambia.
 * La web solo lo carga cuando la persona ha permitido la nube (web/scripts/keeper/firebase.js).
 */
export const RECAPTCHA_DEL_KEEPER = Object.freeze({
  guiones: Object.freeze(['https://www.google.com/recaptcha/', 'https://www.gstatic.com/recaptcha/']),
  marcos: Object.freeze(['https://www.google.com/recaptcha/', 'https://recaptcha.google.com/recaptcha/']),
  conexiones: Object.freeze(['https://www.google.com/recaptcha/']),
});

/**
 * Las políticas de Trusted Types que necesita reCAPTCHA, que no se pueden cambiar porque son código de Google:
 * - goog#html: la que crea su propio guion (recaptcha__<idioma>.js) para su HTML y las direcciones de sus marcos;
 * - default: su cargador (enterprise.js) y el SDK de App Check asignan la dirección del guion como texto, y el
 *   navegador solo lo admite a través de la política default. La crea web/scripts/keeper/recaptcha.js, que admite
 *   únicamente esas dos direcciones de guion y nada de HTML.
 */
export const POLITICAS_DE_RECAPTCHA = ['default', 'goog#html'] as const;

/** Qué admite una CSP además de lo propio. */
export interface AlcanceDeLaPolitica {
  /** La IA: la foto (IMAGEN_DEL_KEEPER), los ORIGENES_DEL_KEEPER y reCAPTCHA (RECAPTCHA_DEL_KEEPER). */
  readonly conLaIa: boolean;
  /** La directiva report-to hacia el punto de avisos propio (cabeceras-de-avisos.ts), si la web lo tiene. */
  readonly conAvisos: boolean;
}

/**
 * La CSP: recursos propios e imágenes data:, con el mapa de módulos en línea admitido por su huella
 * (herramientas/web/integridad.ts), y conexiones al propio sitio; con la IA, además, lo que ella carga. Niega objetos
 * incrustados, etiquetas base y que la web se cargue dentro de un marco. Con Trusted Types exige las políticas de
 * POLITICAS_DE_CONFIANZA (y, con la IA, las de reCAPTCHA) para HTML y guiones. Con avisos, report-to pide los de
 * bloqueo al punto propio.
 *
 * @param huellaDelMapa - Las huellas SHA-256 de los mapas de módulos en línea, separadas por espacios.
 * @param alcance - Si admite la IA y si pide avisos.
 * @returns La política de contenidos.
 */
export function politicaDeContenidos(huellaDelMapa: string, { conLaIa, conAvisos }: AlcanceDeLaPolitica): string {
  const recaptcha = conLaIa ? RECAPTCHA_DEL_KEEPER : { guiones: [], marcos: [], conexiones: [] };
  return [
    "default-src 'self'",
    ['script-src', "'self'", huellaDelMapa, ...recaptcha.guiones].filter((parte) => parte !== '').join(' '),
    recaptcha.marcos.length ? `frame-src ${recaptcha.marcos.join(' ')}` : "frame-src 'none'",
    "style-src 'self'",
    "img-src 'self' data:",
    "font-src 'self'",
    [
      'connect-src',
      "'self'",
      ...(conLaIa ? [IMAGEN_DEL_KEEPER, ...ORIGENES_DEL_KEEPER] : []),
      ...recaptcha.conexiones,
    ].join(' '),
    "manifest-src 'self'",
    "worker-src 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "require-trusted-types-for 'script'",
    `trusted-types ${[...POLITICAS_DE_CONFIANZA, ...(conLaIa ? POLITICAS_DE_RECAPTCHA : [])].join(' ')}`,
    ...(conAvisos ? [`report-to ${PUNTO_DE_AVISOS}`] : []),
  ].join('; ');
}

/** La CSP vigente de lo que no monta la IA, con avisos: todas las páginas salvo PAGINAS_CON_LA_IA, y los archivos. */
export const POLITICA_DE_CONTENIDOS = politicaDeContenidos(HUELLA_DEL_MAPA_DE_MODULOS, {
  conLaIa: false,
  conAvisos: true,
});
/** La CSP vigente de las PAGINAS_CON_LA_IA, con avisos. */
export const POLITICA_DE_CONTENIDOS_CON_LA_IA = politicaDeContenidos(HUELLA_DEL_MAPA_DE_MODULOS, {
  conLaIa: true,
  conAvisos: true,
});

/**
 * CSP de las respuestas JSON de la API (y de MCP), en el Worker y en el servidor local: no cargan nada ni se dejan
 * enmarcar.
 */
export const POLITICA_DE_LA_API = "default-src 'none'; frame-ancestors 'none'";
