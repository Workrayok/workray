// Which tasks of the journey the Keeper proposed. The report's `sinIa` field states provenance ("nothing here was
// inferred"), so a task the Keeper marked must count as an AI contribution even though it looks like any other
// marked task. The record lives beside the task objects, not inside them: when the person unticks a suggestion the
// task object is dropped, and ticking the same official task again by hand creates a new one with no AI provenance.

/** @import { Source } from './core.js' */

/** The source of each task the Keeper proposed. @type {WeakMap<object, Source>} */
const suggested = new WeakMap();

/**
 * Records that the Keeper proposed `task`, and where it worked.
 * @param {object} task @param {Source} source @returns {void}
 */
export function markSuggested(task, source) {
  suggested.set(task, source);
}

/**
 * Where the Keeper worked when it proposed `task`, or undefined if the person chose it.
 * @param {object} task @returns {Source | undefined}
 */
export function suggestionSource(task) {
  return suggested.get(task);
}

/**
 * Whether any of `tasks` was proposed by the Keeper: then the report cannot claim it has no inferred contribution.
 * @param {readonly object[]} tasks @returns {boolean}
 */
export function anySuggestedByKeeper(tasks) {
  return tasks.some((task) => suggested.has(task));
}
