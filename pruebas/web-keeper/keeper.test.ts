// The facade of the Keeper (web/scripts/keeper/keeper.js) end to end: the real router, the real gateway over the SDK
// double (sdk-double.ts) and the engine's real personal-data cleaner (src/seguridad/privacidad.ts). It fixes the
// privacy invariant: before the person allows the cloud nothing that uses the network is loaded or called (no App
// Check, no Remote Config, no cloud app), and reading the state never creates them; with permission, the text is
// scrubbed before it can leave; if the cleaner cannot be loaded, nothing is sent; and a permission withdrawn while a
// task runs sends nothing to the cloud.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { KeeperConfig } from '../../web/scripts/keeper/config.js';
import { createFirebase } from '../../web/scripts/keeper/firebase.js';
import { CONSENT_KEY, createKeeper } from '../../web/scripts/keeper/keeper.js';
import { createScrubber } from '../../web/scripts/keeper/privacy.js';
import type { DeviceState } from '../../web/scripts/keeper/routing.js';
import { INFERENCE_MODE, INFERENCE_SOURCE, scopeDouble, sdkDouble } from './sdk-double.ts';

const CONFIG: KeeperConfig = {
  firebase: { apiKey: 'test-key', projectId: 'test-project', appId: 'test-app' },
  appCheckDebugToken: 'test-debug-token',
};
const FACTS = 'Occupation: "Nurse" (ISCO-08 2221).';
const PRIVATE = 'Write to me at ana.puig@example.com or call 612 345 678.';
/** The SDK modules that contact Google: none of them may load before the person's permission. */
const NETWORK_MODULES = ['appCheck', 'remoteConfig'];

/** How a test Keeper is set up: its permission, its project, what the model answers and how text is scrubbed. */
interface Setup {
  allowed: boolean;
  config: KeeperConfig | null;
  text: string;
  source: string;
  remote: Record<string, string>;
  scrub: (text: string) => Promise<{ text: string }>;
}

/** A Keeper over the SDK double, with a device state and, by default, no permission and the real cleaner. */
function keeper(device: DeviceState, setup: Partial<Setup> = {}) {
  const { allowed = false, config = CONFIG, text = 'An answer.', source, remote = {} } = setup;
  const double = sdkDouble({ text, remote, ...(source ? { source } : {}) });
  const { scope, raw } = scopeDouble();
  const stored = new Map<string, string>(allowed ? [[CONSENT_KEY, 'allowed']] : []);
  const storage = {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => void stored.set(key, value),
    removeItem: (key: string) => void stored.delete(key),
  };
  const facade = createKeeper({
    firebase: createFirebase({ sdk: double.sdk, scope }),
    loadConfig: async () => config,
    scrub: setup.scrub ?? createScrubber(() => import('../../src/seguridad/privacidad.ts')),
    availability: async () => device,
    storage: () => storage,
    online: () => true,
    events: null,
  });
  return { ...double, facade, stored, raw };
}

/** Where a result was produced, or why there is none. */
function sourceOf(result: { source: string } | { off: string }): string {
  return 'source' in result ? result.source : `off: ${result.off}`;
}

/** What the model received, and in which inference mode. */
function sent(calls: ReturnType<typeof sdkDouble>['calls']) {
  return calls
    .filter(({ name }) => name === 'generateContent' || name === 'generateContentStream')
    .map(({ args }) => ({ text: String(args[0]), mode: (args[1] as { mode: string }).mode }));
}

test('without permission, a task on the device loads nothing that uses the network and says "device"', async () => {
  const { facade, loaded, callsTo, raw } = keeper('available');
  assert.deepEqual(await facade.keeperState(), { device: 'available', cloud: 'needs-consent' });
  const answer = await facade.explainReport(FACTS, { uiLanguage: 'en' });
  assert.deepEqual(answer, { source: 'device', reason: 'on-device', text: 'An answer.' });
  assert.ok(!loaded.some((module) => NETWORK_MODULES.includes(module)), loaded.join());
  assert.deepEqual(
    callsTo('initializeApp').map(({ args }) => args[1]),
    ['keeper-device'],
  );
  assert.equal(callsTo('initializeAppCheck').length + callsTo('fetchAndActivate').length, 0);
  assert.equal('FIREBASE_APPCHECK_DEBUG_TOKEN' in raw, false);
});

test('without permission and without a model, nothing of the SDK is even loaded: the Keeper asks first', async () => {
  const { facade, loaded } = keeper('unavailable');
  assert.deepEqual(await facade.keeperState(), { device: 'unavailable', cloud: 'needs-consent' });
  assert.deepEqual(await facade.explainReport(FACTS, { uiLanguage: 'en' }), { off: 'needs-consent' });
  assert.deepEqual(await facade.briefReport(FACTS, { uiLanguage: 'en' }), { off: 'needs-consent' });
  assert.deepEqual(loaded, []);
});

test('without a Firebase project the device still works, and the cloud says "not configured"', async () => {
  const { facade, loaded } = keeper('available', { config: null });
  assert.deepEqual(await facade.keeperState(), { device: 'available', cloud: 'not-configured' });
  assert.equal(sourceOf(await facade.explainReport(FACTS, { uiLanguage: 'en' })), 'device');
  assert.ok(!loaded.some((module) => NETWORK_MODULES.includes(module)));
});

test('with permission, the text is scrubbed of personal data before it is sent to the cloud', async () => {
  const { facade, calls, raw } = keeper('unavailable', { allowed: true });
  const answer = await facade.askAboutReport(PRIVATE, FACTS, { uiLanguage: 'en' });
  assert.equal(sourceOf(answer), 'cloud');
  const [request] = sent(calls);
  assert.equal(request?.mode, INFERENCE_MODE.ONLY_IN_CLOUD);
  assert.doesNotMatch(request?.text ?? '', /ana\.puig@example\.com|612 345 678/u);
  assert.match(request?.text ?? '', /\[correo eliminado\]/u);
  assert.equal(raw.FIREBASE_APPCHECK_DEBUG_TOKEN, CONFIG.appCheckDebugToken);
});

test('if the cleaner cannot be loaded, a cloud task sends nothing', async () => {
  const scrub = createScrubber(() => Promise.reject(new Error('the engine build is missing')));
  const { facade, calls } = keeper('unavailable', { allowed: true, scrub });
  assert.deepEqual(await facade.explainReport(FACTS, { uiLanguage: 'en' }), { off: 'failed' });
  assert.deepEqual(sent(calls), []);
});

test('if the cleaner cannot be loaded, a device task with the cloud as a net runs strictly on the device', async () => {
  const scrub = () => Promise.reject(new Error('no cleaner'));
  const { facade, calls } = keeper('available', { allowed: true, scrub });
  const answer = await facade.askAboutReport(PRIVATE, FACTS, { uiLanguage: 'en' });
  assert.equal(sourceOf(answer), 'device');
  assert.deepEqual(
    sent(calls).map(({ mode }) => mode),
    [INFERENCE_MODE.ONLY_ON_DEVICE],
  );
});

test('with permission and the model on the device, the cloud is a safety net and `source` follows the SDK', async () => {
  const { facade, calls } = keeper('available', { allowed: true, source: INFERENCE_SOURCE.IN_CLOUD });
  const answer = await facade.explainReport(FACTS, { uiLanguage: 'en' });
  assert.equal(sent(calls)[0]?.mode, INFERENCE_MODE.PREFER_ON_DEVICE);
  // The local model failed and the SDK answered from the cloud: the Keeper says so.
  assert.equal(sourceOf(answer), 'cloud');
});

test('a Catalan reader without the cloud gets a Spanish answer from the device, with the reason saying why', async () => {
  const { facade, calls } = keeper('available');
  const answer = await facade.explainReport(FACTS, { uiLanguage: 'ca' });
  assert.deepEqual(answer, {
    source: 'device',
    reason: 'language-fallback',
    text: 'An answer.',
  });
  const instruction = calls.find(({ name }) => name === 'getGenerativeModel')?.args[1];
  assert.match(JSON.stringify(instruction), /Write in Spanish/u);
});

test('Remote Config can switch the cloud off: cloud work stops, and from then on the state says "disabled"', async () => {
  const { facade } = keeper('unavailable', { allowed: true, remote: { keeper_cloud_enabled: 'false' } });
  // Until a task goes to the cloud, the state uses the in-code defaults: reading it fetches nothing.
  assert.deepEqual(await facade.keeperState(), { device: 'unavailable', cloud: 'ready' });
  assert.deepEqual(await facade.briefReport(FACTS, { uiLanguage: 'en' }), { off: 'disabled' });
  assert.deepEqual(await facade.keeperState(), { device: 'unavailable', cloud: 'disabled' });
});

test('with permission, reading the state creates no cloud app, no App Check and no Remote Config', async () => {
  const { facade, loaded, calls, raw } = keeper('available', { allowed: true });
  assert.deepEqual(await facade.keeperState(), { device: 'available', cloud: 'ready' });
  assert.ok(!loaded.some((module) => NETWORK_MODULES.includes(module)), loaded.join());
  assert.deepEqual(calls, []);
  assert.equal('FIREBASE_APPCHECK_DEBUG_TOKEN' in raw, false);
});

/** A Keeper whose cleaner withdraws the permission while it scrubs: the person changes their mind mid-task. */
function withdrawnWhileScrubbing(device: DeviceState) {
  let facade: ReturnType<typeof createKeeper> | undefined;
  const cleaner = createScrubber(() => import('../../src/seguridad/privacidad.ts'));
  const built = keeper(device, {
    allowed: true,
    scrub: async (text) => {
      await facade?.forbidCloud();
      return cleaner(text);
    },
  });
  facade = built.facade;
  return built;
}

test('a permission withdrawn while a cloud task scrubs its text sends nothing, and the cloud app is not created again', async () => {
  const { facade, calls, callsTo, raw } = withdrawnWhileScrubbing('unavailable');
  assert.deepEqual(await facade.explainReport(FACTS, { uiLanguage: 'en' }), { off: 'failed' });
  assert.deepEqual(sent(calls), []);
  assert.equal(callsTo('getGenerativeModel').length, 0);
  // The one cloud app (created to read Remote Config before the withdrawal) was deleted, and no other was created.
  assert.deepEqual(
    callsTo('initializeApp').map(({ args }) => args[1]),
    ['keeper-cloud'],
  );
  assert.equal(callsTo('deleteApp').length, 1);
  assert.equal('FIREBASE_APPCHECK_DEBUG_TOKEN' in raw, false);
});

test('a permission withdrawn while a device task with the cloud as a net scrubs runs it strictly on the device', async () => {
  const { facade, calls, callsTo } = withdrawnWhileScrubbing('available');
  assert.deepEqual(await facade.explainReport(FACTS, { uiLanguage: 'en' }), {
    source: 'device',
    reason: 'on-device-with-cloud-net',
    text: 'An answer.',
  });
  assert.deepEqual(
    sent(calls).map(({ mode }) => mode),
    [INFERENCE_MODE.ONLY_ON_DEVICE],
  );
  assert.equal(
    callsTo('initializeApp').filter(({ args }) => args[1] === 'keeper-cloud').length,
    1,
    'only the app that read Remote Config before the withdrawal',
  );
});

test('the permission is stored under its key, and withdrawing it erases the cloud app and its token', async () => {
  const { facade, stored, callsTo, raw } = keeper('unavailable');
  facade.allowCloud();
  assert.equal(stored.get(CONSENT_KEY), 'allowed');
  assert.equal(facade.cloudAllowed(), true);
  await facade.keeperState();
  assert.equal('FIREBASE_APPCHECK_DEBUG_TOKEN' in raw, false, 'reading the state creates nothing');
  assert.equal(sourceOf(await facade.explainReport(FACTS, { uiLanguage: 'en' })), 'cloud');
  assert.equal(raw.FIREBASE_APPCHECK_DEBUG_TOKEN, CONFIG.appCheckDebugToken);
  await facade.forbidCloud();
  assert.equal(stored.has(CONSENT_KEY), false);
  assert.equal(callsTo('deleteApp').length, 1);
  assert.equal('FIREBASE_APPCHECK_DEBUG_TOKEN' in raw, false);
  assert.deepEqual(await facade.keeperState(), { device: 'unavailable', cloud: 'needs-consent' });
});

test('a permission the storage cannot keep (blocked or full) lasts for this page, and withdrawing it ends it', async () => {
  const refuse = () => {
    throw new DOMException('The storage cannot be used.', 'QuotaExceededError');
  };
  const full = { getItem: () => null, setItem: refuse, removeItem: () => {} };
  const blocked = { getItem: refuse, setItem: refuse, removeItem: refuse };
  for (const storage of [full, blocked]) {
    const facade = createKeeper({
      firebase: createFirebase({ sdk: sdkDouble().sdk, scope: scopeDouble().scope }),
      loadConfig: async () => CONFIG,
      storage: () => storage,
      events: null,
    });
    assert.equal(facade.cloudAllowed(), false);
    facade.allowCloud();
    assert.equal(facade.cloudAllowed(), true);
    await facade.forbidCloud();
    assert.equal(facade.cloudAllowed(), false);
  }
});

test('an answer about the report is shown only as far as its figures are known; one invented is asked for again', async () => {
  const facts = 'Unemployment in the occupation: 3.2%.';
  const { facade, script, callsTo } = keeper('available', { text: 'Unemployment is 99% now.' });
  script.chunks = ['Unemployment is ', '9', '9% now.'];
  // The second attempt is not shown while it is written: it answers with the sheet's figure.
  script.wait = async () => {
    script.text = 'Unemployment is 3,2 % now.';
  };
  const shown: string[] = [];
  const answer = await facade.explainReport(facts, { uiLanguage: 'en', onChunk: (chunk) => shown.push(chunk) });
  assert.deepEqual(answer, { source: 'device', reason: 'on-device', text: 'Unemployment is 3,2 % now.' });
  assert.deepEqual(shown, ['Unemployment is '], 'the invented figure never reached the person');
  assert.equal(callsTo('generateContentStream').length + callsTo('generateContent').length, 2);
});

test('an answer that invents a figure twice is no answer, also for a question and in the cloud', async () => {
  const facts = 'Unemployment in the occupation: 3.2%.';
  for (const device of ['available', 'unavailable'] as const) {
    const { facade } = keeper(device, { allowed: true, text: 'Unemployment is 99% now.' });
    const asked = await facade.askAboutReport('How many are unemployed?', facts, { uiLanguage: 'en' });
    assert.deepEqual(asked, { off: 'failed' }, device);
    assert.deepEqual(await facade.briefReport(facts, { uiLanguage: 'en' }), { off: 'failed' }, device);
  }
});

test('a story keeps only what the person said: the card in their words, the engine text in Spanish', async () => {
  const text = JSON.stringify({
    language: 'en',
    occupation: 'Nurse',
    occupation_es: 'Enfermero',
    workplace: 'a hospital',
    workplace_es: 'un hospital',
    tasks: [
      { task_es: 'Administrar medicamentos', quote: 'I give patients their medication' },
      { task_es: 'Dirigir el hospital', quote: 'I run the whole hospital' },
    ],
  });
  const { facade } = keeper('available', { text });
  const story = 'I am a nurse in a hospital and I give patients their medication.';
  assert.deepEqual(await facade.interpretStory(story, { uiLanguage: 'en' }), {
    source: 'device',
    reason: 'on-device',
    language: 'en',
    occupation: 'Nurse',
    workplace: 'a hospital',
    tasks: ['I give patients their medication'],
    engineText: 'Enfermero en un hospital. Administrar medicamentos.',
  });
});

test('the marked tasks come back as the official identifiers, in the official order', async () => {
  const { facade } = keeper('available', { text: '{"mentioned":[3,1,9]}' });
  const official = [
    { id: 'a', text: 'Drive' },
    { id: 'b', text: 'Sell tickets' },
    { id: 'c', text: 'Check the vehicle' },
  ];
  assert.deepEqual(await facade.matchTasks(['I drive'], official), {
    source: 'device',
    reason: 'on-device',
    ids: ['a', 'c'],
  });
  assert.deepEqual(await facade.matchTasks([], official), { off: 'failed' });
});
