// Las etiquetas inglesas oficiales de las ocupaciones ESCO, leídas de la captura de la API que guarda la cadena de
// datos (var/actualizacion/originales/esco/biblioteca-api.zip). Cada página de ocupaciones trae las etiquetas en sus 28
// idiomas; el extractor de Python toma de ahí el castellano (registros_esco.py, `preferredLabel.es`) y esta lectura
// toma el inglés de los mismos conceptos, emparejados por su URI y con el código ESCO que usa el paquete como clave.

import { esObjeto, esTexto } from '../../src/comun/json.ts';
import { archivosDelZip } from './zip.ts';

/** Lo que el paquete necesita de cada ocupación de `esco.json` para emparejarla: su URI oficial. */
export type OcupacionesDelPaquete = Readonly<Record<string, { readonly uri: string }>>;

/** El inglés oficial de ESCO para las ocupaciones del paquete, y de qué versión y consulta sale. */
export interface EscoEnIngles {
  readonly ocupaciones: Record<string, string>;
  readonly alternativas: Record<string, string[]>;
  readonly version: string;
  readonly consultado: string;
}

/** Un concepto de la captura con lo que se lee de él. */
interface ConceptoEnIngles {
  readonly codigo: unknown;
  readonly titulo: unknown;
  readonly alternativas: unknown;
}

const PAGINA_DE_OCUPACIONES = /^occupation-\d{3}\.json$/;
const PREFIJO_DE_OCUPACION = 'http://data.europa.eu/esco/occupation/';
const INGLES = 'en';

/** El campo `clave` de un objeto, o un objeto vacío si no lo es: las etiquetas que faltan se tratan como ausentes. */
function objetoDe(valor: unknown, clave: string): Record<string, unknown> {
  const campo = esObjeto(valor) ? valor[clave] : undefined;
  return esObjeto(campo) ? campo : {};
}

/** Los conceptos de una página de la API (`_embedded.results`), o un error si la página no tiene esa forma. */
function conceptosDe(nombre: string, contenido: Buffer): unknown[] {
  const pagina: unknown = JSON.parse(contenido.toString('utf8'));
  const resultados = objetoDe(pagina, '_embedded').results;
  if (!Array.isArray(resultados)) {
    throw new Error(`${nombre}: la página de la captura no trae _embedded.results`);
  }
  return resultados;
}

/** Cada ocupación de la captura por su URI, con su código y sus etiquetas inglesas tal como llegan. */
function conceptosEnIngles(captura: string): Map<string, ConceptoEnIngles> {
  const conceptos = new Map<string, ConceptoEnIngles>();
  for (const { nombre, contenido } of archivosDelZip(captura, (archivo) => PAGINA_DE_OCUPACIONES.test(archivo))) {
    for (const concepto of conceptosDe(nombre, contenido)) {
      const uri = esObjeto(concepto) ? concepto.uri : undefined;
      if (!esTexto(uri) || !uri.startsWith(PREFIJO_DE_OCUPACION) || conceptos.has(uri)) {
        throw new Error(`${nombre}: una ocupación sin URI de ESCO o repetida (${String(uri)})`);
      }
      conceptos.set(uri, {
        codigo: (concepto as Record<string, unknown>).code,
        titulo: objetoDe(concepto, 'preferredLabel')[INGLES],
        alternativas: objetoDe(concepto, 'alternativeLabel')[INGLES],
      });
    }
  }
  return conceptos;
}

/** Si es un texto con contenido: la etiqueta vacía no es un nombre. */
const esNombre = (valor: unknown): valor is string => esTexto(valor) && valor.trim() !== '';

/** La versión de ESCO y el día de la consulta, de la procedencia que guardó la captura. */
function versionYConsulta(procedencia: unknown): { version: string; consultado: string } {
  const version = esObjeto(procedencia) ? procedencia.version_solicitada : undefined;
  const entradas = esObjeto(procedencia) && Array.isArray(procedencia.entradas) ? procedencia.entradas : [];
  const fechas = entradas
    .map((entrada) => (esObjeto(entrada) && entrada.tipo === 'occupation' ? entrada.descargado_utc : undefined))
    .filter(esTexto)
    .sort();
  const [primera] = fechas;
  if (!esNombre(version) || primera === undefined) {
    throw new Error('la procedencia de la captura de ESCO no dice su versión ni cuándo se descargó');
  }
  return { version, consultado: primera.slice(0, 'aaaa-mm-dd'.length) };
}

/**
 * El título y las denominaciones alternativas oficiales en inglés de cada ocupación del paquete. Exige que la captura
 * traiga cada ocupación de `esco.json`, con su mismo código y un título inglés: un hueco o un cambio de código quiere
 * decir que la captura y el paquete no son de la misma versión, y no se rellena.
 *
 * @param captura - La ruta del zip de la captura de la API de ESCO.
 * @param procedencia - Su procedencia (procedencia.json), ya leída.
 * @param delPaquete - Las ocupaciones de `esco.json`, por su código ESCO.
 * @returns El inglés oficial, por código ESCO, con la versión y la fecha de la consulta.
 * @throws {Error} Si falta una ocupación, su código no coincide o no tiene título inglés.
 */
export function escoEnIngles(captura: string, procedencia: unknown, delPaquete: OcupacionesDelPaquete): EscoEnIngles {
  const conceptos = conceptosEnIngles(captura);
  const ocupaciones: Record<string, string> = {};
  const alternativas: Record<string, string[]> = {};
  for (const [codigo, { uri }] of Object.entries(delPaquete)) {
    const concepto = conceptos.get(uri);
    if (concepto === undefined || concepto.codigo !== codigo || !esNombre(concepto.titulo)) {
      throw new Error(`la captura de ESCO no trae la ocupación ${codigo} (${uri}) con ese código y título en inglés`);
    }
    ocupaciones[codigo] = concepto.titulo;
    const lista = concepto.alternativas ?? [];
    if (!(Array.isArray(lista) && lista.every(esNombre))) {
      throw new Error(`la ocupación ${codigo} trae denominaciones alternativas en inglés que no son textos`);
    }
    if (lista.length > 0) {
      alternativas[codigo] = lista;
    }
  }
  return { ocupaciones, alternativas, ...versionYConsulta(procedencia) };
}
