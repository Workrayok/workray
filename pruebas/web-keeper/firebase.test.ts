// The gateway to Firebase AI Logic (web/scripts/keeper/firebase.js) with the SDK replaced by a double
// (sdk-double.ts): what each kind of model loads and calls, where the answer says it was produced, what Remote Config
// can tune, and what withdrawing the permission erases.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { KeeperConfig } from '../../web/scripts/keeper/config.js';
import { createFirebase, hybridParams } from '../../web/scripts/keeper/firebase.js';
import { DEFAULT_SETTINGS, REMOTE_CONFIG_DEFAULTS, settingsFrom } from '../../web/scripts/keeper/settings.js';
import { INFERENCE_MODE, INFERENCE_SOURCE, scopeDouble, sdkDouble } from './sdk-double.ts';

const CONFIG: KeeperConfig = {
  firebase: { apiKey: 'test-key', projectId: 'test-project', appId: 'test-app', authDomain: 'test.example' },
  appCheckDebugToken: 'test-debug-token',
};
const SPEC = { system: 'Answer briefly.', languages: { inputs: ['en', 'es'], output: 'en' } };
const SCHEMA = { type: 'object', properties: { mentioned: { type: 'array' } } };

/** A gateway over a fresh double. */
function gateway(initial: Parameters<typeof sdkDouble>[0] = {}) {
  const double = sdkDouble(initial);
  const scope = scopeDouble();
  return { ...double, ...scope, firebase: createFirebase({ sdk: double.sdk, scope: scope.scope }) };
}

test('a device-only model loads the app and AI modules only, with a placeholder project that names no one', async () => {
  const { firebase, loaded, callsTo, raw } = gateway({ text: 'Hello' });
  const model = await firebase.deviceModel(SPEC);
  assert.deepEqual([...new Set(loaded)].sort(), ['ai', 'app']);
  const [created] = callsTo('initializeApp');
  assert.deepEqual(created?.args, [
    { apiKey: 'on-device-only', projectId: 'on-device-only', appId: 'on-device-only' },
    'keeper-device',
  ]);
  assert.equal(
    (callsTo('getGenerativeModel')[0]?.args[1] as { mode: string } | undefined)?.mode,
    INFERENCE_MODE.ONLY_ON_DEVICE,
  );
  assert.deepEqual(await model.generate('Hi'), { text: 'Hello', source: 'device' });
  assert.equal(callsTo('initializeAppCheck').length, 0);
  assert.equal('FIREBASE_APPCHECK_DEBUG_TOKEN' in raw, false);
});

test('preloading for a download loads the same two modules and nothing of the cloud', async () => {
  const { firebase, loaded } = gateway();
  await firebase.preload();
  assert.deepEqual([...new Set(loaded)].sort(), ['ai', 'app']);
});

test('a hybrid model creates the cloud app with App Check in debug mode, before getAI, and no reCAPTCHA', async () => {
  const { firebase, calls, callsTo, raw } = gateway();
  await firebase.hybridModel(SPEC, { mode: 'ONLY_IN_CLOUD', config: CONFIG, cloudModel: 'gemini-3.5-flash-lite' });
  assert.deepEqual(callsTo('initializeApp')[0]?.args, [CONFIG.firebase, 'keeper-cloud']);
  assert.equal(raw.FIREBASE_APPCHECK_DEBUG_TOKEN, CONFIG.appCheckDebugToken);
  const options = callsTo('initializeAppCheck')[0]?.args[1] as {
    provider: { constructor: { name: string } };
    isTokenAutoRefreshEnabled: boolean;
  };
  assert.equal(options.provider.constructor.name, 'CustomProvider');
  assert.equal(options.isTokenAutoRefreshEnabled, false);
  const order = calls.map(({ name }) => name).filter((name) => ['initializeAppCheck', 'getAI'].includes(name));
  assert.deepEqual(order, ['initializeAppCheck', 'getAI']);
  const params = callsTo('getGenerativeModel')[0]?.args[1] as { mode: string; inCloudParams: { model: string } };
  assert.equal(params.mode, INFERENCE_MODE.ONLY_IN_CLOUD);
  assert.equal(params.inCloudParams.model, 'gemini-3.5-flash-lite');
});

test('`source` is what the response says in inferenceSource, not what the mode suggests', async () => {
  const run = { mode: 'PREFER_ON_DEVICE', config: CONFIG, cloudModel: 'gemini-3.5-flash-lite' } as const;
  const onDevice = gateway({ text: 'A', source: INFERENCE_SOURCE.ON_DEVICE });
  assert.equal((await (await onDevice.firebase.hybridModel(SPEC, run)).generate('Hi')).source, 'device');
  const fellBack = gateway({ text: 'A', source: INFERENCE_SOURCE.IN_CLOUD });
  assert.equal((await (await fellBack.firebase.hybridModel(SPEC, run)).generate('Hi')).source, 'cloud');
  const unknown = gateway({ text: 'A', source: 'something-new' });
  assert.equal((await (await unknown.firebase.deviceModel(SPEC)).generate('Hi')).source, 'cloud');
});

test('a streamed answer hands each piece over as it arrives and ends with the full text and its source', async () => {
  const { firebase, callsTo } = gateway({ text: 'Hello there', chunks: ['Hello', '', ' there'] });
  const pieces: string[] = [];
  const answer = await (await firebase.deviceModel(SPEC)).generate('Hi', (piece) => pieces.push(piece));
  assert.deepEqual(pieces, ['Hello', ' there']);
  assert.deepEqual(answer, { text: 'Hello there', source: 'device' });
  assert.equal(callsTo('generateContentStream').length, 1);
});

test('Remote Config is read once per page, and a value out of range keeps its default', async () => {
  const { firebase, callsTo } = gateway({
    remote: { keeper_cloud_model: 'gemini-3.8-flash', keeper_cloud_enabled: 'false', keeper_device_max_chars: '99' },
  });
  const settings = await firebase.remoteSettings(CONFIG);
  assert.deepEqual(settings, {
    cloudModel: 'gemini-3.8-flash',
    cloudEnabled: false,
    deviceMaxChars: DEFAULT_SETTINGS.deviceMaxChars,
  });
  await firebase.remoteSettings(CONFIG);
  assert.equal(callsTo('fetchAndActivate').length, 1);
});

test('withdrawing the permission deletes the cloud app, the debug token and what the SDK stored', async () => {
  const { firebase, callsTo, raw, deleted } = gateway();
  await firebase.remoteSettings(CONFIG);
  await firebase.forgetCloud();
  assert.equal(callsTo('deleteApp').length, 1);
  assert.equal('FIREBASE_APPCHECK_DEBUG_TOKEN' in raw, false);
  assert.deepEqual(deleted, [
    'firebase-app-check-database',
    'firebase-installations-database',
    'firebase-heartbeat-database',
    'firebase_remote_config',
  ]);
  // Allowed again, the cloud app is created anew.
  await firebase.remoteSettings(CONFIG);
  assert.equal(callsTo('initializeApp').filter(({ args }) => args[1] === 'keeper-cloud').length, 2);
});

test('withdrawing while the cloud SDK loads creates no cloud app and leaves no debug token behind', async () => {
  const { firebase, callsTo, raw } = gateway();
  // The SDK modules resolve on a later turn: the withdrawal arrives while they load.
  const settings = firebase.remoteSettings(CONFIG);
  await firebase.forgetCloud();
  assert.deepEqual(await settings, DEFAULT_SETTINGS);
  assert.deepEqual(callsTo('initializeApp'), []);
  assert.deepEqual(callsTo('initializeAppCheck'), []);
  assert.equal('FIREBASE_APPCHECK_DEBUG_TOKEN' in raw, false);
  // Allowed again, the cloud app is created as usual.
  await firebase.remoteSettings(CONFIG);
  assert.equal(raw.FIREBASE_APPCHECK_DEBUG_TOKEN, CONFIG.appCheckDebugToken);
});

test('hybridParams declares the languages, gives the schema to both sides, and a text model never declares images', () => {
  const signal = new AbortController().signal;
  const params = hybridParams(
    { ...SPEC, schema: SCHEMA, languages: { inputs: ['en', 'ca'], output: 'ca' }, signal },
    INFERENCE_MODE.PREFER_ON_DEVICE as never,
    'gemini-3.5-flash-lite',
  );
  const device = params.onDeviceParams;
  // Gemini Nano does not read or write Catalan: Spanish stands in for it, as the route decided.
  assert.deepEqual(device?.createOptions?.expectedInputs, [{ type: 'text', languages: ['en', 'es'] }]);
  assert.deepEqual(device?.createOptions?.expectedOutputs, [{ type: 'text', languages: ['es'] }]);
  assert.deepEqual(device?.createOptions?.initialPrompts, [
    { role: 'system', content: [{ type: 'text', value: SPEC.system }] },
  ]);
  assert.deepEqual(device?.promptOptions, { responseConstraint: SCHEMA, signal });
  assert.deepEqual(params.inCloudParams, {
    model: 'gemini-3.5-flash-lite',
    systemInstruction: SPEC.system,
    generationConfig: { responseMimeType: 'application/json', responseJsonSchema: SCHEMA },
  });
  const declared = JSON.stringify(device?.createOptions);
  assert.doesNotMatch(declared, /image|audio/u);
});

test('hybridParams for a device-only model has no cloud side, and no instruction when it only downloads', () => {
  const params = hybridParams({ system: '', languages: SPEC.languages }, INFERENCE_MODE.ONLY_ON_DEVICE as never);
  assert.equal('inCloudParams' in params, false);
  assert.equal(params.onDeviceParams?.createOptions?.initialPrompts, undefined);
  assert.deepEqual(params.onDeviceParams?.promptOptions, {});
});

test('settingsFrom keeps every value that is missing or out of range at its default', () => {
  const from = (values: Record<string, string>) =>
    settingsFrom((key) => {
      const text = key in values ? (values[key] ?? '') : String(REMOTE_CONFIG_DEFAULTS[key]);
      return { asString: () => text, asBoolean: () => text === 'true', asNumber: () => Number(text) || 0 };
    });
  assert.deepEqual(from({}), DEFAULT_SETTINGS);
  for (const name of ['', 'x', 'Gemini Pro', 'https://example.com/model', '../gemini']) {
    assert.equal(from({ keeper_cloud_model: name }).cloudModel, DEFAULT_SETTINGS.cloudModel, name);
  }
  for (const chars of ['0', '999', '24001', '1500.5', 'many']) {
    assert.equal(from({ keeper_device_max_chars: chars }).deviceMaxChars, DEFAULT_SETTINGS.deviceMaxChars, chars);
  }
  assert.equal(from({ keeper_device_max_chars: '8000' }).deviceMaxChars, Number('8000'));
  assert.equal(from({ keeper_cloud_enabled: 'false' }).cloudEnabled, false);
});
