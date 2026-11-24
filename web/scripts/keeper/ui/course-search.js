// What the course box does with what the person wants to learn, without the screen (the screen is courses.js):
//
//   1. With the Keeper at work, the request becomes the parameters the training engine already takes: keywords,
//      format and pace (`searchCourses`). Without it, or if it fails, the request's own words are the keywords.
//   2. The training engine selects the courses in the real catalog, on this device, with the journey's preferences
//      and that format (`seleccionarEnElDispositivo`). The pace and the keywords then order and narrow its list.
//   3. With the Keeper at work, it chooses at most three of those courses and says why each fits (`adviseCourses`).
//      Only identifiers of that list count: anything else is dropped here as well as in the core.
//   4. Without the Keeper, or if it fails or takes too long, the courses whose titles match the keywords are shown as
//      the engine found them, without explanations. With no match, the outcome is "none": nothing is invented.

import { lineasDeLaFicha } from '../../recorrido/plan-formacion/ficha-oferta.js';
import { textoBuscable } from '../../texto-buscable.js';
import { MAX_CANDIDATES, MAX_PICKS } from '../courses.js';

/** @import { OpcionPlan, PreferenciasSeleccion, SeleccionFormacion } from '../../../../src/seleccion-formacion/contrato.ts' */
/** @import { CourseAdvice, CourseSearch, KeeperApi, Off } from './core.js' */

/**
 * A course to show: the engine's option, with the catalog's details, and why it fits when the Keeper said so.
 * @typedef {{ option: OpcionPlan, why: string | null }} ShownCourse
 */
/**
 * What the box shows: the Keeper's advice, the engine's matches without explanations, or nothing that fits.
 * @typedef {{ kind: 'advised', source: import('./core.js').Source, reason?: import('./core.js').Reason,
 *   lead: string | null, courses: ShownCourse[] } | { kind: 'found', courses: ShownCourse[] } | { kind: 'none' }}
 *   CourseOutcome
 */
/**
 * Runs one Keeper request within the journey's time limit; null when it was declined, failed or took too long.
 * @typedef {<Result extends object>(step: 'search' | 'advise',
 *   work: (keeper: KeeperApi, signal: AbortSignal) => Promise<Result | Off>) => Promise<Result | null>} Ask
 */
/**
 * @typedef {Object} CourseRequest
 * @property {string} request What the person wrote.
 * @property {PreferenciasSeleccion} base The journey's preferences for the training engine.
 * @property {(preferences: PreferenciasSeleccion, signal: AbortSignal) => Promise<SeleccionFormacion>} select
 * @property {boolean} canWork Whether the Keeper can take a task now.
 * @property {Ask} ask Runs a Keeper request within the time limit, cancelled also when the box closes.
 * @property {string} occupation The occupation of the report, as the person reads it.
 * @property {string[]} tasks The person's tasks in the report.
 * @property {'es' | 'ca' | 'en'} uiLanguage
 * @property {AbortSignal} signal The journey's: aborted when the roadmap is left.
 */

/** A keyword of the request needs this many letters: shorter words ("to", "my", "de") match almost any title. */
const MIN_KEYWORD_LETTERS = 4;
const WORDS = /[\p{L}\p{N}]+/gu;
/** The format the engine takes for each format the Keeper reads. */
const ENGINE_MODES = Object.freeze({ online: 'en-linea', 'in-person': 'presencial' });
/** The catalog paces that fit each pace the Keeper reads; a course whose pace is not stated is kept. */
const FITTING_PACES = Object.freeze({ 'self-paced': ['asincrona', 'mixta'], 'set-times': ['sincrona', 'mixta'] });

/**
 * The keywords of a text, as the catalog search compares them.
 * @param {readonly string[]} texts @returns {string[]}
 */
export function keywordsOf(texts) {
  const words = texts.flatMap((text) => textoBuscable(text).match(WORDS) ?? []);
  return [...new Set(words.filter((word) => [...word].length >= MIN_KEYWORD_LETTERS))];
}

/**
 * The engine's options, once each: a course can be in both blocks (AI and digital skills).
 * @param {SeleccionFormacion} selection @returns {OpcionPlan[]}
 */
export function optionsOf(selection) {
  const seen = new Set();
  return [...selection.opciones.ia, ...selection.opciones.digital].filter(({ oferta }) => {
    const fresh = !seen.has(oferta.unidad.id);
    seen.add(oferta.unidad.id);
    return fresh;
  });
}

/**
 * Whether the catalog's pace of a course fits the pace asked for. A pace the catalog does not state is not a reason
 * to leave a course out.
 * @param {OpcionPlan} option @param {string} pace
 */
function fitsPace(option, pace) {
  const fitting = FITTING_PACES[/** @type {keyof typeof FITTING_PACES} */ (pace)];
  const { motivo, valor } = option.oferta.hechos.sincronia;
  return !fitting || motivo !== 'conocido' || fitting.includes(String(valor));
}

/**
 * How many keywords the title or the provider of a course contains.
 * @param {OpcionPlan} option @param {readonly string[]} keywords
 */
function hits(option, keywords) {
  const text = textoBuscable(`${option.oferta.titulo_programa} ${option.proveedor}`);
  return keywords.filter((keyword) => text.includes(keyword)).length;
}

/**
 * The official sheet of a course, as the Keeper reads it: title and the catalog's details, in the person's language.
 * @param {OpcionPlan} option @param {'es' | 'ca' | 'en'} language @returns {string}
 */
export function sheetOf(option, language) {
  return [option.oferta.titulo_programa, ...lineasDeLaFicha(option, language)].join('. ');
}

/**
 * The engine's options with the pace asked for, those that match more keywords first (the engine's order otherwise).
 * @param {OpcionPlan[]} options @param {string} pace @param {readonly string[]} keywords
 * @returns {{ option: OpcionPlan, hits: number }[]}
 */
export function rankCourses(options, pace, keywords) {
  return options
    .filter((option) => fitsPace(option, pace))
    .map((option) => ({ option, hits: hits(option, keywords) }))
    .sort((a, b) => b.hits - a.hits);
}

/**
 * The Keeper's advice as courses to show. Only courses of the list it received count, once each.
 * @param {CourseAdvice} advice @param {readonly OpcionPlan[]} candidates @returns {CourseOutcome}
 */
export function advisedOutcome(advice, candidates) {
  const byId = new Map(candidates.map((option) => [option.oferta.unidad.id, option]));
  /** @type {ShownCourse[]} */
  const courses = [];
  for (const { id, why } of advice.picks) {
    const option = byId.get(id);
    if (option && courses.length < MAX_PICKS && !courses.some((shown) => shown.option === option)) {
      courses.push({ option, why: typeof why === 'string' && why.trim() ? why : null });
    }
  }
  if (!courses.length) {
    return { kind: 'none' };
  }
  const { source, reason, lead } = advice;
  return { kind: 'advised', source, ...(reason ? { reason } : {}), lead, courses };
}

/**
 * Searches the catalog with the training engine and, when the Keeper can work, lets it choose and explain.
 * The engine's own failure is not hidden: it rejects, and the box says the catalog could not be searched.
 * @param {CourseRequest} request @returns {Promise<CourseOutcome>}
 */
export async function findCourses({ request, base, select, canWork, ask, occupation, tasks, uiLanguage, signal }) {
  /** @type {CourseSearch | null} */
  const search = canWork
    ? await ask('search', (keeper, limit) => keeper.searchCourses(request, { uiLanguage, signal: limit }))
    : null;
  const mode = ENGINE_MODES[/** @type {keyof typeof ENGINE_MODES} */ (search?.mode ?? 'any')] ?? base.modalidad;
  const selection = await select({ ...base, modalidad: mode }, signal);
  const keywords = keywordsOf([request, ...(search?.words ?? [])]);
  const ranked = rankCourses(optionsOf(selection), search?.pace ?? 'any', keywords);
  if (!ranked.length) {
    return { kind: 'none' };
  }
  // The Keeper chooses from the first of the engine's ordered list.
  const candidates = ranked.slice(0, MAX_CANDIDATES).map(({ option }) => option);
  const courses = candidates.map((option) => ({ id: option.oferta.unidad.id, sheet: sheetOf(option, uiLanguage) }));
  // A box closed meanwhile (the roadmap was left) asks nothing more of the Keeper.
  /** @type {CourseAdvice | null} */
  const advice =
    canWork && !signal.aborted
      ? await ask('advise', (keeper, limit) =>
          keeper.adviseCourses(request, { occupation, tasks, courses }, { uiLanguage, signal: limit }),
        )
      : null;
  if (advice && !signal.aborted) {
    return advisedOutcome(advice, candidates);
  }
  // As many as the Keeper would propose: the same short list, with or without it.
  const matched = ranked.filter((course) => course.hits > 0).slice(0, MAX_PICKS);
  return matched.length
    ? { kind: 'found', courses: matched.map(({ option }) => ({ option, why: null })) }
    : { kind: 'none' };
}
