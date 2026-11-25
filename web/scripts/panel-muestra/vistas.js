import { porId } from '../dom.js';
import { escribir } from '../idioma.js';
import { traducible } from '../textos.js';

import { abrirGrupo } from './busqueda.js';
import { APARTADOS, prepararVista } from './tarjetas.js';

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
/** @type {Readonly<Record<string, string>>} */
const ENTRADILLAS = Object.freeze({
  inicio: 'muestra.inicio.sub',
  registro: 'muestra.registro.sub',
  administradores: 'muestra.administradores.sub',
});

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

/** @param {string} apartado */
function marcarNavegacion(apartado) {
  for (const boton of document.querySelectorAll('.pm-lateral [data-ir]')) {
    if (boton instanceof HTMLElement && boton.dataset.ir === apartado) {
      boton.setAttribute('aria-current', 'page');
      const grupo = boton.closest('.pm-sub')?.previousElementSibling;
      if (grupo instanceof HTMLElement && grupo.hasAttribute('data-grupo')) {
        abrirGrupo(grupo, true);
      }
    } else {
      boton.removeAttribute('aria-current');
    }
  }
}

/**
 * Enseña un apartado: su vista, sus migas, su título y su entradilla, y lo marca en la navegación.
 * @param {string} apartado El apartado de la navegación.
 * @param {{ enfocar?: boolean }} [opciones] enfocar: llevar el foco al título (al elegir; no al abrir la página).
 * @returns {void}
 */
export function mostrarApartado(apartado, { enfocar = true } = {}) {
  const ficha = APARTADOS[apartado];
  const intro = ficha?.intro ?? ENTRADILLAS[apartado];
  if (!intro) {
    return;
  }
  if (ficha) {
    prepararVista(apartado, ficha);
  }
  porId('pm-apartado', HTMLSelectElement).value = apartado;
  for (const seccion of document.querySelectorAll('[data-vista]')) {
    if (seccion instanceof HTMLElement) {
      seccion.hidden = seccion.dataset.vista !== apartado;
    }
  }
  marcarNavegacion(apartado);
  escribirMigas(apartado);
  const titulo = porId('pm-titulo');
  escribir(titulo, traducible(`muestra.nav.${apartado}`));
  escribir(porId('pm-entradilla'), traducible(intro));
  escribir(porId('pm-aviso'), '');
  if (enfocar) {
    titulo.focus();
  }
}
