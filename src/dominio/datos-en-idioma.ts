// Los datos oficiales en el idioma pedido: el nombre oficial o la traducción si existe y, si no, el texto en su idioma
// original, dicho. Nunca un hueco. Los títulos de la CIUO-08, la CNO-11 y ESCO y los textos de las tareas están en
// castellano en el paquete. En catalán, `datos.catalan` (opcional) lleva los nombres oficiales de los grupos (Idescat)
// y las traducciones con IA de las ocupaciones ESCO y de las tareas. En inglés, `datos.ingles` (opcional) lleva textos
// oficiales: los títulos de los grupos de 4 cifras y las tareas de la OIT y las etiquetas de ESCO; solo el nombre corto
// de las tareas es una traducción. La CNO-11 no tiene nombres oficiales en inglés: se enseña en castellano, marcado,
// porque traducirla o ponerle el nombre de un grupo ISCO-08 parecido sería decir un nombre oficial que no existe.

import { IDIOMA_DE_LOS_DATOS, type Idioma, type IdiomaDeDato } from '../comun/idioma.ts';
import type { Datos } from './tipos-paquete.ts';

/** Un texto de los datos y el idioma en que está. `oficial`: en ese idioma es un texto oficial, no una traducción. */
export interface DatoEnIdioma {
  texto: string;
  idioma: IdiomaDeDato;
  oficial?: true;
}

/** Los textos de una tarea oficial que se pueden pedir en otro idioma, con los nombres de sus traducciones. */
export type CampoDeTarea = 'corto' | 'texto' | 'ia_podria' | 'lo_tuyo';

/** Dónde está cada campo en los textos en castellano del paquete (`datos.textos.tareas`). */
const CAMPO_EN_CASTELLANO = { corto: 'corto', texto: 'texto_es', ia_podria: 'ia_podria', lo_tuyo: 'lo_tuyo' } as const;

/** El original, en el idioma de los datos. */
const original = (texto: string): DatoEnIdioma => ({ texto, idioma: IDIOMA_DE_LOS_DATOS });

/** La traducción de un texto, si se pide un idioma que no es el de los datos y la hay; si no, el original. */
function traduccionOOriginal(traduccion: string | undefined, castellano: string, idioma: Idioma): DatoEnIdioma {
  if (idioma !== IDIOMA_DE_LOS_DATOS && traduccion) {
    return { texto: traduccion, idioma };
  }
  return original(castellano);
}

/** El texto oficial en `idioma`, si se pide un idioma que no es el de los datos y lo hay; si no, null. */
function oficialEn(oficial: string | undefined, idioma: Idioma): DatoEnIdioma | null {
  return idioma !== IDIOMA_DE_LOS_DATOS && oficial ? { texto: oficial, idioma, oficial: true } : null;
}

/** El nombre oficial de un grupo ISCO-08 en `idioma`: el del Idescat en catalán y el de la OIT en inglés. */
function grupoIscoOficial(datos: Datos, codigo: string, idioma: Idioma): string | undefined {
  if (idioma === 'ca') {
    return datos.catalan?.grupos[codigo];
  }
  return idioma === 'en' ? datos.ingles?.grupos[codigo] : undefined;
}

/**
 * El título de un grupo ISCO-08 (de 1 a 4 cifras) en `idioma`, o null si el código no existe. En catalán, el nombre
 * oficial de la CIUO-2008 (ca) del Idescat; en inglés, el de la OIT, que solo está para los grupos de 4 cifras: los de
 * 1 a 3 cifras se enseñan en castellano.
 *
 * @param datos - El paquete de datos.
 * @param codigo - El código ISCO-08.
 * @param idioma - El idioma pedido.
 * @returns El título y su idioma, o null.
 */
export function tituloIscoEn(datos: Datos, codigo: string, idioma: Idioma): DatoEnIdioma | null {
  const castellano = datos.clasificaciones.isco08_es[codigo];
  if (castellano === undefined) {
    return null;
  }
  return oficialEn(grupoIscoOficial(datos, codigo, idioma), idioma) ?? original(castellano);
}

/**
 * El título de un grupo CNO-11 en `idioma`, o null si el código no existe. En catalán, el nombre oficial de la
 * CCO-2011 (ca) si le corresponde uno solo; en cualquier otro caso, también en inglés, el castellano oficial.
 *
 * @param datos - El paquete de datos.
 * @param codigo - El código CNO-11.
 * @param idioma - El idioma pedido.
 * @returns El título y su idioma, o null.
 */
export function tituloCnoEn(datos: Datos, codigo: string, idioma: Idioma): DatoEnIdioma | null {
  const castellano = datos.clasificaciones.cno11[codigo]?.titulo;
  if (castellano === undefined) {
    return null;
  }
  const catalan = idioma === 'ca' ? datos.catalan?.grupos_cno11?.[codigo] : undefined;
  return oficialEn(catalan, idioma) ?? original(castellano);
}

/**
 * El título de una ocupación ESCO que existe, en `idioma`: en inglés, su etiqueta oficial de ESCO; en catalán, la
 * traducción con IA.
 *
 * @param datos - El paquete de datos.
 * @param esco - El código ESCO, que existe.
 * @param idioma - El idioma pedido.
 * @returns El título y su idioma.
 */
export function tituloEscoEn(datos: Datos, esco: string, idioma: Idioma): DatoEnIdioma {
  // El contrato exige un ESCO existente: el informe lo valida con resolverOcupacion y la API lo toma del catálogo.
  // La aserción conserva la precondición y el error de acceso si se incumple, sin añadir una respuesta alternativa.
  const castellano = (datos.esco.ocupaciones[esco] as Datos['esco']['ocupaciones'][string]).titulo;
  if (idioma === 'en') {
    return oficialEn(datos.ingles?.ocupaciones[esco], idioma) ?? original(castellano);
  }
  return traduccionOOriginal(datos.catalan?.ocupaciones[esco], castellano, idioma);
}

/**
 * Las denominaciones alternativas de una ocupación ESCO en `idioma`: en inglés, las oficiales de ESCO; si no las hay
 * en ese idioma (el catalán no las tiene), las del castellano. Vacía si la ocupación no existe o no tiene ninguna.
 *
 * @param datos - El paquete de datos.
 * @param esco - El código ESCO.
 * @param idioma - El idioma pedido.
 * @returns Las denominaciones, cada una con su idioma.
 */
export function alternativasEscoEn(datos: Datos, esco: string, idioma: Idioma): DatoEnIdioma[] {
  const inglesas = idioma === 'en' ? datos.ingles?.alternativas[esco] : undefined;
  if (inglesas && inglesas.length > 0) {
    return inglesas.map((texto) => ({ texto, idioma: 'en', oficial: true }));
  }
  return (datos.esco.ocupaciones[esco]?.alternativos ?? []).map(original);
}

/** Un texto de una tarea en inglés: `texto` es el oficial de la OIT; `corto`, su traducción; los demás no los hay. */
function tareaEnIngles(
  datos: Datos,
  id: string,
  campo: CampoDeTarea,
  castellano: string | undefined,
): DatoEnIdioma | null {
  const tarea = datos.ingles?.tareas[id];
  if (campo === 'texto') {
    return oficialEn(tarea?.texto, 'en') ?? (castellano === undefined ? null : original(castellano));
  }
  if (castellano === undefined) {
    return null;
  }
  return campo === 'corto' ? traduccionOOriginal(tarea?.corto, castellano, 'en') : original(castellano);
}

/**
 * Un texto de una tarea oficial en `idioma`, o null si la tarea no lo tiene en ningún idioma que se pueda enseñar. En
 * inglés, el `texto` es el oficial de la OIT, también en las pocas tareas que la OIT solo publica en inglés; el
 * `corto` es una traducción, y sin original castellano no la hay.
 *
 * @param datos - El paquete de datos.
 * @param id - El identificador de la tarea.
 * @param campo - El campo del texto.
 * @param idioma - El idioma pedido.
 * @returns El texto y su idioma, o null.
 */
export function textoDeTareaEn(datos: Datos, id: string, campo: CampoDeTarea, idioma: Idioma): DatoEnIdioma | null {
  const castellano = datos.textos.tareas[id]?.[CAMPO_EN_CASTELLANO[campo]];
  if (idioma === 'en') {
    return tareaEnIngles(datos, id, campo, castellano);
  }
  if (castellano === undefined) {
    return null;
  }
  return traduccionOOriginal(datos.catalan?.tareas[id]?.[campo], castellano, idioma);
}
