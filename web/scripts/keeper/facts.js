// The facts sheet: the compact, plain-text digest of a report that the Keeper is allowed to talk about. The report's
// figures come from official sources and are computed by the engine with fixed rules; the model never sees anything
// else and is told to use nothing else (prompts.js). Keeping the sheet small (about 1,500 tokens at most) is what
// lets Gemini Nano explain a report inside its 9,216-token window.
//
// Labels are in English, like the instructions, and every coded value of the report (levels, trends, times) is
// written as its English label; a value without a label is left out, never passed on in Spanish. Dates and periods
// are written in the language the person reads (wording.js). Names stay as the sources publish them, in double
// quotes, so the model copies them instead of half translating them. A section without data is left out rather than
// written as "unknown", so the model has nothing to guess from.

import { verbatim, wordingFor } from './wording.js';

/** @import { InformeBreve, TareaBreve, Direccion } from '../../../src/dominio/tipos-informe-breve.ts' */
/** @import { Wording } from './wording.js' */

/**
 * What every part of the sheet is written with: the report, how dates read, and how names are quoted.
 * @typedef {Object} Sheet
 * @property {InformeBreve} report
 * @property {Wording} wording
 * @property {(name: string) => string} reportName A name the report gives in its own language (occupation, task).
 */

/** About 1,500 tokens. Lines are added in order of importance until the sheet is full; a line is never cut. */
const MAX_FACTS_CHARS = 6000;
const MAX_TASKS = 12;
const MAX_NAME_CHARS = 120;
const MAX_SECTORS = 4;
/** The yearly contract periods run from July to June unless the report says otherwise (src/dominio/informe-breve.ts). */
const DEFAULT_YEAR_END = 'junio';
const YEAR_LABEL = /^(\d{4})-\d{2}$/u;

const TIME = Object.freeze({ mucho: 'a lot of time', algo: 'some time', poco: 'little time' });
const LEVEL = Object.freeze({ alta: 'high', media: 'medium', baja: 'low', alto: 'high', medio: 'medium', bajo: 'low' });
const TREND = Object.freeze({
  sube: 'up',
  baja: 'down',
  estable: 'stable',
  'sin-dato': 'no earlier figure to compare',
});
/** Why the exposure has its confidence, as the engine decides it (confianzaDeLaExposicion, src/dominio/informe-breve.ts). */
const CONFIDENCE_REASON = Object.freeze({
  'tareas-sin-nota': "part of the person's time goes to tasks without a score",
  metodos: 'how many published methods agree with the ILO',
  'margen-ancho': "the ILO's two models give very different scores",
  modelos: "the ILO's estimate alone; its two models give close scores",
});
const PROFILE = Object.freeze({
  mujeres: 'women',
  menores30: 'under 30',
  mayores55: '55 or older',
  universitarios: 'university graduates',
});
const SIGNAL = Object.freeze({
  empresas: 'AI use by companies',
  personas: 'AI use by people at work',
  'ofertas-ia': 'job offers that ask for AI skills',
  normas: 'AI regulation',
});
const AREA = Object.freeze({ cataluna: 'Catalonia', espana: 'Spain' });
const EMPLOYMENT_SOURCE = Object.freeze({ epa: 'labor force survey', censo: 'census' });
/** The languages a report is written in, by name, for the note beside a name in another language. */
const LANGUAGE_NAMES = Object.freeze({ en: 'English', es: 'Spanish', ca: 'Catalan' });

/**
 * The English label of a coded value of the report, or an empty string if the value has none.
 * @param {Readonly<Record<string, string>>} labels @param {unknown} key @returns {string}
 */
function label(labels, key) {
  return typeof key === 'string' && Object.hasOwn(labels, key) ? (labels[key] ?? '') : '';
}

/**
 * A number as the sheet writes it: whole when it is whole, otherwise with one decimal.
 * @param {number} value @returns {string}
 */
function number(value) {
  return String(Math.round(value * 10) / 10);
}

/** @param {string} name @returns {string} */
function short(name) {
  return name.replace(/\s+/g, ' ').trim().slice(0, MAX_NAME_CHARS);
}

/**
 * An official name published only in Spanish (statistical groups, sectors, survey wording).
 * @param {string} name @returns {string}
 */
function spanishName(name) {
  return verbatim(short(name), 'official Spanish name');
}

/**
 * A change over a year: "+3.2% (up)". Empty if the source does not publish it.
 * @param {number | null | undefined} change @param {Direccion} [trend] @returns {string}
 */
function yearlyChange(change, trend) {
  if (typeof change !== 'number') {
    return '';
  }
  const direction = label(TREND, trend);
  return `, change over a year ${change > 0 ? '+' : ''}${number(change)}%${direction ? ` (${direction})` : ''}`;
}

/**
 * One task: its name, the time the person spends on it and its exposure score.
 * @param {Sheet} sheet @param {TareaBreve} task @returns {string}
 */
function taskLine({ reportName }, { nombre, tiempo, valor, franja }) {
  const level = label(LEVEL, franja);
  const score = valor === null ? 'no exposure score' : `exposure ${number(valor)} of 100${level ? ` (${level})` : ''}`;
  return ['-', reportName(nombre), '|', label(TIME, tiempo) || 'time not stated', '|', score].join(' ');
}

/**
 * The occupation and its exposure to generative AI.
 * @param {Sheet} sheet @returns {string[]}
 */
function exposureLines({ report, wording, reportName }) {
  const { ocupacion, exposicion, fecha, datosHasta } = report;
  const codes = [
    `ISCO-08 ${ocupacion.isco08}`,
    ...(ocupacion.cno4.length ? [`CNO-11 ${ocupacion.cno4.join(', ')}`] : []),
  ];
  const lines = [
    `Occupation: ${reportName(ocupacion.titulo)} (${codes.join('; ')}).`,
    `Report date: ${wording.period(fecha)}.${datosHasta ? ` Most recent data: ${wording.period(datosHasta)}.` : ''}`,
  ];
  if (exposicion) {
    const { valor, minimo, maximo, nivel, confianza, motivo, metodos, conNota, sinNota } = exposicion;
    const level = label(LEVEL, nivel);
    const confidence = label(LEVEL, confianza);
    const reason = label(CONFIDENCE_REASON, motivo);
    lines.push(
      `Exposure to generative AI (ILO scores of this person's tasks, weighted by the time spent on each): ` +
        `${number(valor)} of 100, range ${number(minimo)} to ${number(maximo)}${level ? `, level ${level}` : ''}. ` +
        `${confidence ? `Confidence: ${confidence}${reason ? ` (${reason})` : ''}. ` : ''}` +
        `Tasks with a score: ${conNota}; without: ${sinNota}.`,
    );
    const third = label(LEVEL, metodos?.tercio);
    if (metodos && third) {
      lines.push(
        `Published methods that place the occupation in the same third as the ILO (${third}): ` +
          `${metodos.coinciden} of ${metodos.total}.`,
      );
    }
  }
  return lines;
}

/**
 * The person's tasks and the least exposed ones.
 * @param {Sheet} sheet @returns {string[]}
 */
function taskLines(sheet) {
  const { tareas, menosExpuestas } = sheet.report;
  const lines = [];
  if (tareas.length) {
    const rows = tareas.slice(0, MAX_TASKS).map((task) => taskLine(sheet, task));
    lines.push("This person's tasks (name | time spent | exposure):", ...rows);
  }
  if (menosExpuestas.length) {
    lines.push(`Least exposed tasks: ${menosExpuestas.map(({ nombre }) => sheet.reportName(nombre)).join('; ')}.`);
  }
  return lines;
}

/**
 * How generative AI is used at work today: by people like this one, and what it can complete.
 * @param {Sheet} sheet @returns {string[]}
 */
function usageLines({ report, wording }) {
  const { uso, capacidad } = report;
  const lines = [];
  if (uso) {
    const group = uso.grupo ? spanishName(uso.grupo) : uso.granGrupo ? `major group ${uso.granGrupo}` : 'their group';
    const area = label(AREA, uso.ambito);
    const confidence = label(LEVEL, uso.confianza);
    lines.push(
      `People who say they use generative AI for work (INE survey, ${wording.period(uso.anio)}` +
        `${area ? `, ${area}` : ''}, ${group}): ${uso.deCada100} of every 100 ` +
        `(interval ${number(uso.intervalo[0])} to ${number(uso.intervalo[1])}).` +
        `${confidence ? ` Confidence: ${confidence}.` : ''}`,
    );
  }
  lines.push(
    `What AI completes today in long computer tasks (general figure, the same for every occupation, ` +
      `${capacidad.anio}): ${capacidad.deCada100} of every 100 tasks that take a person about ` +
      `${number(capacidad.horasPersona)} hours.`,
  );
  return lines;
}

/**
 * Hiring: people hired, hired against job seekers, and the share of job offers.
 * @param {Sheet} sheet @returns {string[]}
 */
function hiringLines({ report, wording }) {
  const { contratacion, comparacionContratacionDemanda: comparison, ofertas } = report.mercado;
  const lines = [];
  if (contratacion) {
    const period = contratacion.hasta ? wording.twelveMonthsTo(contratacion.hasta) : 'the last 12 months';
    const change = yearlyChange(contratacion.variacion, contratacion.direccion);
    lines.push(`- People hired (${period}): ${contratacion.personas}${change}.`);
  }
  if (comparison) {
    lines.push(
      `- People hired and registered job seekers (${wording.period(comparison.periodo)}): ` +
        `${comparison.personasContratadas} hired, ${comparison.personasDemandantes} job seekers, ` +
        `${number(comparison.contratadasPorDemandante)} hired per job seeker. They are different groups of people: ` +
        'this is not a chance of finding work.',
    );
  }
  if (ofertas) {
    const level = ofertas.nivel === 'grupo' && ofertas.grupo ? ` (figure for the group ${spanishName(ofertas.grupo)})` : '';
    const trend = label(TREND, ofertas.direccion);
    lines.push(
      `- Share of public employment service job offers (${wording.period(ofertas.periodo)}): ` +
        `${number(ofertas.pct)} of every 100${level}${trend ? `, trend ${trend}` : ''}.`,
    );
  }
  return lines;
}

/**
 * Employment and earnings of the occupation's group.
 * @param {Sheet} sheet @returns {string[]}
 */
function employmentLines({ report, wording }) {
  const { empleo, salario } = report.mercado;
  const lines = [];
  if (empleo) {
    const source = label(EMPLOYMENT_SOURCE, empleo.fuente);
    const group = empleo.grupo ? spanishName(empleo.grupo) : `major group ${empleo.codigo}`;
    const change = yearlyChange(empleo.variacion, empleo.direccion);
    const when = [source, wording.period(empleo.hasta), group].filter(Boolean).join(', ');
    lines.push(`- Employed people (${when}): ${empleo.personas}${change}.`);
  }
  if (salario) {
    const gap = salario.brecha === null ? '' : ` Women earn ${number(salario.brecha)}% less than men.`;
    lines.push(
      `- Average yearly earnings (Spain, ${salario.anio}, ${spanishName(salario.grupo)}): ${salario.euros} euros` +
        `${yearlyChange(salario.variacion, salario.direccion)} since ${salario.anioAnterior}.${gap}`,
    );
  }
  return lines;
}

/**
 * The contracts of each yearly period, and the months the latest one covers.
 * @param {Sheet} sheet @param {NonNullable<InformeBreve['mercado']['anual']>} yearly @returns {string}
 */
function contractsLine({ wording }, { etiquetas, valores, publicado, periodo }) {
  const years = etiquetas.flatMap((year, index) => (publicado[index] ? [`${year}: ${valores[index]}`] : []));
  const lastStart = YEAR_LABEL.exec(etiquetas.at(-1) ?? '')?.[1];
  const latest = periodo
    ? wording.period(periodo)
    : lastStart
      ? wording.twelveMonthsTo(`${DEFAULT_YEAR_END} de ${Number(lastStart) + 1}`)
      : '';
  return `- Contracts per 12-month period${latest ? ` (the latest: ${latest})` : ''}: ${years.join('; ')}.`;
}

/**
 * Contracts over the years, where they are signed, and who works in the occupation.
 * @param {Sheet} sheet @returns {string[]}
 */
function peopleAndPlaceLines(sheet) {
  const { anual, comarcas, perfil } = sheet.report.mercado;
  const lines = anual ? [contractsLine(sheet, anual)] : [];
  if (comarcas) {
    const first = comarcas.primeras.map(({ nombre, deCada100 }) => `${verbatim(short(nombre))} ${number(deCada100)}`);
    const rest = `the other ${comarcas.resto.comarcas} counties ${number(comarcas.resto.deCada100)}`;
    lines.push(`- Where contracts are signed (official county names), of every 100: ${first.join('; ')}; ${rest}.`);
  }
  if (perfil) {
    const rows = perfil.filas.flatMap(({ dato, grupo, conjunto }) => {
      const who = label(PROFILE, dato);
      return who ? [`${who} ${number(grupo)}% (all occupations ${number(conjunto)}%)`] : [];
    });
    const relief = perfil.relevo
      ? ` For every 10 people under 30 there are ${number(perfil.relevo.grupo)} aged 55 or older ` +
        `(all occupations ${number(perfil.relevo.conjunto)}).`
      : '';
    const when = perfil.cuando.map(sheet.wording.period).join(', ');
    lines.push(`- Who works in it (${when}): ${rows.join('; ')}.${relief}`);
  }
  return lines;
}

/**
 * The job market of the occupation in Catalonia (earnings are for Spain).
 * @param {Sheet} sheet @returns {string[]}
 */
function marketLines(sheet) {
  const lines = [...hiringLines(sheet), ...employmentLines(sheet), ...peopleAndPlaceLines(sheet)];
  return lines.length ? ['Job market in Catalonia:', ...lines] : [];
}

/**
 * The general context: companies, sectors and what to watch.
 * @param {Sheet} sheet @returns {string[]}
 */
function contextLines({ report, wording }) {
  const { empresas, sectores, senales } = report;
  const lines = [];
  if (typeof empresas?.cataluna.total === 'number') {
    lines.push(
      `Companies in Catalonia (INE business survey, ${wording.period(empresas.vigencia.periodo)}; a general ` +
        `figure, not about this occupation): ${number(empresas.cataluna.total)}%. ` +
        `Measure: ${verbatim(short(empresas.encuesta.medida), "the survey's own wording, in Spanish")}.`,
    );
  }
  if (sectores?.sectores.length) {
    const sectors = sectores.sectores
      .slice(0, MAX_SECTORS)
      .map(({ nombre, porcentaje }) => `${spanishName(nombre)} ${number(porcentaje)}%`);
    lines.push(
      `Sectors where the occupation's group works (census, ${wording.period(sectores.periodo)}): ` +
        `${sectors.join('; ')}.`,
    );
  }
  const signals = senales.flatMap(({ clave, proxima }) => {
    const what = label(SIGNAL, clave);
    return what ? [`${what}${proxima ? ` (next date: ${wording.period(proxima)})` : ''}`] : [];
  });
  if (signals.length) {
    lines.push(`What to watch: ${signals.join('; ')}.`);
  }
  return lines;
}

/**
 * Whether a value has the shape of a brief report, as far as the sheet reads it.
 * @param {unknown} value @returns {value is InformeBreve}
 */
function isReport(value) {
  const report = /** @type {Partial<InformeBreve> | null} */ (typeof value === 'object' ? value : null);
  return (
    typeof report?.ocupacion?.titulo === 'string' &&
    Array.isArray(report.ocupacion.cno4) &&
    Array.isArray(report.tareas) &&
    Array.isArray(report.menosExpuestas) &&
    Array.isArray(report.senales) &&
    typeof report.capacidad === 'object' &&
    typeof report.mercado === 'object' &&
    report.mercado !== null
  );
}

/**
 * How the sheet writes a report for a person who reads `uiLanguage`. The occupation and task names are in the
 * report's language: quoted always, and said to be in that language when the person reads another one.
 * @param {InformeBreve} report @param {string} uiLanguage @returns {Sheet}
 */
function sheetFor(report, uiLanguage) {
  const reportLanguage = label(LANGUAGE_NAMES, report.idioma);
  const note = reportLanguage && report.idioma !== uiLanguage ? `official name, in ${reportLanguage}` : undefined;
  return { report, wording: wordingFor(uiLanguage), reportName: (name) => verbatim(short(name), note) };
}

/**
 * The facts sheet of a report: every fact the Keeper may use, and nothing else.
 * @param {unknown} brief the report's `InformeBreve` (src/dominio/tipos-informe-breve.ts)
 * @param {string} [uiLanguage] the language the person reads, in which dates and periods are written
 * @returns {string} the sheet; empty if `brief` is not a report
 */
export function factsFromReport(brief, uiLanguage = 'en') {
  if (!isReport(brief)) {
    return '';
  }
  /** @type {string[]} */
  let lines;
  try {
    const sheet = sheetFor(brief, uiLanguage);
    lines = [
      ...exposureLines(sheet),
      ...taskLines(sheet),
      ...usageLines(sheet),
      ...marketLines(sheet),
      ...contextLines(sheet),
    ];
  } catch {
    // The report arrives from the engine untyped. One that does not have the expected shape gives no sheet, and
    // without a sheet the Keeper declines to explain: better silent than explaining half-read facts.
    return '';
  }
  let size = 0;
  return lines
    .filter((line) => {
      size += line.length + 1;
      return size <= MAX_FACTS_CHARS;
    })
    .join('\n');
}
