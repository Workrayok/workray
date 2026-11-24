// How one Keeper task runs, from the route to the answer. The facade (keeper.js) calls `runTask` for every task:
//
//   1. Ask the browser whether Gemini Nano is on this device, for the languages of the task (device.js), and read
//      the state of the cloud. Remote Config is consulted only by a task, and only with the person's permission.
//   2. Decide where the task runs (routing.js). A task that cannot run resolves to `{ off: reason }`.
//   3. If the text could reach the cloud, remove the personal data Workray recognizes (privacy.js). If that
//      cannot be done, a task meant for the device stays strictly on the device, and a cloud task sends nothing.
//   4. Build a Firebase AI Logic model in the inference mode the route calls for, and generate (firebase.js).
//
// The permission is read when the task starts and again just before the cloud model is built and before it
// generates: a withdrawal at any moment, even while the text is being scrubbed, keeps the task on the device or
// sends nothing, and the signal taken at the start cancels a cloud request already sent.
//
// Nothing here throws: any failure resolves to `{ off: 'failed' }`.

import { figureGate, onlyKnownFigures } from './prompts.js';
import { cloudBlocker, decideRoute } from './routing.js';
import { DEFAULT_SETTINGS } from './settings.js';

/** @import { KeeperConfig } from './config.js' */
/** @import { TaskLanguages } from './device.js' */
/** @import { Firebase, KeeperModel } from './firebase.js' */
/** @import { Prompt } from './prompts.js' */
/** @import { CloudBlocker, CloudConditions, DeviceState, ModeName, OffReason, RunDecision, Task } from './routing.js' */
/** @import { Settings } from './settings.js' */

/** Where an answer was produced. @typedef {'device' | 'cloud'} Source */
/**
 * A task that did not run or did not finish. `aborted` marks a task cancelled through its signal.
 * @typedef {{ off: OffReason | 'failed', aborted?: true }} Off
 */
/**
 * What a task is made of, and what the facade's dependencies give it.
 * @typedef {Object} Context
 * @property {Firebase} firebase
 * @property {() => Promise<KeeperConfig | null>} loadConfig
 * @property {(text: string) => Promise<{ text: string }>} scrub
 * @property {(languages: TaskLanguages) => Promise<DeviceState>} availability
 * @property {() => boolean} online
 * @property {() => boolean} cloudAllowed
 * @property {() => AbortSignal} cloudSignal Aborted when the person withdraws the cloud permission.
 */
/**
 * One task: what it is, how its prompt is written for the language the model will answer in, and its languages.
 * @typedef {Object} TaskRequest
 * @property {Task} task
 * @property {(outputLanguage: string) => Prompt} build
 * @property {TaskLanguages} languages
 */
/** @typedef {{ signal?: AbortSignal | undefined, onChunk?: ((chunk: string) => void) | undefined }} RunOptions */
/** @typedef {{ text: string, source: Source, sent: string, decision: RunDecision }} Outcome */
/**
 * A task whose route is decided: the decision, the prompt written for the language it decided, the cloud's settings,
 * so that further requests of the same task (the sections of a briefing) follow the same route, and the cloud signal
 * of the moment it was decided, which a later withdrawal of the permission aborts.
 * @typedef {{ decision: RunDecision, prompt: Prompt, config: KeeperConfig | null, settings: Settings,
 *   cloudSignal: AbortSignal }} Routed
 */
/**
 * What one generation needs once the route is decided.
 * @typedef {Object} Generation
 * @property {RunDecision} decision
 * @property {Prompt} prompt
 * @property {readonly string[]} inputs The languages the model reads.
 * @property {KeeperConfig | null} config
 * @property {Settings} settings
 * @property {AbortSignal} cloudSignal
 */

/**
 * The state of the cloud for a task. Remote Config is consulted only when the cloud is configured, allowed and
 * reachable: before the person's permission nothing here contacts Google, and the in-code defaults apply.
 * @param {Context} context
 * @returns {Promise<{ config: KeeperConfig | null, settings: Settings, cloud: CloudConditions }>}
 */
export async function conditions(context) {
  const config = await context.loadConfig();
  const allowed = context.cloudAllowed();
  const connected = context.online();
  const settings = config && allowed && connected ? await context.firebase.remoteSettings(config) : DEFAULT_SETTINGS;
  return withSettings(config, settings, { allowed, connected });
}

/**
 * The conditions of the cloud with some settings.
 * @param {KeeperConfig | null} config @param {Settings} settings @param {{ allowed: boolean, connected: boolean }} state
 * @returns {{ config: KeeperConfig | null, settings: Settings, cloud: CloudConditions }}
 */
function withSettings(config, settings, { allowed, connected }) {
  return {
    config,
    settings,
    cloud: { configured: config !== null, allowed, online: connected, enabled: settings.cloudEnabled },
  };
}

/**
 * The state of the cloud as the interface reads it. Reading it creates nothing: it uses the settings a cloud task
 * has already fetched, or the in-code defaults until the first one (firebase.js, knownSettings).
 * @param {Context} context
 * @returns {Promise<'ready' | CloudBlocker>}
 */
export async function cloudState(context) {
  const config = await context.loadConfig();
  const state = { allowed: context.cloudAllowed(), connected: context.online() };
  const { cloud } = withSettings(config, await context.firebase.knownSettings(), state);
  return cloudBlocker(cloud) ?? 'ready';
}

/**
 * Whether the cloud may still be used by a task: the permission holds now and was not withdrawn since the task
 * started (its signal is then aborted, even if the permission was given again meanwhile).
 * @param {Context} context @param {AbortSignal} cloudSignal @returns {boolean}
 */
function cloudStillAllowed(context, cloudSignal) {
  return !cloudSignal.aborted && context.cloudAllowed();
}

/**
 * The text that is sent and the mode that sends it. Text that may reach the cloud is scrubbed first. If it cannot be
 * scrubbed, a task the route keeps on the device runs strictly on the device (ONLY_ON_DEVICE cannot reach the
 * network), and a cloud task is not sent at all (null).
 * @param {Context['scrub']} scrub @param {RunDecision} decision @param {string} user
 * @returns {Promise<{ mode: ModeName, sent: string } | null>}
 */
async function textToSend(scrub, decision, user) {
  if (decision.mode === 'ONLY_ON_DEVICE') {
    return { mode: decision.mode, sent: user };
  }
  try {
    return { mode: decision.mode, sent: (await scrub(user)).text };
  } catch {
    return decision.route === 'device' ? { mode: 'ONLY_ON_DEVICE', sent: user } : null;
  }
}

/**
 * The model for a mode: a device-only model, or a hybrid one that the person's withdrawal of the permission stops.
 * @param {Context} context @param {Generation} generation @param {ModeName} mode @param {AbortSignal} [signal]
 * @returns {Promise<KeeperModel | null>} null without a Firebase project for a mode that needs one
 */
function modelFor(context, { decision, prompt, inputs, config, settings, cloudSignal }, mode, signal) {
  const languages = { inputs, output: decision.outputLanguage };
  const spec = { system: prompt.system, languages, ...(prompt.schema ? { schema: prompt.schema } : {}) };
  if (mode === 'ONLY_ON_DEVICE') {
    return context.firebase.deviceModel({ ...spec, ...(signal ? { signal } : {}) });
  }
  if (!config) {
    return Promise.resolve(null);
  }
  const both = AbortSignal.any([cloudSignal, ...(signal ? [signal] : [])]);
  return context.firebase.hybridModel({ ...spec, signal: both }, { mode, config, cloudModel: settings.cloudModel });
}

/**
 * What is sent once the permission is read again: as prepared while it holds; without it, a task the route keeps on
 * the device runs strictly on the device, and a cloud task sends nothing (null).
 * @param {Context} context @param {Generation} generation @param {{ mode: ModeName, sent: string }} prepared
 * @returns {{ mode: ModeName, sent: string } | null}
 */
function withPermission(context, { decision, cloudSignal }, prepared) {
  if (prepared.mode === 'ONLY_ON_DEVICE' || cloudStillAllowed(context, cloudSignal)) {
    return prepared;
  }
  return decision.route === 'device' ? { mode: 'ONLY_ON_DEVICE', sent: prepared.sent } : null;
}

/**
 * Builds the model for a decision and generates.
 * @param {Context} context @param {Generation} generation @param {RunOptions} options
 * @returns {Promise<{ text: string, source: Source, sent: string } | null>} null if nothing could be sent
 */
async function generate(context, generation, { signal, onChunk }) {
  const scrubbed = await textToSend(context.scrub, generation.decision, generation.prompt.user);
  const prepared = scrubbed && withPermission(context, generation, scrubbed);
  const built = prepared && (await modelFor(context, generation, prepared.mode, signal));
  // Building a cloud model loads the SDK and creates the cloud app: the permission is read again after it.
  const ready = built && withPermission(context, generation, prepared);
  const model =
    ready && (ready.mode === prepared.mode ? built : await modelFor(context, generation, ready.mode, signal));
  if (!(ready && model)) {
    return null;
  }
  if (ready.mode !== 'ONLY_IN_CLOUD') {
    // Required by the SDK before any on-device call. The model is already downloaded here, so nothing is fetched.
    await model.initializeDeviceModel();
  }
  // What the person sees while it is written is checked as it comes: no figure the model did not read.
  const show = onChunk && figureGate(ready.sent, onChunk);
  return { ...(await model.generate(ready.sent, show)), sent: ready.sent };
}

/**
 * Decides where a task runs. `build` writes the prompt for the language the model will answer in, which the route
 * decides (the on-device model does not write every language).
 * @param {Context} context @param {TaskRequest} request
 * @returns {Promise<Routed | { off: OffReason }>}
 */
export async function routeTask(context, { task, build, languages }) {
  const cloudSignal = context.cloudSignal();
  const asked = build(languages.output);
  const [device, { config, settings, cloud }] = await Promise.all([
    context.availability(languages),
    conditions(context),
  ]);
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
  return { decision, prompt, config, settings, cloudSignal };
}

/**
 * What a failure resolves to: a cancelled task is marked as such; any other is logged.
 * @param {unknown} error @param {RunOptions} options @returns {Off}
 */
function failure(error, options) {
  if (options.signal?.aborted) {
    return { off: 'failed', aborted: true };
  }
  console.warn('The Keeper could not complete a task.', error);
  return { off: 'failed' };
}

/**
 * Generates a prompt on a route already decided.
 * @param {Context} context @param {Routed} routed @param {readonly string[]} inputs the languages the model reads
 * @param {RunOptions} [options]
 * @returns {Promise<Outcome | Off>}
 */
export async function runRouted(context, routed, inputs, options = {}) {
  try {
    const answer = await generate(context, { ...routed, inputs }, options);
    return answer?.text.trim() ? { ...answer, decision: routed.decision } : { off: 'failed' };
  } catch (error) {
    return failure(error, options);
  }
}

/** A text that does not pass its check is asked for once more (also each section of a briefing, briefing.js). */
export const ATTEMPTS = 2;

/**
 * Generates a text the person reads as it is, on a route already decided, and checks it: no figure that the model
 * did not read (prompts.js, onlyKnownFigures). The first attempt is shown as it is written, through the same check;
 * one that fails is asked for once more without showing it, and the interface then shows the text that passed in
 * place of what it had shown. If no attempt passes, there is no answer.
 * @param {Context} context @param {Routed} routed @param {readonly string[]} inputs the languages the model reads
 * @param {RunOptions} [options]
 * @returns {Promise<Outcome | Off>}
 */
export async function runChecked(context, routed, inputs, { signal, onChunk } = {}) {
  for (let attempt = 0; attempt < ATTEMPTS && !signal?.aborted; attempt += 1) {
    const shown = attempt === 0 && onChunk ? { onChunk } : {};
    const outcome = await runRouted(context, routed, inputs, { signal, ...shown });
    if ('off' in outcome || onlyKnownFigures(outcome.text, outcome.sent)) {
      return outcome;
    }
  }
  return signal?.aborted ? { off: 'failed', aborted: true } : { off: 'failed' };
}

/**
 * Runs a task end to end: its route, then its generation (`run`: runRouted, or runChecked for a text the person reads
 * as it is).
 * @param {Context} context @param {TaskRequest} request @param {RunOptions} [options]
 * @param {typeof runRouted} [run]
 * @returns {Promise<Outcome | Off>}
 */
export async function runTask(context, request, options = {}, run = runRouted) {
  try {
    const routed = await routeTask(context, request);
    return 'off' in routed ? routed : await run(context, routed, request.languages.inputs, options);
  } catch (error) {
    return failure(error, options);
  }
}
