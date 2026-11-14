// The English label of every coded value a brief report carries (src/dominio/tipos-informe-breve.ts). The report
// codes its levels, trends and times as Spanish words ("alta", "sube", "mucho"); the facts sheet (facts.js) writes
// each one as its label here, and leaves out a value that has none, so no Spanish keyword reaches the model.

export const TIME = Object.freeze({ mucho: 'a lot of time', algo: 'some time', poco: 'little time' });
export const LEVEL = Object.freeze({
  alta: 'high',
  media: 'medium',
  baja: 'low',
  alto: 'high',
  medio: 'medium',
  bajo: 'low',
});
export const TREND = Object.freeze({
  sube: 'up',
  baja: 'down',
  estable: 'stable',
  'sin-dato': 'no earlier figure to compare',
});
/** Why the exposure has its confidence, as the engine decides it (confianzaDeLaExposicion, src/dominio/informe-breve.ts). */
export const CONFIDENCE_REASON = Object.freeze({
  'tareas-sin-nota': "part of the person's time goes to tasks without a score",
  metodos: 'how many published methods agree with the ILO',
  'margen-ancho': "the ILO's two models give very different scores",
  modelos: "the ILO's estimate alone; its two models give close scores",
});
export const PROFILE = Object.freeze({
  mujeres: 'women',
  menores30: 'under 30',
  mayores55: '55 or older',
  universitarios: 'university graduates',
});
export const SIGNAL = Object.freeze({
  empresas: 'AI use by companies',
  personas: 'AI use by people at work',
  'ofertas-ia': 'job offers that ask for AI skills',
  normas: 'AI regulation',
});
export const AREA = Object.freeze({ cataluna: 'Catalonia', espana: 'Spain' });
export const EMPLOYMENT_SOURCE = Object.freeze({ epa: 'labor force survey', censo: 'census' });
/** The languages a report is written in, by name, for the note beside a name in another language. */
export const LANGUAGE_NAMES = Object.freeze({ en: 'English', es: 'Spanish', ca: 'Catalan' });

/**
 * The English label of a coded value of the report, or an empty string if the value has none.
 * @param {Readonly<Record<string, string>>} labels @param {unknown} key @returns {string}
 */
export function label(labels, key) {
  return typeof key === 'string' && Object.hasOwn(labels, key) ? (labels[key] ?? '') : '';
}
