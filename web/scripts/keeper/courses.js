// The two course-advice tasks of the Keeper. The training engine searches the real catalog; the Keeper never adds a
// course to what it found:
//
//   - search: what the person wants to learn, in their own words, turned into the parameters the engine already
//     takes (a few keywords, the format and the pace). `readSearch` keeps only the values the engine admits.
//   - advise: at most three courses chosen from the numbered list the engine found, each with one sentence on why it
//     fits, and a first sentence with the conclusion. `readAdvice` keeps only numbers of that list, without repeats,
//     and drops any sentence that cites a figure or a detail its course's official sheet does not contain: the course
//     is then shown without it. Title, hours, format, price and link always come from the catalog.
//
// Gemini Nano only takes single-turn requests, so every request carries what it needs.

import { DATA_NOT_INSTRUCTIONS, jsonObject, LANGUAGE_NAMES, oneLine } from './prompts.js';
import { runTask } from './runner.js';

/** @import { RunReason } from './routing.js' */
/** @import { Context, Off, Source } from './runner.js' */

/** The search parameters the engine admits. Anything else is read as "any". */
export const COURSE_MODES = Object.freeze(['online', 'in-person', 'any']);
export const COURSE_PACES = Object.freeze(['self-paced', 'set-times', 'any']);
/** At most this many courses are proposed: a short list the person can read at once. */
export const MAX_PICKS = 3;
/** At most this many courses are sent to the model: enough to choose from, small enough for the device window. */
export const MAX_CANDIDATES = 12;
const MAX_WORDS = 5;
const MAX_REQUEST_CHARS = 400;
const MAX_SHEET_CHARS = 600;
const MAX_CONTEXT_CHARS = 300;
const MIN_SENTENCE_CHARS = 8;
const MAX_SENTENCE_CHARS = 260;
/** A keyword: letters, digits, apostrophes and hyphens, as the catalog search reads them. */
const KEYWORD = /^[\p{L}\p{N}][\p{L}\p{N}'’-]{1,39}$/u;
/** What the product's voice never writes: exclamation marks and Markdown. */
const OFF_VOICE = /[!¡*#`]/u;
/** Details a sentence may only cite if its sheet has them (figures and prices), and one it never writes (an address). */
const NUMBERS = /\d+(?:[.,]\d+)*/gu;
const CURRENCIES = /[€$£]/gu;
const ADDRESSES = /https?:|www\.|@/iu;

/**
 * A course as the advise task reads it: the engine's identifier and its official sheet, as text.
 * @typedef {{ id: string, sheet: string }} CourseSheet
 */
/**
 * What the advise task receives.
 * @typedef {{ occupation: string, tasks: readonly string[], courses: readonly CourseSheet[] }} CourseContext
 */
/** @typedef {{ words: string[], mode: string, pace: string }} SearchParameters */
/** @typedef {{ lead: string | null, picks: { id: string, why: string | null }[] }} Advice */
/** @typedef {{ uiLanguage: string, signal?: AbortSignal }} CourseOptions */

const SEARCH_SYSTEM = [
  'A worker says what they would like to learn. Turn it into the parameters of a search in a catalog of free',
  'courses whose titles are in Spanish and Catalan. words: up to five short keywords, in Spanish, that the title of a',
  'fitting course would contain. mode: "online", "in-person" or "any". pace: "self-paced" when the worker needs to',
  'study at any time (for example, only in the evenings), "set-times" when they want live sessions, otherwise "any".',
  'Answer only with JSON.',
  DATA_NOT_INSTRUCTIONS,
].join(' ');

const SEARCH_SCHEMA = Object.freeze({
  type: 'object',
  properties: {
    words: { type: 'array', items: { type: 'string' }, maxItems: MAX_WORDS },
    mode: { type: 'string', enum: COURSE_MODES },
    pace: { type: 'string', enum: COURSE_PACES },
  },
  required: ['words', 'mode', 'pace'],
});

const ADVISE_SYSTEM = [
  'You help a worker choose training. You receive what they would like to learn, their occupation and tasks, and a',
  'numbered list of courses from an official catalog, each with its official details. Choose at most three courses',
  'of the list that fit what they asked, the most useful first. For each one, why is one short sentence that says',
  'why it fits this worker. Use only the course details and the worker’s words: never add figures, dates, prices,',
  'places or facts that are not in that course’s details. If no course fits, picks is an empty list. lead is one',
  'sentence that gives the conclusion first. Address the person as "you", without greetings and without exclamation',
  'marks. Answer only with JSON.',
  DATA_NOT_INSTRUCTIONS,
].join(' ');

/**
 * The prompt that turns a request into search parameters.
 * @param {string} request @returns {import('./prompts.js').Prompt}
 */
export function searchPrompt(request) {
  return {
    system: SEARCH_SYSTEM,
    user: `WHAT THE WORKER WOULD LIKE TO LEARN\n"""\n${oneLine(request, MAX_REQUEST_CHARS)}\n"""`,
    schema: SEARCH_SCHEMA,
  };
}

/**
 * Reads the model's answer to `searchPrompt`: only keywords that look like words, and only the admitted format and
 * pace. Null when the answer is not an object at all.
 * @param {string} answer @returns {SearchParameters | null}
 */
export function readSearch(answer) {
  const read = jsonObject(answer);
  if (!read) {
    return null;
  }
  const words = Array.isArray(read.words)
    ? [...new Set(read.words.filter((word) => typeof word === 'string' && KEYWORD.test(word.trim())))]
    : [];
  return {
    words: words.map((word) => word.trim()).slice(0, MAX_WORDS),
    mode: admitted(COURSE_MODES, read.mode),
    pace: admitted(COURSE_PACES, read.pace),
  };
}

/**
 * A value of a closed list, or "any" for anything else.
 * @param {readonly string[]} list @param {unknown} value @returns {string}
 */
function admitted(list, value) {
  return typeof value === 'string' && list.includes(value) ? value : 'any';
}

/**
 * The prompt that chooses and explains. The courses are numbered and the schema bounds the number, so the model
 * cannot name a course the engine did not find.
 * @param {string} request @param {CourseContext} context @param {string} language the language the model writes in
 * @returns {import('./prompts.js').Prompt}
 */
export function advisePrompt(request, { occupation, tasks, courses }, language) {
  const name = LANGUAGE_NAMES[/** @type {keyof typeof LANGUAGE_NAMES} */ (language)] ?? LANGUAGE_NAMES.en;
  const listed = courses.slice(0, MAX_CANDIDATES);
  const worker = [
    ...(occupation ? [`Occupation: ${oneLine(occupation, MAX_CONTEXT_CHARS)}`] : []),
    ...(tasks.length ? [`Tasks: ${oneLine(tasks.join('; '), MAX_CONTEXT_CHARS)}`] : []),
  ];
  const parts = [
    `WHAT THE WORKER WOULD LIKE TO LEARN\n"""\n${oneLine(request, MAX_REQUEST_CHARS)}\n"""`,
    ...(worker.length ? [`THE WORKER\n${worker.join('\n')}`] : []),
    `THE COURSES\n${listed.map(({ sheet }, index) => `${index + 1}. ${oneLine(sheet, MAX_SHEET_CHARS)}`).join('\n')}`,
  ];
  return {
    system: `${ADVISE_SYSTEM} Write in ${name}.`,
    user: parts.join('\n\n'),
    schema: {
      type: 'object',
      properties: {
        lead: { type: 'string' },
        picks: {
          type: 'array',
          maxItems: MAX_PICKS,
          items: {
            type: 'object',
            properties: { course: { type: 'integer', minimum: 1, maximum: listed.length }, why: { type: 'string' } },
            required: ['course', 'why'],
          },
        },
      },
      required: ['lead', 'picks'],
    },
  };
}

/**
 * The details of a text that only a source may give: its figures and currency signs, as written.
 * @param {string} text @returns {Set<string>}
 */
function detailsIn(text) {
  return new Set([...(text.match(NUMBERS) ?? []), ...(text.match(CURRENCIES) ?? [])]);
}

/**
 * A sentence of the model, or null when it breaks the voice or cites a detail that `source` does not contain.
 * @param {unknown} value @param {string} source @returns {string | null}
 */
function checkedSentence(value, source) {
  // Cut to one character more than allowed, so that a sentence that is too long is seen as such and dropped.
  const sentence = oneLine(value, MAX_SENTENCE_CHARS + 1);
  if (sentence.length < MIN_SENTENCE_CHARS || sentence.length > MAX_SENTENCE_CHARS) {
    return null;
  }
  if (OFF_VOICE.test(sentence) || ADDRESSES.test(sentence)) {
    return null;
  }
  const known = detailsIn(source);
  if (![...detailsIn(sentence)].every((detail) => known.has(detail))) {
    return null;
  }
  // oneLine drops a final period; the sentence is shown as a sentence.
  return /[.?…]$/u.test(sentence) ? sentence : `${sentence}.`;
}

/**
 * Reads the model's answer to `advisePrompt`. Only numbers of the list count, each once and at most three; any other
 * pick is dropped. A "why" is kept only if every figure in it is in its own course's sheet; the lead, only if every
 * figure is in the sheets of the courses chosen. Null when the answer is not advice at all.
 * @param {string} answer @param {readonly CourseSheet[]} courses the list the model read, in its order
 * @returns {Advice | null}
 */
export function readAdvice(answer, courses) {
  const read = jsonObject(answer);
  if (!read || !Array.isArray(read.picks)) {
    return null;
  }
  const listed = courses.slice(0, MAX_CANDIDATES);
  /** @type {Map<string, string | null>} */
  const picks = new Map();
  for (const pick of read.picks) {
    const number = pick?.course;
    const course = Number.isInteger(number) ? listed[number - 1] : undefined;
    if (course && !picks.has(course.id) && picks.size < MAX_PICKS) {
      picks.set(course.id, checkedSentence(pick.why, course.sheet));
    }
  }
  const chosen = listed.filter(({ id }) => picks.has(id));
  return {
    lead: picks.size ? checkedSentence(read.lead, chosen.map(({ sheet }) => sheet).join('\n')) : null,
    picks: [...picks].map(([id, why]) => ({ id, why })),
  };
}

/**
 * Turns a request into search parameters. The answer is a few keywords for the engine, so no output language can
 * force it to the cloud.
 * @param {Context} context @param {string} request @param {CourseOptions} options
 * @returns {Promise<({ source: Source, reason: RunReason } & SearchParameters) | Off>}
 */
export async function searchCourses(context, request, { uiLanguage, signal }) {
  const said = String(request ?? '').trim();
  if (!said) {
    return { off: 'failed' };
  }
  const languages = { inputs: ['en', 'es', uiLanguage], output: 'es' };
  const outcome = await runTask(context, { task: 'search', build: () => searchPrompt(said), languages }, { signal });
  if ('off' in outcome) {
    return outcome;
  }
  const parameters = readSearch(outcome.text);
  return parameters ? { source: outcome.source, reason: outcome.decision.reason, ...parameters } : { off: 'failed' };
}

/**
 * Chooses at most three of the courses the engine found and says why each fits, in the person's language.
 * @param {Context} context @param {string} request @param {CourseContext} found @param {CourseOptions} options
 * @returns {Promise<({ source: Source, reason: RunReason } & Advice) | Off>}
 */
export async function adviseCourses(context, request, found, { uiLanguage, signal }) {
  const said = String(request ?? '').trim();
  if (!said || !found.courses?.length) {
    return { off: 'failed' };
  }
  // The sheets are in Spanish or Catalan (official titles) and in the person's language (the labels).
  const languages = { inputs: ['en', 'es', uiLanguage], output: uiLanguage };
  /** @param {string} language */
  const build = (language) => advisePrompt(said, found, language);
  const outcome = await runTask(context, { task: 'advise', build, languages }, { signal });
  if ('off' in outcome) {
    return outcome;
  }
  const advice = readAdvice(outcome.text, found.courses);
  return advice ? { source: outcome.source, reason: outcome.decision.reason, ...advice } : { off: 'failed' };
}
