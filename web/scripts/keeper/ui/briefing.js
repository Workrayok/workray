// The "Full briefing" request of the report panel. Before the person asks for it, the line under the button says
// where it would be written now: in the cloud, or on this device one part at a time. When it cannot be written (no
// connection and no model on the device, or a language the device does not write), the line says why and what to do,
// and the button is off: the report is complete without it. The route is the core's own (routing.js), asked for
// whenever the Keeper's state or the page's language changes, so this module decides nothing about where AI runs.

import { escribir } from '../../idioma.js';
import { texto, traducible } from '../../textos.js';

/** @import { Parte } from '../../textos.js' */
/** @import { BriefingRoute, KeeperApi, ReportOptions } from './core.js' */

/** The reasons the briefing cannot be written now, whatever the person does on this page. */
const UNAVAILABLE = new Set(['offline', 'language', 'not-configured', 'disabled', 'too-long']);
/** The reasons with a sentence of their own about the briefing; the others use the Keeper's general one. */
const OWN_SENTENCE = new Set(['offline', 'language', 'no-model']);

/**
 * Whether the briefing cannot be asked for now.
 * @param {BriefingRoute | null} route @returns {boolean}
 */
export function briefingUnavailable(route) {
  return route !== null && 'off' in route && UNAVAILABLE.has(route.off);
}

/**
 * Whether the person must allow the cloud before the briefing can be written.
 * @param {BriefingRoute | null} route @returns {boolean}
 */
export function briefingNeedsConsent(route) {
  return route !== null && 'off' in route && route.off === 'needs-consent';
}

/**
 * The line under the button for a route.
 * @param {BriefingRoute | null} route @returns {Parte}
 */
export function briefingNote(route) {
  if (route === null || !('off' in route)) {
    return traducible(route?.route === 'device' ? 'keeper.panel.briefing.note.device' : 'keeper.panel.briefing.note');
  }
  if (route.off === 'needs-consent' || route.off === 'failed') {
    return traducible('keeper.panel.briefing.note');
  }
  return traducible(OWN_SENTENCE.has(route.off) ? `keeper.panel.briefing.off.${route.off}` : `keeper.off.${route.off}`);
}

/**
 * Shows a route under the button and turns the button off when the briefing cannot be written.
 * @param {{ button: HTMLButtonElement, note: HTMLElement }} view @param {BriefingRoute | null} route
 * @param {boolean} busy whether the panel is answering another request
 */
export function showBriefingRoute({ button, note }, route, busy) {
  escribir(note, briefingNote(route));
  note.dataset.state = briefingUnavailable(route) ? 'off' : 'on';
  button.dataset.keeperUnavailable = String(briefingUnavailable(route));
  button.disabled = busy || briefingUnavailable(route);
}

/**
 * The options of the briefing request: the report to split by sections, the step line while the device writes, and
 * the fixed text of a section it could not write.
 * @param {ReportOptions} options @param {unknown} report the engine's brief report, if this device made it
 * @param {(step: Parte) => void} progress
 * @returns {ReportOptions}
 */
export function briefingOptions(options, report, progress) {
  return {
    ...options,
    report,
    onPart: (part, parts) =>
      progress(traducible('keeper.panel.briefing.part', { part: String(part), parts: String(parts) })),
    fixedPart: (section) => texto(`keeper.briefing.fixed.${section}`),
  };
}

/**
 * Asks the core where the briefing would be written now. Null when the core cannot say.
 * @param {KeeperApi | null} keeper @param {string} uiLanguage @returns {Promise<BriefingRoute | null>}
 */
export async function briefingRouteNow(keeper, uiLanguage) {
  try {
    return keeper ? await keeper.briefingRoute(uiLanguage) : null;
  } catch {
    return null;
  }
}
