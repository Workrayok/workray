// Los textos de los datos (títulos de grupo, de ocupación y de familia, textos de las tareas) en los tres idiomas de la
// web, tal como los pinta la pantalla. Lo que aún no tiene versión en un idioma va en castellano.

import type { Idioma } from '../../../../../src/comun/idioma.ts';
import {
  type DatoEnIdioma,
  textoDeTareaEn,
  tituloCnoEn,
  tituloEscoEn,
  tituloIscoEn,
} from '../../../../../src/dominio/datos-en-idioma.ts';
import type { Datos } from '../../../../../src/dominio/tipos-paquete.ts';

/**
 * Un texto en los tres idiomas de la web; en catalán o en inglés, el castellano si aún no hay versión en ese idioma
 * (la interfaz lo reconoce porque es igual al castellano y lo marca con lang).
 */
export interface Versiones {
  readonly es: string;
  readonly ca: string;
  readonly en: string;
}

/** Un dato de los datos en un idioma (datos-en-idioma.ts), o nada si no existe. */
type DatoPorIdioma = (idioma: Idioma) => DatoEnIdioma | null | undefined;

/** El texto inglés de un dato, solo si de verdad está en inglés (no el original de respaldo). */
function enIngles(dato: DatoPorIdioma): string | undefined {
  const d = dato('en');
  return d?.idioma === 'en' && d.texto ? d.texto : undefined;
}

/** Las versiones de un dato; en inglés, si no lo hay, `respaldoEn` (otro texto inglés oficial) o el castellano. */
function versiones(dato: DatoPorIdioma, respaldoEn?: string): Versiones {
  const es = dato('es')?.texto ?? '';
  return { es, ca: dato('ca')?.texto ?? es, en: enIngles(dato) ?? respaldoEn ?? es };
}

export function tituloGrupo(datos: Datos, isco08: string): Versiones {
  return versiones((idioma) => tituloIscoEn(datos, isco08, idioma));
}

export function tituloOcupacion(datos: Datos, esco: string): Versiones {
  return datos.esco.ocupaciones[esco]
    ? versiones((idioma) => tituloEscoEn(datos, esco, idioma))
    : { es: '', ca: '', en: '' };
}

/** El título oficial de una familia de la CNO-11 (en catalán, el de la CCO-2011 si lo hay). */
export function tituloFamilia(datos: Datos, codigo: string): Versiones {
  return versiones((idioma) => tituloCnoEn(datos, codigo, idioma));
}

/** El título inglés de una ocupación ESCO, solo si los datos lo traen; si no, undefined. */
export function tituloEnIngles(datos: Datos, esco: string): string | undefined {
  return datos.esco.ocupaciones[esco] ? enIngles((idioma) => tituloEscoEn(datos, esco, idioma)) : undefined;
}

function textoTarea(datos: Datos, id: string, campo: 'corto' | 'texto', respaldoEn?: string): Versiones {
  return versiones((idioma) => textoDeTareaEn(datos, id, campo, idioma), respaldoEn);
}

/** El texto inglés de una tarea, solo si los datos lo traen. */
function textoDeTareaEnIngles(datos: Datos, id: string): string | undefined {
  return enIngles((idioma) => textoDeTareaEn(datos, id, 'texto', idioma));
}

/** Los títulos de una ocupación para el motor de preguntas: el castellano, el catalán y, si se responde en inglés, el inglés. */
export function titulosDeCandidata(datos: Datos, esco: string, idioma: Idioma) {
  const titulo = tituloOcupacion(datos, esco);
  return { titulo: titulo.es, tituloCa: titulo.ca, ...conTituloEnIngles(datos, esco, idioma) };
}

/** El título inglés de una candidata solo cuando se responde en inglés: en castellano y catalán, nada cambia. */
export function conTituloEnIngles(datos: Datos, esco: string, idioma: Idioma): { tituloEn?: string } {
  const en = idioma === 'en' ? tituloEnIngles(datos, esco) : undefined;
  return en ? { tituloEn: en } : {};
}

export interface TareaDelGrupo {
  readonly id: string;
  readonly corto: Versiones;
  readonly texto: Versiones;
}

/** Una tarea oficial con sus textos de Faro, o null si no tiene ninguno. */
export function tareaConTextos(datos: Datos, id: string): TareaDelGrupo | null {
  // En inglés, mientras una tarea no tenga su texto corto, se enseña su texto oficial inglés y no el corto castellano.
  const corto = textoTarea(datos, id, 'corto', textoDeTareaEnIngles(datos, id));
  const texto = textoTarea(datos, id, 'texto');
  if (!(corto.es || texto.es)) {
    return null;
  }
  return { id, corto: corto.es ? corto : texto, texto: texto.es ? texto : corto };
}
