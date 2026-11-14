// El diccionario inglés de la Biblioteca (web/idiomas/en/lecturas.js) se escribe a mano, porque datos/lecturas.json
// solo trae castellano y catalán. El generador no lo toca: esta pieza comprueba que sigue al castellano generado, para
// que una lectura nueva, una clave renombrada o un texto con otro marcador ({fecha}, {total}…) no pasen sin su inglés.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { esObjeto } from '../../../src/comun/json.ts';
import { IDIOMA_A_MANO } from './registro.ts';

/** El diccionario inglés, desde la raíz del producto. */
export const RUTA_DEL_INGLES = `web/idiomas/${IDIOMA_A_MANO}/lecturas.js`;

/** Lo que hay que comparar: el castellano recién generado y el inglés tal como está escrito. */
export interface ComparacionDelIngles {
  /** El tramo generado del diccionario castellano (clave → texto), ya ordenado como se escribe. */
  castellano: Readonly<Record<string, string>>;
  /** El diccionario inglés exportado por su módulo. */
  ingles: unknown;
  /** El texto del archivo inglés, para comprobar sus marcas. */
  archivo: string;
  /** Las marcas de inicio y fin del tramo, las mismas que llevan los diccionarios generados. */
  marcas: readonly [string, string];
}

/** Los marcadores de un texto ({fecha}, {total}…), ordenados: el inglés debe llevar los mismos que el castellano. */
function marcadores(texto: string): string {
  return [...texto.matchAll(/\{[^{}]+\}/g)]
    .map(([marcador]) => marcador)
    .sort()
    .join(' ');
}

/** Las claves que faltan o sobran en el inglés y, si son las mismas, si siguen otro orden. */
function diferenciasDeClaves(claves: string[], propias: string[]): string[] {
  const faltan = claves.filter((clave) => !propias.includes(clave));
  const sobran = propias.filter((clave) => !claves.includes(clave));
  const lista = (otras: string[]) => otras.map((clave) => `«${clave}»`).join(', ');
  if (faltan.length || sobran.length) {
    return [
      ...(faltan.length ? [`${RUTA_DEL_INGLES}: faltan en inglés ${lista(faltan)}`] : []),
      ...(sobran.length ? [`${RUTA_DEL_INGLES}: sobran ${lista(sobran)}`] : []),
    ];
  }
  return propias.some((clave, posicion) => clave !== claves[posicion])
    ? [`${RUTA_DEL_INGLES}: las claves no siguen el orden del castellano generado`]
    : [];
}

/** Los textos ingleses vacíos o con otros marcadores que su castellano. */
function diferenciasDeTextos(castellano: Readonly<Record<string, string>>, ingles: Record<string, unknown>): string[] {
  return Object.entries(castellano).flatMap(([clave, original]) => {
    const texto = ingles[clave];
    if (!Object.hasOwn(ingles, clave)) {
      return [];
    }
    if (typeof texto !== 'string' || !texto.trim()) {
      return [`${RUTA_DEL_INGLES}: «${clave}» está vacío`];
    }
    return marcadores(texto) === marcadores(original)
      ? []
      : [`${RUTA_DEL_INGLES}: «${clave}» no lleva los mismos marcadores que el castellano`];
  });
}

/**
 * Lo que separa el inglés del castellano generado: sus marcas, las claves que faltan o sobran, su orden, un texto vacío
 * y los marcadores de cada texto.
 *
 * @param comparacion - El castellano generado, el inglés y el texto de su archivo.
 * @returns Una frase por cada diferencia; vacía si el inglés está al día.
 */
export function diferenciasDelIngles({ castellano, ingles, archivo, marcas }: ComparacionDelIngles): string[] {
  const [inicio, fin] = marcas;
  const desde = archivo.indexOf(inicio);
  const sinMarcas =
    desde < 0 || archivo.indexOf(fin, desde) < 0
      ? [`${RUTA_DEL_INGLES}: faltan las marcas del tramo de Guías y Biblioteca`]
      : [];
  if (!esObjeto(ingles)) {
    return [...sinMarcas, `${RUTA_DEL_INGLES}: no exporta TEXTOS_LECTURAS como objeto`];
  }
  return [
    ...sinMarcas,
    ...diferenciasDeClaves(Object.keys(castellano), Object.keys(ingles)),
    ...diferenciasDeTextos(castellano, ingles),
  ];
}

/**
 * El diccionario inglés tal como está en el producto: lo que exporta su módulo y el texto del archivo.
 *
 * @param raiz - La raíz del producto.
 * @returns El diccionario exportado y el texto del archivo.
 */
async function leerIngles(raiz: string): Promise<{ ingles: unknown; archivo: string }> {
  const ruta = join(raiz, RUTA_DEL_INGLES);
  const modulo: unknown = await import(pathToFileURL(ruta).href);
  return { ingles: esObjeto(modulo) ? modulo.TEXTOS_LECTURAS : undefined, archivo: readFileSync(ruta, 'utf8') };
}

/**
 * Compara el inglés del producto con el castellano recién generado, ordenado por clave como se escribe.
 *
 * @param castellano - El diccionario castellano que da el registro.
 * @param marcas - Las marcas del tramo generado.
 * @param raiz - La raíz del producto.
 * @returns Una frase por diferencia; vacía si el inglés tiene las mismas claves, en el mismo orden, y los mismos
 * marcadores.
 */
export async function compararConElIngles(
  castellano: Readonly<Record<string, string>>,
  marcas: readonly [string, string],
  raiz: string,
): Promise<string[]> {
  const ordenado = Object.fromEntries(Object.entries(castellano).sort(([a], [b]) => (a < b ? -1 : Number(a > b))));
  return diferenciasDelIngles({ castellano: ordenado, ...(await leerIngles(raiz)), marcas });
}
