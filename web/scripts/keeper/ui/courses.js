// The course box of the roadmap, as in the approved design B (final.html, section "cursos"): "What would you like to
// learn?", above the engine's own course proposal. The person writes with their own words; the training engine
// searches the real catalog, and the Keeper chooses at most three of the courses it found and says why each fits
// (course-search.js). Title, hours, format, price and link come from the catalog, never from the model.
//
// The box works without the Keeper too: it then shows the engine's matches without explanations. Where each request
// runs is the Keeper's usual rule (routing.js): the device first, the cloud only with permission and after scrubbing.

import { crear } from '../../dom.js';
import { escribir, escribirAtributo } from '../../idioma.js';
import { estado } from '../../recorrido/estado.js';
import { resumenDeOferta, tituloDelCurso } from '../../recorrido/plan-formacion/ficha-oferta.js';
import { enIdioma, idiomaActual, traducible } from '../../textos.js';
import { sourceBadge, sourceWhy } from './badge.js';
import { keeperCanWork } from './core.js';
import { findCourses } from './course-search.js';
import { withinTime } from './question.js';

/** @import { Parte } from '../../textos.js' */
/** @import { PreferenciasSeleccion, SeleccionFormacion } from '../../../../src/seleccion-formacion/contrato.ts' */
/** @import { CourseOutcome, ShownCourse } from './course-search.js' */

/** The longest request the box takes: one or two sentences. */
const MAX_REQUEST_LETTERS = 400;
/** The full catalog, with its search and filters. */
const CATALOG_PAGE = 'cursos.html';
/** What the conversation says while the Keeper works on each step. */
const NOTICES = Object.freeze({
  search: traducible('keeper.courses.searching'),
  advise: traducible('keeper.courses.choosing'),
});
/** @param {string} key */
const t = (key) => traducible(`keeper.courses.${key}`);

let boxes = 0;

/**
 * A course card: the catalog's details, its official title as the link, and why it fits when the Keeper said so.
 * @param {ShownCourse} course @returns {HTMLElement}
 */
function courseCard({ option, why }) {
  const language = idiomaActual();
  const meta = crear(
    'p',
    { className: 'kp-course-meta' },
    crear('span', { textContent: resumenDeOferta(option, language) }),
    // Every course the engine proposes has free training accredited (seleccion-formacion, coste_no_acreditado).
    escribir(crear('span', { className: 'kp-course-free' }), t('free')),
  );
  const link = crear(
    'a',
    { href: option.oferta.url, target: '_blank', rel: 'noopener noreferrer' },
    tituloDelCurso(option),
  );
  const card = crear('article', { className: 'kp-course' }, meta, crear('h4', {}, link));
  if (why) {
    card.append(
      crear(
        'p',
        { className: 'kp-course-why' },
        escribir(crear('b'), t('why')),
        ' ',
        escribir(crear('span'), enIdioma(why, language)),
      ),
    );
  }
  return card;
}

/**
 * A sentence of the box, optionally followed by a node.
 * @param {string} className @param {Parte} text @param {...Node} after @returns {HTMLElement}
 */
function line(className, text, ...after) {
  return crear('p', { className }, escribir(crear('span'), text), ...after);
}

/**
 * What the box shows for an outcome.
 * @param {CourseOutcome} outcome @returns {HTMLElement[]}
 */
function shown(outcome) {
  if (outcome.kind === 'none') {
    const catalog = escribir(crear('a', { href: CATALOG_PAGE }), t('catalog'));
    return [line('kp-courses-lead', t('none')), crear('p', { className: 'kp-courses-more' }, catalog)];
  }
  const cards = outcome.courses.map(courseCard);
  if (outcome.kind === 'found') {
    return [line('kp-courses-lead', t('found')), ...cards];
  }
  const lead = crear(
    'p',
    { className: 'kp-courses-lead' },
    crear('span', { className: 'kp-courses-source' }, sourceBadge(outcome.source)),
    escribir(crear('span'), outcome.lead ? enIdioma(outcome.lead, idiomaActual()) : t('lead')),
  );
  const why = sourceWhy(outcome);
  const said = why.length ? [crear('p', { className: 'kp-courses-why' }, ...why)] : [];
  return [lead, ...said, ...cards, line('kp-courses-note', t('note'))];
}

/**
 * What the report says about the person, as the Keeper reads it: the occupation in their words and their tasks.
 * @returns {{ occupation: string, tasks: string[] }}
 */
function reportContext() {
  const occupation = estado.ocupacion ? estado.ocupacion.palabra || estado.ocupacion.titulo : '';
  const tasks = estado.tareas.filter((task) => task.marcada && task.texto.trim()).map((task) => task.texto);
  return { occupation, tasks };
}

/**
 * The course box. `select` is the training engine on this device; `base`, the journey's preferences for it.
 * @param {{ base: PreferenciasSeleccion, select: (preferences: PreferenciasSeleccion, signal: AbortSignal)
 *   => Promise<SeleccionFormacion>, signal: AbortSignal }} journey
 * @returns {HTMLFormElement}
 */
export function courseBox({ base, select, signal }) {
  boxes += 1;
  const id = `kp-courses-${boxes}`;
  const field = crear('textarea', { id, rows: 2, maxLength: MAX_REQUEST_LETTERS, className: 'kp-courses-field' });
  escribirAtributo(field, 'placeholder', t('placeholder'));
  const send = escribir(crear('button', { type: 'submit', className: 'rc-boton-secundario' }), t('send'));
  const result = crear('div', { className: 'kp-courses-result' });
  result.setAttribute('aria-live', 'polite');
  const form = crear(
    'form',
    { className: 'kp-courses', noValidate: true },
    escribir(crear('label', { htmlFor: id, className: 'kp-courses-ask' }), t('ask')),
    field,
    send,
    result,
  );
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const request = field.value.trim();
    if (!request || send.disabled || signal.aborted) {
      return;
    }
    send.disabled = true;
    const uiLanguage = idiomaActual();
    const ask = /** @type {import('./course-search.js').Ask} */ (
      (step, work) => withinTime(NOTICES[step], work, signal)
    );
    findCourses({ request, base, select, canWork: keeperCanWork(), ask, ...reportContext(), uiLanguage, signal })
      .then(
        (outcome) => shown(outcome),
        (error) => {
          console.warn('Workray: the training engine could not search the catalog.', error);
          return [line('kp-courses-lead', t('failed'))];
        },
      )
      .then((nodes) => {
        if (!signal.aborted) {
          result.replaceChildren(...nodes);
        }
        send.disabled = false;
      });
  });
  return form;
}
