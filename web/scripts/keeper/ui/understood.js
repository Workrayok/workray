// Step 1, intake. When the page is in English and the Keeper can work, the person's story goes through the Keeper
// before it reaches the engine: the Keeper turns it into the Spanish vocabulary of the official classifications, and
// the conversation shows a "What I understood" card with what the person said, in their language, the official terms
// passed to the engine (folded), where the Keeper worked, and two actions. The engine keeps deciding. If the Keeper
// is off or fails, the original text follows the usual path and the person is not interrupted.

import { crear } from '../../dom.js';
import { alCambiarIdioma, escribir } from '../../idioma.js';
import { senalDeCancelacion } from '../../recorrido/api/transporte.js';
import { decirFaro, decirPersona, empezarAPensar, llevarALaVista } from '../../recorrido/conversacion.js';
import { enEspera, enfocar } from '../../recorrido/pagina.js';
import { enIdioma, idiomaActual, traducible } from '../../textos.js';
import { sourceFoot } from './badge.js';
import { isOff, keeperCanWork, loadKeeper, watchKeeper } from './core.js';

/** @import { Story } from './core.js' */

/** The interface language in which stories go through the Keeper: the engine reads Spanish and Catalan itself. */
const KEEPER_LANGUAGE = 'en';
/** The language of the official vocabulary the engine receives. */
const ENGINE_LANGUAGE = 'es';
const READING = traducible('keeper.understood.reading');
const CONFIRM = traducible('keeper.understood.confirm');
const REPHRASE = traducible('keeper.understood.rephrase');

/**
 * The card waiting for the person's answer, if any: settling it disables its buttons and resolves its promise.
 * @type {((engineText: string | null) => void) | null}
 */
let settlePending = null;
/** The tasks the person mentioned in the stories they confirmed, in their words; step 3 matches them. */
let mentioned = /** @type {string[]} */ ([]);

/**
 * Whether what the person writes about their work goes through the Keeper now.
 * @returns {boolean}
 */
export function keeperReadsStories() {
  return idiomaActual() === KEEPER_LANGUAGE && keeperCanWork();
}

/**
 * Whether the journey asks for few words now: the page is in the Keeper's language and the Keeper cannot read the
 * story. The engine then reads English itself, but only as the name of a job or a short sentence ("nurse", "I work as
 * a nurse at the hospital"; motores/ocupaciones/src/busqueda/ingles.ts): the box says so, the official classification
 * is offered beside it and "Try an example" leaves a short one. In Spanish and Catalan the engine reads the whole
 * story, and with the Keeper the person tells it in their own words.
 * @returns {boolean}
 */
export function keeperAsksForFewWords() {
  return idiomaActual() === KEEPER_LANGUAGE && !keeperCanWork();
}

/**
 * Calls `watcher` whenever keeperAsksForFewWords may have changed: the Keeper's state or the person's choice (core.js
 * publishes both), or the page's language. Nothing is passed: the watcher asks for what it needs.
 * @param {() => void} watcher @returns {void}
 */
export function watchFewWords(watcher) {
  watchKeeper(watcher);
  alCambiarIdioma(watcher);
}

/**
 * The tasks the person mentioned in the stories they confirmed.
 * @returns {readonly string[]}
 */
export function mentionedTasks() {
  return mentioned;
}

/**
 * Forgets the intake: the card that was waiting no longer counts and nothing mentioned is remembered. The journey
 * calls it when the conversation starts again.
 * @returns {void}
 */
export function forgetStory() {
  settlePending?.(null);
  mentioned = [];
}

/**
 * Asks the Keeper what the story says. Null when it declined, failed or understood nothing the engine can use.
 * @param {string} text @param {AbortSignal} signal @returns {Promise<Story | null>}
 */
async function interpret(text, signal) {
  // The thought of the conversation: one line that fills once and stays, for as long as the Keeper takes.
  empezarAPensar(READING);
  const keeper = await loadKeeper();
  const result = await keeper?.interpretStory(text, { uiLanguage: idiomaActual(), signal });
  if (!result || isOff(result) || !result.engineText?.trim()) {
    return null;
  }
  return result;
}

/**
 * A row of the card: its name and what the Keeper understood, in the person's words.
 * @param {string} key @param {string | string[]} value @returns {HTMLElement[]}
 */
function understoodRow(key, value) {
  const values = [value].flat().filter((item) => item.trim());
  if (!values.length) {
    return [];
  }
  const detail =
    values.length === 1 && !Array.isArray(value)
      ? crear('dd', { textContent: values[0] ?? '' })
      : crear('dd', {}, crear('ul', {}, ...values.map((item) => crear('li', { textContent: item }))));
  return [crear('div', { className: 'kp-understood-row' }, escribir(crear('dt'), traducible(key)), detail)];
}

/**
 * The "What I understood" card and its two buttons.
 * @param {Story} story
 * @returns {{ card: HTMLElement, confirm: HTMLButtonElement, rephrase: HTMLButtonElement }}
 */
function understoodCard(story) {
  const confirm = escribir(crear('button', { type: 'button', className: 'rc-boton-principal' }), CONFIRM);
  const rephrase = escribir(crear('button', { type: 'button', className: 'rc-boton-secundario' }), REPHRASE);
  const card = crear(
    'div',
    { className: 'kp-card kp-understood' },
    escribir(crear('p', { className: 'kp-card-title' }), traducible('keeper.understood.title')),
    crear(
      'dl',
      { className: 'kp-understood-rows' },
      ...understoodRow('keeper.understood.occupation', story.occupation ?? ''),
      ...understoodRow('keeper.understood.workplace', story.workplace ?? ''),
      ...understoodRow('keeper.understood.tasks', story.tasks ?? []),
    ),
    // The card reads in the person's language. The Spanish terms the engine receives stay one click away.
    crear(
      'details',
      { className: 'kp-understood-engine' },
      escribir(crear('summary', { className: 'kp-understood-engine-name' }), traducible('keeper.understood.engine')),
      escribir(crear('p', { className: 'kp-understood-engine-text' }), enIdioma(story.engineText, ENGINE_LANGUAGE)),
    ),
    sourceFoot(story),
    crear('div', { className: 'kp-card-actions' }, confirm, rephrase),
  );
  return { card, confirm, rephrase };
}

/**
 * Shows the card and waits for the person: "That's right" gives the engine text; "Let me rephrase", null. A card
 * that no longer counts (the person wrote again, went back or erased everything) resolves to null and says nothing.
 * @param {Story} story @param {AbortSignal} signal @returns {Promise<string | null>}
 */
function confirmWithThePerson(story, signal) {
  const { card, confirm, rephrase } = understoodCard(story);
  return new Promise((resolve) => {
    /** @param {string | null} engineText */
    const settle = (engineText) => {
      settlePending = null;
      confirm.disabled = true;
      rephrase.disabled = true;
      resolve(signal.aborted ? null : engineText);
    };
    settlePending = settle;
    confirm.addEventListener('click', () => {
      decirPersona(CONFIRM);
      mentioned = [...mentioned, ...(story.tasks ?? [])];
      settle(story.engineText);
    });
    rephrase.addEventListener('click', () => {
      decirPersona(REPHRASE);
      decirFaro(traducible('keeper.understood.rephrase-reply'));
      settle(null);
    });
    llevarALaVista(decirFaro(card), 'start');
    enfocar(confirm);
  });
}

/**
 * Passes the person's story through the Keeper. Resolves to the text the engine must receive: the official terms the
 * person confirmed, or `text` itself when the Keeper is off or fails. Resolves to null when nothing must be sent:
 * the person wants to rephrase, wrote something else meanwhile, went back or erased the conversation.
 * @param {string} text What the person wrote. @param {Element | null} button The control that sent it.
 * @returns {Promise<string | null>}
 */
export async function understandStory(text, button) {
  // What the person writes now replaces the card that was waiting for an answer.
  settlePending?.(null);
  const signal = senalDeCancelacion();
  const story = await enEspera({
    boton: button,
    aviso: READING,
    trabajo: () => interpret(text, signal),
    // A Keeper failure is not the person's problem: the text goes on as it does without the Keeper.
    alFallar: (error) => console.warn('The Keeper could not read the story.', error),
  });
  if (signal.aborted) {
    return null;
  }
  return story ? confirmWithThePerson(story, signal) : text;
}
