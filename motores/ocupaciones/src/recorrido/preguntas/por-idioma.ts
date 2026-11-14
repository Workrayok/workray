// Un texto en cada idioma de la interfaz y la forma de elegirlo cuando un dato puede faltar en un idioma. Los textos
// propios del motor (textos.ts) están siempre en los tres; los datos (títulos de ESCO, etiquetas de grupo) pueden no
// tener aún versión inglesa o catalana, y entonces se muestra el original en castellano dicho, para que la interfaz
// lo marque con lang.

import type { Idioma } from './tipos.ts';

export type PorIdioma = Readonly<Record<Idioma, string>>;

/** Un texto propio del motor en castellano, catalán e inglés. */
export const t = (es: string, ca: string, en: string): PorIdioma => ({ es, ca, en });

/** Un texto y, si no está en el idioma pedido, el idioma en que está (el castellano de los datos). */
export interface TextoEnIdioma {
  readonly texto: string;
  readonly idioma?: Idioma;
}

/**
 * La marca del castellano de respaldo: solo en inglés. En catalán el respaldo ya se mostraba sin marca y las
 * respuestas del motor en castellano y catalán no cambian de forma.
 */
function marcaDelRespaldo(idioma: Idioma): { idioma?: Idioma } {
  return idioma === 'en' ? { idioma: 'es' } : {};
}

/** Un dato con su castellano y, si las hay, sus versiones en catalán e inglés (los de atributos.json). */
interface DatoPorIdioma {
  readonly es: string;
  readonly ca?: string;
  readonly en?: string;
}

/**
 * Un dato en el idioma pedido o, si no lo tiene, en castellano dicho. El catalán de los datos ya viene completado con
 * el castellano desde su generador; el inglés, solo donde hay una fuente inglesa.
 *
 * @param dato - El dato por idiomas.
 * @param idioma - El idioma pedido.
 * @returns El texto y, si es el castellano de respaldo en inglés, `idioma: 'es'`.
 */
export function datoEnIdioma(dato: DatoPorIdioma, idioma: Idioma): TextoEnIdioma {
  const texto = dato[idioma];
  return texto ? { texto } : { texto: dato.es, ...marcaDelRespaldo(idioma) };
}

/** Dónde va el título de una ocupación en cada idioma. */
const CAMPO_DEL_TITULO = { es: 'titulo', ca: 'tituloCa', en: 'tituloEn' } as const;

/** Lo que se sabe del título de una ocupación: el castellano y, si los hay, el catalán y el inglés. */
interface TitulosDeOcupacion {
  readonly titulo?: string | undefined;
  readonly tituloCa?: string | undefined;
  readonly tituloEn?: string | undefined;
}

/**
 * El título de una ocupación en el idioma pedido; si no lo tiene, el castellano dicho. Undefined si no tiene título.
 *
 * @param o - La ocupación, si la hay.
 * @param idioma - El idioma pedido.
 * @returns El título y, si es el castellano de respaldo en inglés, su idioma.
 */
export function tituloEnIdioma(o: TitulosDeOcupacion | undefined, idioma: Idioma): TextoEnIdioma | undefined {
  const propio = o?.[CAMPO_DEL_TITULO[idioma]];
  if (propio) {
    return { texto: propio };
  }
  return o?.titulo ? { texto: o.titulo, ...marcaDelRespaldo(idioma) } : undefined;
}

/**
 * El idioma en que leen lo escrito los vectores, el clasificador y la fusión, que trabajan en castellano y catalán. En
 * inglés, lo escrito suele llegar al motor ya pasado al castellano por el Keeper, y se lee como castellano. El buscador
 * recibe el idioma de la página y, sin el Keeper, también lee el inglés (busqueda/ingles.ts); con un texto leído solo
 * en inglés, la pantalla no usa los vectores ni el clasificador (recorrido/pantalla/previa-fusion.ts).
 *
 * @param idioma - El idioma de la interfaz.
 * @returns El idioma con que se lee el texto.
 */
export function idiomaDeEntrada(idioma: Idioma): 'es' | 'ca' {
  return idioma === 'ca' ? 'ca' : 'es';
}
