// The interface's only door to the Keeper core (../keeper.js). The core is loaded lazily and behind a guard: if it
// cannot be loaded, or the device has nothing to offer, every caller sees "off" and the journey runs as it does
// without the Keeper. The last known state is cached so the journey can ask synchronously whether the Keeper can
// work, without waiting on a model or on the network.

/**
 * Where a Keeper result was produced.
 * @typedef {'device' | 'cloud'} Source
 */
// Why a result was produced where it was: the router's own reason, said beside its source (badge.js).
/** @typedef {import('../routing.js').RunReason} Reason */
/**
 * Why the Keeper did not answer. `language`: the on-device model does not write the page's language and the cloud
 * cannot be used.
 * @typedef {'no-model' | 'needs-consent' | 'not-configured' | 'offline' | 'disabled' | 'too-long' | 'language'
 *   | 'failed'} OffReason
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
 * @property {Reason} [reason]
 * @property {string} [language]
 * @property {string} occupation
 * @property {string} workplace
 * @property {string[]} tasks
 * @property {string} engineText
 */
/**
 * The official tasks the person mentioned.
 * @typedef {{ source: Source, reason?: Reason, ids: string[] }} TaskMatch
 */
/**
 * An engine question as the conversation tasks receive it: its text and options as the person reads them, and the
 * story told so far.
 * @typedef {{ question: string, options: { id: string, text: string, named?: boolean }[], story: string }} Asked
 */
/**
 * An engine question said like a person.
 * @typedef {{ source: Source, reason?: Reason, text: string }} Phrased
 */
/**
 * The option a free answer means, or null when the Keeper is not sure.
 * @typedef {{ source: Source, reason?: Reason, option: string | null }} AnswerChoice
 */
/**
 * What the person wants to learn, turned into the parameters of the training engine's search.
 * @typedef {{ source: Source, reason?: Reason, words: string[], mode: string, pace: string }} CourseSearch
 */
/**
 * The courses the engine found, as the advice task reads them: identifier and official sheet; with the person's
 * occupation and tasks.
 * @typedef {{ occupation: string, tasks: string[], courses: { id: string, sheet: string }[] }} CourseContext
 */
/**
 * At most three of those courses, each with why it fits (null when the sentence did not pass the checks), and a
 * first sentence with the conclusion (null likewise).
 * @typedef {{ source: Source, reason?: Reason, lead: string | null, picks: { id: string, why: string | null }[] }}
 *   CourseAdvice
 */
/**
 * A written answer, with an optional note about how it was produced.
 * @typedef {{ source: Source, reason?: Reason, text: string, note?: string }} Answer
 */
/**
 * Options of the report tasks.
 * @typedef {Object} ReportOptions
 * @property {string} uiLanguage
 * @property {AbortSignal} [signal]
 * @property {(chunk: string) => void} [onChunk]
 * @property {string} [focus]
 * @property {{ question: string, answer: string }[]} [previous]
 * @property {unknown} [report] The brief: the engine's report, which the briefing written on the device splits by sections.
 * @property {(part: number, parts: number) => void} [onPart] The briefing written on the device: a part starts.
 * @property {(section: string) => string} [fixedPart] The briefing: the text, without AI, of a part not written.
 */
/**
 * The full briefing. `fixed` lists the parts written with their fixed text, without AI.
 * @typedef {Answer & { fixed?: string[] }} Briefing
 */
/**
 * Where the full briefing would be written now, or why it cannot be.
 * @typedef {{ route: 'cloud' | 'device' } | Off} BriefingRoute
 */
/**
 * What a photo shows: the person's CV or a job offer. @typedef {'cv' | 'offer'} PhotoKind
 */
/**
 * What the Keeper read in a photo, on this device, in `language` (Spanish for a Catalan page).
 * @typedef {{ source: 'device', reason?: Reason, text: string, language: string }} PhotoReading
 */
/**
 * Where a photo would be read now: only ever on this device.
 * @typedef {{ route: 'device', language: string } | Off} PhotoRoute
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
 *   => Promise<AnswerChoice | Off>} readAnswer
 * @property {(request: string, options: { uiLanguage: string, signal?: AbortSignal }) => Promise<CourseSearch | Off>}
 *   searchCourses
 * @property {(request: string, found: CourseContext, options: { uiLanguage: string, signal?: AbortSignal })
 *   => Promise<CourseAdvice | Off>} adviseCourses
 * @property {(facts: string, options: ReportOptions) => Promise<Answer | Off>} explainReport
 * @property {(question: string, facts: string, options: ReportOptions) => Promise<Answer | Off>} askAboutReport
 * @property {(facts: string, options: ReportOptions) => Promise<Briefing | Off>} briefReport
 * @property {(uiLanguage: string) => Promise<BriefingRoute>} briefingRoute
 * @property {(uiLanguage: string) => Promise<PhotoRoute>} photoRoute
 * @property {(photo: Blob, options: { kind: PhotoKind, uiLanguage: string, signal?: AbortSignal })
 *   => Promise<PhotoReading | (Off & { aborted?: true })>} readPhoto
 * @property {(photo: Blob) => Promise<{ format: string } | { problem: 'format' | 'size' }>} checkPhoto
 * @property {number} MAX_PHOTO_MB The largest photo read, in MB, as the person is told.
 * @property {readonly string[]} PHOTO_FORMATS
 * @property {(brief: unknown, uiLanguage: string) => string} factsFromReport
 */
/**
 * What the interface knows right now: the core's state, whether the cloud is allowed, and the model download.
 * @typedef {KeeperState & { allowed: boolean, progress: number | null, failed: boolean }} Snapshot
 */
/**
 * Where the person chose to let the AI work: on this device, in the cloud, or nowhere (the journey by hand).
 * @typedef {'device' | 'cloud' | 'none'} Choice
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
 * Where the choice of "device" or "none" is kept, beside the cloud permission (keeper.js, CONSENT_KEY) and in the
 * same way. The `faro-` prefix puts it among what "Erase everything" erases. The cloud choice is not stored here:
 * it is the cloud permission itself, so there is only one truth about the cloud.
 */
export const CHOICE_KEY = 'faro-keeper-eleccion';
/** The choices stored under CHOICE_KEY. */
const STORED_CHOICES = Object.freeze(['device', 'none']);
/** The choice when the browser's storage cannot be used: it then lasts for this page only. @type {Choice | null} */
let rememberedChoice = null;
/** Whether the person asked, from the status, to choose again: the choice is offered even though one was made. */
let choosingAgain = false;
/** The cloud states in which the person can choose the cloud: it waits for their permission, or already has it. */
const CLOUD_OFFERED = new Set(['needs-consent', 'ready']);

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
  choosingAgain = false;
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
 * Whether the Keeper can take a task now: the person did not choose to continue without AI, and the model is on
 * this device or the cloud is ready and allowed.
 * @param {Snapshot | null} [state] @returns {boolean}
 */
export function keeperCanWork(state = snapshot) {
  const usable = state !== null && (state.device === 'available' || state.cloud === 'ready');
  return usable && keeperChoice(state) !== 'none';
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
 * Keeps the person's choice: "device" and "none" under CHOICE_KEY; "cloud" by clearing it, because the cloud choice
 * is the permission itself.
 * @param {Choice} choice @returns {void}
 */
function storeChoice(choice) {
  rememberedChoice = choice === 'cloud' ? null : choice;
  try {
    if (choice === 'cloud') {
      globalThis.localStorage.removeItem(CHOICE_KEY);
    } else {
      globalThis.localStorage.setItem(CHOICE_KEY, choice);
    }
  } catch {
    // Storage is blocked: the choice is remembered for this page.
  }
}

/**
 * Records the person's decision about the cloud and publishes the new state. The permission is the cloud choice,
 * wherever it is given (the full briefing asks for it too): allowing the cloud makes "cloud" the choice, so the
 * choice and the status never say that nothing leaves this device while the cloud is open.
 * @param {boolean} allowed @returns {Promise<void>}
 */
export async function setCloudAllowed(allowed) {
  const keeper = await loadKeeper();
  if (!keeper) {
    return;
  }
  if (allowed) {
    storeChoice('cloud');
  }
  await (allowed ? keeper.allowCloud() : keeper.forbidCloud());
  await refreshKeeper();
}

/**
 * The person's choice, or null while they have not made one. The cloud permission is the cloud choice, also when
 * it was given before the choice existed: with it, the core may use the cloud, so nothing else can be said. Without
 * it, "device" and "none" are read from CHOICE_KEY; with "device", the core has no permission and runs every task
 * ONLY_ON_DEVICE.
 * @param {Snapshot | null} [state] @returns {Choice | null}
 */
export function keeperChoice(state = snapshot) {
  if (state?.allowed) {
    return 'cloud';
  }
  /** @type {string | null} */
  let stored;
  try {
    stored = globalThis.localStorage.getItem(CHOICE_KEY);
  } catch {
    stored = rememberedChoice;
  }
  return stored !== null && STORED_CHOICES.includes(stored) ? /** @type {Choice} */ (stored) : null;
}

/**
 * Records the person's choice and publishes it. Choosing the device or the journey by hand withdraws a cloud
 * permission given before: both promise that nothing leaves this device. The cloud choice is the permission itself,
 * so the caller asks for it first (consent.js) and here only the stored choice is cleared.
 * @param {Choice} choice @returns {Promise<void>}
 */
export async function chooseKeeper(choice) {
  storeChoice(choice);
  choosingAgain = false;
  if (choice !== 'cloud' && snapshot?.allowed) {
    await setCloudAllowed(false);
  } else {
    publish(snapshot);
  }
}

/**
 * Offers the choice again, as the person asked from the status; the current choice stays until they make another.
 * @returns {void}
 */
export function reopenKeeperChoice() {
  choosingAgain = true;
  publish(snapshot);
}

/**
 * Whether there is anything to choose now: the model is on this device or can come to it, or the cloud can be used.
 * Without either, the AI cannot work here and offering a choice would only offer the journey by hand.
 * @param {Snapshot | null} state @returns {boolean}
 */
export function keeperHasOptions(state) {
  return state !== null && (state.device !== 'unavailable' || CLOUD_OFFERED.has(state.cloud));
}

/**
 * Whether the choice is waiting for the person: none was made yet, or they asked to choose again.
 * @returns {boolean}
 */
export function keeperChoicePending() {
  return choosingAgain || keeperChoice() === null;
}
