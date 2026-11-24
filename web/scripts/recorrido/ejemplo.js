// «Probar un ejemplo», en la barra del paso 1: deja en la caja el relato de una enfermera de noche, para que quien
// llega sin saber qué contar vea cómo responde Workray. Solo escribe en la caja: lo envía la persona, si quiere, como
// cualquier cosa que escriba, y puede cambiarlo antes. Se ofrece al empezar cada conversación con la caja vacía y se
// retira en cuanto la persona escribe, envía o lo usa: a partir de ahí ya no ayuda y ocuparía sitio en la barra.
// La hoja de la barra lo enseña solo en el paso 1 (estilos/recorrido/barra-de-escritura.css), como la foto del Keeper.

import { porId } from '../dom.js';
import { texto } from '../textos.js';
import { anadirAlBorrador, textoEnLaBarra } from './compositor.js';

/** El botón de recorrido.html, oculto sin JavaScript. */
function boton() {
  return porId('probar-ejemplo', HTMLButtonElement);
}

/** Retira el ejemplo hasta la próxima conversación. */
function retirar() {
  boton().hidden = true;
}

/** Deja el relato de ejemplo en la caja, en el idioma de la página, con el cursor al final. No envía nada. */
function usar() {
  retirar();
  anadirAlBorrador(texto('recorrido.ejemplo.relato'));
}

/**
 * Ofrece el ejemplo si la caja está vacía. Lo llama quien empieza (o vuelve a empezar) la conversación: lo que la
 * persona tuviera escrito no se pisa, y entonces el ejemplo no hace falta.
 * @returns {void}
 */
export function ofrecerEjemplo() {
  boton().hidden = textoEnLaBarra().trim() !== '';
}

/**
 * Conecta el botón y lo retira con lo primero que la persona escriba o envíe.
 * @returns {void}
 */
export function iniciarEjemplo() {
  boton().addEventListener('click', usar);
  porId('mensaje').addEventListener('input', retirar);
  porId('compositor').addEventListener('submit', retirar);
}
