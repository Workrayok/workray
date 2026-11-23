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

import {
  AREA,
  CONFIDENCE_REASON,
  EMPLOYMENT_SOURCE,
  LANGUAGE_NAMES,
  LEVEL,
  label,
  PROFILE,
  SIGNAL,
  TIME,
  TREND,
} from './labels.js';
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
const DEFAULT_YEAR_END_MONTH = 6;
const YEAR_LABEL = /^(\d{4})-\d{2}$/u;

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
  // Written the way a person says it ("up 3.9% on the year before"), because the model copies the phrase as it is.
  const direction = label(TREND, trend);
  const size = `${number(Math.abs(change))}%`;
  const said =
    change === 0 ? 'no change on the year before' : `${change > 0 ? 'up' : 'down'} ${size} on the year before`;
  return `, ${said}${direction ? ` (trend: ${direction})` : ''}`;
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
 * The exposure score of the person's tasks, and how many published methods agree with it.
 * @param {NonNullable<InformeBreve['exposicion']>} exposure @returns {string[]}
 */
function scoreLines({ valor, minimo, maximo, nivel, confianza, motivo, metodos, conNota, sinNota }) {
  const level = label(LEVEL, nivel);
  const confidence = label(LEVEL, confianza);
  const reason = label(CONFIDENCE_REASON, motivo);
  const because = reason ? ` (${reason})` : '';
  const lines = [
    `Exposure to generative AI (ILO scores of this person's tasks, weighted by the time spent on each): ` +
      `${number(valor)} of 100, range ${number(minimo)} to ${number(maximo)}${level ? `, level ${level}` : ''}. ` +
      `${confidence ? `Confidence: ${confidence}${because}. ` : ''}` +
      `Tasks with a score: ${conNota}; without: ${sinNota}.`,
  ];
  const third = label(LEVEL, metodos?.tercio);
  if (metodos && third) {
    lines.push(
      `Published methods that place the occupation in the same third as the ILO (${third}): ` +
        `${metodos.coinciden} of ${metodos.total}.`,
    );
  }
  return lines;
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
  return [
    `Occupation: ${reportName(ocupacion.titulo)} (${codes.join('; ')}).`,
    `Report date: ${wording.period(fecha)}.${datosHasta ? ` Most recent data: ${wording.period(datosHasta)}.` : ''}`,
    ...(exposicion ? scoreLines(exposicion) : []),
  ];
}

/**
 * The person's tasks.
 * @param {Sheet} sheet @returns {string[]}
 */
function taskLines(sheet) {
  const { tareas } = sheet.report;
  const rows = tareas.slice(0, MAX_TASKS).map((task) => taskLine(sheet, task));
  return rows.length ? ["This person's tasks (name | time spent | exposure):", ...rows] : [];
}

/**
 * The tasks that stay most with the person.
 * @param {Sheet} sheet @returns {string[]}
 */
function leastExposedLines({ report, reportName }) {
  const names = report.menosExpuestas.map(({ nombre }) => reportName(nombre));
  return names.length ? [`Least exposed tasks: ${names.join('; ')}.`] : [];
}

/**
 * How generative AI is used at work today: by people like this one, and what it can complete.
 * @param {Sheet} sheet @returns {string[]}
 */
function usageLines({ report, wording }) {
  const { uso, capacidad } = report;
  const lines = [];
  if (uso) {
    const major = uso.granGrupo ? `major group ${uso.granGrupo}` : 'their group';
    const group = uso.grupo ? spanishName(uso.grupo) : major;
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
    lines.push(`- People hired (${period}): ${wording.count(contratacion.personas)}${change}.`);
  }
  if (comparison) {
    lines.push(
      `- People hired and registered job seekers (${wording.period(comparison.periodo)}): ` +
        `${wording.count(comparison.personasContratadas)} hired, ${wording.count(comparison.personasDemandantes)} job seekers, ` +
        `${number(comparison.contratadasPorDemandante)} hired per job seeker. They are different groups of people: ` +
        'this is not a chance of finding work.',
    );
  }
  if (ofertas) {
    const level =
      ofertas.nivel === 'grupo' && ofertas.grupo ? ` (figure for the group ${spanishName(ofertas.grupo)})` : '';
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
    lines.push(`- Employed people (${when}): ${wording.count(empleo.personas)}${change}.`);
  }
  if (salario) {
    const gap = salario.brecha === null ? '' : ` Women earn ${number(salario.brecha)}% less than men.`;
    lines.push(
      `- Average yearly earnings (Spain, ${salario.anio}, ${spanishName(salario.grupo)}): ${wording.count(salario.euros)} euros` +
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
  const years = etiquetas.flatMap((year, index) =>
    publicado[index] ? [`${year}: ${wording.count(valores[index])}`] : [],
  );
  const lastStart = YEAR_LABEL.exec(etiquetas.at(-1) ?? '')?.[1];
  const byDefault = lastStart ? wording.twelveMonthsEndingIn(Number(lastStart) + 1, DEFAULT_YEAR_END_MONTH) : '';
  const latest = periodo ? wording.period(periodo) : byDefault;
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
 * The general context: companies and sectors.
 * @param {Sheet} sheet @returns {string[]}
 */
function contextLines({ report, wording }) {
  const { empresas, sectores } = report;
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
  return lines;
}

/**
 * What to watch: dated data and rules.
 * @param {Sheet} sheet @returns {string[]}
 */
function watchLines({ report, wording }) {
  const signals = report.senales.flatMap(({ clave, proxima }) => {
    const what = label(SIGNAL, clave);
    return what ? [`${what}${proxima ? ` (next date: ${wording.period(proxima)})` : ''}`] : [];
  });
  return signals.length ? [`What to watch: ${signals.join('; ')}.`] : [];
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
 * The sheet of a report, part by part, in the order it is read. The full sheet joins them all; the briefing written
 * on the device gives each of its sections only its own parts (briefing.js).
 * @typedef {Record<'exposure' | 'tasks' | 'leastExposed' | 'usage' | 'market' | 'context' | 'watch', string[]>} SheetParts
 */

/**
 * The parts of the facts sheet of a report.
 * @param {unknown} brief the report's `InformeBreve` (src/dominio/tipos-informe-breve.ts)
 * @param {string} [uiLanguage] the language the person reads, in which dates and periods are written
 * @returns {SheetParts | null} null if `brief` is not a report
 */
export function sheetParts(brief, uiLanguage = 'en') {
  if (!isReport(brief)) {
    return null;
  }
  try {
    const sheet = sheetFor(brief, uiLanguage);
    return {
      exposure: exposureLines(sheet),
      tasks: taskLines(sheet),
      leastExposed: leastExposedLines(sheet),
      usage: usageLines(sheet),
      market: marketLines(sheet),
      context: contextLines(sheet),
      watch: watchLines(sheet),
    };
  } catch {
    // The report arrives from the engine untyped. One that does not have the expected shape gives no sheet, and
    // without a sheet the Keeper declines to explain: better silent than explaining half-read facts.
    return null;
  }
}

/**
 * Lines as a sheet: in order of importance until it is full. A line is never cut.
 * @param {readonly string[]} lines @returns {string}
 */
export function asSheet(lines) {
  let size = 0;
  return lines
    .filter((line) => {
      size += line.length + 1;
      return size <= MAX_FACTS_CHARS;
    })
    .join('\n');
}

/**
 * The facts sheet of a report: every fact the Keeper may use, and nothing else.
 * @param {unknown} brief the report's `InformeBreve` (src/dominio/tipos-informe-breve.ts)
 * @param {string} [uiLanguage] the language the person reads, in which dates and periods are written
 * @returns {string} the sheet; empty if `brief` is not a report
 */
export function factsFromReport(brief, uiLanguage = 'en') {
  const parts = sheetParts(brief, uiLanguage);
  if (!parts) {
    return '';
  }
  const { exposure, tasks, leastExposed, usage, market, context, watch } = parts;
  return asSheet([...exposure, ...tasks, ...leastExposed, ...usage, ...market, ...context, ...watch]);
}
