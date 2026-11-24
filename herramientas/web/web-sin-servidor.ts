// La web publicada sin servidor: Firebase Hosting sirve solo archivos, sin el servidor de Node que en la web local
// (el modo institucional heredado de Faro) responde la encuesta del piloto, la conectividad (API de socios y MCP
// remoto), la activación de acceso, la salud del servidor, el catálogo de las API y los avisos del navegador. Con el
// interruptor en falso, la construcción publicable deja fuera las páginas y guiones que solo sirven con él, quita de
// las demás páginas lo que los nombra (los elementos marcados con MARCA_CON_SERVIDOR), escribe en falso el interruptor
// que leen los guiones (web/scripts/con-servidor.js) y genera firebase.json sin las cabeceras que citan al servidor.
// La web local se construye sin tocar nada de esto: allí todo funciona, porque el servidor está.

import { type DefaultTreeAdapterMap, parse } from 'parse5';

/**
 * El interruptor: si la web publicada tiene un servidor detrás. Firebase Hosting no lo tiene. Encenderlo exige
 * publicar con el servidor de Node (o un Worker con la misma API), que responda todas las rutas de lo que aquí se
 * excluye.
 */
export const LA_WEB_PUBLICADA_TIENE_SERVIDOR = false;

/**
 * Lo que solo funciona con el servidor, desde web/: una carpeta terminaría en «/».
 * - las páginas de la conectividad (api/conectividad/estado y api/socios/v1/invitacion/), de la encuesta del piloto
 *   (api/encuesta) y de la activación de acceso, con sus guiones y sus estilos;
 * - la etapa «Conectividad» de que-es-faro.html (conectividad-etapa.js), que ofrece la dirección /mcp remota;
 * - la descripción OpenAPI de la API del servidor, cuyas rutas no existen sin él.
 * La invitación del piloto (invitacion.js) y encuesta-codigo.js, que la valida, se quedan: los importa sitio.js en
 * todas las páginas, y con el interruptor en falso no recogen ni ofrecen nada. También se quedan
 * conectividad/invitacion.js y conectividad/cuerpo.js: los empaqueta el panel del modo servidor, que la construcción
 * prepara aunque Hosting no lo publique (alojamiento-firebase.ts). Ningún módulo que se queda importa lo excluido
 * (pruebas/web-publicacion/web-sin-servidor.test.ts).
 */
export const SOLO_CON_SERVIDOR: readonly string[] = Object.freeze([
  'activar-acceso.html',
  'conectividad.html',
  'encuesta.html',
  'estilos/conectividad.css',
  'estilos/encuesta.css',
  'openapi.json',
  'scripts/activar-acceso.js',
  'scripts/conectividad-etapa.js',
  'scripts/conectividad.js',
  'scripts/conectividad/estado.js',
  'scripts/conectividad/fragmento.js',
  'scripts/encuesta-fragmento.js',
  'scripts/encuesta.js',
]);

/** Si un archivo de web/ solo funciona con el servidor. */
export function soloConServidor(archivo: string): boolean {
  return SOLO_CON_SERVIDOR.some((ruta) => (ruta.endsWith('/') ? archivo.startsWith(ruta) : archivo === ruta));
}

/**
 * El atributo que marca en una página lo que nombra o necesita el servidor: un enlace, una etapa, un texto o la carga
 * de un guion. Sin servidor, la construcción quita el elemento entero.
 */
export const MARCA_CON_SERVIDOR = 'data-con-servidor';

/** El interruptor que leen los guiones, desde web/. */
export const INTERRUPTOR_DE_LOS_GUIONES = 'scripts/con-servidor.js';
/** La línea del interruptor en su fuente, la única que cambia. */
const LINEA_DEL_INTERRUPTOR = 'export const CON_SERVIDOR = true;';

/**
 * El interruptor de los guiones con un valor: su fuente con la línea cambiada.
 *
 * @param fuente - web/scripts/con-servidor.js.
 * @param conServidor - El valor.
 * @returns El archivo publicado.
 * @throws {Error} Si la fuente no lleva la línea exactamente una vez.
 */
export function interruptorDeLosGuiones(fuente: string, conServidor: boolean): string {
  if (fuente.split(LINEA_DEL_INTERRUPTOR).length !== 2) {
    throw new Error(`${INTERRUPTOR_DE_LOS_GUIONES} debe declarar una vez «${LINEA_DEL_INTERRUPTOR}»`);
  }
  return fuente.replace(LINEA_DEL_INTERRUPTOR, `export const CON_SERVIDOR = ${conServidor};`);
}

type Nodo = DefaultTreeAdapterMap['node'];

/** Los elementos vacíos de HTML, que no tienen cierre: su tramo es su apertura. */
const VACIOS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'source',
  'track',
  'wbr',
]);
/** Lo que se cita de un elemento sin cierre en el error. */
const PRINCIPIO_CITADO = 80;

/** Los hijos de un nodo, también el contenido de una plantilla. */
function hijosDe(nodo: Nodo): readonly Nodo[] {
  if ('content' in nodo) {
    return nodo.content.childNodes;
  }
  return 'childNodes' in nodo ? nodo.childNodes : [];
}

/** El tramo [inicio, fin) de un elemento marcado, comprobado: un elemento que no es vacío debe cerrarse en la fuente. */
function tramoDe(nodo: Nodo, html: string): [number, number] {
  const lugar = 'tagName' in nodo ? nodo.sourceCodeLocation : undefined;
  if (!lugar || !('tagName' in nodo) || (!VACIOS.has(nodo.tagName) && !lugar.endTag)) {
    const principio = html.slice(lugar?.startOffset ?? 0, (lugar?.startOffset ?? 0) + PRINCIPIO_CITADO);
    throw new Error(`Un elemento con ${MARCA_CON_SERVIDOR} no se cierra en la página: ${principio}`);
  }
  return [lugar.startOffset, lugar.endOffset];
}

/** Los tramos de los elementos marcados, en orden y sin los que caen dentro de otro marcado. */
function tramosMarcados(html: string): [number, number][] {
  const tramos: [number, number][] = [];
  const visitar = (nodo: Nodo): void => {
    if ('attrs' in nodo && nodo.attrs.some(({ name }) => name === MARCA_CON_SERVIDOR)) {
      tramos.push(tramoDe(nodo, html));
      return;
    }
    for (const hijo of hijosDe(nodo)) {
      visitar(hijo);
    }
  };
  visitar(parse(html, { sourceCodeLocationInfo: true }));
  return tramos;
}

/**
 * La página sin lo que necesita el servidor: cada elemento con MARCA_CON_SERVIDOR sale entero, de su apertura a su
 * cierre, y el resto queda byte a byte como estaba.
 *
 * @param html - La página.
 * @returns La página sin esos elementos.
 * @throws {Error} Si un elemento marcado no se cierra en la fuente (su extensión no sería segura).
 */
export function sinLoDelServidor(html: string): string {
  let resultado = html;
  for (const [inicio, fin] of tramosMarcados(html).reverse()) {
    resultado = resultado.slice(0, inicio) + resultado.slice(fin);
  }
  return resultado;
}
