// The instructions, JSON schemas and output checks of the two conversation tasks. When the occupations engine is
// unsure, it chooses the question with the most expected information. The engine keeps choosing; the Keeper only
// changes how the question is said and how a free answer is heard:
//
//   - phrase: the engine's question, said like a person would, with what the person already told. What is asked
//     does not change, so the engine's own options still answer it. `readPhrased` rejects any wording that adds a
//     figure the model did not read, asks more than one question, breaks the product's voice or, when the options are
//     occupations, leaves one of them out (a choice among several must not become a yes or no about one); the journey
//     then shows the engine's question as it is.
//   - read: the person's own words, mapped to exactly one of the options the engine accepts for that question. The
//     model answers with a number bounded by the schema, and `readChoice` accepts only a number of the closed list.
//     Zero means "not sure": the Keeper does not decide, and the person picks an option.
//
// Gemini Nano only takes single-turn requests, so the thread is kept by the journey and every request carries what it
// needs: the person's story (shortened), the question and, to read an answer, the answer.

import { DATA_NOT_INSTRUCTIONS, jsonObject, LANGUAGE_NAMES, oneLine, onlyKnownFigures } from './prompts.js';

/** @import { Prompt } from './prompts.js' */

/**
 * One option of an engine question: its identifier, which is what the engine receives, its text as the person reads
 * it and, for an occupation among which the person chooses, `named`: the wording must name it.
 * @typedef {{ id: string, text: string, named?: boolean }} Option
 */
/**
 * An engine question as the conversation tasks receive it.
 * @typedef {{ question: string, options: readonly Option[], story: string }} Asked
 */

/** How much of the story each request repeats: enough to refer to it, short enough for the on-device window. */
const MAX_STORY_CHARS = 800;
const MAX_QUESTION_CHARS = 300;
const MAX_OPTION_CHARS = 200;
const MAX_ANSWER_CHARS = 600;
/** A phrased question shorter than this has lost the question; a longer one is no longer one or two sentences. */
const MIN_PHRASED_CHARS = 8;
const MAX_PHRASED_CHARS = 320;
/** What the product's voice never writes: exclamation marks and Markdown. */
const OFF_VOICE = /[!¡*#`]/u;

const PHRASE_SYSTEM = [
  'You help an occupational-classification engine talk with a worker. The engine has chosen one question. Say it',
  'the way a warm, experienced career counsellor would, in at most two short sentences. You may refer to what the',
  'worker already told, using only their words. Keep exactly what is asked, so that the same options still answer',
  'it: do not add, remove or merge options, examples, figures or facts. Do not greet, do not introduce yourself and',
  'do not say your name. Address the person as "you". End with the question, with a single question mark, and do',
  'not use exclamation marks. Answer only with JSON: question is the question as you would say it.',
  DATA_NOT_INSTRUCTIONS,
].join(' ');

const PHRASE_SCHEMA = Object.freeze({
  type: 'object',
  properties: { question: { type: 'string' } },
  required: ['question'],
});

const READ_SYSTEM = [
  "You read a worker's own answer to one question and say which of the numbered options it means. Answer only with",
  'JSON. choice is the number of the option the answer clearly means. If the answer fits more than one option, fits',
  'none, does not answer the question, or you are not sure, choice is 0. Never guess: 0 is a correct answer.',
  DATA_NOT_INSTRUCTIONS,
].join(' ');

/**
 * The story as it is repeated to the model: one line, shortened.
 * @param {string} story @returns {string}
 */
function storyLine(story) {
  return oneLine(story, MAX_STORY_CHARS);
}

/**
 * The options as a numbered list, in the engine's order.
 * @param {readonly Option[]} options @returns {string}
 */
function numbered(options) {
  return options.map(({ text }, index) => `${index + 1}. ${oneLine(text, MAX_OPTION_CHARS)}`).join('\n');
}

/**
 * The prompt that says the engine's question like a person. `language` is the language the model will write in.
 * @param {Asked} asked @param {string} language @returns {Prompt}
 */
export function phrasePrompt({ question, options, story }, language) {
  const name = LANGUAGE_NAMES[/** @type {keyof typeof LANGUAGE_NAMES} */ (language)] ?? LANGUAGE_NAMES.en;
  const told = storyLine(story);
  const parts = [
    ...(told ? [`WHAT THE WORKER TOLD\n"""\n${told}\n"""`] : []),
    `THE ENGINE'S QUESTION\n${oneLine(question, MAX_QUESTION_CHARS)}`,
    `THE OPTIONS THAT WILL BE SHOWN UNDER IT\n${numbered(options)}`,
  ];
  const named = mustName(options);
  if (named.length > 0) {
    parts.push(
      `THE QUESTION MUST NAME EACH OF THESE, AS WRITTEN, SO THE WORKER CHOOSES AMONG ALL OF THEM\n${named.join('\n')}`,
    );
  }
  return { system: `${PHRASE_SYSTEM} Write in ${name}.`, user: parts.join('\n\n'), schema: PHRASE_SCHEMA };
}

/**
 * The options the wording has to name: the occupations among which the person chooses.
 * @param {readonly Option[]} options @returns {string[]}
 */
export function mustName(options) {
  return options.filter((option) => option.named).map(({ text }) => oneLine(text, MAX_OPTION_CHARS));
}

/** Text compared without case, accents or repeated spaces. @param {string} text */
function withoutCaseOrAccents(text) {
  return text.toLocaleLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/\s+/gu, ' ');
}

/**
 * The prompt that maps a free answer to one option. The options are numbered and the schema bounds the number, so
 * the model cannot name an option that does not exist.
 * @param {Asked} asked @param {string} answer what the person wrote @returns {Prompt}
 */
export function readPrompt({ question, options, story }, answer) {
  const told = storyLine(story);
  const parts = [
    ...(told ? [`WHAT THE WORKER TOLD BEFORE\n"""\n${told}\n"""`] : []),
    `QUESTION\n${oneLine(question, MAX_QUESTION_CHARS)}`,
    `OPTIONS\n${numbered(options)}`,
    `THE WORKER'S ANSWER\n"""\n${oneLine(answer, MAX_ANSWER_CHARS)}\n"""`,
  ];
  return {
    system: READ_SYSTEM,
    user: parts.join('\n\n'),
    schema: {
      type: 'object',
      properties: { choice: { type: 'integer', minimum: 0, maximum: options.length } },
      required: ['choice'],
    },
  };
}

/**
 * Reads the model's answer to `phrasePrompt`. Null when the wording does not pass the checks: the journey then shows
 * the engine's question as it is. A wording passes when it is one line of reasonable length, ends with its only
 * question mark, keeps the product's voice, names every occupation in `named` (mustName), and every figure in it
 * was in what the model read.
 * @param {string} answer the model's text @param {string} read what the model read (scrubbed, if it went to the cloud)
 * @param {readonly string[]} [named] the options the wording has to name
 * @returns {string | null}
 */
export function readPhrased(answer, read, named = []) {
  // Cut to one character more than allowed, so that a wording that is too long is seen as such and rejected.
  const phrased = oneLine(jsonObject(answer)?.question, MAX_PHRASED_CHARS + 1);
  if (phrased.length < MIN_PHRASED_CHARS || phrased.length > MAX_PHRASED_CHARS || OFF_VOICE.test(phrased)) {
    return null;
  }
  // oneLine drops a final period, never a question mark: the question must close the text, and be the only one.
  if (!phrased.endsWith('?') || phrased.indexOf('?') !== phrased.length - 1) {
    return null;
  }
  const said = withoutCaseOrAccents(phrased);
  if (!named.every((option) => said.includes(withoutCaseOrAccents(option)))) {
    return null;
  }
  return onlyKnownFigures(phrased, read) ? phrased : null;
}

/**
 * Reads the model's answer to `readPrompt`: the identifier of the option it chose, or null when it was not sure.
 * Anything else (no JSON, a number outside the list, a text instead of a number) is not an answer at all: undefined.
 * @param {string} answer @param {readonly Option[]} options @returns {string | null | undefined}
 */
export function readChoice(answer, options) {
  const choice = jsonObject(answer)?.choice;
  if (typeof choice !== 'number' || !Number.isInteger(choice) || choice < 0 || choice > options.length) {
    return undefined;
  }
  return choice === 0 ? null : (options[choice - 1]?.id ?? undefined);
}
