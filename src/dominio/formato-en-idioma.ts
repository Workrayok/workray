// Cifras, listas y fechas del informe en el idioma de cada informe. El castellano y el catalán comparten la forma
// española de comun/formato.ts (coma decimal, punto de miles, «12,5 %»); el inglés usa la forma de en-US («1,234.5»,
// «12.5%», «a, b, and c», «Oct 23, 2026»). Los euros se escriben igual que en el original: la cifra y «€».
// Las fechas inglesas llevan el mes en letras para que nadie lea el día como mes.

import { fechaConBarras, fechaLarga, frase, lista, mesEnIdioma, numero, porcentaje } from '../comun/formato.ts';
import type { Idioma } from '../comun/idioma.ts';
import { MESES } from '../comun/meses.ts';

/** Los meses en inglés, en el orden de MESES. */
const MESES_EN = Object.freeze([
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]);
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

/** AAAA-MM-DD en sus tres números; la forma es precondición de quien llama. */
function partes(iso: string): [anio: number, mes: number, dia: number] {
  return iso.split('-').map(Number) as [number, number, number];
}

/**
 * Un número en la forma del idioma: «1.234,5» en castellano y catalán, «1,234.5» en inglés.
 *
 * @param idioma - Idioma del informe.
 * @param valor - Número finito.
 * @param decimales - Cifras decimales, entero entre 0 y 20.
 * @returns El número escrito.
 */
export function numeroEn(idioma: Idioma, valor: number, decimales = 0): string {
  if (idioma !== 'en') {
    return numero(valor, decimales);
  }
  return valor.toLocaleString('en-US', {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
    useGrouping: 'always',
  });
}

/**
 * Un porcentaje en la forma del idioma: «12,5 %» (con espacio de no separación) o, en inglés, «12.5%».
 *
 * @param idioma - Idioma del informe.
 * @param valor - Porcentaje en puntos (12,5 para el 12,5 %).
 * @param decimales - Cifras decimales.
 * @returns La cifra con su signo.
 */
export function porcentajeEn(idioma: Idioma, valor: number, decimales = 1): string {
  return idioma === 'en' ? `${numeroEn(idioma, valor, decimales)}%` : porcentaje(valor, decimales);
}

/**
 * Una enumeración: «a, b y c», «a, b i c» o, en inglés, «a and b» y «a, b, and c» (con la coma de serie del inglés
 * estadounidense).
 *
 * @param idioma - Idioma del informe.
 * @param elementos - Elementos definidos, en su orden.
 * @returns La enumeración; vacía si no hay elementos.
 */
export function listaEn(idioma: Idioma, elementos: readonly string[]): string {
  if (idioma !== 'en') {
    return lista(elementos, idioma);
  }
  if (elementos.length <= 2) {
    return elementos.join(' and ');
  }
  return `${elementos.slice(0, -1).join(', ')}, and ${elementos.at(-1)}`;
}

/**
 * Una lista como frase: en minúsculas y con la primera letra en mayúscula.
 *
 * @param idioma - Idioma del informe.
 * @param elementos - Elementos definidos, en su orden.
 * @returns La frase.
 */
export function fraseEn(idioma: Idioma, elementos: readonly string[]): string {
  if (idioma !== 'en') {
    return frase(elementos, idioma);
  }
  const texto = listaEn(
    idioma,
    elementos.map((elemento) => elemento.toLowerCase()),
  );
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/**
 * Una fecha AAAA-MM-DD en la forma corta de las citas: «23/10/2026» o, en inglés, «Oct. 23, 2026».
 *
 * @param idioma - Idioma del informe.
 * @param iso - Fecha AAAA-MM-DD.
 * @returns La fecha escrita.
 */
export function fechaEn(idioma: Idioma, iso: string): string {
  if (idioma !== 'en') {
    return fechaConBarras(iso);
  }
  const [anio, mes, dia] = partes(iso);
  return `${MESES_EN_CORTOS[mes - 1]} ${dia}, ${anio}`;
}

/**
 * Una fecha AAAA-MM-DD en palabras: «23 de octubre de 2026» o, en inglés, «October 23, 2026».
 *
 * @param idioma - Idioma del informe.
 * @param iso - Fecha AAAA-MM-DD con un mes entre 01 y 12.
 * @returns La fecha en palabras.
 */
export function fechaLargaEn(idioma: Idioma, iso: string): string {
  if (idioma !== 'en') {
    return fechaLarga(iso, idioma);
  }
  const [anio, mes, dia] = partes(iso);
  return `${MESES_EN[mes - 1]} ${dia}, ${anio}`;
}

/**
 * Un mes escrito en castellano («junio»), en `idioma`; si no es un mes castellano, tal cual.
 *
 * @param idioma - Idioma de destino.
 * @param mes - Nombre del mes en castellano.
 * @returns El mes en `idioma`.
 */
export function mesEn(idioma: Idioma, mes: string): string {
  if (idioma !== 'en') {
    return mesEnIdioma(mes, idioma);
  }
  const posicion = MESES.indexOf(mes.toLowerCase());
  return posicion < 0 ? mes : (MESES_EN[posicion] as string);
}
