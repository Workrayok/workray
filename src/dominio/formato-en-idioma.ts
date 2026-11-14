// Cifras, listas y fechas del informe en el idioma de cada informe, con el idioma como primer argumento. Las reglas
// están en comun/formato.ts (coma decimal y «12,5 %» en castellano y catalán; «1,234.5», «12.5%» y «a, b, and c» en
// inglés); aquí solo se añade la fecha corta del informe, que en inglés lleva el mes en letras («Oct. 23, 2026») para
// que nadie lea el día como mes. Los euros se escriben igual que en el original: la cifra y «€».

import { fechaConBarras, fechaLarga, frase, lista, mesEnIdioma, numero, porcentaje } from '../comun/formato.ts';
import type { Idioma } from '../comun/idioma.ts';

/** Los meses ingleses abreviados con punto, como en la prensa de EE. UU. («Oct.»); los cortos van enteros («May»). */
const MESES_EN_CORTOS = Object.freeze([
  'Jan.',
  'Feb.',
  'Mar.',
  'Apr.',
  'May',
  'June',
  'July',
  'Aug.',
  'Sep.',
  'Oct.',
  'Nov.',
  'Dec.',
]);

/** Un número en la forma del idioma: «1.234,5» o «1,234.5». */
export function numeroEn(idioma: Idioma, valor: number, decimales = 0): string {
  return numero(valor, decimales, idioma);
}

/** Un porcentaje en la forma del idioma: «12,5 %» o «12.5%». */
export function porcentajeEn(idioma: Idioma, valor: number, decimales = 1): string {
  return porcentaje(valor, decimales, idioma);
}

/** Una enumeración: «a, b y c», «a, b i c» o «a, b, and c». */
export function listaEn(idioma: Idioma, elementos: readonly string[]): string {
  return lista(elementos, idioma);
}

/** Una lista como frase: en minúsculas y con la primera letra en mayúscula. */
export function fraseEn(idioma: Idioma, elementos: readonly string[]): string {
  return frase(elementos, idioma);
}

/**
 * Una fecha AAAA-MM-DD en la forma corta del informe: «23/10/2026» o, en inglés, «Oct. 23, 2026».
 *
 * @param idioma - Idioma del informe.
 * @param iso - Fecha AAAA-MM-DD.
 * @returns La fecha escrita.
 */
export function fechaEn(idioma: Idioma, iso: string): string {
  if (idioma !== 'en') {
    return fechaConBarras(iso, idioma);
  }
  // AAAA-MM-DD contiene los tres componentes; la forma es precondición de quien llama.
  const [anio, mes, dia] = iso.split('-').map(Number) as [number, number, number];
  return `${MESES_EN_CORTOS[mes - 1]} ${dia}, ${anio}`;
}

/** Una fecha AAAA-MM-DD en palabras: «23 de octubre de 2026» o «October 23, 2026». */
export function fechaLargaEn(idioma: Idioma, iso: string): string {
  return fechaLarga(iso, idioma);
}

/** Un mes escrito en castellano («junio»), en `idioma`; si no es un mes castellano, tal cual. */
export function mesEn(idioma: Idioma, mes: string): string {
  return mesEnIdioma(mes, idioma);
}
