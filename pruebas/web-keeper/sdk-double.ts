// A double of the four Firebase SDK modules the Keeper loads (web/terceros/firebase/), injected through
// createFirebase({ sdk }). It records which modules were loaded and every call made to them, and answers like the
// SDK: the same InferenceMode and InferenceSource values, a model per getGenerativeModel call, and streams.
import type { Sdk } from '../../web/scripts/keeper/firebase.js';

/** The values of the SDK's enums, as firebase-ai.js 13.3.0 defines them. */
export const INFERENCE_MODE = Object.freeze({
  ONLY_ON_DEVICE: 'only_on_device',
  PREFER_ON_DEVICE: 'prefer_on_device',
  ONLY_IN_CLOUD: 'only_in_cloud',
  PREFER_IN_CLOUD: 'prefer_in_cloud',
});
export const INFERENCE_SOURCE = Object.freeze({ ON_DEVICE: 'on_device', IN_CLOUD: 'in_cloud' });

/** One call to the SDK: the function and its arguments. */
export interface SdkCall {
  name: string;
  args: unknown[];
}

/** What the double answers. Each field can be changed between calls. */
export interface SdkScript {
  /** The answer's text. */
  text: string;
  /** What the response says in `inferenceSource`; by default, what the mode implies. */
  source?: string;
  /** The pieces a stream yields. */
  chunks: string[];
  /** Remote Config values by key; a missing key gives the in-code default. */
  remote: Record<string, string>;
  /** What a model waits for before it answers, given the request's signal: an answer that takes its time. */
  wait?: (signal: AbortSignal | undefined) => Promise<void>;
}

type RemoteConfigDouble = { settings: Record<string, number>; defaultConfig: Record<string, unknown> };

/** The value Remote Config returns for a key, with its three readings. */
function remoteValue(raw: unknown) {
  const text = String(raw ?? '');
  return { asString: () => text, asBoolean: () => text === 'true', asNumber: () => Number(text) || 0 };
}

/** The model the SDK builds: it records the prompt and answers what is scripted. */
function modelDouble(params: { mode: string }, script: SdkScript, record: (name: string, ...args: unknown[]) => void) {
  const response = () => ({
    text: () => script.text,
    inferenceSource:
      script.source ??
      (params.mode === INFERENCE_MODE.ONLY_IN_CLOUD ? INFERENCE_SOURCE.IN_CLOUD : INFERENCE_SOURCE.ON_DEVICE),
  });
  return {
    initializeDeviceModel: async (onProgress?: (progress: number) => void) => {
      record('initializeDeviceModel', params.mode);
      onProgress?.(1);
    },
    generateContent: async (request: unknown, options?: { signal?: AbortSignal }) => {
      record('generateContent', request, params, options);
      await script.wait?.(options?.signal);
      return { response: response() };
    },
    generateContentStream: async (text: string, options?: unknown) => {
      record('generateContentStream', text, params, options);
      const pieces = [...script.chunks];
      async function* stream() {
        for (const piece of pieces) {
          yield { text: () => piece };
        }
      }
      return { stream: stream(), response: Promise.resolve(response()) };
    },
  };
}

/** The ai module: the AI service, the backend and the hybrid model. */
function aiModule(script: SdkScript, record: (name: string, ...args: unknown[]) => void) {
  return {
    InferenceMode: INFERENCE_MODE,
    InferenceSource: INFERENCE_SOURCE,
    GoogleAIBackend: class GoogleAIBackend {},
    getAI: (app: unknown, options: unknown) => {
      record('getAI', app, options);
      return { app };
    },
    getGenerativeModel: (ai: unknown, params: { mode: string }) => {
      record('getGenerativeModel', ai, params);
      return modelDouble(params, script, record);
    },
  };
}

/** The app, App Check and Remote Config modules. */
function projectModules(script: SdkScript, record: (name: string, ...args: unknown[]) => void) {
  return {
    app: {
      initializeApp: (options: unknown, name: string) => {
        record('initializeApp', options, name);
        return { name, options };
      },
      deleteApp: async (app: unknown) => record('deleteApp', app),
    },
    appCheck: {
      CustomProvider: class CustomProvider {
        readonly options: unknown;
        constructor(options: unknown) {
          this.options = options;
        }
      },
      ReCaptchaEnterpriseProvider: class ReCaptchaEnterpriseProvider {
        readonly siteKey: string;
        constructor(siteKey: string) {
          this.siteKey = siteKey;
        }
      },
      initializeAppCheck: (app: unknown, options: unknown) => record('initializeAppCheck', app, options),
    },
    remoteConfig: {
      isSupported: async () => true,
      getRemoteConfig: (app: unknown): RemoteConfigDouble => {
        record('getRemoteConfig', app);
        return { settings: {}, defaultConfig: {} };
      },
      fetchAndActivate: async () => record('fetchAndActivate'),
      getValue: (config: RemoteConfigDouble, key: string) =>
        remoteValue(key in script.remote ? script.remote[key] : config.defaultConfig[key]),
    },
  };
}

/** A fresh double: `sdk` goes to createFirebase; `loaded` and `calls` say what was used. */
export function sdkDouble(initial: Partial<SdkScript> = {}) {
  const script: SdkScript = { text: '{}', chunks: [], remote: {}, ...initial };
  const loaded: string[] = [];
  const calls: SdkCall[] = [];
  const record = (name: string, ...args: unknown[]) => {
    calls.push({ name, args });
  };
  const modules = { ...projectModules(script, record), ai: aiModule(script, record) };
  const loader = (name: keyof typeof modules) => async () => {
    loaded.push(name);
    return modules[name];
  };
  const sdk = {
    app: loader('app'),
    ai: loader('ai'),
    appCheck: loader('appCheck'),
    remoteConfig: loader('remoteConfig'),
  } as unknown as Sdk;
  /** The calls to one SDK function, in order. */
  const callsTo = (name: string) => calls.filter((call) => call.name === name);
  return { sdk, script, loaded, calls, callsTo };
}

/** The global object the gateway writes to: the App Check debug token and the SDK's databases. */
export function scopeDouble() {
  const deleted: string[] = [];
  const scope = { indexedDB: { deleteDatabase: (name: string) => deleted.push(name) } } as Record<string, unknown>;
  return { scope: scope as unknown as typeof globalThis, deleted, raw: scope };
}
