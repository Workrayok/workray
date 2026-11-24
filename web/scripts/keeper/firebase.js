// The only file that touches the Firebase SDK. It builds Firebase AI Logic hybrid models (Gemini Nano on the device,
// Gemini in the cloud) and keeps two promises:
//
//   1. Nothing is loaded until it is needed. Each SDK module is a dynamic import, so a page that never uses the
//      Keeper downloads none of it, and a device-only session never loads App Check or Remote Config.
//   2. Nothing reaches Google before the person allows the cloud. There are two Firebase apps for that reason:
//        - `keeper-device` serves ONLY_ON_DEVICE models, for text and for the photo (`readImage`). It needs no
//          Firebase project (see DEVICE_ONLY_OPTIONS).
//        - `keeper-cloud` is created only by `hybridModel` and `remoteSettings`, which the Keeper calls only with
//          the person's permission (runner.js). App Check, Remote Config and Installations exist only inside it.
//
// The SDK modules are the ESM builds of firebase@13.3.0 served from this site (web/terceros/firebase/): the Google
// addresses they call live there, not in this file.

import { expectedLanguages, expectedWithImage } from './device.js';
import { allowRecaptchaScripts } from './recaptcha.js';
import { DEFAULT_SETTINGS, REMOTE_CONFIG_DEFAULTS, settingsFrom } from './settings.js';

/** @import { KeeperConfig } from './config.js' */
/** @import { TaskLanguages } from './device.js' */
/** @import { ModeName } from './routing.js' */
/** @import { Settings } from './settings.js' */
/** @import { FirebaseApp } from '../../terceros/firebase/firebase-app.js' */
/** @import { AI, GenerativeModel, HybridParams, EnhancedGenerateContentResponse } from '../../terceros/firebase/firebase-ai.js' */

/**
 * The SDK modules, each loaded on first use. Tests replace them with doubles to prove what is and is not called.
 * @typedef {Object} Sdk
 * @property {() => Promise<typeof import('../../terceros/firebase/firebase-app.js')>} app
 * @property {() => Promise<typeof import('../../terceros/firebase/firebase-ai.js')>} ai
 * @property {() => Promise<typeof import('../../terceros/firebase/firebase-app-check.js')>} appCheck
 * @property {() => Promise<typeof import('../../terceros/firebase/firebase-remote-config.js')>} remoteConfig
 */
/**
 * What a model is asked to be: its instruction, the JSON Schema of its answer (if any), the languages it reads and
 * writes, and the signal that cancels it.
 * @typedef {Object} ModelSpec
 * @property {string} system
 * @property {Record<string, unknown>} [schema]
 * @property {TaskLanguages} languages
 * @property {AbortSignal} [signal]
 */
/**
 * A model ready to answer. `source` is where the SDK says the answer was produced.
 * @typedef {Object} KeeperModel
 * @property {(onProgress?: (progress: number) => void) => Promise<void>} initializeDeviceModel
 * @property {(user: string, onChunk?: (chunk: string) => void) => Promise<{ text: string, source: 'device' | 'cloud' }>} generate
 */
/**
 * One image to read on the device, with what the model is asked about it (photo.js).
 * @typedef {Object} ImageRequest
 * @property {string} instruction Sent in the same turn as the image.
 * @property {{ mimeType: string, data: string }} image The image in base64, as the SDK's `inlineData`.
 * @property {TaskLanguages} languages
 * @property {AbortSignal} [signal]
 */
/**
 * How a model that may use the cloud runs: its inference mode, the Firebase project, and the cloud model's name.
 * @typedef {{ mode: Exclude<ModeName, 'ONLY_ON_DEVICE'>, config: KeeperConfig, cloudModel: string }} CloudRun
 */

/** @type {Sdk} */
const SDK = {
  app: () => import('../../terceros/firebase/firebase-app.js'),
  ai: () => import('../../terceros/firebase/firebase-ai.js'),
  appCheck: () => import('../../terceros/firebase/firebase-app-check.js'),
  remoteConfig: () => import('../../terceros/firebase/firebase-remote-config.js'),
};

const DEVICE_APP = 'keeper-device';
const CLOUD_APP = 'keeper-cloud';
/**
 * The configuration of the device-only app. The SDK refuses to build a model unless `apiKey`, `projectId` and
 * `appId` are non-empty (initApiSettings in firebase-ai.js), even for a model that will never call the cloud. These
 * placeholders satisfy that check and identify no project. They are never sent anywhere: this app only ever builds
 * ONLY_ON_DEVICE models, and in that mode the SDK either answers with the on-device model or throws; it has no code
 * path to its cloud request (callCloudOrDevice in firebase-ai.js). So the device route works with no Firebase
 * project, no configuration file and no network.
 */
const DEVICE_ONLY_OPTIONS = Object.freeze({
  apiKey: 'on-device-only',
  projectId: 'on-device-only',
  appId: 'on-device-only',
});

const REMOTE_CONFIG_MAX_AGE_MS = 3_600_000;
const REMOTE_CONFIG_TIMEOUT_MS = 10_000;
/** What the cloud SDK modules store in this browser; erased when the person withdraws the permission. */
const SDK_DATABASES = Object.freeze([
  'firebase-app-check-database',
  'firebase-installations-database',
  'firebase-heartbeat-database',
  'firebase_remote_config',
]);

/**
 * The parameters of a hybrid model. The instruction and the schema are stated twice because the SDK configures each
 * side separately: the cloud model takes `systemInstruction` and `responseJsonSchema`; the on-device model takes
 * them as the session's system prompt and as the Prompt API's `responseConstraint` (the SDK does not forward
 * `systemInstruction` to the device). Only text is declared here; the one image the Keeper reads, a photo, has its
 * own model (readImage) and never reaches the cloud.
 * @param {ModelSpec} spec @param {HybridParams['mode']} mode
 * @param {string} [cloudModel] the cloud model's name; omitted for a device-only model
 * @returns {HybridParams}
 */
export function hybridParams({ system, schema, languages, signal }, mode, cloudModel) {
  // The SDK hands `promptOptions` to `session.prompt()` as they are, so the Prompt API's own `signal` option stops
  // an on-device answer that is no longer wanted. The cloud request is cancelled through `generateContent`.
  const promptOptions = { ...(schema ? { responseConstraint: schema } : {}), ...(signal ? { signal } : {}) };
  const generationConfig = schema ? { responseMimeType: 'application/json', responseJsonSchema: schema } : {};
  return {
    mode,
    ...(cloudModel ? { inCloudParams: { model: cloudModel, systemInstruction: system, generationConfig } } : {}),
    onDeviceParams: {
      createOptions: {
        ...expectedLanguages(languages),
        // No instruction when the model is created only to download it (keeper.js, downloadDeviceModel).
        ...(system ? { initialPrompts: [{ role: 'system', content: [{ type: 'text', value: system }] }] } : {}),
      },
      promptOptions,
    },
  };
}

/**
 * What one gateway holds: the SDK loaders, the global object, and the apps and settings it has created so far.
 * @typedef {Object} Gateway
 * @property {Sdk} sdk
 * @property {typeof globalThis} scope
 * @property {Promise<AI> | null} deviceAi The AI service of the device-only app.
 * @property {Promise<{ app: FirebaseApp, ai: AI }> | null} cloud The cloud app and its AI service.
 * @property {Promise<Settings> | null} settings The Remote Config settings of this page.
 */

/**
 * Wraps an SDK model. `source` is read from the response's `inferenceSource`: the SDK, not the Keeper, says where
 * an answer was produced. Anything other than an explicit ON_DEVICE is reported as the cloud.
 * @param {GenerativeModel} model @param {string} onDevice the SDK's `InferenceSource.ON_DEVICE`
 * @param {AbortSignal} [signal] @returns {KeeperModel}
 */
function keeperModel(model, onDevice, signal) {
  const options = signal ? { signal } : undefined;
  /** @param {EnhancedGenerateContentResponse} response */
  const result = (response) => ({
    text: response.text(),
    source: response.inferenceSource === onDevice ? /** @type {const} */ ('device') : /** @type {const} */ ('cloud'),
  });
  return {
    initializeDeviceModel: (onProgress) => model.initializeDeviceModel(onProgress),
    generate: async (user, onChunk) => {
      if (!onChunk) {
        return result((await model.generateContent(user, options)).response);
      }
      const { stream, response } = await model.generateContentStream(user, options);
      for await (const chunk of stream) {
        const piece = chunk.text();
        if (piece) {
          onChunk(piece);
        }
      }
      return result(await response);
    },
  };
}

/**
 * The AI service of the device-only app. No App Check, no Remote Config, no project. A failed load is forgotten, so
 * the next task tries again.
 * @param {Gateway} gateway @returns {Promise<AI>}
 */
function deviceOnlyAi(gateway) {
  const { sdk } = gateway;
  gateway.deviceAi ??= Promise.all([sdk.app(), sdk.ai()]).then(([{ initializeApp }, { getAI, GoogleAIBackend }]) =>
    getAI(initializeApp(DEVICE_ONLY_OPTIONS, DEVICE_APP), { backend: new GoogleAIBackend() }),
  );
  gateway.deviceAi.catch(() => {
    gateway.deviceAi = null;
  });
  return gateway.deviceAi;
}

/**
 * The App Check options of a configuration, in one of its two modes (config.js).
 *
 * - Local development, with a debug token: the token registered in the Firebase console is exchanged for an App Check
 *   token when a request needs one. In debug mode the SDK never calls the provider, so the CustomProvider exists only
 *   because `initializeAppCheck` requires one; no reCAPTCHA script is loaded. Auto-refresh is off, so a token is
 *   requested only when a Keeper task actually goes to the cloud.
 * - The published site, with the site key: the reCAPTCHA Enterprise provider scores the browser and its token is
 *   exchanged for an App Check token. Auto-refresh is on, as the App Check documentation sets it: the SDK renews the
 *   token at about half its lifetime (one hour in the console), so a long conversation never waits for a new one.
 *   It runs only inside the cloud app, after the person's permission, and stops when the app is deleted.
 * @param {Gateway} gateway @param {KeeperConfig} config
 * @param {Awaited<ReturnType<Sdk['appCheck']>>} appCheckSdk
 */
function appCheckOptions(gateway, config, appCheckSdk) {
  const { appCheckDebugToken, appCheckSiteKey } = config;
  if (appCheckDebugToken) {
    /** @type {Record<string, unknown>} */ (gateway.scope).FIREBASE_APPCHECK_DEBUG_TOKEN = appCheckDebugToken;
    return {
      provider: new appCheckSdk.CustomProvider({
        getToken: () => Promise.reject(new Error('App Check runs in debug mode: the provider is not used.')),
      }),
      isTokenAutoRefreshEnabled: false,
    };
  }
  // reCAPTCHA assigns its script addresses as strings: the site's Trusted Types admit exactly those (recaptcha.js).
  allowRecaptchaScripts(gateway.scope);
  return {
    provider: new appCheckSdk.ReCaptchaEnterpriseProvider(/** @type {string} */ (appCheckSiteKey)),
    isTokenAutoRefreshEnabled: true,
  };
}

/**
 * The cloud app, protected by App Check (appCheckOptions). Called only with the person's permission. App Check must
 * be initialized before `getAI`, which captures it. If the permission is withdrawn while the SDK loads, the app is
 * never created and no token is written (forgetCloud has already erased what there was).
 * @param {Gateway} gateway @param {KeeperConfig} config @returns {Promise<{ app: FirebaseApp, ai: AI }>}
 */
function cloudApp(gateway, config) {
  if (gateway.cloud) {
    return gateway.cloud;
  }
  const { sdk } = gateway;
  /** @type {Promise<{ app: FirebaseApp, ai: AI }>} */
  const created = Promise.all([sdk.app(), sdk.appCheck(), sdk.ai()]).then(([appSdk, appCheckSdk, aiSdk]) => {
    if (gateway.cloud !== created) {
      throw new Error('The cloud permission was withdrawn.');
    }
    const app = appSdk.initializeApp(config.firebase, CLOUD_APP);
    appCheckSdk.initializeAppCheck(app, appCheckOptions(gateway, config, appCheckSdk));
    return { app, ai: aiSdk.getAI(app, { backend: new aiSdk.GoogleAIBackend() }) };
  });
  gateway.cloud = created;
  created.catch(() => {
    if (gateway.cloud === created) {
      gateway.cloud = null;
    }
  });
  return created;
}

/**
 * A model that can only run on the device. Safe before consent and without configuration.
 * @param {Gateway} gateway @param {ModelSpec} spec @returns {Promise<KeeperModel>}
 */
async function deviceModel(gateway, spec) {
  const [ai, { getGenerativeModel, InferenceMode, InferenceSource }] = await Promise.all([
    deviceOnlyAi(gateway),
    gateway.sdk.ai(),
  ]);
  const model = getGenerativeModel(ai, hybridParams(spec, InferenceMode.ONLY_ON_DEVICE));
  return keeperModel(model, InferenceSource.ON_DEVICE, spec.signal);
}

/**
 * Reads one image on the device, through the same device-only app and the same ONLY_ON_DEVICE mode as the text: the
 * SDK answers with Gemini Nano or throws, and has no code path to the cloud. The session declares the image input,
 * which Chrome requires. The SDK hands the image to Gemini Nano by fetching it as a `data:` address
 * (toLanguageModelMessageContent in firebase-ai.js): the browser answers that fetch itself, without the network.
 * The SDK keeps the Prompt API session it opened inside the model and has no call to close it: nothing here keeps
 * the model once it has answered, so the session, and the image in it, go when the browser collects the model.
 * @param {Gateway} gateway @param {ImageRequest} request
 * @returns {Promise<string>} the model's text; rejects if the device cannot answer
 */
async function readImage(gateway, { instruction, image, languages, signal }) {
  const [ai, { getGenerativeModel, InferenceMode }] = await Promise.all([deviceOnlyAi(gateway), gateway.sdk.ai()]);
  const stop = signal ? { signal } : {};
  const params = hybridParams({ system: '', languages, ...stop }, InferenceMode.ONLY_ON_DEVICE);
  // The signal also stops a session still being created: the Prompt API takes it in its create options.
  const createOptions = { ...expectedWithImage(languages), ...stop };
  const model = getGenerativeModel(ai, { ...params, onDeviceParams: { ...params.onDeviceParams, createOptions } });
  await model.initializeDeviceModel();
  const { response } = await model.generateContent([instruction, { type: 'inlineData', inlineData: image }], stop);
  return response.text();
}

/**
 * A model that may use the cloud: PREFER_ON_DEVICE (the cloud as a safety net) or ONLY_IN_CLOUD. The caller must
 * hold the person's permission and must have scrubbed the text it is going to send.
 * @param {Gateway} gateway @param {ModelSpec} spec @param {CloudRun} run @returns {Promise<KeeperModel>}
 */
async function hybridModel(gateway, spec, { mode, config, cloudModel }) {
  const [{ ai }, { getGenerativeModel, InferenceMode, InferenceSource }] = await Promise.all([
    cloudApp(gateway, config),
    gateway.sdk.ai(),
  ]);
  const model = getGenerativeModel(ai, hybridParams(spec, InferenceMode[mode], cloudModel));
  return keeperModel(model, InferenceSource.ON_DEVICE, spec.signal);
}

/**
 * The settings from Remote Config, fetched once per page. Called only with the person's permission: the fetch
 * contacts Firebase Remote Config and Firebase Installations. Any failure leaves the in-code defaults.
 * @param {Gateway} gateway @param {KeeperConfig} config @returns {Promise<Settings>}
 */
function remoteSettings(gateway, config) {
  gateway.settings ??= Promise.all([cloudApp(gateway, config), gateway.sdk.remoteConfig()])
    .then(async ([{ app }, { isSupported, getRemoteConfig, fetchAndActivate, getValue }]) => {
      if (!(await isSupported())) {
        return DEFAULT_SETTINGS;
      }
      const remoteConfig = getRemoteConfig(app);
      remoteConfig.settings.minimumFetchIntervalMillis = REMOTE_CONFIG_MAX_AGE_MS;
      remoteConfig.settings.fetchTimeoutMillis = REMOTE_CONFIG_TIMEOUT_MS;
      remoteConfig.defaultConfig = REMOTE_CONFIG_DEFAULTS;
      // A failed fetch keeps the last activated values, or the defaults: the Keeper works either way.
      await fetchAndActivate(remoteConfig).catch(() => false);
      return settingsFrom((key) => getValue(remoteConfig, key));
    })
    .catch(() => DEFAULT_SETTINGS);
  return gateway.settings;
}

/**
 * Undoes everything the cloud permission created: the cloud app with its App Check and Remote Config instances, the
 * debug token on the global object, and what the SDK stored in this browser.
 * @param {Gateway} gateway @returns {Promise<void>}
 */
async function forgetCloud(gateway) {
  const created = gateway.cloud;
  gateway.cloud = null;
  gateway.settings = null;
  delete (/** @type {Record<string, unknown>} */ (gateway.scope).FIREBASE_APPCHECK_DEBUG_TOKEN);
  const app = await created?.then(({ app }) => app).catch(() => null);
  if (app) {
    await (await gateway.sdk.app()).deleteApp(app).catch(() => {});
  }
  for (const name of SDK_DATABASES) {
    gateway.scope.indexedDB?.deleteDatabase(name);
  }
}

/**
 * Builds the gateway to Firebase AI Logic. Building it loads nothing: each SDK module is imported on first use.
 * @param {{ sdk?: Sdk, scope?: typeof globalThis }} [dependencies] the SDK loaders and the global object (tests)
 */
export function createFirebase({ sdk = SDK, scope = globalThis } = {}) {
  /** @type {Gateway} */
  const gateway = { sdk, scope, deviceAi: null, cloud: null, settings: null };
  return {
    /**
     * Loads the two SDK modules the device route needs, from this site. The model download must start within
     * moments of the person's click, so the modules are fetched as soon as a download becomes possible.
     * @returns {Promise<void>}
     */
    preload: () =>
      deviceOnlyAi(gateway).then(
        () => {},
        () => {},
      ),
    /** @param {ModelSpec} spec */
    deviceModel: (spec) => deviceModel(gateway, spec),
    /** @param {ImageRequest} request */
    readImage: (request) => readImage(gateway, request),
    /** @param {ModelSpec} spec @param {CloudRun} run */
    hybridModel: (spec, run) => hybridModel(gateway, spec, run),
    /** @param {KeeperConfig} config */
    remoteSettings: (config) => remoteSettings(gateway, config),
    /** The settings a cloud task has fetched, or the defaults: reading them creates nothing. @returns {Promise<Settings>} */
    knownSettings: () => gateway.settings ?? Promise.resolve(DEFAULT_SETTINGS),
    forgetCloud: () => forgetCloud(gateway),
  };
}

/** @typedef {ReturnType<typeof createFirebase>} Firebase */
