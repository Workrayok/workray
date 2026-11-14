// Step 3, intake. If the Keeper understood tasks in the person's story, once the official tasks of the occupation
// are loaded it marks the ones the person mentioned, as a proposal: each carries "Suggested by the Keeper" and the
// source badge, and the person keeps it or unticks it. Every proposal is recorded with AI provenance
// (provenance.js), so the report keeps telling the truth about what was inferred.

import { crear } from '../../dom.js';
import { escribir } from '../../idioma.js';
import { senalDeCancelacion } from '../../recorrido/api/transporte.js';
import { decirFaro } from '../../recorrido/conversacion.js';
import { traducible } from '../../textos.js';
import { sourceLabel } from './badge.js';
import { isOff, keeperCanWork, loadKeeper } from './core.js';
import { markSuggested, suggestionSource } from './provenance.js';
import { mentionedTasks } from './understood.js';

/** @import { Source, TaskMatch } from './core.js' */

/**
 * An official task of the chosen occupation, as the journey holds it: its text in English always, in Spanish if
 * published.
 * @typedef {{ id: string, texto_en: string, texto_es?: string | null }} OfficialTask
 */
/**
 * How the journey applies a proposal: `mark` adds the official task to the person's tasks and returns the new task,
 * or null if it cannot be added (already counted, or the list is full); `done` repaints the card.
 * @template {OfficialTask} Official
 * @typedef {{ mark: (official: Official) => object | null, done: () => void }} Proposal
 */

/** The official tasks already proposed in this conversation: unticking one is final, it is not proposed again. */
const proposed = new Set();

/**
 * Forgets what was proposed. The journey calls it when the conversation starts again.
 * @returns {void}
 */
export function forgetSuggestions() {
  proposed.clear();
}

/**
 * Asks the Keeper which official tasks the person mentioned. Null when there is nothing to ask or it declined.
 * @param {readonly OfficialTask[]} official @param {AbortSignal} signal @returns {Promise<TaskMatch | null>}
 */
async function matchMentioned(official, signal) {
  const mentioned = mentionedTasks();
  if (!mentioned.length || !official.length || !keeperCanWork()) {
    return null;
  }
  const keeper = await loadKeeper();
  const candidates = official.map(({ id, texto_en }) => ({ id, text: texto_en }));
  const result = await keeper?.matchTasks([...mentioned], candidates, { signal });
  return !result || isOff(result) || signal.aborted ? null : result;
}

/**
 * Marks as proposals the official tasks the person mentioned in their story, and says so in the conversation.
 * Resolves to how many it marked. A Keeper failure marks nothing and says nothing: the person marks by hand.
 * @template {OfficialTask} Official
 * @param {readonly Official[]} official @param {Proposal<Official>} proposal @returns {Promise<number>}
 */
export async function suggestMentionedTasks(official, { mark, done }) {
  const signal = senalDeCancelacion();
  /** @type {TaskMatch | null} */
  let match = null;
  try {
    match = await matchMentioned(official, signal);
  } catch (error) {
    console.warn('The Keeper could not match the tasks.', error);
  }
  if (!match) {
    return 0;
  }
  let marked = 0;
  for (const task of official.filter(({ id }) => match.ids.includes(id) && !proposed.has(id))) {
    proposed.add(task.id);
    const added = mark(task);
    if (added) {
      markSuggested(added, match.source);
      marked += 1;
    }
  }
  if (marked) {
    done();
    const key = marked === 1 ? 'keeper.tasks.marked-one' : 'keeper.tasks.marked-many';
    // Without scrolling: the person is already choosing in the card, and the note is announced by the log.
    decirFaro(traducible(key, { count: marked }), { tipo: 'nota', desplazar: false });
  }
  return marked;
}

/**
 * The line under a proposed task: who proposed it and where the Keeper worked.
 * @param {Source} source @returns {HTMLElement}
 */
function suggestionLine(source) {
  const line = crear(
    'small',
    { className: 'kp-suggested' },
    escribir(crear('span', { className: 'kp-suggested-name' }), traducible('keeper.tasks.suggested')),
    escribir(crear('span', { className: 'kp-suggested-source' }), sourceLabel(source)),
  );
  line.dataset.source = source;
  return line;
}

/**
 * Labels, in the painted list of official tasks, the ones the Keeper proposed. The journey calls it every time it
 * repaints the list; with no proposals it does nothing.
 * @param {HTMLElement} list The container of the official task lists.
 * @param {readonly { id: number | string }[]} tasks The person's tasks.
 * @returns {void}
 */
export function labelSuggestedTasks(list, tasks) {
  for (const task of tasks) {
    const source = suggestionSource(task);
    if (source) {
      list.querySelector(`[data-tarea="${task.id}"] .rc-opcion`)?.append(suggestionLine(source));
    }
  }
}
