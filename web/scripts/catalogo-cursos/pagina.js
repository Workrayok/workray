/** Carga diferida de una entrega admitida; el fallo no se presenta como ausencia de cursos. */
import '../sitio.js';
import { cargarCatalogo } from '../../recursos/catalogo-cursos/lector.js';
import { escribir } from '../idioma.js';
import { traducible } from '../textos.js';
import { REFERENCIA } from './referencia.js';
import { iniciarVista } from './vista.js';

const BASE = new URL('../../', import.meta.url);
const estado = document.querySelector('[data-cuenta]');
if (estado instanceof HTMLElement) {
  estado.hidden = false;
}
try {
  const catalogo = await cargarCatalogo(REFERENCIA, BASE, (peticion) => fetch(peticion));
  const raiz = document.querySelector('main.cursos');
  if (!(raiz instanceof HTMLElement)) {
    throw new Error('Falta la página de Cursos');
  }
  iniciarVista(raiz, catalogo);
} catch (error) {
  if (estado instanceof HTMLElement) {
    escribir(estado, traducible('catalogo.error'));
  }
  console.warn('La entrega de Cursos no está disponible o no es válida', error);
}
