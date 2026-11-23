// One answer of the Keeper in the report panel: what was asked, the thinking line while the model starts, the text
// as it is written, and at the end the source badge with the core's note. The text is always inserted as text: the
// few marks a model tends to write (paragraphs, lists, emphasis) are read here and never interpreted as HTML.
//
// Motion: the thinking line fills once, in about four seconds, and stays full until the first words arrive. With
// prefers-reduced-motion it does not move at all. A document written in parts says which part is being written, with
// its source badge; the number changes only when a part is finished, and nothing moves meanwhile.

import { crear } from '../../dom.js';
import { escribir } from '../../idioma.js';
import { traducible } from '../../textos.js';
import { sourceBadge, sourceFoot } from './badge.js';

/** @import { Parte } from '../../textos.js' */
/** @import { Answer, Source } from './core.js' */

/** How long the thinking line takes to fill, once. */
const THINKING_MS = 4000;
/** A list item as models write it: a dash, an asterisk, a bullet or a number at the start of the line. */
const LIST_ITEM = /^\s*(?:[-*•]|\d+[.)])\s+/;
/** A heading mark at the start of a line. */
const HEADING = /^\s*#{1,6}\s+/;
/** Emphasis marks around words. */
const EMPHASIS = /(\*\*|__|`)/g;

/**
 * An answer in the panel.
 * @typedef {Object} AnswerView
 * @property {HTMLElement} node
 * @property {(chunk: string) => void} write Adds a piece of text as it arrives.
 * @property {(answer: Answer) => void} finish Shows the final text with its source.
 * @property {(step: Parte, source: Source) => void} progress Says which part of a long document is being written.
 * @property {(explanation: Parte, actions?: HTMLElement[]) => void} decline Says why there is no answer.
 */

/** Whether the person asked for less motion. With no way to know, nothing moves. @returns {boolean} */
function reducedMotion() {
  return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true;
}

/**
 * A line of the answer without the marks of its format.
 * @param {string} line @returns {string}
 */
function plain(line) {
  return line.replace(HEADING, '').replace(LIST_ITEM, '').replace(EMPHASIS, '').trim();
}

/**
 * A block of the answer: a list if every line is a list item, a paragraph otherwise.
 * @param {string} block @returns {HTMLElement | null}
 */
function blockElement(block) {
  const lines = block.split('\n').filter((line) => line.trim());
  if (!lines.length) {
    return null;
  }
  if (lines.every((line) => LIST_ITEM.test(line))) {
    return crear('ul', {}, ...lines.map((line) => crear('li', { textContent: plain(line) })));
  }
  const className = lines.length === 1 && HEADING.test(lines[0] ?? '') ? 'kp-answer-heading' : '';
  return crear('p', { className, textContent: lines.map(plain).join(' ') });
}

/**
 * The text of an answer as paragraphs and lists. A list that follows a sentence without a blank line is split from it.
 * @param {string} text @returns {HTMLElement[]}
 */
export function answerBlocks(text) {
  return text
    .replace(/\r/g, '')
    .split(/\n{2,}/)
    .flatMap(splitListFromProse)
    .map(blockElement)
    .filter((element) => element !== null);
}

/**
 * Separates the list items of a block from the prose before them, so each becomes its own element.
 * @param {string} block @returns {string[]}
 */
function splitListFromProse(block) {
  const lines = block.split('\n');
  const first = lines.findIndex((line) => LIST_ITEM.test(line));
  if (first <= 0 || !lines.slice(first).every((line) => LIST_ITEM.test(line) || !line.trim())) {
    return [block];
  }
  return [lines.slice(0, first).join('\n'), lines.slice(first).join('\n')];
}

/**
 * The thinking line: its sentence and a track whose fill advances once and stays.
 * @returns {HTMLElement}
 */
function thinkingLine() {
  const fill = crear('span', { className: 'kp-thinking-fill' });
  const track = crear('span', { className: 'kp-thinking-track' }, fill);
  track.setAttribute('aria-hidden', 'true');
  if (!reducedMotion() && typeof fill.animate === 'function') {
    fill.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], {
      duration: THINKING_MS,
      easing: 'linear',
      fill: 'forwards',
    });
  }
  return crear(
    'p',
    { className: 'kp-thinking' },
    escribir(crear('span', { className: 'kp-thinking-name' }), traducible('keeper.panel.thinking')),
    track,
  );
}

/**
 * A new answer, thinking. `title` is what was asked: the person's question, or the name of the request.
 * @param {Parte} title @returns {AnswerView}
 */
export function createAnswer(title) {
  const body = crear('div', { className: 'kp-answer-text' });
  const node = crear(
    'article',
    { className: 'kp-answer' },
    escribir(crear('h3', { className: 'kp-answer-title' }), title),
    thinkingLine(),
    body,
  );
  node.dataset.state = 'thinking';
  let written = '';
  /** The line of the part being written, once there is one. @type {HTMLElement | null} */
  let step = null;
  /** @param {string} text @param {string} state */
  const show = (text, state) => {
    written = text;
    node.dataset.state = state;
    body.replaceChildren(...answerBlocks(text));
  };
  return {
    node,
    write: (chunk) => show(written + chunk, 'writing'),
    progress: (text, source) => {
      if (!step) {
        step = crear('p', { className: 'kp-answer-step' });
        body.before(step);
      }
      step.replaceChildren(sourceBadge(source), escribir(crear('span'), text));
    },
    finish: (answer) => {
      step?.remove();
      show(answer.text || written, 'done');
      node.append(sourceFoot(answer));
    },
    decline: (explanation, actions = []) => {
      step?.remove();
      node.dataset.state = 'off';
      const reason = escribir(crear('p', { className: 'kp-answer-off' }), explanation);
      body.replaceChildren(
        reason,
        ...(actions.length ? [crear('p', { className: 'kp-card-actions' }, ...actions)] : []),
      );
    },
  };
}
