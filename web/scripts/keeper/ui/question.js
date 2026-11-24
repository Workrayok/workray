// Step 2, the engine's questions as a conversation. When the occupations engine is unsure, it chooses the question
// with the most expected information; the engine keeps choosing. With the Keeper at work:
//
//   1. The Keeper says that question like a person, with what the person already told (`keeperWording`). The bubble
//      says where it was written and keeps the engine's own wording one click away. If the Keeper is off, fails,
//      takes too long or writes something that does not pass the checks (../conversation.js), the engine's question
//      is shown as it is.
//   2. The person answers in their own words or taps an option: the buttons are always there (`hearFreeAnswers`).
//   3. A free answer is mapped to exactly one of the engine's options. Under it, a line says how it was taken, where,
//      and offers "Change". If the Keeper is not sure, or cannot answer in time, it does not decide: it asks the
//      person to pick an option.
//
// The engine only ever receives the identifier of one of its own options, chosen or confirmed by the person; the
// free text itself never reaches it. Where each request runs is the Keeper's usual rule (routing.js): the device
// first, the cloud only with the person's permission and after scrubbing.

import { crear } from '../../dom.js';
import { escribir } from '../../idioma.js';
import { senalDeCancelacion } from '../../recorrido/api/transporte.js';
import { cambiarModo, mostrarCompositor } from '../../recorrido/compositor.js';
import { decirFaro, decirPersona } from '../../recorrido/conversacion.js';
import { enEspera, hayPeticionEnCurso } from '../../recorrido/pagina.js';
import { enIdioma, idiomaActual, resolver, traducible } from '../../textos.js';
import { sourceBadge, sourceWhy } from './badge.js';
import { isOff, keeperCanWork, loadKeeper } from './core.js';

/** @import { Parte } from '../../textos.js' */
/** @import { AnswerChoice, Asked, Phrased, Source } from './core.js' */

/**
 * An engine question as the journey shows it: its wording, its options with what the person says by choosing each
 * one (an option that is an occupation carries its short form, `breve`), and the story told so far.
 * @typedef {{ question: Parte, options: readonly { id: string, dicho: Parte, breve?: unknown }[], story: string }}
 *   OpenQuestion
 */
/**
 * What the journey does with the person's answers to one question.
 * @typedef {Object} AnswerHandlers
 * @property {() => boolean} current Whether the question is still the one on screen.
 * @property {(message: Element) => void} offer Offers the question's buttons again, under `message`.
 * @property {(option: string) => void} answer Gives the engine this option.
 * @property {() => number} answers How many answers the engine has now.
 * @property {() => void} undo Takes back the last answer and asks its question again, as "Back" does.
 */

/**
 * How long the conversation waits for the Keeper. On the device, a short answer takes a second or two; past this,
 * the person is better served by the engine's own question, or by picking an option.
 */
export const KEEPER_WAIT_MS = 8000;
/** The longest free answer the bar takes: one or two sentences. */
const MAX_ANSWER_LETTERS = 600;
const PHRASING = traducible('keeper.question.phrasing');
const READING = traducible('keeper.question.reading');
const PICK = traducible('keeper.question.pick');

/** The engine questions already said in the Keeper's words: going back to one does not ask the model again. */
const phrasedBefore = /** @type {Map<string, Phrased>} */ (new Map());

/**
 * Forgets the questions already said in the Keeper's words. The journey calls it when the conversation starts again.
 * @returns {void}
 */
export function forgetQuestions() {
  phrasedBefore.clear();
}

/**
 * An open question as the Keeper's tasks receive it: plain text in the person's language.
 * @param {OpenQuestion} open @returns {Asked}
 */
function askedOf({ question, options, story }) {
  return {
    question: resolver(question),
    options: options.map(({ id, dicho, breve }) => ({ id, text: resolver(dicho), named: Boolean(breve) })),
    story,
  };
}

/**
 * Runs a Keeper request with the journey's cancellation and a time limit. Null when it was cancelled, took too long,
 * failed or was declined: the caller then goes on without the Keeper. The course box (courses.js) uses it too, with
 * its own signal, aborted when the box closes.
 * @template {object} Result
 * @param {Parte} notice what the conversation says while it waits
 * @param {(keeper: import('./core.js').KeeperApi, signal: AbortSignal) => Promise<Result | import('./core.js').Off>} work
 * @param {AbortSignal} [closed] aborted when whatever asked is gone
 * @returns {Promise<Result | null>}
 */
export async function withinTime(notice, work, closed) {
  const timer = new AbortController();
  const signal = AbortSignal.any([senalDeCancelacion(), timer.signal, ...(closed ? [closed] : [])]);
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let clock;
  const late = new Promise((resolve) => {
    clock = setTimeout(() => {
      timer.abort();
      resolve(null);
    }, KEEPER_WAIT_MS);
  });
  const run = async () => {
    const keeper = await loadKeeper();
    return keeper ? work(keeper, signal) : null;
  };
  try {
    const result = await enEspera({
      boton: null,
      aviso: notice,
      trabajo: () => Promise.race([run(), late]),
      // A Keeper failure is not the person's problem: the conversation goes on with the engine's own words.
      alFallar: (error) => console.warn('The Keeper could not take part in the conversation.', error),
    });
    return result && !isOff(result) && !signal.aborted ? /** @type {Result} */ (result) : null;
  } finally {
    clearTimeout(clock);
  }
}

/**
 * The bubble of a question the Keeper wrote: where it was written, its words, and the engine's own question folded.
 * @param {Phrased} phrased @param {Parte} original @returns {(Parte | Node)[]}
 */
function phrasedStatement(phrased, original) {
  return [
    crear('p', { className: 'kp-asked-source' }, sourceBadge(phrased.source), ...sourceWhy(phrased)),
    enIdioma(phrased.text, idiomaActual()),
    crear(
      'details',
      { className: 'kp-asked-original' },
      escribir(crear('summary'), traducible('keeper.question.original')),
      escribir(crear('p'), original),
    ),
  ];
}

/**
 * What the conversation says to ask an engine question: `statement` as the journey wrote it (its thought, then the
 * engine's question), with the question in the Keeper's words when the Keeper can do it.
 * @param {OpenQuestion} open @param {(Parte | Node)[]} statement @returns {Promise<(Parte | Node)[]>}
 */
export async function keeperWording(open, statement) {
  if (!keeperCanWork()) {
    return statement;
  }
  const asked = askedOf(open);
  const key = JSON.stringify([idiomaActual(), asked.question, asked.options]);
  const phrased =
    phrasedBefore.get(key) ??
    (await withinTime(PHRASING, (keeper, signal) =>
      keeper.phraseQuestion(asked, { uiLanguage: idiomaActual(), signal }),
    ));
  if (!phrased) {
    return statement;
  }
  phrasedBefore.set(key, phrased);
  // The engine's question closes the statement: it is replaced, and the thought before it stays.
  return [...statement.slice(0, -1), ...phrasedStatement(phrased, open.question)];
}

/**
 * "Change" under a free answer: the answer is taken back only while it is still the engine's last one and nothing
 * is in flight. Otherwise the conversation has moved on, and "Back" is the way to return.
 * @param {AnswerHandlers} handlers @param {number} answered how many answers the engine had after this one
 */
function changeAnswer(handlers, answered) {
  if (handlers.answers() === answered && !hayPeticionEnCurso()) {
    handlers.undo();
  }
}

/**
 * The line under a free answer: how the Keeper took it, where, and "Change".
 * @param {Source} source @param {Parte} option what the person says by choosing that option
 * @param {() => void} change
 * @returns {HTMLElement}
 */
function takenAsLine(source, option, change) {
  const button = escribir(
    crear('button', { type: 'button', className: 'kp-taken-change' }),
    traducible('keeper.question.change'),
  );
  button.addEventListener('click', () => {
    // Once used, or once the conversation has moved on, the line only records what happened.
    change();
    button.disabled = true;
  });
  return crear(
    'p',
    { className: 'kp-taken' },
    escribir(crear('span'), traducible('keeper.question.taken')),
    escribir(crear('b'), traducible('keeper.question.quoted', { option })),
    sourceBadge(source),
    button,
  );
}

/**
 * Reads one free answer and acts on it: one option for the engine, with its line under the answer; otherwise, the
 * buttons again.
 * @param {OpenQuestion} open @param {AnswerHandlers} handlers @param {string} text @param {Element | undefined} said
 *   the person's message, which the line follows
 * @returns {Promise<void>}
 */
async function hear(open, handlers, text, said) {
  const asked = askedOf(open);
  /** @type {AnswerChoice | null} */
  const choice = await withinTime(READING, (keeper, signal) =>
    keeper.readAnswer(text, asked, { uiLanguage: idiomaActual(), signal }),
  );
  if (!handlers.current()) {
    return;
  }
  // Only an option of this very question counts: the list is closed, and the engine receives nothing else.
  const option = open.options.find(({ id }) => id === choice?.option);
  if (!(choice && option)) {
    handlers.offer(decirFaro(PICK));
    return;
  }
  handlers.answer(option.id);
  const answered = handlers.answers();
  said?.append(takenAsLine(choice.source, option.dicho, () => changeAnswer(handlers, answered)));
}

/**
 * Opens the bar for a free answer to an engine question, when the Keeper can work. Without it, nothing changes: the
 * person answers with the buttons, as always.
 * @param {OpenQuestion} open @param {AnswerHandlers} handlers
 * @returns {void}
 */
export function hearFreeAnswers(open, handlers) {
  if (!keeperCanWork()) {
    return;
  }
  cambiarModo({
    etiqueta: traducible('keeper.question.answer.label'),
    marcador: traducible('keeper.question.answer.placeholder'),
    limite: MAX_ANSWER_LETTERS,
    alEnviar: (text) => hear(open, handlers, text, decirPersona(text)),
  });
  mostrarCompositor(true);
}
