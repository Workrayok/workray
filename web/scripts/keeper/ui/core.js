// The interface's only door to the Keeper core (../keeper.js). The core is loaded lazily and behind a guard: if it
// cannot be loaded, or the device has nothing to offer, every caller sees "off" and the journey runs as it does
// without the Keeper. The last known state is cached so the journey can ask synchronously whether the Keeper can
// work, without waiting on a model or on the network.

/**
 * Where a Keeper result was produced.
 * @typedef {'device' | 'cloud'} Source
 */
/**
 * Why the Keeper did not answer.
 * @typedef {'no-model' | 'needs-consent' | 'not-configured' | 'offline' | 'disabled' | 'too-long' | 'failed'} OffReason
 */
/**
 * The Keeper declined a task.
 * @typedef {{ off: OffReason }} Off
 */
/**
 * What the core reports about the on-device model and the cloud.
 * @typedef {Object} KeeperState
 * @property {'available' | 'downloadable' | 'downloading' | 'unavailable'} device
 * @property {'ready' | 'needs-consent' | 'not-configured' | 'offline' | 'disabled'} cloud
 */
/**
 * What the Keeper understood from the person's story.
 * @typedef {Object} Story
 * @property {Source} source
 * @property {string} [language]
 * @property {string} occupation
 * @property {string} workplace
 * @property {string[]} tasks
 * @property {string} engineText
 */
/**
 * The official tasks the person mentioned.
 * @typedef {{ source: Source, ids: string[] }} TaskMatch
 */
/**
 * An engine question as the conversation tasks receive it: its text and options as the person reads them, and the
 * story told so far.
 * @typedef {{ question: string, options: { id: string, text: string }[], story: string }} Asked
 */
/**
 * An engine question said like a person.
 * @typedef {{ source: Source, text: string }} Phrased
 */
/**
 * The option a free answer means, or null when the Keeper is not sure.
 * @typedef {{ source: Source, option: string | null }} Choice
 */
/**
 * What the person wants to learn, turned into the parameters of the training engine's search.
 * @typedef {{ source: Source, words: string[], mode: string, pace: string }} CourseSearch
 */
/**
 * The courses the engine found, as the advice task reads them: identifier and official sheet; with the person's
 * occupation and tasks.
 * @typedef {{ occupation: string, tasks: string[], courses: { id: string, sheet: string }[] }} CourseContext
 */
/**
 * At most three of those courses, each with why it fits (null when the sentence did not pass the checks), and a
 * first sentence with the conclusion (null likewise).
 * @typedef {{ source: Source, lead: string | null, picks: { id: string, why: string | null }[] }} CourseAdvice
 */
/**
 * A written answer, with an optional note about how it was produced.
 * @typedef {{ source: Source, text: string, note?: string }} Answer
 */
/**
 * Options of the report tasks.
 * @typedef {Object} ReportOptions
 * @property {string} uiLanguage
 * @property {AbortSignal} [signal]
 * @property {(chunk: string) => void} [onChunk]
 * @property {string} [focus]
 * @property {{ question: string, answer: string }[]} [previous]
 */
/**
 * The public contract of the Keeper core.
 * @typedef {Object} KeeperApi
 * @property {() => Promise<KeeperState>} keeperState
 * @property {(listener: () => void) => (() => void)} onKeeperChange
 * @property {(onProgress: (progress: number) => void) => Promise<unknown>} downloadDeviceModel
 * @property {() => unknown} allowCloud
 * @property {() => unknown} forbidCloud
 * @property {() => boolean | Promise<boolean>} cloudAllowed
 * @property {(text: string, options: { uiLanguage: string, signal?: AbortSignal }) => Promise<Story | Off>} interpretStory
 * @property {(mentioned: string[], official: { id: string, text: string }[], options: { signal?: AbortSignal })
 *   => Promise<TaskMatch | Off>} matchTasks
 * @property {(asked: Asked, options: { uiLanguage: string, signal?: AbortSignal }) => Promise<Phrased | Off>} phraseQuestion
 * @property {(answer: string, asked: Asked, options: { uiLanguage: string, signal?: AbortSignal })
 *   => Promise<Choice | Off>} readAnswer
 * @property {(request: string, options: { uiLanguage: string, signal?: AbortSignal }) => Promise<CourseSearch | Off>}
 *   searchCourses
 * @property {(request: string, found: CourseContext, options: { uiLanguage: string, signal?: AbortSignal })
 *   => Promise<CourseAdvice | Off>} adviseCourses
 * @property {(facts: string, options: ReportOptions) => Promise<Answer | Off>} explainReport
 * @property {(question: string, facts: string, options: ReportOptions) => Promise<Answer | Off>} askAboutReport
 * @property {(facts: string, options: ReportOptions) => Promise<Answer | Off>} briefReport
 * @property {(brief: unknown, uiLanguage: string) => string} factsFromReport
 */
/**
 * What the interface knows right now: the core's state, whether the cloud is allowed, and the model download.
 * @typedef {KeeperState & { allowed: boolean, progress: number | null, failed: boolean }} Snapshot
 */

/** The core, once requested: null when it could not be loaded. @type {Promise<KeeperApi | null> | null} */
let loading = null;
/** The last known snapshot; null until the core has answered, and whenever it cannot. @type {Snapshot | null} */
let snapshot = null;
/** Stops listening to the core's changes. @type {(() => void) | null} */
let unsubscribe = null;
/** Whoever paints something that depends on the snapshot. @type {Set<(snapshot: Snapshot | null) => void>} */
const watchers = new Set();

/**
 * The Keeper core, loaded on first use. A failure is remembered as null: the Keeper is then off for this page.
 * @returns {Promise<KeeperApi | null>}
 */
export function loadKeeper() {
  loading ??= import('../keeper.js').then(
    (module) => /** @type {KeeperApi} */ (/** @type {unknown} */ (module)),
    (error) => {
      console.warn('The Keeper could not be loaded; the journey continues without it.', error);
      return null;
    },
  );
  return loading;
}

/**
 * Replaces the core (tests) or forgets it (null), together with everything cached from it.
 * @param {KeeperApi | null} keeper @returns {void}
 */
export function useKeeper(keeper) {
  unsubscribe?.();
  unsubscribe = null;
  loading = keeper ? Promise.resolve(keeper) : null;
  publish(null);
}

/** @param {Snapshot | null} next */
function publish(next) {
  snapshot = next;
  for (const watcher of watchers) {
    watcher(snapshot);
  }
}

/**
 * Asks the core for its state and publishes it. Any failure leaves the Keeper off.
 * @returns {Promise<Snapshot | null>}
 */
export async function refreshKeeper() {
  const keeper = await loadKeeper();
  if (!keeper) {
    publish(null);
    return null;
  }
  try {
    const [state, allowed] = await Promise.all([keeper.keeperState(), keeper.cloudAllowed()]);
    publish({ ...state, allowed: Boolean(allowed), progress: snapshot?.progress ?? null, failed: false });
  } catch (error) {
    console.warn('The Keeper could not report its state.', error);
    publish(null);
  }
  return snapshot;
}

/**
 * Starts following the core: its first state and every later change. Safe to call more than once.
 * @returns {Promise<void>}
 */
export async function startKeeper() {
  const keeper = await loadKeeper();
  if (keeper && !unsubscribe) {
    unsubscribe = keeper.onKeeperChange(() => void refreshKeeper());
  }
  await refreshKeeper();
}

/**
 * The last known snapshot, without waiting.
 * @returns {Snapshot | null}
 */
export function keeperNow() {
  return snapshot;
}

/**
 * Calls `watcher` with every new snapshot. Returns the function that stops it.
 * @param {(snapshot: Snapshot | null) => void} watcher @returns {() => void}
 */
export function watchKeeper(watcher) {
  watchers.add(watcher);
  return () => {
    watchers.delete(watcher);
  };
}

/**
 * Whether the Keeper can take a task now: the model is on this device, or the cloud is ready and allowed.
 * @param {Snapshot | null} [state] @returns {boolean}
 */
export function keeperCanWork(state = snapshot) {
  return state !== null && (state.device === 'available' || state.cloud === 'ready');
}

/**
 * Whether a result of the core is a refusal.
 * @param {unknown} result @returns {result is Off}
 */
export function isOff(result) {
  return typeof result === 'object' && result !== null && 'off' in result;
}

/**
 * Downloads the on-device model. It must be called from the person's gesture. Progress and failure are published in
 * the snapshot, so every indicator on the page shows the same thing.
 * @returns {Promise<void>}
 */
export async function downloadModel() {
  const keeper = await loadKeeper();
  if (!keeper || !snapshot || snapshot.progress !== null) {
    return;
  }
  publish({ ...snapshot, progress: 0, failed: false });
  let failed = false;
  try {
    await keeper.downloadDeviceModel((progress) => {
      if (snapshot) {
        publish({ ...snapshot, progress });
      }
    });
  } catch (error) {
    console.warn('The on-device model could not be downloaded.', error);
    failed = true;
  }
  await refreshKeeper();
  if (snapshot) {
    publish({ ...snapshot, progress: null, failed });
  }
}

/**
 * Records the person's decision about the cloud and publishes the new state.
 * @param {boolean} allowed @returns {Promise<void>}
 */
export async function setCloudAllowed(allowed) {
  const keeper = await loadKeeper();
  if (!keeper) {
    return;
  }
  await (allowed ? keeper.allowCloud() : keeper.forbidCloud());
  await refreshKeeper();
}
