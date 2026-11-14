// The source badge: every Keeper result says where it was produced, "On this device" or "Gemini in the cloud", and
// carries the core's note when there is one (for example, that it answered in Spanish because the on-device model
// does not write Catalan).

import { crear } from '../../dom.js';
import { escribir } from '../../idioma.js';
import { traducible } from '../../textos.js';

/** @import { Traducible } from '../../textos.js' */
/** @import { Source } from './core.js' */

/**
 * The label of each source.
 * @param {Source} source @returns {Traducible}
 */
export function sourceLabel(source) {
  return traducible(source === 'cloud' ? 'keeper.source.cloud' : 'keeper.source.device');
}

/**
 * The badge of a source: a small mark and its label.
 * @param {Source} source @returns {HTMLElement}
 */
export function sourceBadge(source) {
  const mark = crear('span', { className: 'kp-badge-mark' });
  mark.setAttribute('aria-hidden', 'true');
  const badge = crear('span', { className: 'kp-badge' }, mark, escribir(crear('span'), sourceLabel(source)));
  badge.dataset.source = source;
  return badge;
}

/**
 * The foot of a Keeper result: its badge and, if the core sent one, its note in the core's own words.
 * @param {{ source: Source, note?: string | undefined }} result @returns {HTMLElement}
 */
export function sourceFoot({ source, note }) {
  const foot = crear('p', { className: 'kp-foot' }, sourceBadge(source));
  if (note) {
    foot.append(crear('span', { className: 'kp-note', textContent: note }));
  }
  return foot;
}
