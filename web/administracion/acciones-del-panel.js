// Acciones del panel que dependen de piezas que esta instalación no tiene. Cada una se enciende aquí y solo aquí: con su
// interruptor en falso, el panel la retira del documento al montarse, antes de que nada la lea, y no registra ningún
// manejador ni hace ninguna petición suya.

/** @typedef {{actualizacion:boolean,activacion:boolean,avisos:boolean}} AccionesDelPanel */

/** @type {Readonly<AccionesDelPanel>} */
export const ACCIONES_DEL_PANEL = Object.freeze({
  // «Actualizar datos»: en Workray la actualización de los datos corre aparte, fuera del servidor del panel, y este no
  // tiene trabajos que pedir ni seguir. Para encenderla, el servidor tiene que servir las rutas de trabajos de datos.
  actualizacion: false,
  // «Publicación de los datos»: en Workray no hay activación de ediciones de datos que el servidor anote. Para
  // encenderla, el servidor tiene que servir la lectura de la activación y su cierre.
  activacion: false,
  // «Avisos»: en Workray no hay actualización vigilada que avise por correo. Para encenderla, el servidor tiene que
  // servir las rutas de avisos y un canal de correo configurado.
  avisos: false,
});

/** Las tarjetas del documento que pertenecen a cada acción. */
const TARJETAS = /** @type {const} */ ([
  ['actualizacion', 'trabajos'],
  ['activacion', 'activacion'],
  ['avisos', 'avisos'],
]);

/** Retira una tarjeta y, si su apartado queda sin ninguna, el apartado entero y su entrada en la barra.
 * @param {HTMLElement} tarjeta */
function retirarTarjeta(tarjeta) {
  const apartado = tarjeta.closest('[data-etapa]');
  tarjeta.remove();
  if (!apartado || apartado.querySelector('section')) {
    return;
  }
  const barra = apartado.closest('[data-etapas]')?.querySelector('[data-etapas-barra]');
  for (const enlace of barra?.querySelectorAll('a') ?? []) {
    if (enlace.getAttribute('href') === `#${apartado.id}`) {
      (enlace.closest('li') ?? enlace).remove();
    }
  }
  apartado.remove();
}

/** Quita del documento las tarjetas de las acciones apagadas. Devuelve los identificadores retirados.
 * @param {Pick<Document,'getElementById'>} documento @param {Readonly<AccionesDelPanel>} [acciones]
 * @returns {string[]} */
export function retirarAccionesApagadas(documento, acciones = ACCIONES_DEL_PANEL) {
  /** @type {string[]} */
  const retiradas = [];
  for (const [accion, id] of TARJETAS) {
    const tarjeta = documento.getElementById(id);
    if (!acciones[accion] && tarjeta) {
      retirarTarjeta(tarjeta);
      retiradas.push(id);
    }
  }
  return retiradas;
}
