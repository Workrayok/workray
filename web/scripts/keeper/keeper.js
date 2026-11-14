// The Keeper: Lightkeeper's hybrid generative-AI layer, built on Firebase AI Logic. This is the facade the interface
// uses (web/scripts/keeper/ui/). Every task follows the same five steps:
//
//   1. Ask the browser whether Gemini Nano is on this device, for the languages of the task (device.js).
//   2. Decide where the task runs: the device first, the cloud only with the person's permission (routing.js).
//   3. If the text could reach the cloud, remove the personal data Lightkeeper recognizes (privacy.js). If that
//      cannot be done, nothing is sent.
//   4. Build a Firebase AI Logic model in the inference mode the route calls for, and generate (firebase.js).
//   5. Report where the answer was produced, as the SDK states it (`inferenceSource`), and check the answer against
//      what the person wrote or what the report says (prompts.js).
//
// No function here throws: a task that cannot run resolves to `{ off: reason }`, and the journey continues by hand.

import { loadKeeperConfig } from './config.js';
import { deviceAvailability, downloadDeviceModel as downloadThrough, GENERAL_LANGUAGES } from './device.js';
import { factsFromReport } from './facts.js';
import { createFirebase, DEFAULT_SETTINGS } from './firebase.js';
import { scrubForCloud } from './privacy.js';
import { languageNote, matchPrompt, readMatches, readStory, reportPrompt, storyPrompt } from './prompts.js';
import { cloudBlocker, decideRoute } from './routing.js';

/** @import { KeeperConfig } from './config.js' */
/** @import { TaskLanguages } from './device.js' */
/** @import { Firebase, Settings } from './firebase.js' */
/** @import { Prompt, Turn } from './prompts.js' */
/** @import { CloudConditions, DeviceState, RunDecision, Task } from './routing.js' */

/** Where an answer was produced. @typedef {'device' | 'cloud'} Source */
/**
 * A task that did not run or did not finish. `aborted` marks a task cancelled through its signal.
 * @typedef {{ off: 'no-model' | 'needs-consent' | 'not-configured' | 'offline' | 'disabled' | 'too-long' | 'failed',
 *   aborted?: true }} Off
 */
/**
 * @typedef {{ device: DeviceState, cloud: 'ready' | 'needs-consent' | 'not-configured' | 'offline' | 'disabled' }} KeeperState
 */
/**
 * @typedef {{ source: Source, language: string, occupation: string, workplace: string, tasks: string[],
 *   engineText: string }} StoryResult
 */
/** @typedef {{ source: Source, ids: string[] }} MatchResult */
/** @typedef {{ source: Source, text: string, note?: string }} TextResult */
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

/**
 * Builds a Keeper.
 * @param {Partial<Dependencies>} [overrides]
 */
export function createKeeper(overrides = {}) {
  /** @type {Dependencies} */
  const { firebase, loadConfig, scrub, availability, storage, online, events } = {
    firebase: createFirebase(),
    loadConfig: loadKeeperConfig,
    scrub: scrubForCloud,
    availability: deviceAvailability,
    storage: () => globalThis.localStorage,
    online: () => globalThis.navigator?.onLine !== false,
    events: typeof globalThis.addEventListener === 'function' ? globalThis : null,
    ...overrides,
  };
  /** @type {Set<() => void>} */
  const listeners = new Set();
  /** The permission when the browser's storage cannot be used: it then lasts for this page only. */
  let rememberedConsent = false;
  /** Cancels the cloud work in flight when the person withdraws the permission. */
  let cloudWork = new AbortController();

  function notify() {
    for (const listener of listeners) {
      listener();
    }
  }

  /** @returns {boolean} */
  function cloudAllowed() {
    try {
      return storage().getItem(CONSENT_KEY) === CONSENT_VALUE;
    } catch {
      return rememberedConsent;
    }
  }

  /** @returns {void} */
  function allowCloud() {
    rememberedConsent = true;
    try {
      storage().setItem(CONSENT_KEY, CONSENT_VALUE);
    } catch {
      // Storage is blocked: the permission is remembered for this page.
    }
    notify();
  }

  /**
   * Withdraws the permission at once, stops any cloud task in flight and erases what the cloud SDK created.
   * @returns {Promise<void>} resolves when everything is erased
   */
  async function forbidCloud() {
    rememberedConsent = false;
    try {
      storage().removeItem(CONSENT_KEY);
    } catch {
      // Nothing was stored.
    }
    cloudWork.abort();
    cloudWork = new AbortController();
    notify();
    await firebase.forgetCloud();
  }

  /**
   * The state of the cloud. Remote Config is consulted only when the cloud is configured, allowed and reachable:
   * before the person's permission nothing here contacts Google, and the in-code defaults apply.
   * @returns {Promise<{ config: KeeperConfig | null, settings: Settings, cloud: CloudConditions }>}
   */
  async function conditions() {
    const config = await loadConfig();
    const allowed = cloudAllowed();
    const connected = online();
    const settings = config && allowed && connected ? await firebase.remoteSettings(config) : DEFAULT_SETTINGS;
    return {
      config,
      settings,
      cloud: { configured: config !== null, allowed, online: connected, enabled: settings.cloudEnabled },
    };
  }

  /** @returns {Promise<KeeperState>} */
  async function keeperState() {
    const [device, { cloud }] = await Promise.all([availability(GENERAL_LANGUAGES), conditions()]);
    if (device === 'downloadable') {
      void firebase.preload();
    }
    return { device, cloud: cloudBlocker(cloud) ?? 'ready' };
  }

  /**
   * Calls `listener` whenever the state may have changed: the permission, the connection or the model download.
   * @param {() => void} listener @returns {() => void} stops listening
   */
  function onKeeperChange(listener) {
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
  }

  /**
   * Downloads Gemini Nano. Must be called from the person's gesture. Rejects if the download fails.
   * @param {(progress: number) => void} [onProgress] progress from 0 to 1
   * @returns {Promise<void>}
   */
  async function downloadDeviceModel(onProgress) {
    const model = await firebase.deviceModel({ system: '', languages: GENERAL_LANGUAGES });
    const download = downloadThrough(model, onProgress);
    notify();
    try {
      await download;
    } finally {
      notify();
    }
  }

  /**
   * Builds the model for a decision and generates. Text that may reach the cloud is scrubbed first; if it cannot
   * be scrubbed, a task that was going to run on the device stays strictly on the device, and a cloud task stops.
   * @param {RunDecision} decision @param {Prompt} prompt @param {readonly string[]} inputs
   * @param {KeeperConfig | null} config @param {Settings} settings
   * @param {{ signal?: AbortSignal | undefined, onChunk?: ((chunk: string) => void) | undefined }} options
   * @returns {Promise<{ text: string, source: Source, sent: string } | null>} null if nothing could be sent
   */
  async function generate(decision, prompt, inputs, config, settings, { signal, onChunk }) {
    const languages = { inputs, output: decision.outputLanguage };
    let { mode } = decision;
    let sent = prompt.user;
    if (mode !== 'ONLY_ON_DEVICE') {
      try {
        sent = (await scrub(prompt.user)).text;
      } catch {
        if (decision.route !== 'device') {
          return null;
        }
        mode = 'ONLY_ON_DEVICE';
      }
    }
    const spec = { system: prompt.system, languages, ...(prompt.schema ? { schema: prompt.schema } : {}) };
    /** @type {Awaited<ReturnType<Firebase['deviceModel']>>} */
    let model;
    if (mode === 'ONLY_ON_DEVICE') {
      model = await firebase.deviceModel({ ...spec, ...(signal ? { signal } : {}) });
    } else if (!config) {
      return null;
    } else {
      const both = AbortSignal.any([cloudWork.signal, ...(signal ? [signal] : [])]);
      model = await firebase.hybridModel({ ...spec, signal: both }, mode, config, settings.cloudModel);
    }
    if (mode !== 'ONLY_IN_CLOUD') {
      // Required by the SDK before any on-device call. The model is already downloaded here, so nothing is fetched.
      await model.initializeDeviceModel();
    }
    return { ...(await model.generate(sent, onChunk)), sent };
  }

  /**
   * Runs a task end to end. `build` writes the prompt for the language the model will answer in, which the route
   * decides (the on-device model does not write every language).
   * @param {Task} task @param {(outputLanguage: string) => Prompt} build @param {TaskLanguages} languages
   * @param {{ signal?: AbortSignal | undefined, onChunk?: ((chunk: string) => void) | undefined }} [options]
   * @returns {Promise<{ text: string, source: Source, sent: string, decision: RunDecision } | Off>}
   */
  async function run(task, build, languages, options = {}) {
    try {
      const asked = build(languages.output);
      const [device, { config, settings, cloud }] = await Promise.all([availability(languages), conditions()]);
      const decision = decideRoute({
        task,
        outputLanguage: languages.output,
        chars: asked.system.length + asked.user.length,
        device,
        cloud,
        limits: { deviceMaxChars: settings.deviceMaxChars },
      });
      if (decision.mode === null) {
        return { off: decision.reason };
      }
      const prompt = decision.outputLanguage === languages.output ? asked : build(decision.outputLanguage);
      const answer = await generate(decision, prompt, languages.inputs, config, settings, options);
      return answer?.text.trim() ? { ...answer, decision } : { off: 'failed' };
    } catch (error) {
      if (options.signal?.aborted) {
        return { off: 'failed', aborted: true };
      }
      console.warn('The Keeper could not complete a task.', error);
      return { off: 'failed' };
    }
  }

  /**
   * Turns the person's story into the official Spanish vocabulary the engine reads. Only tasks the person's own
   * words support are kept.
   * @param {string} text @param {{ uiLanguage: string, signal?: AbortSignal }} options
   * @returns {Promise<StoryResult | Off>}
   */
  async function interpretStory(text, { uiLanguage, signal }) {
    const story = String(text ?? '').trim();
    if (!story) {
      return { off: 'failed' };
    }
    const languages = { inputs: ['en', uiLanguage], output: 'es' };
    const outcome = await run('interpret', () => storyPrompt(story), languages, { signal });
    if ('off' in outcome) {
      return outcome;
    }
    // The quotes are checked against the text the model actually read (scrubbed, if it could reach the cloud).
    const understood = readStory(outcome.text, outcome.sent, uiLanguage);
    return understood ? { source: outcome.source, ...understood } : { off: 'failed' };
  }

  /**
   * Marks which official tasks the person mentioned. A proposal: the person confirms it.
   * @param {readonly string[]} mentioned @param {readonly { id: string, text: string }[]} official
   * @param {{ signal?: AbortSignal }} [options]
   * @returns {Promise<MatchResult | Off>}
   */
  async function matchTasks(mentioned, official, { signal } = {}) {
    if (!mentioned.length || !official.length) {
      return { off: 'failed' };
    }
    // The answer is a list of numbers, so no output language can force this task to the cloud.
    const outcome = await run('match', () => matchPrompt(mentioned, official), GENERAL_LANGUAGES, { signal });
    if ('off' in outcome) {
      return outcome;
    }
    const ids = readMatches(outcome.text, official);
    return ids ? { source: outcome.source, ids } : { off: 'failed' };
  }

  /**
   * A report task: an answer in plain language that uses only the facts sheet.
   * @param {'explain' | 'ask' | 'brief'} task @param {string} facts @param {ReportOptions} options
   * @param {string} [question]
   * @returns {Promise<TextResult | Off>}
   */
  async function aboutReport(task, facts, { uiLanguage, focus, previous, signal, onChunk }, question) {
    if (!facts?.trim() || question?.trim() === '') {
      return { off: 'failed' };
    }
    const languages = { inputs: ['en', 'es', uiLanguage], output: uiLanguage };
    const outcome = await run(
      task,
      (language) => reportPrompt(task, facts, { language, focus, question, previous }),
      languages,
      { signal, onChunk },
    );
    if ('off' in outcome) {
      return outcome;
    }
    const { source, text, decision } = outcome;
    const fellBack = decision.reason === 'language-fallback';
    return { source, text: text.trim(), ...(fellBack ? { note: languageNote(uiLanguage) } : {}) };
  }

  return {
    keeperState,
    onKeeperChange,
    downloadDeviceModel,
    allowCloud,
    forbidCloud,
    cloudAllowed,
    interpretStory,
    matchTasks,
    /** Explains the report. @param {string} facts @param {ReportOptions} options */
    explainReport: (facts, options) => aboutReport('explain', facts, options),
    /** Answers a question about the report. @param {string} question @param {string} facts @param {ReportOptions} options */
    askAboutReport: (question, facts, options) => aboutReport('ask', facts, options, String(question ?? '')),
    /** Writes the full summary of the report: a long document, done in the cloud. @param {string} facts @param {ReportOptions} options */
    briefReport: (facts, options) => aboutReport('brief', facts, options),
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
  explainReport,
  askAboutReport,
  briefReport,
} = createKeeper();

export { factsFromReport };
