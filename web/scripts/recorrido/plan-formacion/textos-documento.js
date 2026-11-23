import {
  conArticulo,
  fechaCorta,
  fechaCortaConHora,
  partesDelDia,
  partesEnZona,
  partesUtc,
  ZONA_BARCELONA,
} from '../../fechas.js';

/** Textos propios de la agenda. Los títulos y hechos de los proveedores conservan su lengua original. */
/** @import { IdiomaPlan } from './contrato.js' */
const ES = {
  acreditacion: 'Acreditar tu experiencia',
  acreditacionOcupacion: 'Relacionado con tu ocupación',
  acreditacionGrupo: 'Relacionado con tu grupo de ocupaciones',
  acreditacionPaso: 'Siguiente paso: consulta requisitos y solicita orientación. La agencia evalúa las competencias.',
  acreditacionNorma: 'Norma del certificado',
  objetivo: 'Tu objetivo',
  nivel: 'Nivel en IA',
  nivelDigital: 'Nivel digital',
  inicial: 'Inicial',
  intermedio: 'Intermedio',
  avanzado: 'Avanzado',
  idiomas: 'Idiomas',
  modalidad: 'Modalidad',
  cualquiera: 'Sin preferencia',
  'en-linea': 'En línea',
  presencial: 'Presencial',
  inicio: 'Inicio propuesto',
  noConsta: 'No consta',
  certificadoGeneral: 'Gratuito según condiciones generales del proveedor',
  certificadoFicha: 'Gratuito según la ficha publicada',
  certificadoMaterial: 'Gratuito según el material observado',
  condicionesGenerales: 'según condiciones generales del proveedor',
  materialObservado: 'según el material observado',
  comprobado: 'Comprobado',
  alcance: 'Elegir un curso no garantiza la admisión ni el certificado. Inscríbete con el proveedor.',
  hoja: 'Hoja',
  de: 'de',
};
const CA = {
  acreditacion: 'Acreditar la teva experiència',
  acreditacionOcupacion: 'Relacionat amb la teva ocupació',
  acreditacionGrupo: 'Relacionat amb el teu grup d’ocupacions',
  acreditacionPaso: 'Pas següent: consulta els requisits i demana orientació. L’agència avalua les competències.',
  acreditacionNorma: 'Norma del certificat',
  objetivo: 'El teu objectiu',
  nivel: 'Nivell en IA',
  nivelDigital: 'Nivell digital',
  inicial: 'Inicial',
  intermedio: 'Intermedi',
  avanzado: 'Avançat',
  idiomas: 'Idiomes',
  modalidad: 'Modalitat',
  cualquiera: 'Sense preferència',
  'en-linea': 'En línia',
  presencial: 'Presencial',
  inicio: 'Inici proposat',
  noConsta: 'No consta',
  certificadoGeneral: 'Gratuït segons les condicions generals del proveïdor',
  certificadoFicha: 'Gratuït segons la fitxa publicada',
  certificadoMaterial: 'Gratuït segons el material observat',
  condicionesGenerales: 'segons les condicions generals del proveïdor',
  materialObservado: 'segons el material observat',
  comprobado: 'Comprovat',
  alcance: 'Triar un curs no garanteix l’admissió ni el certificat. Inscriu-te amb el proveïdor.',
  hoja: 'Full',
  de: 'de',
};
/** @type {typeof ES} */
const EN = {
  acreditacion: 'Get your experience accredited',
  acreditacionOcupacion: 'Related to your occupation',
  acreditacionGrupo: 'Related to your occupation group',
  acreditacionPaso: 'Next step: check the requirements and ask for guidance. The agency assesses the skills.',
  acreditacionNorma: 'Certificate regulation, in Spanish',
  objetivo: 'Your goal',
  nivel: 'AI · Your level',
  nivelDigital: 'Digital and office tools · Your level',
  inicial: 'Beginner',
  intermedio: 'Intermediate',
  avanzado: 'Advanced',
  idiomas: 'Languages',
  modalidad: 'Format',
  cualquiera: 'No preference',
  'en-linea': 'Online',
  presencial: 'In person',
  inicio: 'Suggested start',
  noConsta: 'Not stated',
  certificadoGeneral: 'Free under the provider’s general terms',
  certificadoFicha: 'Free according to the published course page',
  certificadoMaterial: 'Free according to the material reviewed',
  condicionesGenerales: 'under the provider’s general terms',
  materialObservado: 'according to the material reviewed',
  comprobado: 'Checked',
  alcance: 'Choosing a course does not guarantee admission or a certificate. Enroll with the provider.',
  hoja: 'Page',
  de: 'of',
};
/** Lo oficial que solo existe en castellano o catalán no se traduce: en inglés, una nota lo dice una vez en el documento. */
export const NOTA_ORIGINAL_EN =
  'Course names, provider details, requirements and official certificates are shown as published, in Spanish or Catalan.';
const TEXTOS = { es: ES, ca: CA, en: EN };
/** @param {IdiomaPlan} idioma @param {keyof typeof ES} clave */
export function textoDocumento(idioma, clave) {
  return TEXTOS[idioma][clave];
}
/** El texto propio del idioma del plan. Pide los tres a la vez para que ninguno caiga en otro idioma por descuido.
 * @param {IdiomaPlan} idioma @param {string} es @param {string} ca @param {string} en */
export function segunIdioma(idioma, es, ca, en) {
  return { es, ca, en }[idioma];
}
/** El mismo elector ya fijado a un idioma, para las vistas que eligen muchos textos seguidos.
 * @param {IdiomaPlan} idioma @returns {(es: string, ca: string, en: string) => string} */
export function elector(idioma) {
  return (es, ca, en) => segunIdioma(idioma, es, ca, en);
}
/** La convención regional de fechas y cifras: el inglés con la de Estados Unidos, como su ortografía.
 * @param {IdiomaPlan} idioma */
export function regionDelPlan(idioma) {
  return idioma === 'en' ? 'en-US' : idioma;
}
/** Las fechas del documento en inglés, con la convención de Estados Unidos: las tablas de fechas.js escriben el
 * castellano y el catalán. */
const FECHA_EN = new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
/** Un día civil (AAAA-MM-DD) tal cual, o el día UTC de un instante. @param {string} fecha @param {IdiomaPlan} idioma */
export function fechaDelPlan(fecha, idioma) {
  if (idioma === 'en') {
    return FECHA_EN.format(new Date(fecha.length === 10 ? `${fecha}T12:00:00Z` : fecha));
  }
  return fechaCorta(fecha.length === 10 ? partesDelDia(fecha) : partesUtc(fecha), idioma);
}

/** Un instante con zona explícita, en el formato único del documento y en hora de Barcelona.
 * @param {string} instante @param {IdiomaPlan} idioma @param {{conHora?: boolean}} [opciones] */
export function fechaEnBarcelona(instante, idioma, { conHora = false } = {}) {
  if (idioma === 'en') {
    return new Intl.DateTimeFormat('en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      ...(conHora ? { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' } : {}),
      timeZone: ZONA_BARCELONA,
    }).format(new Date(instante));
  }
  const partes = partesEnZona(instante, ZONA_BARCELONA);
  return conHora ? fechaCortaConHora(partes, idioma) : fechaCorta(partes, idioma);
}

/** Una fecha oficial con hora y huso: la hora escrita (HH:MM) y el huso (Z, +HH:MM o -00:00 si no se conoce). */
const HORA_OFICIAL = /^\d{4}-\d{2}-\d{2}T(\d{2}:\d{2})(?::\d{2}(?:\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/u;
/** -00:00 dice que el huso no se conoce. */
const HUSO_DESCONOCIDO = '-00:00';

/** Una hora con zona declarada se pasa a la de Barcelona; sin zona (-00:00) se conserva la hora escrita y se dice que
 * falta el huso, porque convertirla sería inventarlo.
 * @param {string} fecha @param {IdiomaPlan} idioma */
export function fechaOficial(fecha, idioma) {
  const hora = HORA_OFICIAL.exec(fecha);
  if (!hora) {
    return fechaDelPlan(fecha.slice(0, 10), idioma);
  }
  if (hora[2] === HUSO_DESCONOCIDO) {
    const dia = fechaDelPlan(fecha.slice(0, 10), idioma);
    return `${dia}, ${hora[1]} (${segunIdioma(idioma, 'huso horario por confirmar', 'fus horari per confirmar', 'time zone to be confirmed')})`;
  }
  return fechaEnBarcelona(fecha, idioma, { conHora: true });
}

/** El día del mes que escribe fechaOficial: el de Barcelona si la hora trae huso, y si no, el escrito. @param {string} fecha */
function diaDeLaFechaOficial(fecha) {
  const huso = HORA_OFICIAL.exec(fecha)?.[2];
  return huso && huso !== HUSO_DESCONOCIDO
    ? partesEnZona(fecha, ZONA_BARCELONA).dia
    : partesDelDia(fecha.slice(0, 10)).dia;
}

/** La preposición inglesa de cada forma de fechaOficialEnFrase. */
const PREPOSICION_EN = { el: 'on', al: 'to', hasta: 'until', desde: 'from', de: 'of' };
/** fechaOficial dentro de una frase, con su artículo: «el 25 oct. 2026», «l’1 d’oct. del 2026», «on Oct 25, 2026».
 * @param {string} fecha @param {IdiomaPlan} idioma @param {'el'|'al'|'hasta'|'desde'|'de'} forma */
export function fechaOficialEnFrase(fecha, idioma, forma) {
  if (idioma === 'en') {
    return `${PREPOSICION_EN[forma]} ${fechaOficial(fecha, idioma)}`;
  }
  return conArticulo(fechaOficial(fecha, idioma), diaDeLaFechaOficial(fecha), idioma, forma);
}
