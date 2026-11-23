// Textos fijos del informe en inglés, con la misma estructura que los castellanos (textos-informe.ts): inglés
// estadounidense, de «you», sobrio y con los términos fijos del producto (occupation, task, exposure, report, training).
// Los organismos con nombre oficial en inglés van con él (ILO, ISCO-08, European Union); INE, Idescat, SEPE, ODEE y la
// Generalitat de Catalunya conservan el suyo. Las cifras van en la forma de en-US (formato-en-idioma.ts).

import { porcentajeEn } from './formato-en-idioma.ts';
import { type DatosConfirmacion, FUENTE_DE_LA_OCUPACION, type TextosInforme } from './textos-informe.ts';

/** Una palabra o un título citado, entre las comillas del inglés. */
const citado = (texto: string): string => `“${texto}”`;

/**
 * La frase de la confirmación, como la castellana: «Group 7512 · …, confirmed by you based on “ice cream maker”»; con
 * dos grupos, «Groups …». El inglés no concuerda el participio, así que no necesita la regla del castellano.
 */
function textoConfirmacion({ grupo, secundario, tituloEsco, palabra, propuestoPorIa }: DatosConfirmacion): string {
  const grupos = secundario
    ? `Groups ${grupo.isco08} · ${grupo.tituloIsco} and ${secundario.isco08} · ${secundario.tituloIsco}`
    : `Group ${grupo.isco08} · ${grupo.tituloIsco}`;
  const origen = palabra ? ` based on ${citado(palabra)}` : '';
  if (propuestoPorIa) {
    const esco = tituloEsco ? ` · Occupation ${citado(tituloEsco)}, chosen by you` : '';
    return `${grupos}, suggested by Lightkeeper’s AI and confirmed by you${origen}${esco}`;
  }
  const sujeto = tituloEsco ? `Occupation ${citado(tituloEsco)} · ${grupos}` : grupos;
  return `${sujeto}, confirmed by you${origen}`;
}

/** Los textos del informe en inglés. */
export const TEXTOS_INFORME_EN: TextosInforme = {
  nivelGradiente: {
    gradiente_4: 'very high (level 4 of 4)',
    gradiente_3: 'high (level 3 of 4)',
    gradiente_2: 'medium (level 2 of 4)',
    gradiente_1: 'low but variable (level 1 of 4)',
    exposicion_minima: 'minimal',
    no_expuesta: 'no noticeable exposure',
  },
  sinNotaPublicada: 'no published score',
  plan: [
    {
      cuando: 'This week',
      paso: 'See which of your tasks AI could help with',
      detalle: 'Start with the ones with high change and think about what you would check yourself.',
    },
    {
      cuando: 'This month',
      paso: 'Review the official training in this report',
      detalle: 'Check places, dates, and requirements on the official page of each course.',
    },
    {
      cuando: 'In 6 months',
      paso: 'Come back to Lightkeeper',
      detalle: 'The sources are updated and your tasks may change.',
    },
  ],
  limites: [
    'It does not predict whether you will lose your job, or when.',
    'It does not assess your ability, your performance, or what you lack.',
    'It does not decide what you should learn: it shows the training that official sources link to your occupation; Lightkeeper’s suggestions are marked, and you choose.',
    'It does not know how work is done at your workplace or whether AI is already used there.',
    'The scores describe potential exposure to generative AI in generic tasks. They do not show that a specific tool performs them well or that your workplace will adopt it.',
    'The descriptive range is not an individual confidence interval. A score that is stable across repetitions can still be wrong.',
    'The “AI could” and “What stays yours” texts are guidance; they are not evidence of how any tool performs.',
  ],
  fuentes: {
    notasPorTarea:
      'Task scores that the ILO publishes with its Working Paper 140, in the lead author’s repository. Reusable with credit to the ILO under its open access policy.',
    esco: '© European Union. ESCO v1.2.1, the European classification of Skills, Competences, Qualifications and Occupations. Lightkeeper selects and adapts these data.',
    ine: 'INE, CNO-11 and its correspondence with ISCO-08.',
    cifrasVerificadas: 'Figures checked against the published PDF.',
    elaboracionFaro: 'Translations, summaries, bands, and time distribution: prepared by Lightkeeper.',
    citilab: (fecha) =>
      `Citilab (citilab.eu): training listings consulted on ${fecha}. Lightkeeper only shows facts from each listing, with its link.`,
    nombresIdescat: (fecha) =>
      `Source: own elaboration based on Idescat data. Official Catalan names of the occupation groups (CIUO-2008 (ca), CCO-2011 (ca) and their correspondence with CNO-2011), consulted on ${fecha} at www.idescat.cat.`,
    formacionAbierta: (criterio) =>
      `Open online training: selected by Lightkeeper under its published criteria (${criterio}), with listings written by Lightkeeper and a link to each course. Lightkeeper receives nothing for these links.`,
    ingles: {
      oficiales: (versionEsco) =>
        `English texts: the titles of the 4-digit ISCO-08 groups and the full text of each task are the official English versions published by the ILO, and occupation titles are the official English labels of ESCO ${versionEsco}. Only the short name of each task was translated into English with AI.`,
      consultado: (fecha) => `English labels consulted on ${fecha}.`,
    },
  },
  avisos: {
    ejemplo: 'It includes a sample estimate that Lightkeeper did not calculate.',
    sinValidar:
      'It includes Lightkeeper estimates with a provisional range: their error against the ILO has not been measured yet.',
    textosConIa: 'Some texts of the official tasks were translated or written with AI.',
    sinCataluna: 'This version of Lightkeeper has no data for Catalonia by occupation.',
    sinFormacion: 'This version of Lightkeeper has no training data yet.',
    inciertas:
      'Some Lightkeeper estimates are uncertain: when they were repeated, the AI gave very different scores. They are shown with their full range.',
    insuficientes: 'Some tasks have no published score and no estimate: they are marked as insufficient information.',
    sinReferencias:
      'The ILO does not publish scores for the tasks of your occupation group, and Lightkeeper has no reference tasks to estimate them: they are marked as insufficient information.',
    grupoSinEsco:
      'You confirmed your occupation group in the international classification (ISCO-08), but not a specific occupation in the European ESCO catalog. That is why the data for Catalonia and the training refer to the whole group.',
    competenciasSinOcupacion:
      'The skills of your tasks come from the ESCO catalog, but without an ESCO occupation it is not known whether they are essential or optional in your job.',
  },
  traduccion: {
    deFaro:
      'The short name of each task, and the “AI could” and “What stays yours” sentences when they appear in English, were translated into English with AI. Group titles, occupation titles, and the full text of each task are official.',
    sinTraducir:
      'Some official data do not have an English translation yet: they are shown in Spanish or Catalan, the language in which the sources or Lightkeeper have them.',
  },
  confirmacion: textoConfirmacion,
  origen: {
    incierta:
      'Uncertain estimate: when it was repeated, the AI gave very different scores; the median is shown with its full range. ',
    ejemplo: 'Sample value, fixed in the case on this page: Lightkeeper did not calculate it',
    margenMedido: 'its range is the score plus and minus the largest mean error measured against published ILO scores',
    margenProvisional: 'provisional range: not yet compared with the ILO',
    metodoOit: (margen) =>
      `Lightkeeper estimate using the ILO method (the most similar official tasks and the ends of the scale); ${margen}`,
    subgrupo:
      'Lightkeeper estimate using the ILO scoring criteria and reference tasks from related occupations (same ISCO-08 sub-major group), because the ILO does not publish tasks for this occupation; provisional range',
    rubrica: (margen) => `Lightkeeper estimate using the ILO scoring criteria; ${margen}`,
    oficialEquivalente: ({ cita, isco08, indice }) =>
      `ILO 2025 · equivalent official task ${citado(cita)}, from another occupation (ISCO-08 ${isco08}, task ${indice})`,
    oficialDelGrupo: ({ cita, indice, isco08, titulo }) =>
      `ILO 2025 · official task ${citado(cita)}, task ${indice} of group ${isco08} · ${titulo}`,
    oficialPropia: ({ cita, indice, isco08 }) =>
      `ILO 2025 · official task ${citado(cita)}, task ${indice} of your occupation (ISCO-08 ${isco08})`,
    insuficiente: 'Insufficient information: there is no published ILO score and no Lightkeeper estimate for this task',
    estimacionNoDisponible: 'Estimate not available',
    sinReferencias:
      'Insufficient information: the ILO does not publish scores for the tasks of your occupation group, and Lightkeeper has no reference tasks to estimate this one',
  },
  hallazgos: {
    sinDatos: {
      titulo: 'Lightkeeper does not have enough data on your tasks.',
      texto:
        'There are no published ILO scores and no Lightkeeper estimates for the tasks you confirmed. They still appear in the report, marked as insufficient information.',
      sinReferencias:
        'The ILO does not publish scores for the tasks of your occupation group, and Lightkeeper has no reference tasks to estimate them. They still appear in the report, marked as insufficient information.',
      detalle: 'Insufficient information',
    },
    deLasQueTienenDatos: ' with data',
    detalleOit: 'ILO estimate · with its range',
    detalleOitYFaro: 'ILO and Lightkeeper estimates',
    detalleFaro: 'Lightkeeper’s estimate with the ILO scoring criteria',
    segunOit: 'According to the ILO',
    segunOitYFaro: 'According to the ILO and Lightkeeper’s estimate',
    segunFaro: 'According to Lightkeeper’s estimate',
    ningunaAlta: (deLas) => `None of your tasks${deLas} has its score in the high band.`,
    ningunaAltaTexto: 'Their range may reach other bands; check each task.',
    franjas: { baja: 'low', media: 'medium', alta: 'high' },
    loQueMasCambiaEntreFranjas: (tareas, desde, hasta, varias) =>
      `What may change most: ${tareas}; ${varias ? 'the margin of one of them' : 'its margin'} runs from the ${desde} band to the ${hasta} band.`,
    loQueMasCambia: (tareas) => `What may change most: ${tareas}.`,
    loQueMasCambiaTexto: (segunQuien) =>
      `${segunQuien}, their scores are in the high band of potential exposure to generative AI. This does not show that a specific tool can do them correctly.`,
    todasCambian: (deLas) => `All your tasks${deLas} have some potential for change.`,
    todasCambianTexto: 'None of them is in the low band.',
    loQueDependeDeTi: (tareas) => `What depends most on you: ${tareas}.`,
    loQueDependeDeTiTexto: 'These are the tasks with the least potential for change from AI.',
    entreLasMasExpuestas: 'Your occupation is among the most exposed to generative AI.',
    entreLasMenosExpuestas: 'Your occupation is among the least exposed to generative AI.',
    zonaIntermedia: 'Your occupation is in an intermediate zone of exposure to generative AI.',
    posicion: (masAltas, total) =>
      `In the ILO index, ${masAltas} of ${total} occupations have a higher average score. It describes the occupation, not you. The ILO concludes that, overall, generative AI is more likely to transform jobs than to replace them.`,
    detallePosicion: 'Data published by the ILO, 2025',
  },
  caminos: {
    usarLaIa: (tareas) => `Use AI for ${tareas}, without losing control`,
    porqueMasCambia: (tareas, varias, dedicaMucho) => {
      const tiempo = dedicaMucho ? ` and you spend a lot of time on ${varias ? 'them' : 'it'}` : '';
      return `${tareas} ${varias ? 'have' : 'has'} a high potential for change${tiempo}.`;
    },
    reforzar: 'Strengthen low-exposure tasks',
    porqueSigueSiendoTuyo: (tareas, varias) =>
      `${tareas} ${varias ? 'are' : 'is'} in the low band of exposure to generative AI.`,
  },
  objetivos: {
    profesional: (texto) =>
      `Practice ${citado(texto)} with a simulated case and review the result against a checklist.`,
    ia: (texto) =>
      `Compare an AI answer for ${citado(texto)} with sources you can verify and explain its errors and limits.`,
  },
  contexto: {
    sinDatosCataluna: 'This version of Lightkeeper has no data for Catalonia by occupation.',
    sinDatosOcupacion: 'There are no official data for Catalonia for this occupation.',
    demasiadosGrupos: (cantidad, codigos) =>
      `Your occupation is spread across ${cantidad} groups in the Catalan statistics (CNO-11 ${codigos}): too many for a single figure to describe it well.`,
    fuenteGenero: (pagina) => `ODEE and Cambra de Comerç de Barcelona, 2026, p. ${pagina}`,
    avisoCenso: `The figures for employed people come from administrative records, not from a survey. According to the INE, occupation is the hardest thing to know this way. It takes it mainly from SEPE contracts (${porcentajeEn('en', FUENTE_DE_LA_OCUPACION.contratos)} of cases); in ${porcentajeEn('en', FUENTE_DE_LA_OCUPACION.imputada)} it estimates it from other data. That is why some groups show more people than in the Economically Active Population Survey (EPA) and others fewer (INE, methodology of the 2021 Population and Housing Censuses, pp. 57 and 58).`,
  },
};
