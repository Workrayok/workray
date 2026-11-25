// El acceso a la muestra del panel desde la cabecera de la portada (inicio.html). El enlace lleva al panel; con
// JavaScript, antes abre un diálogo cuadrado donde se ve, una sola vez, cómo se escriben el usuario y la contraseña de
// ejemplo, «Sesión iniciada», y entonces se abre el panel. Sin JavaScript el enlace abre el panel directamente.
//
// El diálogo es <dialog> modal: el navegador retiene el foco dentro, Escape lo cierra y el resto de la página queda
// inerte. Cerrarlo cancela la simulación y no abre nada. Con prefers-reduced-motion todo aparece de una vez.

import './sitio.js';
import { porId, pulsaFuera } from './dom.js';
import { escribir } from './idioma.js';
import { simularAcceso } from './panel-muestra/acceso.js';
import { texto, traducible } from './textos.js';

/** @import { Paso } from './panel-muestra/acceso.js' */

const enlace = porId('acceso-muestra', HTMLAnchorElement);
const dialogo = porId('acceso-muestra-dialogo', HTMLDialogElement);
const cerrar = porId('acceso-muestra-cerrar', HTMLButtonElement);
const usuario = porId('acceso-muestra-usuario');
const clave = porId('acceso-muestra-clave');
const confirmacion = porId('acceso-muestra-confirmacion');
const sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)');

/**
 * La simulación en curso: se cancela al cerrar el diálogo.
 * @type {AbortController | null}
 */
let enCurso = null;

/**
 * Escribe un paso de la simulación en el diálogo. «Sesión iniciada» se anuncia (role="status").
 * @param {Paso} paso El paso.
 * @returns {void}
 */
function pintar(paso) {
  usuario.textContent = paso.usuario;
  clave.textContent = paso.clave;
  escribir(confirmacion, paso.iniciada ? traducible('muestra.acceso.iniciada') : '');
  dialogo.classList.toggle('acceso-muestra-iniciada', paso.iniciada);
}

/**
 * Deja el diálogo vacío y cancela lo que estuviera en curso.
 * @returns {void}
 */
function reiniciar() {
  enCurso?.abort();
  enCurso = null;
  pintar({ usuario: '', clave: '', iniciada: false });
}

enlace.addEventListener('click', (evento) => {
  evento.preventDefault();
  reiniciar();
  dialogo.showModal();
  enCurso = new AbortController();
  void simularAcceso({
    usuario: texto('muestra.acceso.usuario-valor'),
    conMovimiento: !sinMovimiento.matches,
    pintar,
    abrir: (destino) => {
      if (dialogo.open) {
        window.location.assign(destino);
      }
    },
    senal: enCurso.signal,
  });
});

cerrar.addEventListener('click', () => dialogo.close());
dialogo.addEventListener('click', (evento) => {
  if (pulsaFuera(dialogo, evento)) {
    dialogo.close();
  }
});
dialogo.addEventListener('close', () => {
  if (!dialogo.open) {
    reiniciar();
  }
});
// Al volver atrás desde el panel, el navegador puede restaurar la portada tal como estaba: con el diálogo abierto y la
// sesión «iniciada». Se cierra para que la portada vuelva a empezar.
window.addEventListener('pageshow', (evento) => {
  if (evento.persisted && dialogo.open) {
    dialogo.close();
  }
});
