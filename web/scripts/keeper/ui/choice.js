// The choice of where the AI works, offered when the journey opens, above the box where the person writes and
// before they answer the first question: on this device (Gemini Nano in Chrome), in the cloud (Gemini, only with
// their permission) or the whole journey by hand. Without it, a browser with no model would show the AI switched off
// in one quiet line, and the person could go through the journey without knowing it was there.
//
// The choice is the person's: the model ready on this device is preselected, but nothing is decided for them. It is
// remembered (core.js, keeperChoice), the cloud goes through the one permission dialog (consent.js), the download
// shows the model's real progress, and the choice can be changed later from the status (status.js, "choose").

import { crear } from '../../dom.js';
import { escribir } from '../../idioma.js';
import { enfocarCompositor } from '../../recorrido/compositor.js';
import { traducible } from '../../textos.js';
import { sourceBadge } from './badge.js';
import { askCloudConsent } from './consent.js';
import {
  chooseKeeper,
  downloadModel,
  keeperChoice,
  keeperChoicePending,
  keeperHasOptions,
  keeperNow,
  watchKeeper,
} from './core.js';
import { progressLine } from './status.js';

/** @import { Traducible } from '../../textos.js' */
/** @import { Choice, Snapshot } from './core.js' */

/**
 * What the device option can offer: the model is ready, can be downloaded, is coming, failed to come, or is not
 * offered by this browser.
 * @typedef {'ready' | 'download' | 'downloading' | 'failed' | 'unavailable'} DeviceOffer
 */
/**
 * What the cloud option can offer: the cloud (with the permission dialog), or why not now.
 * @typedef {'offer' | 'offline' | 'unavailable'} CloudOffer
 */
/**
 * What the choice shows: the option marked as chosen (the current choice, or the ready model as a preselection),
 * what each option offers and the real download progress, from 0 to 1, when this page started the download.
 * @typedef {{ selected: Choice | null, device: DeviceOffer, cloud: CloudOffer, progress: number | null }} ChoiceView
 */

/** The id of the choice's title, which names it. */
const TITLE_ID = 'keeper-choice-title';
const PERCENT = 100;
/** Where the choice is mounted; null when the page has no place for it. @type {HTMLElement | null} */
let mounted = null;

/** @param {Snapshot} snapshot @returns {DeviceOffer} */
function deviceOffer(snapshot) {
  if (snapshot.device === 'available') {
    return 'ready';
  }
  if (snapshot.progress !== null || snapshot.device === 'downloading') {
    return 'downloading';
  }
  if (snapshot.device === 'downloadable') {
    return snapshot.failed ? 'failed' : 'download';
  }
  return 'unavailable';
}

/** @param {Snapshot} snapshot @returns {CloudOffer} */
function cloudOffer(snapshot) {
  if (snapshot.cloud === 'needs-consent' || snapshot.cloud === 'ready') {
    return 'offer';
  }
  return snapshot.cloud === 'offline' ? 'offline' : 'unavailable';
}

/**
 * What the choice shows for a snapshot, the person's choice and whether the choice is waiting for them; null when it
 * is not shown: the state is unknown, the person already chose, or there is nothing to choose. Pure.
 * @param {Snapshot | null} snapshot @param {Choice | null} choice @param {boolean} pending
 * @returns {ChoiceView | null}
 */
export function choiceView(snapshot, choice, pending) {
  if (!snapshot || !pending || !keeperHasOptions(snapshot)) {
    return null;
  }
  const device = deviceOffer(snapshot);
  return {
    selected: choice ?? (device === 'ready' ? 'device' : null),
    device,
    cloud: cloudOffer(snapshot),
    progress: snapshot.progress,
  };
}

/** @param {Snapshot | null} snapshot @returns {ChoiceView | null} */
function currentView(snapshot) {
  return choiceView(snapshot, keeperChoice(snapshot), keeperChoicePending());
}

/**
 * Whether the choice is on screen now. The status keeps quiet meanwhile (start.js).
 * @returns {boolean}
 */
export function choiceIsOpen() {
  return mounted !== null && currentView(keeperNow()) !== null;
}

/**
 * Records `choice` and, once the choice has closed, takes the person back to the box where they write.
 * @param {Choice} choice @returns {Promise<void>}
 */
async function choose(choice) {
  await chooseKeeper(choice);
  if (!choiceIsOpen()) {
    enfocarCompositor();
  }
}

/** The cloud is chosen only if the person allows it in the permission dialog; declining changes nothing. */
async function chooseCloud() {
  if (await askCloudConsent()) {
    await choose('cloud');
  }
}

/** Downloading the model is choosing this device, unless the person chose something else while it came. */
async function downloadAndChoose() {
  await downloadModel();
  if (keeperNow()?.device === 'available' && keeperChoice() === null) {
    await choose('device');
  }
}

/** @param {Traducible} text @returns {HTMLElement} */
function note(text) {
  return escribir(crear('p', { className: 'kp-choice-note' }), text);
}

/**
 * The button of an option. The chosen (or preselected) option's button is the main one and is marked as pressed.
 * @param {string} key @param {boolean} selected @param {() => Promise<void>} run @returns {HTMLButtonElement}
 */
function optionButton(key, selected, run) {
  const className = `kp-choice-button ${selected ? 'rc-boton-principal' : 'rc-boton-secundario'}`;
  const button = escribir(crear('button', { type: 'button', className }), traducible(key));
  button.setAttribute('aria-pressed', String(selected));
  button.addEventListener('click', () => void run());
  return button;
}

/** @param {number | null} progress @returns {HTMLElement[]} */
function downloadingLines(progress) {
  if (progress === null) {
    // Chrome is getting the model on its own: this page does not know how far it is, so it gives no figure.
    return [note(traducible('keeper.choice.device.coming'))];
  }
  const percent = Math.round(progress * PERCENT);
  return [note(traducible('keeper.status.downloading', { percent })), progressLine(progress)];
}

/** What the device option offers, after its sentence. @param {ChoiceView} view @returns {HTMLElement[]} */
function deviceOffers(view) {
  const selected = view.selected === 'device';
  switch (view.device) {
    case 'ready':
      return [optionButton('keeper.choice.device.use', selected, () => choose('device'))];
    case 'download':
      return [
        note(traducible('keeper.choice.device.downloadable')),
        optionButton('keeper.status.download', selected, downloadAndChoose),
      ];
    case 'failed':
      return [
        note(traducible('keeper.status.download-failed')),
        optionButton('keeper.status.download', selected, downloadAndChoose),
      ];
    case 'downloading':
      return downloadingLines(view.progress);
    default:
      // Where the model does exist, with Chrome's own published requirements: what this page cannot check, it does
      // not promise, so it says what Chrome asks for, not that it will work.
      return [
        note(traducible('keeper.choice.device.unavailable')),
        note(traducible('keeper.choice.device.where')),
        note(traducible('keeper.choice.device.needs')),
      ];
  }
}

/** What the cloud option offers, after its sentence. @param {ChoiceView} view @returns {HTMLElement[]} */
function cloudOffers(view) {
  if (view.cloud === 'offline') {
    return [note(traducible('keeper.choice.cloud.offline'))];
  }
  if (view.cloud === 'unavailable') {
    return [note(traducible('keeper.choice.cloud.unavailable'))];
  }
  // While the model is coming (or could come), the cloud is the way to have the AI now.
  const meanwhile = view.device === 'download' || view.device === 'downloading';
  return [
    ...(meanwhile ? [note(traducible('keeper.choice.cloud.meanwhile'))] : []),
    optionButton('keeper.choice.cloud.use', view.selected === 'cloud', chooseCloud),
  ];
}

/**
 * One option: its title, who does the work, what it means for the person, and what it offers. The device and the
 * cloud are titled with the source badge every answer carries (badge.js), so the person meets the same label later.
 * @param {Choice} name @param {ChoiceView} view @param {{ who?: string, text: string }} texts
 * @param {HTMLElement[]} offers @returns {HTMLElement}
 */
function option(name, view, { who, text }, offers) {
  const heading =
    name === 'none'
      ? escribir(crear('h3', { className: 'kp-choice-name' }), traducible('keeper.choice.none.title'))
      : crear('h3', { className: 'kp-choice-name' }, sourceBadge(name));
  const card = crear(
    'div',
    { className: 'kp-choice-option' },
    heading,
    ...(who ? [escribir(crear('p', { className: 'kp-choice-who' }), traducible(who))] : []),
    escribir(crear('p', { className: 'kp-choice-text' }), traducible(text)),
    ...offers,
  );
  card.dataset.option = name;
  card.dataset.selected = String(view.selected === name);
  return card;
}

/**
 * Paints `view` in `host`, or hides it.
 * @param {HTMLElement} host @param {ChoiceView | null} view @returns {void}
 */
function paintChoice(host, view) {
  host.hidden = view === null;
  if (!view) {
    host.replaceChildren();
    return;
  }
  host.replaceChildren(
    escribir(crear('h2', { id: TITLE_ID, className: 'kp-choice-title' }), traducible('keeper.choice.title')),
    escribir(crear('p', { className: 'kp-choice-lead' }), traducible('keeper.choice.lead')),
    crear(
      'div',
      { className: 'kp-choice-options' },
      option(
        'device',
        view,
        { who: 'keeper.choice.device.who', text: 'keeper.choice.device.text' },
        deviceOffers(view),
      ),
      option('cloud', view, { who: 'keeper.choice.cloud.who', text: 'keeper.choice.cloud.text' }, cloudOffers(view)),
      option('none', view, { text: 'keeper.choice.none.text' }, [
        optionButton('keeper.choice.none.use', view.selected === 'none', () => choose('none')),
      ]),
    ),
  );
}

/**
 * Shows the choice in `host` while it waits for the person, and keeps it true as the state changes. Returns the
 * function that stops it.
 * @param {HTMLElement} host @returns {() => void}
 */
export function mountKeeperChoice(host) {
  mounted = host;
  host.setAttribute('aria-labelledby', TITLE_ID);
  /** @param {Snapshot | null} snapshot */
  const paint = (snapshot) => {
    const view = currentView(snapshot);
    // Repainting replaces the button the person has just used (the download becomes its progress): the focus stays
    // in the choice. When the person reopens it from the status, it starts on the option already chosen.
    const hadFocus = [...host.querySelectorAll('button')].includes(
      /** @type {HTMLButtonElement} */ (document.activeElement),
    );
    const reopened = host.hidden && view !== null && keeperChoice(snapshot) !== null;
    paintChoice(host, view);
    if (hadFocus || reopened) {
      const target = host.querySelector('[aria-pressed="true"]') ?? host.querySelector('button');
      /** @type {HTMLElement | null} */ (target)?.focus();
    }
  };
  paint(keeperNow());
  const stop = watchKeeper(paint);
  return () => {
    stop();
    mounted = null;
  };
}
