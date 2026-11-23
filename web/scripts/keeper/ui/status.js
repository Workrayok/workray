// The Keeper's status indicator: one quiet line that is always true. It says whether the Keeper is ready and where
// it works, offers the on-device model when the browser can download it (the download is the person's gesture),
// offers the cloud when that is the only way, and lets the person withdraw the cloud permission. When there is
// nothing to say and nothing to offer, it is not shown at all. Beside the choice of where the AI works (choice.js),
// it also says when the person chose the journey by hand, lets them change the choice, and keeps quiet while the
// choice itself is on screen, which already says everything the line would.

import { crear } from '../../dom.js';
import { escribir, escribirAtributo } from '../../idioma.js';
import { traducible } from '../../textos.js';
import { askCloudConsent, withdrawCloudConsent } from './consent.js';
import { downloadModel, keeperChoice, keeperHasOptions, keeperNow, reopenKeeperChoice, watchKeeper } from './core.js';

/** @import { Traducible } from '../../textos.js' */
/** @import { Choice, Snapshot } from './core.js' */

/**
 * What the person can do from the indicator.
 * @typedef {'download' | 'allow' | 'withdraw' | 'choose'} StatusAction
 */
/**
 * What the indicator shows: its sentence (if any), whether the Keeper is on, the download progress (0 to 1) while
 * the model is coming, and the actions offered.
 * @typedef {{ label: Traducible | null, on: boolean, progress: number | null, actions: StatusAction[] }} StatusView
 */

const PERCENT = 100;
/** The label and the handler of each action. */
const ACTIONS = Object.freeze({
  download: { key: 'keeper.status.download', run: () => void downloadModel() },
  allow: { key: 'keeper.status.allow', run: () => void askCloudConsent() },
  withdraw: { key: 'keeper.status.withdraw', run: () => void withdrawCloudConsent() },
  choose: { key: 'keeper.choice.change', run: reopenKeeperChoice },
});
/** What the indicator shows when there is nothing to show. @type {StatusView} */
const EMPTY = Object.freeze({ label: null, on: false, progress: null, actions: [] });

/**
 * The sentence of the indicator: where the Keeper is ready, or what is happening with the model.
 * @param {Snapshot} snapshot @returns {Traducible | null}
 */
function statusLabel(snapshot) {
  if (snapshot.device === 'available') {
    return traducible('keeper.status.device');
  }
  if (snapshot.progress !== null || snapshot.device === 'downloading') {
    const percent = Math.round((snapshot.progress ?? 0) * PERCENT);
    return traducible('keeper.status.downloading', { percent });
  }
  if (snapshot.cloud === 'ready') {
    return traducible('keeper.status.cloud');
  }
  return snapshot.failed ? traducible('keeper.status.download-failed') : null;
}

/**
 * What the indicator says and offers about the model and the cloud.
 * @param {Snapshot} snapshot @returns {StatusView}
 */
function offersView(snapshot) {
  const downloading = snapshot.progress !== null || snapshot.device === 'downloading';
  const onDevice = snapshot.device === 'available';
  /** @type {StatusAction[]} */
  const actions = [];
  if (snapshot.device === 'downloadable' && !downloading) {
    actions.push('download');
  }
  // With the model on this device the Keeper is already on: the cloud is only offered where a task needs it.
  if (snapshot.cloud === 'needs-consent' && !onDevice && !downloading) {
    actions.push('allow');
  }
  if (snapshot.allowed) {
    actions.push('withdraw');
  }
  return {
    label: statusLabel(snapshot),
    on: onDevice || snapshot.cloud === 'ready',
    progress: downloading ? (snapshot.progress ?? 0) : null,
    actions,
  };
}

/**
 * What the indicator shows for a snapshot and the person's choice (null: none made, or the indicator is not beside
 * the choice). Pure: the same snapshot and choice always give the same view.
 * @param {Snapshot | null} snapshot @param {Choice | null} [choice] @returns {StatusView}
 */
export function statusView(snapshot, choice = null) {
  if (!snapshot) {
    return EMPTY;
  }
  // Only a choice already made can be changed; without options, reopening the choice would offer nothing.
  /** @type {StatusAction[]} */
  const change = choice !== null && keeperHasOptions(snapshot) ? ['choose'] : [];
  if (choice === 'none') {
    return { label: traducible('keeper.choice.status.none'), on: false, progress: null, actions: change };
  }
  const view = offersView(snapshot);
  return { ...view, actions: [...view.actions, ...change] };
}

/**
 * Whether the indicator has nothing to say and nothing to offer: then the page looks as it does without the Keeper.
 * @param {StatusView} view @returns {boolean}
 */
export function statusIsEmpty(view) {
  return view.label === null && view.actions.length === 0;
}

/**
 * The progress line of the download: it follows the real progress and never loops. The choice of where the AI
 * works (choice.js) shows the same line.
 * @param {number} progress @returns {HTMLElement}
 */
export function progressLine(progress) {
  const fill = crear('span', { className: 'kp-progress-fill' });
  fill.style?.setProperty('--kp-progress', String(Math.min(1, Math.max(0, progress))));
  const line = crear('span', { className: 'kp-progress' }, fill);
  line.setAttribute('aria-hidden', 'true');
  return line;
}

/**
 * Paints `view` in `host`.
 * @param {HTMLElement} host @param {StatusView} view @returns {void}
 */
function paintStatus(host, view) {
  host.hidden = statusIsEmpty(view);
  host.dataset.keeper = view.on ? 'on' : 'off';
  const nodes = [];
  if (view.label) {
    const mark = crear('span', { className: 'kp-status-mark' });
    mark.setAttribute('aria-hidden', 'true');
    nodes.push(mark, escribir(crear('span', { className: 'kp-status-label' }), view.label));
  }
  if (view.progress !== null) {
    nodes.push(progressLine(view.progress));
  }
  for (const action of view.actions) {
    const { key, run } = ACTIONS[action];
    const button = escribir(crear('button', { type: 'button', className: 'kp-status-action' }), traducible(key));
    button.dataset.keeperAction = action;
    button.addEventListener('click', run);
    nodes.push(button);
  }
  host.replaceChildren(...nodes);
}

/**
 * The view of an indicator: beside the choice, it knows the person's choice and keeps quiet while the choice is on
 * screen; elsewhere (the report's panel), it says what it always said.
 * @param {Snapshot | null} snapshot @param {(() => boolean) | undefined} besideChoice @returns {StatusView}
 */
function viewBeside(snapshot, besideChoice) {
  if (!besideChoice) {
    return statusView(snapshot);
  }
  return besideChoice() ? EMPTY : statusView(snapshot, keeperChoice(snapshot));
}

/**
 * Shows the Keeper's status in `host` and keeps it true as the state changes. Returns the function that stops it.
 * With `besideChoice` (the journey's indicator, next to the choice of where the AI works), the indicator offers to
 * change the choice and stays hidden while `besideChoice()` says the choice is on screen.
 * @param {HTMLElement} host @param {{ besideChoice?: () => boolean }} [options] @returns {() => void}
 */
export function mountKeeperStatus(host, { besideChoice } = {}) {
  host.setAttribute('role', 'group');
  escribirAtributo(host, 'aria-label', traducible('keeper.status.name'));
  /** @param {Snapshot | null} snapshot */
  const paint = (snapshot) => {
    // Repainting replaces the button the person has just used: the focus stays on the indicator's first control.
    const hadFocus = document.activeElement?.parentElement === host;
    paintStatus(host, viewBeside(snapshot, besideChoice));
    if (hadFocus) {
      host.querySelector('button')?.focus();
    }
  };
  paint(keeperNow());
  return watchKeeper(paint);
}
