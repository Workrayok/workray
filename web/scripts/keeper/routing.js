// The hybrid routing rule of the Keeper, as one pure function. Given what a task needs and what this browser can do,
// `decideRoute` says where the task runs and which Firebase AI Logic inference mode makes that happen. It has no
// effects and imports nothing, so the whole table can be read here and is tested row by row
// (pruebas/web-keeper/routing.test.ts).
//
// The order of the rules is the privacy policy of the product:
//   1. The device comes first. If Gemini Nano can do the task, the task stays on the device.
//   2. The cloud is never chosen for a person who has not allowed it. Without that permission the only possible
//      inference mode is ONLY_ON_DEVICE, which cannot produce a network request.
//   3. The cloud is used, with permission, only for what the device cannot do: a language it does not write, a text
//      that does not fit its context window, or a browser with no on-device model. The full briefing is the one
//      exception, because its quality is better in the cloud: with permission and a connection it is written there;
//      otherwise the device writes it one section at a time, each within its window (briefing.js).
//   4. A task whose text the person reads as it is (`phrase` in the conversation, `advise` beside the courses, `brief`
//      as a document) is never written in another language: without the cloud, it does not run, and the journey says
//      the engine's own words, shows the courses the engine found without reasons, or says why.
//   5. A photo (of a CV or a job offer) is read only on the device, with or without the cloud permission. The
//      scrubber (privacy.js) cleans text, not images: nothing could remove the name, face or address in a picture
//      before it left the device. Without the on-device model the photo is not read, and the person can paste the
//      text instead, which then follows rules 1 to 3 like anything they write.

/**
 * The tasks of the Keeper. `brief` is the full written summary of a report: a long document, written in the cloud
 * when it can be, and otherwise on the device by sections.
 * `phrase` says an engine question like a person; `read` maps a free answer to one of its options (conversation.js).
 * `search` turns what the person wants to learn into catalog search parameters; `advise` chooses and explains at
 * most three of the courses found (courses.js). `photo` reads the tasks in a photo of a CV or a job offer (photo.js).
 * @typedef {'interpret' | 'match' | 'explain' | 'ask' | 'brief' | 'phrase' | 'read' | 'search' | 'advise' | 'photo'} Task
 */
/**
 * What `LanguageModel.availability()` reports for the on-device model.
 * @typedef {'available' | 'downloadable' | 'downloading' | 'unavailable'} DeviceState
 */
/**
 * The four independent conditions the cloud needs. All must hold before anything is sent.
 * @typedef {Object} CloudConditions
 * @property {boolean} configured A Firebase project is configured for this site.
 * @property {boolean} allowed The person has allowed the cloud.
 * @property {boolean} online The browser has a connection.
 * @property {boolean} enabled Remote Config has not switched the cloud off.
 */
/**
 * Size limits, in characters of the whole prompt (instructions included).
 * @typedef {Object} Limits
 * @property {number} deviceMaxChars What safely fits the on-device context window.
 * @property {number} cloudMaxChars What the Keeper is willing to send at all.
 */
/**
 * @typedef {Object} RouteInput
 * @property {Task} task
 * @property {string} outputLanguage The language the answer should be written in.
 * @property {number} chars The size of the whole prompt.
 * @property {DeviceState} device
 * @property {CloudConditions} cloud
 * @property {Partial<Limits>} [limits]
 */
/**
 * The name of a Firebase AI Logic `InferenceMode` (the key of the SDK's enum, resolved in firebase.js).
 * @typedef {'ONLY_ON_DEVICE' | 'PREFER_ON_DEVICE' | 'ONLY_IN_CLOUD'} ModeName
 */
/**
 * Why a task cannot run now. These are the `off` values of the public contract, minus `failed`. `language`: the
 * on-device model does not write the person's language and the cloud cannot be used.
 * @typedef {'no-model' | 'needs-consent' | 'not-configured' | 'offline' | 'disabled' | 'too-long' | 'language'} OffReason
 */
/**
 * Why a task runs where it runs.
 * @typedef {'on-device' | 'on-device-with-cloud-net' | 'language-fallback' | 'language-needs-cloud'
 *   | 'long-document' | 'document-in-parts' | 'exceeds-device-window' | 'no-device-model' | 'image-on-device'} RunReason
 */
/**
 * A task that runs: where, with which inference mode, why, and the language the model will actually write in (it
 * differs from the requested one only for `language-fallback`).
 * @typedef {{ route: 'device' | 'cloud', mode: ModeName, reason: RunReason, outputLanguage: string }} RunDecision
 */
/**
 * A task that does not run: the person can download the model (`offer-download`), allow the cloud (`ask-consent`),
 * or neither (`off`).
 * @typedef {{ route: 'offer-download' | 'ask-consent' | 'off', mode: null, reason: OffReason }} OffDecision
 */
/** @typedef {RunDecision | OffDecision} RouteDecision */
/** Why the cloud cannot be used. @typedef {Exclude<OffReason, 'no-model' | 'too-long' | 'language'>} CloudBlocker */

/** The languages Gemini Nano reads and writes in Chrome. Catalan is not one of them. */
export const DEVICE_LANGUAGES = Object.freeze(['en', 'es', 'fr', 'de', 'ja']);

/**
 * The tasks written in the person's language or not at all: a question in the conversation or a reason beside a
 * course that suddenly switches to Spanish would be worse than the engine's own words or the bare course list, and a
 * briefing in Spanish is not the person's document.
 * @type {ReadonlySet<Task>}
 */
const ONLY_IN_THEIR_LANGUAGE = new Set(['phrase', 'advise', 'brief']);

/** @type {Readonly<Limits>} */
export const DEFAULT_LIMITS = Object.freeze({
  // The on-device window is 9,216 tokens. 12,000 characters is about 3,500 tokens of Spanish or English, which
  // leaves room for the answer. Remote Config can tune it (keeper_device_max_chars).
  deviceMaxChars: 12_000,
  cloudMaxChars: 60_000,
});

/**
 * The language the device writes instead of one it cannot write. Catalan speakers read Spanish; anyone else gets
 * English, the product's default language.
 * @param {string} language @returns {string}
 */
export function deviceLanguageFor(language) {
  if (DEVICE_LANGUAGES.includes(language)) {
    return language;
  }
  return language === 'ca' ? 'es' : 'en';
}

/**
 * The first reason the cloud cannot be used, or null if it can. A missing permission is reported last: asking for
 * it only makes sense when the cloud would then work.
 * @param {CloudConditions} cloud @returns {CloudBlocker | null}
 */
export function cloudBlocker(cloud) {
  if (!cloud.configured) {
    return 'not-configured';
  }
  if (!cloud.enabled) {
    return 'disabled';
  }
  if (!cloud.online) {
    return 'offline';
  }
  return cloud.allowed ? null : 'needs-consent';
}

/**
 * A task only the cloud can do, when the cloud is not usable: the permission is asked for if that is all that is
 * missing; otherwise the task is off.
 * @param {NonNullable<ReturnType<typeof cloudBlocker>>} blocker @param {OffReason} [instead] the reason to report
 *   when asking would not help
 * @returns {OffDecision}
 */
function withoutCloud(blocker, instead = blocker) {
  return blocker === 'needs-consent'
    ? { route: 'ask-consent', mode: null, reason: 'needs-consent' }
    : { route: 'off', mode: null, reason: instead };
}

/**
 * A task the on-device model can do, with the model present.
 * @param {Task} task @param {string} outputLanguage @param {ReturnType<typeof cloudBlocker>} blocker
 * @returns {RouteDecision}
 */
function withDeviceModel(task, outputLanguage, blocker) {
  const deviceLanguage = deviceLanguageFor(outputLanguage);
  if (deviceLanguage !== outputLanguage && blocker && ONLY_IN_THEIR_LANGUAGE.has(task)) {
    return withoutCloud(blocker, 'language');
  }
  if (task === 'brief') {
    // Without the cloud, the device writes the briefing by sections: each request fits its window and its single turn.
    return { route: 'device', mode: 'ONLY_ON_DEVICE', reason: 'document-in-parts', outputLanguage };
  }
  if (deviceLanguage !== outputLanguage) {
    // The device cannot write this language. With the cloud, the person gets their language; without it, the
    // device answers in the closest language it writes and the result carries a note saying so.
    return blocker
      ? { route: 'device', mode: 'ONLY_ON_DEVICE', reason: 'language-fallback', outputLanguage: deviceLanguage }
      : { route: 'cloud', mode: 'ONLY_IN_CLOUD', reason: 'language-needs-cloud', outputLanguage };
  }
  // PREFER_ON_DEVICE still answers on the device; the cloud is only its safety net if the local model fails.
  return blocker
    ? { route: 'device', mode: 'ONLY_ON_DEVICE', reason: 'on-device', outputLanguage }
    : { route: 'device', mode: 'PREFER_ON_DEVICE', reason: 'on-device-with-cloud-net', outputLanguage };
}

/**
 * A task the on-device model could do, with no model on the device right now.
 * @param {DeviceState} device @param {string} outputLanguage @param {ReturnType<typeof cloudBlocker>} blocker
 * @returns {RouteDecision}
 */
function withoutDeviceModel(device, outputLanguage, blocker) {
  if (!blocker) {
    return { route: 'cloud', mode: 'ONLY_IN_CLOUD', reason: 'no-device-model', outputLanguage };
  }
  if (device === 'downloadable' || device === 'downloading') {
    // Downloading needs the person's gesture, and keeps everything on the device: it is offered before the cloud.
    return { route: 'offer-download', mode: null, reason: 'no-model' };
  }
  return withoutCloud(blocker);
}

/**
 * A photo, which only the device may read (rule 5). The cloud conditions are not even looked at. A language the
 * device does not write is replaced by the closest one it writes (Spanish for Catalan, which the engine reads too).
 * @param {DeviceState} device @param {string} outputLanguage @returns {RouteDecision}
 */
function photoRoute(device, outputLanguage) {
  if (device === 'available') {
    const deviceLanguage = deviceLanguageFor(outputLanguage);
    return { route: 'device', mode: 'ONLY_ON_DEVICE', reason: 'image-on-device', outputLanguage: deviceLanguage };
  }
  return device === 'downloadable' || device === 'downloading'
    ? { route: 'offer-download', mode: null, reason: 'no-model' }
    : { route: 'off', mode: null, reason: 'no-model' };
}

/**
 * Decides where a task runs.
 * @param {RouteInput} input @returns {RouteDecision}
 */
export function decideRoute({ task, outputLanguage, chars, device, cloud, limits }) {
  if (task === 'photo') {
    return photoRoute(device, outputLanguage);
  }
  const { deviceMaxChars, cloudMaxChars } = { ...DEFAULT_LIMITS, ...limits };
  const blocker = cloudBlocker(cloud);
  if (chars > cloudMaxChars) {
    return { route: 'off', mode: null, reason: 'too-long' };
  }
  // A long document reads better from the cloud: with permission and a connection it goes there. Without them it is
  // measured by sections, not as a whole, so the size of the whole does not keep it from the device.
  if (task === 'brief' && !blocker) {
    return { route: 'cloud', mode: 'ONLY_IN_CLOUD', reason: 'long-document', outputLanguage };
  }
  if (chars > deviceMaxChars && task !== 'brief') {
    return blocker
      ? withoutCloud(blocker, 'too-long')
      : { route: 'cloud', mode: 'ONLY_IN_CLOUD', reason: 'exceeds-device-window', outputLanguage };
  }
  return device === 'available'
    ? withDeviceModel(task, outputLanguage, blocker)
    : withoutDeviceModel(device, outputLanguage, blocker);
}
