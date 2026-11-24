// «Probar un ejemplo», en la barra del paso 1: deja en la caja lo que contaría una enfermera de noche, para que quien
// llega sin saber qué contar vea cómo responde Workray. Solo escribe en la caja: lo envía la persona, si quiere, como
// cualquier cosa que escriba, y puede cambiarlo antes. Se ofrece al empezar cada conversación con la caja vacía y se
// retira en cuanto la persona escribe, envía o lo usa: a partir de ahí ya no ayuda y ocuparía sitio en la barra.
// La hoja de la barra lo enseña solo en el paso 1 (estilos/recorrido/barra-de-escritura.css), como la foto del Keeper.
//
// El ejemplo es el que sabe leer quien lo va a leer. En castellano y en catalán, el motor lee el relato entero; en
// inglés, lo lee el Keeper, y sin él el motor solo lee el nombre del trabajo o una frase corta: entonces el ejemplo es
// la frase corta (keeper/ui/understood.js, keeperAsksForFewWords). Si la persona cambia la elección de la IA o el
// idioma con el ejemplo aún intacto en la caja, se cambia por el que toca: enviado tal cual, acertaría el otro lector.

import { porId } from '../dom.js';
import { keeperAsksForFewWords, watchFewWords } from '../keeper/ui/intake.js';
import { texto } from '../textos.js';
import { anadirAlBorrador, ponerTexto, textoEnLaBarra, vaciarBarra } from './compositor.js';

/** El ejemplo que «Probar un ejemplo» dejó en la caja, mientras la persona no lo toque; null si no hay ninguno. */
let puesto = /** @type {string | null} */ (null);

/** El botón de recorrido.html, oculto sin JavaScript. */
function boton() {
  return porId('probar-ejemplo', HTMLButtonElement);
}

/**
 * El ejemplo que toca ahora, en el idioma de la página: la frase corta si Workray pide pocas palabras; si no, el
 * relato.
 * @returns {string}
 */
function ejemploQueToca() {
  return texto(keeperAsksForFewWords() ? 'recorrido.ejemplo.corto' : 'recorrido.ejemplo.relato');
}

/** Retira el ejemplo hasta la próxima conversación; lo que haya en la caja ya es de la persona. */
function retirar() {
  boton().hidden = true;
  puesto = null;
}

/** Deja el ejemplo que toca en la caja, con el cursor al final. No envía nada. */
function usar() {
  retirar();
  anadirAlBorrador(ejemploQueToca());
  puesto = textoEnLaBarra();
}

/** Con el ejemplo intacto en la caja, lo cambia por el que toca ahora, sin mover el foco. */
function cambiarSiToca() {
  if (puesto === null || textoEnLaBarra() !== puesto) {
    return;
  }
  const toca = ejemploQueToca();
  if (toca !== puesto) {
    vaciarBarra();
    ponerTexto(toca);
    puesto = textoEnLaBarra();
  }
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
 * Conecta el botón, lo retira con lo primero que la persona escriba o envíe y sigue la elección de la IA y el idioma.
 * @returns {void}
 */
export function iniciarEjemplo() {
  boton().addEventListener('click', usar);
  porId('mensaje').addEventListener('input', retirar);
  porId('compositor').addEventListener('submit', retirar);
  watchFewWords(cambiarSiToca);
}
