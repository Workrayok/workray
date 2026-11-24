// The Keeper: Workray's hybrid generative-AI layer, built on Firebase AI Logic. This is the facade the interface
// uses (web/scripts/keeper/ui/). Every task follows the same steps (runner.js):
//
//   1. Ask the browser whether Gemini Nano is on this device, for the languages of the task (device.js).
//   2. Decide where the task runs: the device first, the cloud only with the person's permission (routing.js).
//   3. If the text could reach the cloud, remove the personal data Workray recognizes (privacy.js). If that
//      cannot be done, nothing is sent.
//   4. Build a Firebase AI Logic model in the inference mode the route calls for, and generate (firebase.js).
//   5. Report where the answer was produced, as the SDK states it (`inferenceSource`), and check the answer against
//      what the person wrote or what the report says (prompts.js).
//
// No function here throws: a task that cannot run resolves to `{ off: reason }`, and the journey continues by hand.

import { briefingRoute as routeOfBriefing, writeBriefing } from './briefing.js';
import { loadKeeperConfig } from './config.js';
import { mustName, phrasePrompt, readChoice, readPhrased, readPrompt } from './conversation.js';
import { adviseCourses as advise, searchCourses as search } from './courses.js';
import {
  deviceAvailability,
  downloadDeviceModel as downloadThrough,
  GENERAL_LANGUAGES,
  photoAvailability,
} from './device.js';
import { factsFromReport } from './facts.js';
import { createFirebase } from './firebase.js';
import { readPhoto as readPhotoWith, photoRoute as routeOfPhoto } from './photo.js';
import { scrubForCloud } from './privacy.js';
import { matchPrompt, readMatches, readStory, reportPrompt, storyPrompt } from './prompts.js';
import { cloudState, runChecked, runTask } from './runner.js';

/** @import { BriefingOptions } from './briefing.js' */
/** @import { KeeperConfig } from './config.js' */
/** @import { Asked } from './conversation.js' */
/** @import { CourseContext, CourseOptions } from './courses.js' */
/** @import { TaskLanguages } from './device.js' */
/** @import { Firebase } from './firebase.js' */
/** @import { PhotoKind } from './photo.js' */
/** @import { Turn } from './prompts.js' */
/** @import { DeviceState, RunReason } from './routing.js' */
/** @import { Context, Off, Source } from './runner.js' */

/**
 * @typedef {{ device: DeviceState, cloud: 'ready' | 'needs-consent' | 'not-configured' | 'offline' | 'disabled' }} KeeperState
 */
/**
 * @typedef {{ source: Source, reason: RunReason, language: string, occupation: string, workplace: string,
 *   tasks: string[], engineText: string }} StoryResult
 */
// Every result carries `reason`, the routing decision that sent the task where it ran (routing.js): the interface
// says it beside the source, in the person's language (ui/badge.js).
/** @typedef {{ source: Source, reason: RunReason, ids: string[] }} MatchResult */
/** @typedef {{ source: Source, reason: RunReason, text: string }} TextResult */
/** @typedef {{ source: Source, reason: RunReason, text: string }} PhrasedResult */
/**
 * The option the person's answer means, or null when the Keeper is not sure.
 * @typedef {{ source: Source, reason: RunReason, option: string | null }} ChoiceResult
 */
/** @typedef {{ uiLanguage: string, signal?: AbortSignal }} ConversationOptions */
/**
 * @typedef {Object} ReportOptions
 * @property {string} uiLanguage The language the person reads.
 * @property {string} [focus] What the person wants to know more about.
 * @property {readonly Turn[]} [previous] Earlier questions and answers of the same conversation.
 * @property {AbortSignal} [signal]
 * @property {(chunk: string) => void} [onChunk] Called with each new piece of text as it is written.
 */
/**
 * What the Keeper is built from. Tests replace each piece; the product uses the defaults.
 * @typedef {Object} Dependencies
 * @property {Firebase} firebase
 * @property {() => Promise<KeeperConfig | null>} loadConfig
 * @property {(text: string) => Promise<{ text: string }>} scrub
 * @property {(languages: TaskLanguages) => Promise<DeviceState>} availability
 * @property {(languages: TaskLanguages) => Promise<DeviceState>} photoAvailability The same, for reading a photo.
 * @property {() => Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>} storage
 * @property {() => boolean} online
 * @property {Pick<EventTarget, 'addEventListener' | 'removeEventListener'> | null} events
 */

/**
 * Where the cloud permission is kept. The `faro-` prefix puts it among what "Erase everything" erases.
 */
export const CONSENT_KEY = 'faro-keeper-nube';
const CONSENT_VALUE = 'allowed';
const CONNECTION_EVENTS = Object.freeze(['online', 'offline']);

/** The dependencies of the Keeper of a page. @returns {Dependencies} */
function pageDependencies() {
  return {
    firebase: createFirebase(),
    loadConfig: loadKeeperConfig,
    scrub: scrubForCloud,
    availability: deviceAvailability,
    photoAvailability,
    storage: () => globalThis.localStorage,
    online: () => globalThis.navigator?.onLine !== false,
    events: typeof globalThis.addEventListener === 'function' ? globalThis : null,
  };
}

/**
 * Who listens to the Keeper's changes. The connection events are followed only while someone listens.
 * @param {Dependencies['events']} events
 */
function createListeners(events) {
  /** @type {Set<() => void>} */
  const listeners = new Set();
  const notify = () => {
    for (const listener of listeners) {
      listener();
    }
  };
  /**
   * Calls `listener` whenever the state may have changed: the permission, the connection or the model download.
   * @param {() => void} listener @returns {() => void} stops listening
   */
  const onKeeperChange = (listener) => {
    if (!listeners.size) {
      for (const event of CONNECTION_EVENTS) {
        events?.addEventListener(event, notify);
      }
    }
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
      if (!listeners.size) {
        for (const event of CONNECTION_EVENTS) {
          events?.removeEventListener(event, notify);
        }
      }
    };
  };
  return { notify, onKeeperChange };
}

/**
 * The person's permission to use the cloud.
 * @param {Dependencies} dependencies @param {() => void} notify
 */
function createConsent({ storage, firebase }, notify) {
  /**
   * Whether the permission was given on this page and the browser's storage could not keep it (blocked, or full): it
   * then lasts for this page only. When the storage keeps it, what is stored is the permission.
   */
  let pageOnly = false;
  /** Cancels the cloud work in flight when the person withdraws the permission. */
  let cloudWork = new AbortController();
  return {
    /** @returns {boolean} */
    cloudAllowed() {
      try {
        return pageOnly || storage().getItem(CONSENT_KEY) === CONSENT_VALUE;
      } catch {
        return pageOnly;
      }
    },
    /** @returns {void} */
    allowCloud() {
      try {
        storage().setItem(CONSENT_KEY, CONSENT_VALUE);
        pageOnly = false;
      } catch {
        pageOnly = true;
      }
      notify();
    },
    /**
     * Withdraws the permission at once, stops any cloud task in flight and erases what the cloud SDK created.
     * @returns {Promise<void>} resolves when everything is erased
     */
    async forbidCloud() {
      pageOnly = false;
      try {
        storage().removeItem(CONSENT_KEY);
      } catch {
        // Nothing was stored.
      }
      cloudWork.abort();
      cloudWork = new AbortController();
      notify();
      await firebase.forgetCloud();
    },
    cloudSignal: () => cloudWork.signal,
  };
}

/**
 * Turns the person's story into the official Spanish vocabulary the engine reads. Only tasks the person's own words
 * support are kept.
 * @param {Context} context @param {string} text @param {{ uiLanguage: string, signal?: AbortSignal }} options
 * @returns {Promise<StoryResult | Off>}
 */
async function interpret(context, text, { uiLanguage, signal }) {
  const story = String(text ?? '').trim();
  if (!story) {
    return { off: 'failed' };
  }
  const languages = { inputs: ['en', uiLanguage], output: 'es' };
  const outcome = await runTask(context, { task: 'interpret', build: () => storyPrompt(story), languages }, { signal });
  if ('off' in outcome) {
    return outcome;
  }
  // The quotes are checked against the text the model actually read (scrubbed, if it could reach the cloud).
  const understood = readStory(outcome.text, outcome.sent, uiLanguage);
  return understood ? { source: outcome.source, reason: outcome.decision.reason, ...understood } : { off: 'failed' };
}

/**
 * Marks which official tasks the person mentioned. A proposal: the person confirms it.
 * @param {Context} context @param {readonly string[]} mentioned
 * @param {readonly { id: string, text: string }[]} official @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<MatchResult | Off>}
 */
async function match(context, mentioned, official, { signal } = {}) {
  if (!mentioned.length || !official.length) {
    return { off: 'failed' };
  }
  // The answer is a list of numbers, so no output language can force this task to the cloud.
  const build = () => matchPrompt(mentioned, official);
  const outcome = await runTask(context, { task: 'match', build, languages: GENERAL_LANGUAGES }, { signal });
  if ('off' in outcome) {
    return outcome;
  }
  const ids = readMatches(outcome.text, official);
  return ids ? { source: outcome.source, reason: outcome.decision.reason, ids } : { off: 'failed' };
}

/**
 * Says an engine question like a person, in the person's language. The engine's question and options do not change.
 * @param {Context} context @param {Asked} asked @param {ConversationOptions} options
 * @returns {Promise<PhrasedResult | Off>}
 */
async function phrase(context, asked, { uiLanguage, signal }) {
  if (!asked.question?.trim() || !asked.options?.length) {
    return { off: 'failed' };
  }
  // The story may be in the engine's Spanish (the English intake passes the official terms on).
  const languages = { inputs: ['en', 'es', uiLanguage], output: uiLanguage };
  /** @param {string} language */
  const build = (language) => phrasePrompt(asked, language);
  const outcome = await runTask(context, { task: 'phrase', build, languages }, { signal });
  if ('off' in outcome) {
    return outcome;
  }
  // Figures are checked against what the model actually read: scrubbed, if it could reach the cloud.
  const text = readPhrased(outcome.text, outcome.sent, mustName(asked.options));
  return text ? { source: outcome.source, reason: outcome.decision.reason, text } : { off: 'failed' };
}

/**
 * Maps the person's free answer to one option of the engine's question, and only to one of them.
 * @param {Context} context @param {string} answer @param {Asked} asked @param {ConversationOptions} options
 * @returns {Promise<ChoiceResult | Off>}
 */
async function read(context, answer, asked, { uiLanguage, signal }) {
  const said = String(answer ?? '').trim();
  if (!said || !asked.options?.length) {
    return { off: 'failed' };
  }
  // The answer is a number, so no output language can force this task to the cloud.
  const languages = { inputs: ['en', 'es', uiLanguage], output: 'en' };
  const outcome = await runTask(context, { task: 'read', build: () => readPrompt(asked, said), languages }, { signal });
  if ('off' in outcome) {
    return outcome;
  }
  const option = readChoice(outcome.text, asked.options);
  return option === undefined ? { off: 'failed' } : { source: outcome.source, reason: outcome.decision.reason, option };
}

/**
 * A report task: an answer in plain language that uses only the facts sheet, checked like every text the person
 * reads as it is (runner.js, runChecked).
 * @param {Context} context
 * @param {{ task: 'explain' | 'ask', facts: string, question?: string }} request
 * @param {ReportOptions} options
 * @returns {Promise<TextResult | Off>}
 */
async function aboutReport(context, { task, facts, question }, { uiLanguage, focus, previous, signal, onChunk }) {
  if (!facts?.trim() || question?.trim() === '') {
    return { off: 'failed' };
  }
  const languages = { inputs: ['en', 'es', uiLanguage], output: uiLanguage };
  /** @param {string} language */
  const build = (language) => reportPrompt(task, facts, { language, focus, question, previous });
  const outcome = await runTask(context, { task, build, languages }, { signal, onChunk }, runChecked);
  if ('off' in outcome) {
    return outcome;
  }
  // An answer in another language than the person's carries the reason `language-fallback`, which the interface
  // says beside the source.
  return { source: outcome.source, reason: outcome.decision.reason, text: outcome.text.trim() };
}

/**
 * Builds a Keeper.
 * @param {Partial<Dependencies>} [overrides]
 */
export function createKeeper(overrides = {}) {
  /** @type {Dependencies} */
  const dependencies = { ...pageDependencies(), ...overrides };
  const { firebase, availability } = dependencies;
  const { notify, onKeeperChange } = createListeners(dependencies.events);
  const consent = createConsent(dependencies, notify);
  /** @type {Context} */
  const context = { ...dependencies, cloudAllowed: consent.cloudAllowed, cloudSignal: consent.cloudSignal };
  return {
    /** @returns {Promise<KeeperState>} */
    async keeperState() {
      const [device, cloud] = await Promise.all([availability(GENERAL_LANGUAGES), cloudState(context)]);
      if (device === 'downloadable') {
        void firebase.preload();
      }
      return { device, cloud };
    },
    onKeeperChange,
    /**
     * Downloads Gemini Nano. Must be called from the person's gesture. Rejects if the download fails.
     * @param {(progress: number) => void} [onProgress] progress from 0 to 1
     * @returns {Promise<void>}
     */
    async downloadDeviceModel(onProgress) {
      const model = await firebase.deviceModel({ system: '', languages: GENERAL_LANGUAGES });
      const download = downloadThrough(model, onProgress);
      notify();
      await download.finally(notify);
    },
    allowCloud: consent.allowCloud,
    forbidCloud: consent.forbidCloud,
    cloudAllowed: consent.cloudAllowed,
    /** @param {string} text @param {{ uiLanguage: string, signal?: AbortSignal }} options */
    interpretStory: (text, options) => interpret(context, text, options),
    /**
     * @param {readonly string[]} mentioned @param {readonly { id: string, text: string }[]} official
     * @param {{ signal?: AbortSignal }} [options]
     */
    matchTasks: (mentioned, official, options) => match(context, mentioned, official, options),
    /** Says an engine question like a person. @param {Asked} asked @param {ConversationOptions} options */
    phraseQuestion: (asked, options) => phrase(context, asked, options),
    /** Maps a free answer to one option. @param {string} answer @param {Asked} asked @param {ConversationOptions} options */
    readAnswer: (answer, asked, options) => read(context, answer, asked, options),
    /** Turns what the person wants to learn into search parameters. @param {string} request @param {CourseOptions} options */
    searchCourses: (request, options) => search(context, request, options),
    /**
     * Chooses at most three of the courses found and says why each fits.
     * @param {string} request @param {CourseContext} found @param {CourseOptions} options
     */
    adviseCourses: (request, found, options) => advise(context, request, found, options),
    /** Explains the report. @param {string} facts @param {ReportOptions} options */
    explainReport: (facts, options) => aboutReport(context, { task: 'explain', facts }, options),
    /** Answers a question about the report. @param {string} question @param {string} facts @param {ReportOptions} options */
    askAboutReport: (question, facts, options) =>
      aboutReport(context, { task: 'ask', facts, question: String(question ?? '') }, options),
    /**
     * Writes the full summary of the report: in the cloud with permission and a connection, otherwise on the device,
     * one section at a time (briefing.js). @param {string} facts @param {BriefingOptions} options
     */
    briefReport: (facts, options) => writeBriefing(context, facts, options),
    /** Where the full summary would be written now. @param {string} uiLanguage */
    briefingRoute: (uiLanguage) => routeOfBriefing(context, uiLanguage),
    /** Where a photo would be read now: only ever on this device (photo.js). @param {string} uiLanguage */
    photoRoute: (uiLanguage) => routeOfPhoto(dependencies, uiLanguage),
    /**
     * Reads a photo of a CV or a job offer on this device, and scrubs what it read.
     * @param {Blob} photo @param {{ kind: PhotoKind, uiLanguage: string, signal?: AbortSignal }} options
     */
    readPhoto: (photo, options) => readPhotoWith(dependencies, photo, options),
  };
}

// The Keeper of this page. Creating it loads nothing and contacts no one.
export const {
  keeperState,
  onKeeperChange,
  downloadDeviceModel,
  allowCloud,
  forbidCloud,
  cloudAllowed,
  interpretStory,
  matchTasks,
  phraseQuestion,
  readAnswer,
  searchCourses,
  adviseCourses,
  explainReport,
  askAboutReport,
  briefReport,
  briefingRoute,
  photoRoute,
  readPhoto,
} = createKeeper();

// What the interface checks before it asks for a reading: the formats and the size it says to the person.
export { checkPhoto, MAX_PHOTO_MB, PHOTO_FORMATS } from './photo.js';
export { factsFromReport };
