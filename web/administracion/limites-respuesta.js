// Límites de lectura para respuestas administrativas; se aplican también al cuerpo en flujo.
import { MAX_CATALOGO_PRIVADO_BYTES } from './catalogo-privado.js';
export const MAX_RESPUESTA_PANEL_BYTES = 8192;
const MAX_ACCESOS_BYTES = 65536;
const MAX_DATOS_BYTES = 131072;
/** @param {string} ruta */
export function limiteRespuesta(ruta) {
  if (ruta === 'datos/ofertas-ocultas') {
    return MAX_CATALOGO_PRIVADO_BYTES;
  }
  if (ruta === 'accesos/leer') {
    return MAX_ACCESOS_BYTES;
  }
  if (
    ruta.startsWith('instituciones/') ||
    ruta === 'datos/estado' ||
    ruta.startsWith('datos/vigilante/') ||
    ruta === 'datos/comprobar-estado'
  ) {
    return MAX_DATOS_BYTES;
  }
  return MAX_RESPUESTA_PANEL_BYTES;
}
