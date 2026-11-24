// Step 1: "Photo of your CV or a job offer", the button in the writing box. It opens a short exchange in the
// conversation:
//
//   1. The Keeper asks whether the photo is the person's CV (their tasks) or a job offer (the tasks of the post they
//      apply for), and which formats and size it reads.
//   2. It reads the photo on this device only (../photo.js), and says so while it reads. Nothing is uploaded.
//   3. It shows what it read as text the person can edit, saying what it left out. Only what the person confirms
//      enters the journey, and by the same path as anything they write: the composer sends it as if they had typed
//      it. Discarding it leaves nothing behind.
//
// Without the on-device model the button says that reading photos needs it, and offers to paste the text instead:
// pasted text follows the usual path (scrubbed, and sent to the cloud only with permission). No image is ever sent.
// The photo itself is held in one variable while it is read and dropped as soon as the reading ends: it is never
// written to any storage.

import { crear } from '../../dom.js';
import { escribir } from '../../idioma.js';
import { enfocarCompositor, enviarComoEscrito, MAX_LETRAS_MENSAJE } from '../../recorrido/compositor.js';
import { decirFaro, decirPersona, llevarALaVista } from '../../recorrido/conversacion.js';
import { idiomaActual, traducible } from '../../textos.js';
import { sourceBadge, sourceWhy } from './badge.js';
import { isOff, keeperChoice, keeperNow, loadKeeper, watchKeeper } from './core.js';

/** @import { KeeperApi, PhotoKind, PhotoReading } from './core.js' */

/**
 * How long a reading may take before the Keeper gives up and says so. Longer than the 8 s of the other tasks
 * (KEEPER_WAIT_MS, question.js): Gemini Nano read a page in about 5 s on Chrome 157, and the first use of the day also
 * prepares the model.
 */
export const PHOTO_WAIT_MS = 30_000;
/** The id of the button in recorrido.html. */
const BUTTON_ID = 'keeper-photo';
const KIND_LABEL = Object.freeze({ cv: 'keeper.photo.kind.cv', offer: 'keeper.photo.kind.offer' });
const READING_LABEL = Object.freeze({ cv: 'keeper.photo.reading.cv', offer: 'keeper.photo.reading.offer' });

/** The reading in flight, if any: stopping it is how a new conversation forgets it. @type {AbortController | null} */
let reading = null;
/** The controls of the cards still waiting for the person; a new conversation disables them. @type {Set<HTMLButtonElement | HTMLTextAreaElement>} */
const waiting = new Set();

/**
 * Disables controls that no longer count.
 * @param {Iterable<HTMLButtonElement | HTMLTextAreaElement>} controls
 */
function retire(controls) {
  for (const control of [...controls]) {
    control.disabled = true;
    waiting.delete(control);
  }
}

/**
 * Forgets the photo exchange: a reading in flight is stopped and its cards no longer answer. The journey calls it
 * when the conversation starts again (intake.js).
 * @returns {void}
 */
export function forgetPhoto() {
  reading?.abort();
  reading = null;
  retire(waiting);
}

/**
 * A button of a card.
 * @param {string} key @param {'principal' | 'secundario'} kind @returns {HTMLButtonElement}
 */
function cardButton(key, kind) {
  const button = escribir(crear('button', { type: 'button', className: `rc-boton-${kind}` }), traducible(key));
  waiting.add(button);
  return button;
}

/**
 * What the person reads when no photo can be read here: why, and what to do instead.
 * @returns {void}
 */
function offerToPaste() {
  const downloadable = ['downloadable', 'downloading'].includes(keeperNow()?.device ?? '');
  decirFaro([
    traducible(downloadable ? 'keeper.photo.no-model.download' : 'keeper.photo.no-model'),
    traducible('keeper.photo.paste'),
  ]);
  enfocarCompositor();
}

/**
 * The card shown while the photo is read: a drawn page (not the photo, which is never shown or kept), what is
 * happening, and where.
 * @param {PhotoKind} kind @returns {HTMLElement}
 */
function readingCard(kind) {
  const page = crear('span', { className: 'kp-photo-page' });
  page.setAttribute('aria-hidden', 'true');
  return crear(
    'div',
    { className: 'kp-card kp-photo-reading' },
    page,
    crear(
      'div',
      { className: 'kp-photo-reading-text' },
      escribir(crear('p', { className: 'kp-photo-reading-title' }), traducible(READING_LABEL[kind])),
      escribir(crear('p', { className: 'kp-photo-note' }), traducible('keeper.photo.reading.note')),
      crear('p', { className: 'kp-foot' }, sourceBadge('device')),
    ),
  );
}

/**
 * The card with what was read, editable, and the person's three answers.
 * @param {PhotoReading} result
 */
function resultCard(result) {
  const fieldId = `kp-photo-text-${Date.now()}`;
  const text = crear('textarea', {
    className: 'kp-photo-text',
    id: fieldId,
    value: result.text,
    rows: Math.min(10, result.text.split('\n').length + 1),
    maxLength: MAX_LETRAS_MENSAJE,
    lang: result.language,
  });
  waiting.add(text);
  const confirm = cardButton('keeper.photo.confirm', 'principal');
  const correct = cardButton('keeper.photo.correct', 'secundario');
  const discard = cardButton('keeper.photo.discard', 'secundario');
  const label = escribir(
    crear('label', { className: 'kp-card-title', htmlFor: fieldId }),
    traducible('keeper.photo.read.title'),
  );
  const why = sourceWhy(result);
  const card = crear(
    'div',
    { className: 'kp-card kp-photo-result' },
    crear('div', { className: 'kp-photo-head' }, label, sourceBadge(result.source)),
    text,
    escribir(crear('p', { className: 'kp-photo-note' }), traducible('keeper.photo.read.left-out')),
    ...(why.length ? [crear('p', { className: 'kp-foot' }, ...why)] : []),
    crear('div', { className: 'kp-card-actions' }, confirm, correct, discard),
  );
  // Nothing empty can be confirmed: an empty text would not be what the photo says.
  text.addEventListener('input', () => {
    confirm.disabled = !text.value.trim();
  });
  return { card, text, confirm, correct, discard };
}

/**
 * Shows what was read and waits for the person. Only "That's right" sends anything, and what it sends is the text as
 * the person left it.
 * @param {PhotoReading} result
 */
function confirmReading(result) {
  const { card, text, confirm, correct, discard } = resultCard(result);
  const controls = [text, confirm, correct, discard];
  // A card answers once: after "That's right" or "Discard it" (or a new conversation) nothing on it acts again.
  const settled = () => confirm.disabled && discard.disabled;
  confirm.addEventListener('click', () => {
    const said = text.value.trim();
    if (settled() || !said) {
      return;
    }
    // The composer may not send right now (for example while Workray is still answering): then nothing is lost.
    if (enviarComoEscrito(said)) {
      retire(controls);
    } else {
      decirFaro(traducible('keeper.photo.not-sent'));
    }
  });
  correct.addEventListener('click', () => {
    text.focus();
  });
  discard.addEventListener('click', () => {
    if (settled()) {
      return;
    }
    retire(controls);
    decirPersona(traducible('keeper.photo.discard'));
    decirFaro(traducible('keeper.photo.discarded'));
    enfocarCompositor();
  });
  llevarALaVista(decirFaro(card), 'start');
  text.focus();
}

/**
 * Says that the photo could not be read, and gives the choices back.
 * @param {HTMLButtonElement[]} choices @param {boolean} slow whether the reading took too long
 */
function notRead(choices, slow) {
  for (const choice of choices) {
    choice.disabled = false;
  }
  decirFaro([traducible(slow ? 'keeper.photo.slow' : 'keeper.photo.failed'), traducible('keeper.photo.paste')]);
}

/**
 * Reads one photo the person chose, on this device, and shows what was read. Whatever happens, the reading ends
 * here: the photo can be offered again, and a reading forgotten meanwhile (the conversation started again) says
 * nothing more.
 * @param {KeeperApi} keeper @param {File} photo @param {PhotoKind} kind @param {HTMLButtonElement[]} choices
 */
async function readChosen(keeper, photo, kind, choices) {
  // Taken at once, before the check: a second choice meanwhile does not start a second reading.
  const controller = new AbortController();
  reading = controller;
  try {
    const checked = await keeper.checkPhoto(photo);
    if (reading !== controller) {
      return;
    }
    if ('problem' in checked) {
      const mb = keeper.MAX_PHOTO_MB;
      decirFaro(traducible(checked.problem === 'size' ? 'keeper.photo.too-large' : 'keeper.photo.format', { mb }));
      return;
    }
    for (const choice of choices) {
      choice.disabled = true;
    }
    decirPersona(traducible(KIND_LABEL[kind]));
    const card = readingCard(kind);
    decirFaro(card);
    const timer = setTimeout(() => controller.abort(), PHOTO_WAIT_MS);
    const result = await keeper.readPhoto(photo, { kind, uiLanguage: idiomaActual(), signal: controller.signal });
    clearTimeout(timer);
    card.remove();
    if (reading !== controller) {
      return;
    }
    if (isOff(result)) {
      notRead(choices, controller.signal.aborted);
      return;
    }
    retire(choices);
    confirmReading(result);
  } catch (error) {
    // The file could not even be opened (it was moved or deleted after it was chosen).
    if (reading === controller) {
      console.warn('The photo could not be read.', error);
      notRead(choices, false);
    }
  } finally {
    if (reading === controller) {
      reading = null;
    }
  }
}

/**
 * The question "your CV or a job offer?", with its two answers and the file picker they open. The picker accepts
 * only the formats the device reads; what is chosen is checked again, by its bytes, before it is read.
 * @param {KeeperApi} keeper @param {string} language the language the reading will be written in
 */
function askWhichPhoto(keeper, language) {
  const picker = crear('input', { type: 'file', accept: keeper.PHOTO_FORMATS.join(','), hidden: true });
  const choices = [cardButton(KIND_LABEL.cv, 'secundario'), cardButton(KIND_LABEL.offer, 'secundario')];
  /** @type {PhotoKind} */
  let kind = 'cv';
  choices.forEach((choice, index) => {
    choice.addEventListener('click', () => {
      kind = index === 0 ? 'cv' : 'offer';
      // What the person chose is said when a photo is read: closing the picker leaves nothing said.
      picker.click();
    });
  });
  picker.addEventListener('change', () => {
    const photo = picker.files?.[0];
    // The picker lets go of the file at once; the reading holds it only while it reads.
    picker.value = '';
    if (photo && !reading) {
      void readChosen(keeper, photo, kind, choices);
    }
  });
  const mb = keeper.MAX_PHOTO_MB;
  decirFaro([
    traducible('keeper.photo.ask'),
    traducible('keeper.photo.formats', { mb }),
    ...(language === idiomaActual() ? [] : [traducible('keeper.photo.language')]),
    crear('div', { className: 'kp-card-actions' }, ...choices, picker),
  ]);
  choices[0]?.focus();
}

/**
 * What the button does: where a photo would be read decides between the question and the offer to paste.
 * @returns {Promise<void>}
 */
export async function offerPhoto() {
  if (reading) {
    return;
  }
  const keeper = await loadKeeper();
  const route = keeper ? await keeper.photoRoute(idiomaActual()) : null;
  if (!keeper || !route || isOff(route)) {
    offerToPaste();
    return;
  }
  askWhichPhoto(keeper, route.language);
}

/**
 * Connects the button of recorrido.html. It is shown unless the person chose to continue without AI; the style sheet
 * shows it only in step 1 (keeper-documento.css).
 * @returns {void}
 */
export function mountPhotoButton() {
  const button = document.getElementById(BUTTON_ID);
  if (!button) {
    return;
  }
  const paint = () => {
    button.hidden = keeperChoice() === 'none';
  };
  paint();
  watchKeeper(paint);
  button.addEventListener('click', () => void offerPhoto());
}
