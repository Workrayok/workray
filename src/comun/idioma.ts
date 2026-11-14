// Los códigos de idioma admitidos y sus valores por defecto, compartidos por validación y dominio.
// Dos papeles con los mismos códigos: Idioma es el idioma de la interfaz y de la respuesta, el que elige la persona;
// IdiomaDeDato es el idioma en que está escrito un texto concreto (un original del paquete, una traducción o una tarea
// de la OIT). Un código nombra siempre la misma lengua en los dos papeles: 'en' es el inglés tanto si lo elige la
// persona como si es el original de un dato. Cuando el idioma de un dato no coincide con el de la respuesta, el texto
// se muestra en su original marcado con lang.

import { IDIOMAS, type Idioma } from '../../compartido/contratos/idioma.ts';

export { IDIOMAS, type Idioma };

/**
 * El idioma en que está escrito un dato. Admite los mismos códigos que la interfaz: los datos oficiales del paquete
 * están en castellano, sus traducciones en catalán y las tareas y títulos de la OIT también en inglés.
 */
export type IdiomaDeDato = Idioma;

/** El idioma de partida de las respuestas que no piden otro. Con tipo literal, para poder excluirlo de Idioma. */
export const IDIOMA_POR_DEFECTO = 'es' satisfies Idioma;

/** El idioma en que están los datos oficiales del paquete (los títulos y los textos de origen). */
export const IDIOMA_DE_LOS_DATOS = 'es' satisfies Idioma;

/**
 * Si un valor que llega de fuera es un idioma de la interfaz.
 *
 * @param valor - Cualquier valor que llegue de fuera.
 * @returns Si es un idioma de la interfaz.
 */
export function esIdioma(valor: unknown): valor is Idioma {
  return IDIOMAS.some((idioma) => idioma === valor);
}
