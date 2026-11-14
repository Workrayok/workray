// Los textos en catalán y en inglés que acompañan a los datos oficiales en las respuestas de la API. Un dato oficial
// no cambia de significado con el idioma: sigue en su campo, en castellano, que es su idioma. Al lado lleva siempre
// un campo por cada idioma que no es el castellano, con su sufijo (`titulo_ca` y `titulo_en`, `corto_ca` y
// `corto_en`…): el del idioma pedido trae su texto, o null si no lo hay (entonces se muestra el castellano, marcado
// como tal); el otro, null. Con `idioma: 'es'` los dos son null, y las rutas conservan la ficha original sin añadirlos.
// Así el contrato es fijo: los mismos campos con cualquier idioma.
//
// De dónde sale cada texto:
// - Catalán: el nombre de un grupo ISCO-08 es el oficial de la CIUO-2008 (ca), del Idescat; los títulos de ocupación y
//   los textos de tarea son traducciones de Lightkeeper hechas con IA.
// - Inglés: los nombres de grupo y los textos de tarea son los oficiales de la OIT, y los títulos de ocupación, los
//   oficiales de ESCO. Solo el nombre corto de cada tarea (`corto_en`) es una traducción hecha con IA.
// El texto inglés de una tarea ya viaja en la ficha (`texto_en`, el de la OIT, con cualquier idioma): es el mismo
// texto oficial, así que la tarea no lleva otro `texto_en` que lo pise.

import type { Candidata } from '../../motores/ocupaciones/src/index.ts';
import { IDIOMA_POR_DEFECTO, type Idioma } from '../comun/idioma.ts';
import {
  type CampoDeTarea,
  type DatoEnIdioma,
  textoDeTareaEn,
  tituloEscoEn,
  tituloIscoEn,
} from '../dominio/datos-en-idioma.ts';
import type { OcupacionDelGrupo } from '../dominio/grupos.ts';
import type { Datos } from '../dominio/tipos-paquete.ts';
import type { FichaGrupo, FichaOcupacion, TareaFicha } from './fichas.ts';

/** Lo que cada idioma añade al lado de su dato: el texto en ese idioma, o null si no se ha pedido o no lo hay. */
type Traduccion = string | null;

/** El texto de un dato en cada idioma que acompaña al castellano: solo el del idioma pedido puede no ser null. */
interface EnCadaIdioma {
  ca: Traduccion;
  en: Traduccion;
}

/** El título de un dato en catalán y en inglés, al lado del oficial. */
export interface TituloAlLado {
  titulo_ca: Traduccion;
  titulo_en: Traduccion;
}

/** El título del grupo ISCO-08 en catalán y en inglés, al lado del oficial. */
interface TituloIscoAlLado {
  tituloIsco_ca: Traduccion;
  tituloIsco_en: Traduccion;
}

/** Una ocupación ESCO con su título en catalán y en inglés al lado. */
export type OcupacionTraducida<Ocupacion> = Ocupacion & TituloAlLado;

/**
 * Una tarea oficial de una ficha con su título corto y su texto al lado. El texto inglés es el `texto_en` oficial que
 * la ficha ya lleva.
 */
type TareaTraducida = TareaFicha & { corto_ca: Traduccion; corto_en: Traduccion; texto_ca: Traduccion };

/** La ficha de un grupo con su título, sus tareas y sus ocupaciones ESCO en los otros idiomas. */
export type FichaGrupoTraducida = Omit<FichaGrupo, 'tareas' | 'ocupaciones'> &
  TituloAlLado & {
    tareas: TareaTraducida[];
    ocupaciones: OcupacionTraducida<OcupacionDelGrupo>[];
  };

/** La ficha de una ocupación ESCO con su título, el de su grupo y sus tareas en los otros idiomas. */
export type FichaOcupacionTraducida = Omit<FichaOcupacion, 'tareas'> &
  TituloAlLado &
  TituloIscoAlLado & {
    tareas: TareaTraducida[];
  };

/** Una candidata del buscador con su título y el de su grupo en los otros idiomas. */
export type CandidataTraducida<Ocupacion> = Ocupacion & TituloAlLado & TituloIscoAlLado;

/** El texto de un dato en el idioma pedido, o null si no lo hay (o si se pide el castellano, el idioma de los datos). */
function enElIdioma(dato: DatoEnIdioma | null, idioma: Idioma): Traduccion {
  return idioma !== IDIOMA_POR_DEFECTO && dato?.idioma === idioma ? dato.texto : null;
}

/** El texto en cada idioma: el del pedido, buscado solo entonces; el otro, null. */
function enCadaIdioma(idioma: Idioma, texto: () => Traduccion): EnCadaIdioma {
  const valor = idioma === IDIOMA_POR_DEFECTO ? null : texto();
  return { ca: idioma === 'ca' ? valor : null, en: idioma === 'en' ? valor : null };
}

/** El título de una ocupación ESCO en cada idioma. */
function tituloEsco(datos: Datos, esco: string, idioma: Idioma): TituloAlLado {
  const { ca, en } = enCadaIdioma(idioma, () => enElIdioma(tituloEscoEn(datos, esco, idioma), idioma));
  return { titulo_ca: ca, titulo_en: en };
}

/** El título corto o el texto de una tarea oficial en `idioma`, o null. */
function textoDeTarea(datos: Datos, id: string, campo: CampoDeTarea, idioma: Idioma): Traduccion {
  return enElIdioma(textoDeTareaEn(datos, id, campo, idioma), idioma);
}

/** Una tarea oficial de una ficha, con su título corto y su texto en los otros idiomas. */
function tareaTraducida(datos: Datos, tarea: TareaFicha, idioma: Idioma): TareaTraducida {
  const corto = enCadaIdioma(idioma, () => textoDeTarea(datos, tarea.id, 'corto', idioma));
  return {
    ...tarea,
    corto_ca: corto.ca,
    corto_en: corto.en,
    texto_ca: idioma === 'ca' ? textoDeTarea(datos, tarea.id, 'texto', idioma) : null,
  };
}

/**
 * El nombre oficial de un grupo ISCO-08 en `idioma`: en catalán, el de la CIUO-2008 (ca) del Idescat; en inglés, el de
 * la OIT. Null si no lo hay o si se pide el castellano.
 *
 * @param datos - El paquete de datos.
 * @param codigo - El código del grupo ISCO-08.
 * @param idioma - El idioma pedido.
 * @returns El nombre en ese idioma, o null si no lo hay.
 */
export function tituloIscoTraducido(datos: Datos, codigo: string, idioma: Idioma): Traduccion {
  return enElIdioma(tituloIscoEn(datos, codigo, idioma), idioma);
}

/**
 * Los dos campos del título de un grupo ISCO-08 (`titulo_ca`, `titulo_en`): el del idioma pedido con su nombre, el
 * otro en null.
 *
 * @param datos - El paquete de datos.
 * @param codigo - El código del grupo ISCO-08.
 * @param idioma - El idioma pedido.
 * @returns Los dos campos del título.
 */
export function tituloIscoAlLado(datos: Datos, codigo: string, idioma: Idioma): TituloAlLado {
  const { ca, en } = enCadaIdioma(idioma, () => tituloIscoTraducido(datos, codigo, idioma));
  return { titulo_ca: ca, titulo_en: en };
}

/** El título del grupo ISCO-08 de una ocupación, en cada idioma. */
function tituloIscoDeLaOcupacion(datos: Datos, codigo: string, idioma: Idioma): TituloIscoAlLado {
  const { titulo_ca, titulo_en } = tituloIscoAlLado(datos, codigo, idioma);
  return { tituloIsco_ca: titulo_ca, tituloIsco_en: titulo_en };
}

/**
 * Una ocupación ESCO de un grupo, con su título en los otros idiomas.
 *
 * @param datos - El paquete de datos.
 * @param ocupacion - La ocupación ESCO del grupo.
 * @param idioma - El idioma pedido.
 * @returns La ocupación con su título en los otros idiomas.
 */
export function ocupacionTraducida<Ocupacion extends OcupacionDelGrupo>(
  datos: Datos,
  ocupacion: Ocupacion,
  idioma: Idioma,
): OcupacionTraducida<Ocupacion> {
  return { ...ocupacion, ...tituloEsco(datos, ocupacion.esco, idioma) };
}

/**
 * La ficha de un grupo con su título, sus tareas y sus ocupaciones ESCO en los otros idiomas.
 *
 * @param datos - El paquete de datos.
 * @param ficha - La ficha del grupo, en el idioma de los datos.
 * @param idioma - El idioma pedido.
 * @returns La ficha con sus textos en los otros idiomas.
 */
export function fichaGrupoTraducida(datos: Datos, ficha: FichaGrupo, idioma: Idioma): FichaGrupoTraducida {
  return {
    ...ficha,
    ...tituloIscoAlLado(datos, ficha.isco08, idioma),
    tareas: ficha.tareas.map((tarea) => tareaTraducida(datos, tarea, idioma)),
    ocupaciones: ficha.ocupaciones.map((ocupacion) => ocupacionTraducida(datos, ocupacion, idioma)),
  };
}

/**
 * La ficha de una ocupación ESCO con su título, el de su grupo y sus tareas en los otros idiomas.
 *
 * @param datos - El paquete de datos.
 * @param ficha - La ficha de la ocupación ESCO.
 * @param idioma - El idioma pedido.
 * @returns La ficha con sus textos en los otros idiomas.
 */
export function fichaOcupacionTraducida(datos: Datos, ficha: FichaOcupacion, idioma: Idioma): FichaOcupacionTraducida {
  return {
    ...ficha,
    ...tituloEsco(datos, ficha.esco, idioma),
    ...tituloIscoDeLaOcupacion(datos, ficha.isco08, idioma),
    tareas: ficha.tareas.map((tarea) => tareaTraducida(datos, tarea, idioma)),
  };
}

/**
 * Una candidata del buscador por palabras, con su título y el de su grupo en los otros idiomas.
 *
 * @param datos - El paquete de datos.
 * @param candidata - La candidata del buscador.
 * @param idioma - El idioma pedido.
 * @returns La candidata con sus textos en los otros idiomas.
 */
export function candidataTraducida<Ocupacion extends Candidata>(
  datos: Datos,
  candidata: Ocupacion,
  idioma: Idioma,
): CandidataTraducida<Ocupacion> {
  return {
    ...candidata,
    ...tituloEsco(datos, candidata.esco, idioma),
    ...tituloIscoDeLaOcupacion(datos, candidata.isco08, idioma),
  };
}
