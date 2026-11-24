// Lo que el plan de formación dice de cada opción: sus objetivos observados y su nivel, con su procedencia. Los
// requisitos llegan ya revisados por el motor (src/seleccion-formacion/requisitos.ts).
import { metadatosClasificados } from '../../../recursos/catalogo-cursos/lector.js';
import { elector } from './textos-documento.js';

/** @import { AfirmacionAprendizaje } from '../../../../src/seleccion-formacion/aprendizaje.ts' */
/** @import { OpcionPlan, IdiomaPlan } from './contrato.js' */
/** @param {OpcionPlan} opcion @returns {AfirmacionAprendizaje[]} */
function objetivosUtilizables(opcion) {
  return (
    opcion.aprendizaje?.aprendizaje.afirmaciones.filter(
      (a) =>
        a.dimension === 'resultado_previsto' &&
        a.origen === 'extraccion_oficial' &&
        a.descripcion &&
        a.evidencias.length > 0 &&
        ['extraida', 'revisada'].includes(a.estado) &&
        !a.revision_requerida &&
        a.discrepancias.length === 0,
    ) ?? []
  );
}
/** @param {OpcionPlan} opcion @returns {string[]} */
export function objetivosDeOpcion(opcion) {
  return objetivosUtilizables(opcion).map((a) => a.descripcion ?? '');
}
/** @param {OpcionPlan} opcion @param {IdiomaPlan} idioma */
export function nivelDeOpcion(opcion, idioma) {
  const nivel = metadatosClasificados(opcion.oferta).nivel;
  const valores = {
    es: { inicial: 'Inicial', intermedio: 'Intermedio', avanzado: 'Avanzado' },
    ca: { inicial: 'Inicial', intermedio: 'Intermedi', avanzado: 'Avançat' },
    en: { inicial: 'Beginner', intermedio: 'Intermediate', avanzado: 'Advanced' },
  };
  const l = elector(idioma);
  if (nivel.valor === null) {
    return l(
      'El nivel está por confirmar. Consulta los requisitos antes de elegir este curso.',
      'El nivell està per confirmar. Consulta els requisits abans de triar aquest curs.',
      'The level is still to be confirmed. Check the requirements before you choose this course.',
    );
  }
  const origenes = {
    es: { fuente: 'publicado por la fuente', faro: 'orientación de Workray', 'por-confirmar': 'por confirmar' },
    ca: { fuente: 'publicat per la font', faro: 'orientació de Workray', 'por-confirmar': 'per confirmar' },
    en: { fuente: 'published by the source', faro: 'guidance from Workray', 'por-confirmar': 'to be confirmed' },
  };
  let origen = origenes[idioma][nivel.origen];
  if (nivel.evidencia?.naturaleza === 'extracto_derivado_historico') {
    origen = l('extracto conservado', 'extracte conservat', 'archived excerpt');
  } else if (nivel.origen === 'fuente' && nivel.alcance === 'actividad') {
    origen = l('publicado para la actividad', 'publicat per a l’activitat', 'published for the activity');
  }
  return `${valores[idioma][nivel.valor]} · ${origen}`;
}
/** El mismo rótulo en la propuesta y en la hoja.
 * @param {OpcionPlan} opcion @param {IdiomaPlan} idioma */
export function nivelDeOpcionConRotulo(opcion, idioma) {
  const l = elector(idioma);
  return `${l('Nivel', 'Nivell', 'Level')}: ${nivelDeOpcion(opcion, idioma)}`;
}
