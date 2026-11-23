// Las vistas de la muestra del panel (panel-muestra.html), como en la maqueta v3: Inicio (también «Estado del servicio»),
// Registro del panel y Administradores tienen contenido propio; los demás apartados comparten una vista que dice qué
// enseña la muestra. Migas, título y entradilla son comunes a todas: así la página tiene un solo h1, que cambia con la
// vista y recibe el foco, para que el lector de pantalla diga dónde se está.

import { porId } from '../dom.js';
import { escribir } from '../idioma.js';
import { traducible } from '../textos.js';

/** @typedef {'inicio' | 'registro' | 'administradores' | 'otra'} Vista */

/** Los apartados con contenido propio y la vista que lo enseña. */
const VISTAS_PROPIAS = Object.freeze({
  inicio: 'inicio',
  salud: 'inicio',
  registro: 'registro',
  administradores: 'administradores',
});
/** El grupo de la navegación lateral de cada apartado que está dentro de uno, para las migas. */
const GRUPOS = Object.freeze({
  fuentes: 'datos',
  actualizaciones: 'datos',
  publicaciones: 'datos',
  revision: 'datos',
  secciones: 'web',
  conectividad: 'web',
  administradores: 'accesos',
  instituciones: 'accesos',
  claves: 'accesos',
});
/** La entradilla de cada vista. */
const ENTRADILLAS = Object.freeze({
  inicio: 'muestra.inicio.sub',
  registro: 'muestra.registro.sub',
  administradores: 'muestra.administradores.sub',
  otra: 'muestra.otra.sub',
});

/**
 * La vista que enseña un apartado.
 * @param {string} apartado El apartado de la navegación (data-ir).
 * @returns {Vista} Su vista; «otra» si no tiene contenido propio.
 */
export function vistaDe(apartado) {
  return /** @type {Record<string, Vista>} */ (VISTAS_PROPIAS)[apartado] ?? 'otra';
}

/**
 * Las claves de las migas de un apartado: su grupo, si está en uno, y él mismo. Inicio no tiene migas propias.
 * @param {string} apartado El apartado de la navegación.
 * @returns {string[]} Las claves de texto, de fuera adentro.
 */
export function migasDe(apartado) {
  if (apartado === 'inicio') {
    return [];
  }
  const grupo = /** @type {Record<string, string>} */ (GRUPOS)[apartado];
  return [...(grupo ? [`muestra.nav.${grupo}`] : []), `muestra.nav.${apartado}`];
}

/**
 * Escribe una miga, o la oculta si el apartado no la tiene.
 * @param {string} id El id de la miga.
 * @param {string | undefined} clave Su clave de texto.
 * @returns {void}
 */
function escribirMiga(id, clave) {
  const miga = porId(id);
  miga.hidden = !clave;
  if (clave) {
    escribir(miga, traducible(clave));
  }
}

/**
 * Escribe las migas de un apartado. En Inicio, «Panel de control» es texto; en los demás, el enlace que vuelve a él.
 * @param {string} apartado El apartado de la navegación.
 * @returns {void}
 */
function escribirMigas(apartado) {
  const migas = migasDe(apartado);
  porId('pm-migas-casa').hidden = migas.length > 0;
  porId('pm-migas-raiz').hidden = migas.length === 0;
  const [grupo, actual] = migas.length === 2 ? migas : [undefined, migas[0]];
  escribirMiga('pm-migas-grupo', grupo);
  escribirMiga('pm-migas-actual', actual);
}

/**
 * Enseña un apartado: su vista, sus migas, su título y su entradilla, y lo marca en la navegación.
 * @param {string} apartado El apartado de la navegación.
 * @param {{ enfocar?: boolean }} [opciones] enfocar: llevar el foco al título (al elegir; no al abrir la página).
 * @returns {void}
 */
export function mostrarApartado(apartado, { enfocar = true } = {}) {
  const vista = vistaDe(apartado);
  for (const seccion of document.querySelectorAll('[data-vista]')) {
    if (seccion instanceof HTMLElement) {
      seccion.hidden = seccion.dataset.vista !== vista;
    }
  }
  for (const boton of document.querySelectorAll('.pm-lateral [data-ir]')) {
    if (boton instanceof HTMLElement && boton.dataset.ir === apartado) {
      boton.setAttribute('aria-current', 'page');
    } else {
      boton.removeAttribute('aria-current');
    }
  }
  escribirMigas(apartado);
  const titulo = porId('pm-titulo');
  escribir(titulo, traducible(`muestra.nav.${apartado}`));
  escribir(porId('pm-entradilla'), traducible(ENTRADILLAS[vista]));
  porId('pm-aviso').textContent = '';
  if (enfocar) {
    titulo.focus();
  }
}
