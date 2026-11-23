// El apartado de Fuentes pinta juntas las dos lecturas de una misma observación: el estado de cada fuente y los
// cambios retenidos. Así nunca se ve el estado de una observación con los retenidos de otra.
import { mostrarEstadoDatos } from './vista-datos.js';
import { mostrarRetenidos } from './vista-retenidos.js';

/** @typedef {import('./estado-datos.js').EstadoDatosPanel} EstadoDatosPanel */

/** @param {{estadoDatos:HTMLElement,retenidos:HTMLElement,retenidosLista:HTMLElement}} vista @param {EstadoDatosPanel|null} datos */
export function mostrarFuentes(vista, datos) {
  mostrarEstadoDatos(vista.estadoDatos, datos);
  mostrarRetenidos({ bloque: vista.retenidos, lista: vista.retenidosLista }, datos);
}
