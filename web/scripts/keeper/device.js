// The on-device model (Gemini Nano through Chrome's Prompt API): whether this browser has it, and how it is
// downloaded. Asking for availability is local to the browser and never uses the network; the download itself is
// Chrome fetching its own model, and only starts from the person's gesture.
//
// The Firebase AI Logic SDK has no public "is the device model there?" call, so availability is read from
// `LanguageModel.availability()` directly, with the same language options the SDK will later pass to the model
// (Chrome asks for exactly that). The download does go through the SDK: `model.initializeDeviceModel(progress)`.

import { DEVICE_LANGUAGES, deviceLanguageFor } from './routing.js';

/** @import { DeviceState } from './routing.js' */

/**
 * The languages of a task: what the model will read and what it must write.
 * @typedef {{ inputs: readonly string[], output: string }} TaskLanguages
 */
/**
 * The language part of the Prompt API's create options, as Firebase AI Logic forwards it (`onDeviceParams.createOptions`).
 * @typedef {{ type: 'text', languages: string[] }} ExpectedText
 * @typedef {{ expectedInputs: ExpectedText[], expectedOutputs: ExpectedText[] }} ExpectedLanguages
 */
/**
 * The same options for a session that also reads one image (photo.js): Chrome asks for the image input to be
 * declared, and answers its availability separately.
 * @typedef {{ expectedInputs: (ExpectedText | { type: 'image' })[], expectedOutputs: ExpectedText[] }} ExpectedWithImage
 */
/**
 * Where Chrome exposes the Prompt API: the window's `LanguageModel`.
 * @typedef {{ LanguageModel?: { availability?: (options: ExpectedLanguages | ExpectedWithImage) => Promise<unknown> } }} PromptApiScope
 */
/**
 * The part of a Firebase AI Logic `GenerativeModel` that downloads the on-device model.
 * @typedef {{ initializeDeviceModel: (onDownloadProgress?: (progress: number) => void) => Promise<void> }} DeviceModel
 */

/** What the Keeper reads and writes when no task narrows it down: its instructions are English, its data Spanish. */
export const GENERAL_LANGUAGES = Object.freeze({ inputs: Object.freeze(['en', 'es']), output: 'en' });

const DEVICE_STATES = new Set(['available', 'downloadable', 'downloading', 'unavailable']);

/** Whether a download started by this page is still running: Chrome may keep saying "downloadable" for a moment. */
let downloading = false;

/**
 * The languages declared to the on-device model. The SDK only declares English by default, and Chrome refuses a
 * session whose real languages were not declared, so every model the Keeper creates states them. Languages the
 * model does not support are left out of the inputs (it still reads them as best it can) and replaced in the output.
 * @param {TaskLanguages} languages @returns {ExpectedLanguages}
 */
export function expectedLanguages({ inputs, output }) {
  const supported = [...new Set(inputs.map(deviceLanguageFor))].filter((language) =>
    DEVICE_LANGUAGES.includes(language),
  );
  return {
    expectedInputs: [{ type: 'text', languages: supported.length ? supported : ['en'] }],
    expectedOutputs: [{ type: 'text', languages: [deviceLanguageFor(output)] }],
  };
}

/**
 * The create options of a session that reads one image besides its text.
 * @param {TaskLanguages} languages @returns {ExpectedWithImage}
 */
export function expectedWithImage(languages) {
  const { expectedInputs, expectedOutputs } = expectedLanguages(languages);
  return { expectedInputs: [...expectedInputs, { type: 'image' }], expectedOutputs };
}

/** The window, as the Prompt API's scope. */
const PAGE_SCOPE = /** @type {PromptApiScope} */ (/** @type {unknown} */ (globalThis));

/**
 * The state of the on-device model for a task's languages. A browser without the Prompt API, or one that fails to
 * answer, has no model: the Keeper then depends on the cloud or stays off.
 * @param {TaskLanguages} [languages]
 * @param {PromptApiScope} [scope] the window by default
 * @returns {Promise<DeviceState>}
 */
export function deviceAvailability(languages = GENERAL_LANGUAGES, scope = PAGE_SCOPE) {
  return availabilityFor(expectedLanguages(languages), scope);
}

/**
 * The state of the on-device model for reading a photo in a task's languages.
 * @param {TaskLanguages} languages @param {PromptApiScope} [scope] the window by default
 * @returns {Promise<DeviceState>}
 */
export function photoAvailability(languages, scope = PAGE_SCOPE) {
  return availabilityFor(expectedWithImage(languages), scope);
}

/**
 * What Chrome answers for some create options.
 * @param {ExpectedLanguages | ExpectedWithImage} options @param {PromptApiScope} scope
 * @returns {Promise<DeviceState>}
 */
async function availabilityFor(options, scope) {
  const availability = scope.LanguageModel?.availability;
  if (typeof availability !== 'function') {
    return 'unavailable';
  }
  try {
    const state = await availability.call(scope.LanguageModel, options);
    if (typeof state !== 'string' || !DEVICE_STATES.has(state)) {
      return 'unavailable';
    }
    return state === 'downloadable' && downloading ? 'downloading' : /** @type {DeviceState} */ (state);
  } catch {
    return 'unavailable';
  }
}

/**
 * Downloads the on-device model through the SDK and reports progress from 0 to 1. It must be called from the
 * person's gesture (a click): Chrome rejects a download that no one asked for. Rejects if the download fails.
 * @param {DeviceModel} model a model created in ONLY_ON_DEVICE mode
 * @param {(progress: number) => void} [onProgress]
 * @returns {Promise<void>}
 */
export async function downloadDeviceModel(model, onProgress = () => {}) {
  downloading = true;
  try {
    await model.initializeDeviceModel((progress) => onProgress(Math.min(1, Math.max(0, Number(progress) || 0))));
    onProgress(1);
  } finally {
    downloading = false;
  }
}
