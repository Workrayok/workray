// The source badge: every Keeper result says where it was produced, "On this device" or "Gemini in the cloud", and
// why it was produced there, in one short sentence chosen from the routing decision the core sends with the result
// (routing.js, `decideRoute`). The sentence is never fixed text: no reason, no sentence. A result may also carry the
// core's note (for example, that some parts of the briefing use their fixed text).

import { crear } from '../../dom.js';
import { escribir } from '../../idioma.js';
import { traducible } from '../../textos.js';

/** @import { Traducible } from '../../textos.js' */
/** @import { Reason, Source } from './core.js' */

/**
 * The sentence of each routing reason. Typed as a full record, so a reason added to the router without its sentence
 * does not compile. The reasons about a language only arise for Catalan, the one language of the site that Gemini
 * Nano does not write (routing.js, DEVICE_LANGUAGES), so their sentences name it.
 * @type {Readonly<Record<Reason, string>>}
 */
export const WHY = Object.freeze({
  'on-device': 'keeper.why.on-device',
  'on-device-with-cloud-net': 'keeper.why.on-device-with-cloud-net',
  'language-fallback': 'keeper.why.language-fallback',
  'language-needs-cloud': 'keeper.why.language-needs-cloud',
  'long-document': 'keeper.why.long-document',
  'document-in-parts': 'keeper.why.document-in-parts',
  'exceeds-device-window': 'keeper.why.exceeds-device-window',
  'no-device-model': 'keeper.why.no-device-model',
  'image-on-device': 'keeper.why.image-on-device',
});
/**
 * A task sent to the device with the cloud as its safety net (PREFER_ON_DEVICE) that the cloud answered: the device
 * model failed this time. The source the SDK reports wins over the route, so the sentence never contradicts the badge.
 */
const WHY_DEVICE_TO_CLOUD = 'keeper.why.device-to-cloud';

/**
 * The key of the sentence that says why a result was produced where it was, or null without a reason.
 * @param {{ source: Source, reason?: Reason | undefined }} result @returns {string | null}
 */
export function whyKey({ source, reason }) {
  if (!reason) {
    return null;
  }
  return reason === 'on-device-with-cloud-net' && source === 'cloud' ? WHY_DEVICE_TO_CLOUD : (WHY[reason] ?? null);
}

/**
 * The sentence beside a badge: none without a reason, so that callers can spread it.
 * @param {{ source: Source, reason?: Reason | undefined }} result @returns {HTMLElement[]}
 */
export function sourceWhy(result) {
  const key = whyKey(result);
  return key ? [escribir(crear('span', { className: 'kp-why' }), traducible(key))] : [];
}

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
 * The foot of a Keeper result: its badge, why it was produced there and, if the core sent one, its note.
 * @param {{ source: Source, reason?: Reason | undefined, note?: string | undefined }} result @returns {HTMLElement}
 */
export function sourceFoot(result) {
  const { source, note } = result;
  const foot = crear('p', { className: 'kp-foot' }, sourceBadge(source), ...sourceWhy(result));
  if (note) {
    foot.append(crear('span', { className: 'kp-note', textContent: note }));
  }
  return foot;
}
