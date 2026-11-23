// Acciones públicas de Biblioteca desde hechos admitidos por su generador; no consulta fuentes remotas.
// La fecha de la última confirmación se enseña siempre: su edad solo avisa a quien mantiene los datos.
// Un enlace que falló en la última revisión sigue abierto, con un aviso: el fallo es del enlace, no del documento.
import { fechaNumerica, partesUtc } from './fechas.js';
import { alCambiarIdioma, escribir } from './idioma.js';
import { IDIOMA_DE_PARTIDA, idiomaActual, traducible } from './textos.js';

/** @import { Idioma } from './textos.js' */

/** La región con que se escribe la fecha de la última confirmación en cada idioma. @type {Record<Idioma, string>} */
const REGION_DEL_IDIOMA = { es: 'es-ES', ca: 'ca-ES', en: 'en-US' };

/** La URL y su confirmación son independientes para cada idioma. Un idioma sin enlace propio (el inglés: las lecturas
 * se publican en castellano y en catalán) usa el del castellano, con su confirmación.
 * @param {HTMLElement} enlace @param {Idioma} idioma
 */
function decision(enlace, idioma) {
  const propio = enlace.hasAttribute(`data-enlace-${idioma}`) || enlace.hasAttribute(`data-abrir-${idioma}`);
  const de = propio ? idioma : IDIOMA_DE_PARTIDA;
  const url = enlace.getAttribute(`data-enlace-${de}`) ?? enlace.getAttribute('data-enlace-es');
  const abrir = url !== null && enlace.getAttribute(`data-abrir-${de}`) === 'true';
  const captura = Date.parse(enlace.getAttribute(`data-comprobado-${de}`) ?? '');
  const comprobado = abrir && Number.isFinite(captura);
  const incidencia = abrir && enlace.hasAttribute(`data-incidencia-${de}`);
  return { url, abrir, captura, comprobado, incidencia };
}

/** La fecha de la última confirmación: las tablas de fechas.js escriben la numérica de castellano y catalán; el inglés
 * usa el orden de Estados Unidos. @param {number} captura @param {Idioma} idioma */
function fechaDeLaCaptura(captura, idioma) {
  if (idioma === 'en') {
    return new Intl.DateTimeFormat(REGION_DEL_IDIOMA.en, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(captura);
  }
  return fechaNumerica(partesUtc(captura));
}
/** @param {HTMLElement} enlace @param {HTMLElement} aviso
 * @param {ReturnType<typeof decision>} dato
 */
function mostrarDecision(enlace, aviso, dato) {
  if (dato.abrir && dato.url) {
    enlace.setAttribute('href', dato.url);
    enlace.removeAttribute('aria-disabled');
  } else {
    enlace.removeAttribute('href');
    enlace.setAttribute('aria-disabled', 'true');
  }
  aviso.hidden = dato.abrir && !dato.comprobado && !dato.incidencia;
  if (!dato.abrir) {
    escribir(aviso, traducible('biblioteca.enlace-no-disponible'));
    return;
  }
  const fecha = dato.comprobado ? fechaDeLaCaptura(dato.captura, idiomaActual()) : null;
  if (dato.incidencia) {
    escribir(
      aviso,
      fecha === null
        ? traducible('biblioteca.enlace-incidencia')
        : traducible('biblioteca.comprobado-con-incidencia', { fecha }),
    );
  } else if (fecha !== null) {
    escribir(aviso, traducible('biblioteca.comprobado', { fecha }));
  }
}

/** Conserva la ficha y distingue destino no seguro, desconocido, confirmado con su fecha e incidencia del enlace.
 * @param {ParentNode} raiz @param {Idioma} idioma
 */
function actualizarEnlacesBiblioteca(raiz, idioma) {
  for (const ficha of raiz.querySelectorAll('[data-lectura]')) {
    const enlace = ficha.querySelector('a[data-enlace-es]');
    const aviso = ficha.querySelector('[data-comprobacion-enlace]');
    if (!(enlace instanceof HTMLElement) || !(aviso instanceof HTMLElement)) {
      continue;
    }
    mostrarDecision(enlace, aviso, decision(enlace, idioma));
  }
}

/** Se actualiza al cambiar de idioma; no renueva fechas ni depende del reloj. */
export function iniciarEnlacesBiblioteca() {
  const actualizar = () => actualizarEnlacesBiblioteca(document, idiomaActual());
  actualizar();
  alCambiarIdioma(actualizar);
}
