// The Keeper's status indicator: one quiet line that is always true. It says whether the Keeper is ready and where
// it works, offers the on-device model when the browser can download it (the download is the person's gesture),
// offers the cloud when that is the only way, and lets the person withdraw the cloud permission. When there is
// nothing to say and nothing to offer, it is not shown at all.

import { crear } from '../../dom.js';
import { escribir, escribirAtributo } from '../../idioma.js';
import { traducible } from '../../textos.js';
import { askCloudConsent, withdrawCloudConsent } from './consent.js';
import { downloadModel, keeperNow, watchKeeper } from './core.js';

/** @import { Traducible } from '../../textos.js' */
/** @import { Snapshot } from './core.js' */

/**
 * What the person can do from the indicator.
 * @typedef {'download' | 'allow' | 'withdraw'} StatusAction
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
});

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
 * What the indicator shows for a snapshot. Pure: the same snapshot always gives the same view.
 * @param {Snapshot | null} snapshot @returns {StatusView}
 */
export function statusView(snapshot) {
  if (!snapshot) {
    return { label: null, on: false, progress: null, actions: [] };
  }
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
 * Whether the indicator has nothing to say and nothing to offer: then the page looks as it does without the Keeper.
 * @param {StatusView} view @returns {boolean}
 */
export function statusIsEmpty(view) {
  return view.label === null && view.actions.length === 0;
}

/**
 * The progress line of the download: it follows the real progress and never loops.
 * @param {number} progress @returns {HTMLElement}
 */
function progressLine(progress) {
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
 * Shows the Keeper's status in `host` and keeps it true as the state changes. Returns the function that stops it.
 * @param {HTMLElement} host @returns {() => void}
 */
export function mountKeeperStatus(host) {
  host.setAttribute('role', 'group');
  escribirAtributo(host, 'aria-label', traducible('keeper.status.name'));
  /** @param {Snapshot | null} snapshot */
  const paint = (snapshot) => {
    // Repainting replaces the button the person has just used: the focus stays on the indicator's first control.
    const hadFocus = document.activeElement?.parentElement === host;
    paintStatus(host, statusView(snapshot));
    if (hadFocus) {
      host.querySelector('button')?.focus();
    }
  };
  paint(keeperNow());
  return watchKeeper(paint);
}
