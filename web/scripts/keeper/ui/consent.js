// The cloud permission dialog. Nothing is sent to Google before the person allows it here; the dialog says what is
// sent, to whom, that recognizable personal data is removed first, and that the permission can be withdrawn. It is a
// native <dialog>, built once and reused: closing it in any way other than "Allow the cloud" changes nothing.
// With the permission, the published site loads reCAPTCHA Enterprise through App Check (recaptcha.js), which hides
// reCAPTCHA's badge; Google then asks for its notice, with its privacy policy and terms, in the user flow. This dialog
// is that moment, so the notice goes here (RECAPTCHA_NOTICE), and the privacy page tells the rest.

import { crear, pulsaFuera } from '../../dom.js';
import { escribir } from '../../idioma.js';
import { traducible } from '../../textos.js';
import { keeperNow, setCloudAllowed } from './core.js';

/** The id of the dialog and of its title, which names it. */
const DIALOG_ID = 'keeper-consent';
const TITLE_ID = 'keeper-consent-title';
/** The value the dialog closes with when the person allows the cloud. */
const ALLOW = 'allow';
/** The paragraphs of the dialog, in order: what is sent and to whom, what is removed, and what stays the same. */
const PARAGRAPHS = Object.freeze(['keeper.consent.what', 'keeper.consent.clean', 'keeper.consent.rest']);

/**
 * The section of the page "Your data" about the AI and the cloud, which tells what the free tier of the Gemini
 * Developer API means for what is sent. It opens apart, so that the journey stays where it was.
 */
const DATA_PAGE = 'informacion-y-creditos.html#t-keeper';

/** Google's privacy policy and terms of service, which the reCAPTCHA notice links to. */
const GOOGLE_PRIVACY = 'https://policies.google.com/privacy';
const GOOGLE_TERMS = 'https://policies.google.com/terms';

/**
 * The reCAPTCHA notice Google asks for when its badge is hidden, with its two links. It is written in five parts so
 * that each language keeps its own word order around the links.
 * @returns {HTMLParagraphElement}
 */
function recaptchaNotice() {
  /** @param {string} href @param {string} key */
  const link = (href, key) =>
    escribir(crear('a', { href, target: '_blank', rel: 'noopener noreferrer' }), traducible(key));
  /** @param {string} key */
  const part = (key) => escribir(crear('span'), traducible(key));
  return crear(
    'p',
    { className: 'kp-consent-recaptcha' },
    part('keeper.consent.recaptcha.before'),
    link(GOOGLE_PRIVACY, 'keeper.consent.recaptcha.privacy'),
    part('keeper.consent.recaptcha.between'),
    link(GOOGLE_TERMS, 'keeper.consent.recaptcha.terms'),
    part('keeper.consent.recaptcha.after'),
  );
}

/**
 * A button that closes the dialog with `value`.
 * @param {string} value @param {string} className @param {string} key @returns {HTMLButtonElement}
 */
function closingButton(value, className, key) {
  return escribir(crear('button', { type: 'submit', value, className }), traducible(key));
}

/** The dialog, created in the page the first time it is needed. @returns {HTMLDialogElement} */
function consentDialog() {
  const existing = document.getElementById(DIALOG_ID);
  if (existing instanceof HTMLDialogElement) {
    return existing;
  }
  const form = crear(
    'form',
    { method: 'dialog' },
    escribir(crear('h2', { id: TITLE_ID }), traducible('keeper.consent.title')),
    ...PARAGRAPHS.map((key) => escribir(crear('p'), traducible(key))),
    crear(
      'p',
      { className: 'kp-consent-data' },
      escribir(crear('a', { href: DATA_PAGE, target: '_blank', rel: 'noopener' }), traducible('keeper.consent.data')),
    ),
    recaptchaNotice(),
    crear(
      'div',
      { className: 'rc-dialogo-acciones' },
      closingButton('decline', 'rc-boton-secundario', 'keeper.consent.decline'),
      closingButton(ALLOW, 'rc-boton-principal', 'keeper.consent.allow'),
    ),
  );
  const dialog = crear('dialog', { id: DIALOG_ID, className: 'rc-dialogo kp-consent' }, form);
  dialog.setAttribute('aria-labelledby', TITLE_ID);
  dialog.addEventListener('click', (event) => {
    if (pulsaFuera(dialog, event)) {
      dialog.close();
    }
  });
  document.body.append(dialog);
  return dialog;
}

/**
 * Asks the person whether the Keeper may use the cloud. Resolves to true only if they allow it; the permission is
 * recorded before resolving. If the cloud is already allowed, it does not ask again.
 * @returns {Promise<boolean>}
 */
export function askCloudConsent() {
  if (keeperNow()?.allowed) {
    return Promise.resolve(true);
  }
  const dialog = consentDialog();
  return new Promise((resolve) => {
    dialog.addEventListener(
      'close',
      () => {
        const allowed = dialog.returnValue === ALLOW;
        // When the browser's storage cannot keep the permission, it lasts for this page (keeper.js); the answer is
        // no only if the Keeper could not record it at all.
        const recorded = allowed ? setCloudAllowed(true).then(() => keeperNow()?.allowed === true) : false;
        Promise.resolve(recorded).then(resolve, () => resolve(false));
      },
      { once: true },
    );
    dialog.returnValue = '';
    if (!dialog.open) {
      dialog.showModal();
    }
  });
}

/**
 * Withdraws the cloud permission. From then on nothing is sent to Google until the person allows it again.
 * @returns {Promise<void>}
 */
export function withdrawCloudConsent() {
  return setCloudAllowed(false);
}
