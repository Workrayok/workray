/** El idioma y su alcance se presentan igual en el catálogo, la elección y el documento. */
import { idiomaClasificadoDelCurso, idiomasDelCurso } from '../../recursos/catalogo-cursos/lector.js';

/** @import { OfertaCatalogo } from '../../recursos/catalogo-cursos/lector.js' */
/** @typedef {import('../textos.js').Idioma} IdiomaInterfaz */
const TEXTOS = {
  es: {
    nombres: { es: 'Castellano', ca: 'Catalán', en: 'Inglés' },
    edicion: 'Idioma publicado para esta edición.',
    orientacion: 'Idioma orientativo · Lightkeeper. Confianza baja; confírmalo en la ficha.',
    breve: 'orientación Lightkeeper; confirma el idioma',
    video: 'Vídeo en catalán; subtítulos en castellano',
    norma: 'Según la norma general del proveedor; materiales de esta actividad sin comprobar.',
    normaBreve: 'norma general del proveedor',
  },
  ca: {
    nombres: { es: 'Castellà', ca: 'Català', en: 'Anglès' },
    edicion: 'Idioma publicat per a aquesta edició.',
    orientacion: 'Idioma orientatiu · Lightkeeper. Confiança baixa; confirma’l a la fitxa.',
    breve: 'orientació Lightkeeper; confirma l’idioma',
    video: 'Vídeo en català; subtítols en castellà',
    norma: 'Segons la norma general del proveïdor; materials d’aquesta activitat sense comprovar.',
    normaBreve: 'norma general del proveïdor',
  },
  en: {
    nombres: { es: 'Spanish', ca: 'Catalan', en: 'English' },
    edicion: 'Language published for this course run.',
    orientacion: 'Estimated language · Lightkeeper. Low confidence; confirm it on the course page.',
    breve: 'estimated by Lightkeeper; confirm the language',
    video: 'Video in Catalan; subtitles in Spanish',
    norma: 'According to the provider’s general terms; the materials for this activity have not been checked.',
    normaBreve: 'provider’s general terms',
  },
};

/** @param {string} codigo @param {IdiomaInterfaz} idioma */
export function nombreIdioma(codigo, idioma) {
  if (codigo === 'es' || codigo === 'ca' || codigo === 'en') {
    return TEXTOS[idioma].nombres[codigo];
  }
  try {
    return new Intl.DisplayNames([idioma === 'en' ? 'en-US' : idioma], { type: 'language' }).of(codigo) ?? codigo;
  } catch (error) {
    if (!(error instanceof RangeError)) {
      throw error;
    }
    return codigo;
  }
}

/** La norma distingue voz y subtítulos; una estimación siempre lleva su origen visible.
 * @param {OfertaCatalogo} oferta @param {IdiomaInterfaz} idioma
 */
export function presentarIdiomas(oferta, idioma) {
  const valores = idiomasDelCurso(oferta).filter((codigo) => codigo !== 'no-indicado');
  const valor = valores.length ? valores.map((codigo) => nombreIdioma(codigo, idioma)).join(', ') : null;
  const clasificacion = idiomaClasificadoDelCurso(oferta);
  const t = TEXTOS[idioma];
  if (clasificacion?.origen === 'faro') {
    return { valor, nota: t.orientacion, compacto: `${valor} · ${t.breve}` };
  }
  if (clasificacion?.alcance === 'norma-general') {
    return { valor: t.video, nota: t.norma, compacto: `${t.video} · ${t.normaBreve}` };
  }
  return { valor, nota: clasificacion ? t.edicion : '', compacto: valor };
}
