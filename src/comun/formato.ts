// Formato en castellano: números, porcentajes, listas y fechas. En catalán los números se escriben
// igual (coma decimal, punto de miles y espacio de no separación antes de «%»); cambian la «y» de las listas y los
// meses de las fechas. En inglés se sigue el uso americano (DIRECCION.md): punto decimal y coma de miles, «%» pegado a
// la cifra, coma antes de la «and» final y fechas «September 27, 2026» o «09/27/2026».

import type { Idioma } from './idioma.ts';
import { MESES } from './meses.ts';

/** Los meses en catalán, en el mismo orden. */
const MESES_CA = Object.freeze([
  'gener',
  'febrer',
  'març',
  'abril',
  'maig',
  'juny',
  'juliol',
  'agost',
  'setembre',
  'octubre',
  'novembre',
  'desembre',
]);
/** Los meses en inglés, en el mismo orden: en inglés siempre llevan mayúscula. */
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
/** El idioma de Intl con que se escriben las cifras: el catalán las escribe como el castellano. */
const LOCALE_DE_CIFRAS: Readonly<Record<Idioma, string>> = { es: 'es-ES', ca: 'es-ES', en: 'en-US' };
/** La conjunción antes del último elemento de una lista. */
const CONJUNCION: Readonly<Record<Idioma, string>> = { es: 'y', ca: 'i', en: 'and' };
/** La forma de la «y» castellana ante el sonido /i/ (RAE): «física e informática», «madre e hija». */
const CONJUNCION_ANTE_I = 'e';
/** Empieza por el sonido /i/: «i», «í» o «hi», con o sin mayúscula. */
const EMPIEZA_POR_I = /^h?[ií]/iu;
/** «hi» seguida de vocal forma diptongo y no suena /i/: «agua y hielo», «cobre y hierro». */
const DIPTONGO_CON_HACHE = /^h[ií][aeouáéóú]/iu;
/**
 * El espacio entre una cifra y «%»: de no separación (U+00A0), como pide la RAE, para que «7,9» y «%» nunca queden en
 * líneas distintas.
 */
const ESPACIO_ANTES_DEL_PORCENTAJE = '\u00a0';

/** «de» delante de un mes catalán o, si empieza por vocal, «d’» (IEC): «de juny», «d’abril». */
function deMesCatalan(mes: string): string {
  return /^[aeiou]/.test(mes) ? `d’${mes}` : `de ${mes}`;
}

/**
 * La conjunción que va delante de `siguiente`: en castellano, «e» ante el sonido /i/ y «y» en los demás casos; en
 * catalán, siempre «i».
 *
 * @param siguiente - Elemento que sigue a la conjunción, tal como se escribe.
 * @param idioma - Idioma de la lista.
 * @returns «y», «e» o «i».
 */
function conjuncion(siguiente: string, idioma: Idioma): string {
  const suenaI = EMPIEZA_POR_I.test(siguiente) && !DIPTONGO_CON_HACHE.test(siguiente);
  return idioma === 'es' && suenaI ? CONJUNCION_ANTE_I : CONJUNCION[idioma];
}

/**
 * Escribe un número con coma decimal y punto de miles, siempre con `decimales` cifras: «1.234,5».
 *
 * @param valor - Número que se escribe; finito.
 * @param decimales - Cifras decimales, entero entre 0 y 20.
 * @param idioma - Idioma del texto: en inglés, «1,234.5».
 * @returns El número escrito en la forma del idioma.
 */
export function numero(valor: number, decimales = 0, idioma: Idioma = 'es'): string {
  return valor.toLocaleString(LOCALE_DE_CIFRAS[idioma], {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
    // Por defecto, es-ES no agrupa los números de 4 cifras («1234»): así todos llevan punto de miles.
    useGrouping: 'always',
  });
}

/**
 * Escribe un porcentaje con un espacio de no separación antes del signo: «12,5 %». En inglés, sin espacio: «12.5%».
 *
 * @param valor - Porcentaje en puntos (12,5 para el 12,5 %), no en tanto por uno.
 * @param decimales - Cifras decimales, entero entre 0 y 20.
 * @param idioma - Idioma del texto.
 * @returns La cifra con su signo «%».
 */
export function porcentaje(valor: number, decimales = 1, idioma: Idioma = 'es'): string {
  const espacio = idioma === 'en' ? '' : ESPACIO_ANTES_DEL_PORCENTAJE;
  return `${numero(valor, decimales, idioma)}${espacio}%`;
}

/**
 * Escribe una enumeración con comas y la conjunción antes del último elemento: «a, b y c», «física e informática» (en
 * catalán, «a, b i c»).
 *
 * @param partes - Lista de elementos definidos, sin huecos, en el orden en que se escriben.
 * @param idioma - Idioma de la lista.
 * @returns La enumeración; vacía si no hay elementos.
 */
export function lista(partes: readonly string[], idioma: Idioma = 'es'): string {
  if (partes.length <= 1) {
    return partes.join('');
  }
  // La lista contiene elementos definidos y esta rama tiene al menos dos.
  const ultima = partes[partes.length - 1] as string;
  // La coma de serie del inglés americano: «a, b, and c», pero «a and b».
  const comaFinal = idioma === 'en' && partes.length > 2 ? ',' : '';
  return `${partes.slice(0, -1).join(', ')}${comaFinal} ${conjuncion(ultima, idioma)} ${ultima}`;
}

/**
 * Escribe una lista en minúsculas con la primera letra en mayúscula: «Concertar citas y atender llamadas».
 *
 * @param partes - Lista de elementos definidos, sin huecos, en el orden en que se escriben.
 * @param idioma - Idioma de la lista.
 * @returns La lista como frase.
 */
export function frase(partes: readonly string[], idioma: Idioma = 'es'): string {
  const texto = lista(
    partes.map((parte) => parte.toLowerCase()),
    idioma,
  );
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/**
 * Escribe una fecha AAAA-MM-DD como DD/MM/AAAA, la forma de las citas: «2026-10-07» → «07/10/2026». En inglés,
 * MM/DD/AAAA, la forma americana: «10/07/2026».
 *
 * @param iso - Fecha en la forma AAAA-MM-DD.
 * @param idioma - Idioma del texto.
 * @returns La misma fecha con barras, en el orden del idioma.
 */
export function fechaConBarras(iso: string, idioma: Idioma = 'es'): string {
  const [anio, mes, dia] = iso.split('-');
  return idioma === 'en' ? `${mes}/${dia}/${anio}` : `${dia}/${mes}/${anio}`;
}

/**
 * Escribe una fecha AAAA-MM-DD en palabras: «27 de septiembre de 2026» (en catalán, «27 de setembre de 2026»; en
 * inglés, «September 27, 2026»).
 *
 * @param iso - Fecha en la forma AAAA-MM-DD, con un mes entre 01 y 12.
 * @param idioma - Idioma del texto.
 * @returns La fecha en palabras.
 */
export function fechaLarga(iso: string, idioma: Idioma = 'es'): string {
  // AAAA-MM-DD contiene los tres componentes; la forma es precondición del consumidor.
  const [anio, mes, dia] = iso.split('-').map(Number) as [number, number, number];
  if (idioma === 'ca') {
    // El mes 01–12 del contrato selecciona uno de los doce nombres definidos.
    return `${dia} ${deMesCatalan(MESES_CA[mes - 1] as string)} de ${anio}`;
  }
  if (idioma === 'en') {
    return `${MESES_EN[mes - 1]} ${dia}, ${anio}`;
  }
  return `${dia} de ${MESES[mes - 1]} de ${anio}`;
}

/**
 * Traduce un mes escrito en castellano («junio») a `idioma`; si no se reconoce, lo deja tal cual.
 *
 * @param mes - Nombre del mes en castellano, con cualquier mayúscula.
 * @param idioma - Idioma de destino.
 * @returns El mes en `idioma`, o `mes` si no es un mes castellano.
 */
export function mesEnIdioma(mes: string, idioma: Idioma): string {
  const posicion = MESES.indexOf(mes.toLowerCase());
  if (idioma === 'es' || posicion < 0) {
    return mes;
  }
  // indexOf encontró un mes; las tres tablas tienen doce elementos en el mismo orden.
  return (idioma === 'en' ? MESES_EN : MESES_CA)[posicion] as string;
}
