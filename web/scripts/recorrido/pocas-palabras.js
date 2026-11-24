// El saludo del paso 1 con lo que pide la barra. En inglés y sin IA, Workray pide pocas palabras: sin el Keeper, el
// motor lee el inglés como el nombre de un trabajo o una frase corta, no como un relato (keeper/ui/understood.js,
// keeperAsksForFewWords). Entonces la barra lo dice en su marcador y, bajo el saludo, se ofrece al lado la
// clasificación oficial, que no usa IA. Con el Keeper, la persona lo cuenta con sus palabras; en castellano y en
// catalán, el motor lee el relato entero y nada cambia. Si la persona cambia la elección de la IA (o el idioma) antes
// de su primer mensaje, la barra y la oferta pasan a lo que toca; después, cada paso pone su barra y sus respuestas.

import { keeperAsksForFewWords, watchFewWords } from '../keeper/ui/intake.js';
import { hayMensajeDeLaPersona } from '../marcas-del-recorrido.js';
import { traducible } from '../textos.js';
import { ofrecerSugerencias } from './conversacion.js';
import { PASO_RELATO } from './navegacion.js';
import { hayPeticionEnCurso } from './pagina.js';
import { saludar } from './saludo.js';

/** @import { Traducible } from '../textos.js' */

const BUSCAR_EN_LA_CLASIFICACION = traducible('recorrido.explorar.buscar');
/** Si la barra pide pocas palabras desde el último saludo o el último cambio. */
let pide = false;
/** Lo que el paso de la ocupación da para seguir la elección; null hasta el primer saludo. */
let paso = /** @type {{ ponerLaBarra: () => void, explorar: () => void } | null} */ (null);

/**
 * El marcador de la barra cuando la persona cuenta a qué se dedica.
 * @returns {Traducible}
 */
export function marcadorDelRelato() {
  return traducible(
    keeperAsksForFewWords() ? 'recorrido.compositor.ocupacion.marcador-corto' : 'recorrido.saludo.pregunta',
  );
}

/**
 * La clasificación oficial bajo el saludo si se piden pocas palabras; si se dejan de pedir, la retira. Si no se piden
 * ni se pedían, no toca las respuestas.
 * @param {() => void} explorar
 */
function ofrecerLaClasificacion(explorar) {
  const antes = pide;
  pide = keeperAsksForFewWords();
  if (pide || antes) {
    ofrecerSugerencias(pide ? [{ texto: BUSCAR_EN_LA_CLASIFICACION, accion: explorar }] : []);
  }
}

/** Si Workray espera aún el primer mensaje de la persona, en el paso 1 y sin nada pedido. */
function esperandoElPrimerMensaje() {
  return document.body.dataset.paso === String(PASO_RELATO) && !hayMensajeDeLaPersona() && !hayPeticionEnCurso();
}

/** La elección de la IA o el idioma han podido cambiar: si cambia lo que se pide, la barra y la oferta lo siguen. */
function alCambiarLaEleccion() {
  if (paso && keeperAsksForFewWords() !== pide && esperandoElPrimerMensaje()) {
    paso.ponerLaBarra();
    ofrecerLaClasificacion(paso.explorar);
  }
}

/**
 * Workray saluda (saludo.js) y, debajo, ofrece la clasificación oficial si se piden pocas palabras. Desde el primer
 * saludo sigue la elección de la IA y el idioma.
 * @param {Parameters<typeof saludar>[0]} opciones Las del saludo.
 * @param {() => void} ponerLaBarra Vuelve a poner la barra del paso, con marcadorDelRelato.
 * @param {() => void} explorar Abre la clasificación oficial.
 * @returns {void}
 */
export function saludarConLaEntrada(opciones, ponerLaBarra, explorar) {
  if (!paso) {
    watchFewWords(alCambiarLaEleccion);
  }
  paso = { ponerLaBarra, explorar };
  saludar(opciones);
  ofrecerLaClasificacion(explorar);
}
