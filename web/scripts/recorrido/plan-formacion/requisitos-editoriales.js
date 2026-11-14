// Revisión editorial de las afirmaciones de entrada observadas, vinculada a su evidencia.
import { REVISION_AMPLIADA } from './requisitos-revisados.js';

// No modifica sus literales ni convierte descripción, motivación o ausencia de experiencia en barreras.
/** @import { AfirmacionAprendizaje } from '../../../../src/seleccion-formacion/aprendizaje.ts' */
/** @import { IdiomaPlan, TextoPlan } from './contrato.js' */
/** @typedef {{tipo:'descripcion'|'informacion-general'|'condicion',evidenciaSha256:string,literal?:string,resumen?:TextoPlan,razon:TextoPlan}} Decision */
const PAGINA_CURSO = '9e55efcc2f4fb2b1a868273b4acb994ebd94edb66905837289253762e289550b';
const PAGINA_GENERAL = 'f577c44e3d031592b6e4fbbe0949599a58526ab18bb61ceab41b1cf51dbeabaa';
/** @type {Readonly<Record<string,Decision>>} */
export const REVISION_REQUISITOS = Object.freeze({
  ...REVISION_AMPLIADA,
  '["cibervoluntarios:material:9927659354","cibervoluntarios-material-9927659354-requisito-1"]': {
    tipo: 'descripcion',
    evidenciaSha256: PAGINA_CURSO,
    razon: {
      es: 'Describe la propuesta del curso y declara que no se necesita experiencia previa. El dispositivo y la conexión son información de acceso, no una condición excluyente añadida.',
      ca: 'Descriu la proposta del curs i declara que no cal experiència prèvia. El dispositiu i la connexió són informació d’accés, no una condició excloent afegida.',
    },
  },
  '["cibervoluntarios:material:9927659354","cibervoluntarios-material-9927659354-requisito-2"]': {
    tipo: 'informacion-general',
    evidenciaSha256: PAGINA_GENERAL,
    razon: {
      es: 'Texto general de motivación y acceso por Internet; no define una condición específica del curso.',
      ca: 'Text general de motivació i accés per Internet; no defineix una condició específica del curs.',
    },
  },
  '["cibervoluntarios:material:10059787763","cibervoluntarios-material-10059787763-requisito-1"]': {
    tipo: 'condicion',
    evidenciaSha256: PAGINA_CURSO,
    literal: 'Ya usas ChatGPT o Gemini de forma puntual y quieres pasar a un uso más estratégico.',
    resumen: {
      es: 'Haber usado ChatGPT o Gemini de forma puntual.',
      ca: 'Haver fet servir ChatGPT o Gemini puntualment.',
    },
    razon: {
      es: 'La ficha se dirige expresamente a personas con uso puntual previo. El resumen conserva esa condición, sin añadir dominio, cuenta de pago ni admisión.',
      ca: 'La fitxa s’adreça expressament a persones amb ús puntual previ. El resum conserva aquesta condició, sense afegir domini, compte de pagament ni admissió.',
    },
  },
  '["cibervoluntarios:material:10059787763","cibervoluntarios-material-10059787763-requisito-2"]': {
    tipo: 'informacion-general',
    evidenciaSha256: PAGINA_GENERAL,
    razon: {
      es: 'Texto general de motivación y acceso por Internet; no define una condición específica del curso.',
      ca: 'Text general de motivació i accés per Internet; no defineix una condició específica del curs.',
    },
  },
});
/** Cada decisión permanece vinculada al programa, afirmación y evidencia observada, sin clasificar por palabras.
 * @param {string} programa @param {AfirmacionAprendizaje} afirmacion @param {IdiomaPlan} idioma */
export function requisitoEditorial(programa, afirmacion, idioma) {
  const id = JSON.stringify([programa, afirmacion.id]);
  const decision = REVISION_REQUISITOS[id];
  if (!decision) {
    return null;
  }
  if (!afirmacion.evidencias.some((e) => e.sha256 === decision.evidenciaSha256)) {
    throw new Error('La condición publicada necesita una revisión editorial');
  }
  if (decision.literal && decision.literal !== afirmacion.descripcion) {
    throw new Error('La condición publicada ha cambiado desde su revisión editorial');
  }
  if (decision.tipo !== 'condicion') {
    return null;
  }
  if (!decision.resumen) {
    throw new Error('Falta el resumen de la condición revisada');
  }
  return { id, descripcion: decision.resumen[idioma], idioma };
}
