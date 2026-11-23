// Step 4, output: the "Ask the Keeper" panel beside the report. The Keeper explains the report in plain language,
// answers questions using only the report's facts, and writes the full briefing: in the cloud with permission and a
// connection, otherwise on this device one part at a time (briefing.js says where, and why not when it cannot be
// written). Answers are written as they arrive and each ends with its source badge. The panel lives and dies with the report: it is cleared when the report is
// forgotten and with "Erase everything".

import { crear } from '../../dom.js';
import { alCambiarIdioma, escribir, escribirAtributo } from '../../idioma.js';
import { comoTexto, fragmentosDe, informeDe } from '../../lectura-del-informe.js';
import { idiomaActual, texto, traducible } from '../../textos.js';
import { createAnswer } from './answer.js';
import { briefingNeedsConsent, briefingOptions, briefingRouteNow, showBriefingRoute } from './briefing.js';
import { askCloudConsent } from './consent.js';
import { isOff, keeperChoice, keeperNow, loadKeeper, startKeeper, watchKeeper } from './core.js';
import { mountKeeperStatus, statusIsEmpty, statusView } from './status.js';

/** @import { Parte } from '../../textos.js' */
/** @import { AnswerView } from './answer.js' */
/** @import { Briefing, BriefingRoute, KeeperApi, Off, OffReason, ReportOptions, Snapshot } from './core.js' */

/** The id of the panel's place in the page (recorrido.html). */
const PANEL_ID = 'keeper-panel';
const TITLE_ID = 'keeper-panel-title';
const QUESTION_ID = 'keeper-question';
/** The longest question the panel sends. */
const MAX_QUESTION = 400;
/** The questions the panel suggests. */
const SUGGESTED = Object.freeze(['keeper.panel.question.1', 'keeper.panel.question.2', 'keeper.panel.question.3']);
/** The reasons that the cloud permission would solve. */
const SOLVED_BY_THE_CLOUD = new Set(['needs-consent', 'too-long', 'no-model']);

/**
 * What the person asks the Keeper: an explanation, the full briefing, or a question of their own.
 * @typedef {{ kind: 'explain' } | { kind: 'brief' } | { kind: 'ask', question: string }} Request
 */
/**
 * The panel of the report in view.
 * @typedef {Object} Session
 * @property {HTMLElement} host
 * @property {HTMLElement} log
 * @property {AbortController} abort
 * @property {unknown} brief The brief report of the engine, if this device made it.
 * @property {HTMLElement} report The painted report.
 * @property {{ language: string, text: string } | null} facts The facts of the report, read on first use.
 * @property {{ question: string, answer: string }[]} previous
 * @property {boolean} busy
 * @property {{ button: HTMLButtonElement, note: HTMLElement }} briefing The full briefing's button and the line under it.
 * @property {BriefingRoute | null} route Where the full briefing would be written now, as the core last said.
 */

/** The panel in the page, if a report is in view. @type {Session | null} */
let session = null;

/**
 * The facts the Keeper may use: the fact sheet of the brief report or, for a report received from another device
 * (HTML only), the text of the painted report. They are read once per report and language: the sheet writes its
 * dates in the language the person reads.
 * @param {KeeperApi} keeper @param {Session} current @param {string} language @returns {string}
 */
function reportFacts(keeper, current, language) {
  const { brief, report } = current;
  if (current.facts?.language !== language) {
    const text =
      brief === undefined || brief === null
        ? comoTexto(fragmentosDe(informeDe(report) ?? report))
        : keeper.factsFromReport(brief, language);
    current.facts = { language, text };
  }
  return current.facts.text;
}

/**
 * The title of a request in the answers.
 * @param {Request} request @returns {Parte}
 */
function titleOf(request) {
  if (request.kind === 'ask') {
    return request.question;
  }
  return traducible(request.kind === 'brief' ? 'keeper.panel.briefing' : 'keeper.panel.explain');
}

/**
 * Sends a request to the core.
 * @param {KeeperApi} keeper @param {Request} request @param {Session} current @param {AnswerView} answer
 * @returns {Promise<Briefing | Off>}
 */
function ask(keeper, request, current, answer) {
  /** @type {ReportOptions} */
  const options = { uiLanguage: idiomaActual(), signal: current.abort.signal, onChunk: answer.write };
  const facts = reportFacts(keeper, current, options.uiLanguage);
  if (request.kind === 'ask') {
    return keeper.askAboutReport(request.question, facts, { ...options, previous: [...current.previous] });
  }
  if (request.kind === 'brief') {
    const progress = (/** @type {Parte} */ step) => answer.progress(step, 'device');
    return keeper.briefReport(facts, briefingOptions(options, current.brief, progress));
  }
  return keeper.explainReport(facts, options);
}

/**
 * Says why the Keeper did not answer and, if the cloud would solve it and can be allowed, offers to allow it and
 * ask again.
 * @param {AnswerView} answer @param {OffReason} reason @param {Request} request
 */
function declineWith(answer, reason, request) {
  const actions = [];
  if (SOLVED_BY_THE_CLOUD.has(reason) && keeperNow()?.cloud === 'needs-consent') {
    const allow = escribir(
      crear('button', { type: 'button', className: 'rc-boton-secundario' }),
      traducible('keeper.consent.allow'),
    );
    allow.addEventListener('click', async () => {
      if (await askCloudConsent()) {
        answer.node.remove();
        void run(request);
      }
    });
    actions.push(allow);
  }
  answer.decline(traducible(`keeper.off.${reason}`), actions);
}

/**
 * Marks the panel busy: one request at a time, and the answers are announced when written, not word by word.
 * @param {Session} current @param {boolean} busy
 */
function setBusy(current, busy) {
  current.busy = busy;
  current.log.setAttribute('aria-busy', String(busy));
  /** @type {NodeListOf<HTMLButtonElement>} */
  const controls = current.host.querySelectorAll('[data-keeper-request]');
  for (const control of controls) {
    control.disabled = busy || control.dataset.keeperUnavailable === 'true';
  }
}

/**
 * Asks the core and shows what it returns: the answer with its source, or why there is none. A panel cleared
 * meanwhile shows nothing.
 * @param {Session} current @param {Request} request @param {AnswerView} answer @returns {Promise<void>}
 */
async function fulfil(current, request, answer) {
  const keeper = await loadKeeper();
  const result = keeper ? await ask(keeper, request, current, answer) : { off: /** @type {const} */ ('failed') };
  if (current.abort.signal.aborted) {
    return;
  }
  if (isOff(result)) {
    declineWith(answer, result.off, request);
    return;
  }
  // A briefing with parts written without AI says so under it; each of those parts also says it in its own words.
  answer.finish(result.fixed?.length ? { ...result, note: texto('keeper.panel.briefing.fixed') } : result);
  if (request.kind === 'ask') {
    current.previous.push({ question: request.question, answer: result.text });
  }
}

/**
 * Whether the consent dialog comes before the request: the full briefing can only be written in the cloud now (the
 * device cannot write it), and the cloud is waiting for the person's permission.
 * @param {Session} current @param {Request} request @returns {boolean}
 */
function needsConsentFirst(current, request) {
  return request.kind === 'brief' && briefingNeedsConsent(current.route);
}

/**
 * Runs a request and shows its answer. A failure is said in the answer itself; a cleared panel says nothing.
 * @param {Request} request @returns {Promise<void>}
 */
async function run(request) {
  const current = session;
  if (!current || current.busy) {
    return;
  }
  if (needsConsentFirst(current, request) && !(await askCloudConsent())) {
    return;
  }
  const answer = createAnswer(titleOf(request));
  current.log.append(answer.node);
  answer.node.scrollIntoView?.({ block: 'nearest' });
  setBusy(current, true);
  try {
    await fulfil(current, request, answer);
  } catch (error) {
    if (!current.abort.signal.aborted) {
      console.warn('The Keeper could not answer.', error);
      declineWith(answer, 'failed', request);
    }
  } finally {
    setBusy(current, false);
  }
}

/**
 * A button that sends a request.
 * @param {string} className @param {string} key @param {() => Request} request @returns {HTMLButtonElement}
 */
function requestButton(className, key, request) {
  const button = escribir(crear('button', { type: 'button', className }), traducible(key));
  button.dataset.keeperRequest = '';
  button.addEventListener('click', () => void run(request()));
  return button;
}

/** The field where the person writes a question of their own. @returns {HTMLFormElement} */
function questionForm() {
  const field = crear('input', { type: 'text', id: QUESTION_ID, maxLength: MAX_QUESTION, autocomplete: 'off' });
  escribirAtributo(field, 'placeholder', traducible('keeper.panel.ask.placeholder'));
  const send = escribir(
    crear('button', { type: 'submit', className: 'rc-boton-secundario' }),
    traducible('keeper.panel.ask.send'),
  );
  send.dataset.keeperRequest = '';
  const label = escribir(
    crear('label', { className: 'solo-lectores', htmlFor: QUESTION_ID }),
    traducible('keeper.panel.ask.label'),
  );
  const form = crear('form', { className: 'kp-panel-ask', noValidate: true }, label, field, send);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const question = field.value.trim();
    if (question && !session?.busy) {
      field.value = '';
      void run({ kind: 'ask', question });
    }
  });
  return form;
}

/**
 * The full briefing's button and the line under it, which says where it would be written.
 * @returns {Session['briefing']}
 */
function briefingView() {
  return {
    button: requestButton('rc-boton-secundario', 'keeper.panel.briefing', () => ({ kind: 'brief' })),
    note: escribir(crear('p', { className: 'kp-panel-briefing-note' }), traducible('keeper.panel.briefing.note')),
  };
}

/**
 * Asks the core where the full briefing would be written now, and says it under its button.
 * @param {Session} current @returns {Promise<void>}
 */
async function refreshBriefing(current) {
  const route = await briefingRouteNow(await loadKeeper(), idiomaActual());
  if (session === current) {
    current.route = route;
    showBriefingRoute(current.briefing, route, current.busy);
  }
}

/**
 * The contents of the panel: its heading, the Keeper's status, the requests and the answers.
 * @param {HTMLElement} status @param {HTMLElement} log @param {Session['briefing']} briefing @returns {HTMLElement[]}
 */
function panelContents(status, log, briefing) {
  const questions = SUGGESTED.map((key) =>
    // The person asks the suggested question as it reads now, in the page's language.
    requestButton('rc-sugerencia kp-panel-question', key, () => ({ kind: 'ask', question: texto(key) })),
  );
  return [
    crear(
      'header',
      { className: 'kp-panel-head' },
      escribir(crear('h2', { id: TITLE_ID }), traducible('keeper.panel.title')),
      escribir(crear('p', { className: 'kp-panel-lead' }), traducible('keeper.panel.lead')),
      status,
    ),
    crear(
      'div',
      { className: 'kp-panel-requests' },
      requestButton('rc-boton-principal', 'keeper.panel.explain', () => ({ kind: 'explain' })),
      briefing.button,
      briefing.note,
    ),
    crear('div', { className: 'kp-panel-questions' }, ...questions),
    questionForm(),
    log,
  ];
}

/**
 * Mounts the panel for the report just painted. `brief` is the brief report of the engine, if this device made it;
 * without it (a report received from another device), the Keeper reads the painted report. With the Keeper off and
 * nothing to offer, the panel stays hidden and the report reads as it does today.
 * @param {{ brief?: unknown, report: HTMLElement }} painted @returns {void}
 */
export function mountKeeperPanel({ brief, report }) {
  clearKeeperPanel();
  const host = document.getElementById(PANEL_ID);
  if (!host) {
    return;
  }
  const log = crear('div', { className: 'kp-panel-answers' });
  log.setAttribute('role', 'log');
  log.setAttribute('aria-live', 'polite');
  escribirAtributo(log, 'aria-label', traducible('keeper.panel.answers'));
  const status = crear('div', { className: 'kp-status' });
  const abort = new AbortController();
  const briefing = briefingView();
  /** @type {Session} */
  const current = { host, log, abort, brief, report, facts: null, previous: [], busy: false, briefing, route: null };
  session = current;
  host.setAttribute('aria-labelledby', TITLE_ID);
  host.replaceChildren(...panelContents(status, log, briefing));
  /** @param {Snapshot | null} snapshot */
  const show = (snapshot) => {
    // A person who chose to continue without AI reads the report as it is without the Keeper.
    host.hidden = keeperChoice(snapshot) === 'none' || statusIsEmpty(statusView(snapshot));
    // The connection, the model or the permission may have changed where the briefing would be written.
    void refreshBriefing(current);
  };
  // Catalan is written only in the cloud: the language of the page changes the briefing's route too.
  alCambiarIdioma(() => void refreshBriefing(current), { signal: abort.signal });
  show(keeperNow());
  const stopStatus = mountKeeperStatus(status);
  const stopShow = watchKeeper(show);
  abort.signal.addEventListener('abort', () => {
    stopStatus();
    stopShow();
  });
  // The state may have changed since the journey started (the model arrived, the connection dropped).
  void startKeeper();
}

/**
 * Clears the panel: its answers, its questions and whatever the Keeper was writing. The journey calls it when the
 * report is forgotten.
 * @returns {void}
 */
export function clearKeeperPanel() {
  session?.abort.abort();
  session = null;
  const host = document.getElementById(PANEL_ID);
  if (host) {
    host.replaceChildren();
    host.hidden = true;
  }
}
