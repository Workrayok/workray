// The full briefing (web/scripts/keeper/briefing.js) end to end: the real router, the real gateway over the SDK
// double (sdk-double.ts) and a real nurse's report built by the engine (pruebas/ayudas/informe-contexto.ts). It fixes
// where the briefing is written, that on the device each section is one single-turn request with only its own facts,
// that a section which does not pass its check is asked for once more and then written with its fixed text, and that
// the part number moves on only when a part is finished. The three dictionaries are checked at the end; the line
// under the button, in ui-briefing.test.ts.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { briefingSections } from '../../web/scripts/keeper/briefing.js';
import type { KeeperConfig } from '../../web/scripts/keeper/config.js';
import { factsFromReport } from '../../web/scripts/keeper/facts.js';
import { createFirebase } from '../../web/scripts/keeper/firebase.js';
import { CONSENT_KEY, createKeeper } from '../../web/scripts/keeper/keeper.js';
import type { DeviceState } from '../../web/scripts/keeper/routing.js';
import { caso } from '../ayudas/informe-contexto.ts';
import { INFERENCE_MODE, scopeDouble, sdkDouble } from './sdk-double.ts';

const CONFIG: KeeperConfig = {
  firebase: { apiKey: 'test-key', projectId: 'test-project', appId: 'test-app' },
  appCheckDebugToken: 'test-debug-token',
};
/** A section that passes its check: no figure at all. */
const GOOD = 'A part without figures.';
/** A section that does not: a figure that is in no report. */
const INVENTED = 'About 987654 people do this work.';
/** The nurse's report has data for every section. */
const SECTIONS = ['occupation', 'tasks', 'market', 'ai-at-work', 'closing'];

/** A nurse's brief report, as the engine builds it. */
function nurse() {
  return caso(undefined, 'es', '2221').breve;
}

/** A Keeper over the SDK double. `answers` are what the model writes, one per request, in order. */
function keeper(device: DeviceState, { allowed = false, online = false, answers = [] as string[] } = {}) {
  const double = sdkDouble();
  Object.defineProperty(double.script, 'text', { get: () => answers.shift() ?? GOOD });
  const stored = new Map<string, string>(allowed ? [[CONSENT_KEY, 'allowed']] : []);
  const facade = createKeeper({
    firebase: createFirebase({ sdk: double.sdk, scope: scopeDouble().scope }),
    loadConfig: async () => CONFIG,
    scrub: async (text) => ({ text }),
    availability: async () => device,
    storage: () => ({
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => void stored.set(key, value),
      removeItem: (key: string) => void stored.delete(key),
    }),
    online: () => online,
    events: null,
  });
  /** What the model received in each request, and in which inference mode. */
  const requests = () =>
    double.callsTo('generateContent').map(({ args }) => ({ text: args[0], mode: (args[1] as { mode: string }).mode }));
  return { facade, requests };
}

/** The options of a briefing of the nurse's report, in English, with a fixed text that names its section. */
function options(extra: Record<string, unknown> = {}) {
  return { uiLanguage: 'en', report: nurse(), fixedPart: (section: string) => `[fixed ${section}]`, ...extra };
}

test('route: the device offline with the model ready; the cloud with permission and a connection', async () => {
  assert.deepEqual(await keeper('available', { allowed: true }).facade.briefingRoute('en'), { route: 'device' });
  // The person chose "On this device" (no cloud permission), with a connection: still the device.
  assert.deepEqual(await keeper('available', { online: true }).facade.briefingRoute('en'), { route: 'device' });
  assert.deepEqual(await keeper('available', { allowed: true, online: true }).facade.briefingRoute('en'), {
    route: 'cloud',
  });
});

test('route: without the model and without a connection it is not offered, with the reason', async () => {
  assert.deepEqual(await keeper('unavailable', { allowed: true }).facade.briefingRoute('en'), { off: 'offline' });
  assert.deepEqual(await keeper('unavailable', { allowed: true }).facade.briefReport('Facts.', options()), {
    off: 'offline',
  });
});

test('route: in Catalan without a connection it is not offered on the device, with the reason', async () => {
  assert.deepEqual(await keeper('available', { allowed: true }).facade.briefingRoute('ca'), { off: 'language' });
  // With a connection and no permission yet, the cloud can write it in Catalan: the Keeper asks.
  assert.deepEqual(await keeper('available', { online: true }).facade.briefingRoute('ca'), { off: 'needs-consent' });
});

test('on the device, each section is one single-turn request with only its own facts', async () => {
  const { facade, requests } = keeper('available');
  const result = await facade.briefReport(factsFromReport(nurse(), 'en'), options());
  assert.deepEqual(
    briefingSections(nurse(), 'en').map(({ id }) => id),
    SECTIONS,
  );
  assert.deepEqual(result, {
    source: 'device',
    reason: 'document-in-parts',
    text: Array(SECTIONS.length).fill(GOOD).join('\n\n'),
  });
  const sent = requests();
  assert.equal(sent.length, SECTIONS.length, 'one request per section, no conversation');
  assert.ok(sent.every(({ text, mode }) => typeof text === 'string' && mode === INFERENCE_MODE.ONLY_ON_DEVICE));
  const [occupation, tasks, market, atWork] = sent.map(({ text }) => String(text));
  assert.match(String(occupation), /Exposure to generative AI/u);
  assert.doesNotMatch(String(occupation), /This person's tasks|Job market/u);
  assert.match(String(tasks), /This person's tasks/u);
  assert.doesNotMatch(String(tasks), /Job market|People who say they use/u);
  assert.match(String(market), /Job market in Catalonia/u);
  assert.doesNotMatch(String(market), /This person's tasks|Exposure to generative AI/u);
  assert.match(String(atWork), /People who say they use generative AI/u);
  assert.doesNotMatch(String(atWork), /Job market|This person's tasks/u);
  // No section carries the whole sheet.
  const whole = factsFromReport(nurse(), 'en').length;
  assert.ok(sent.every(({ text }) => String(text).length < whole));
});

test('a section that fails its check is asked for once more, then written with its fixed text, and said', async () => {
  const { facade, requests } = keeper('available', { answers: [INVENTED, INVENTED] });
  const result = await facade.briefReport(factsFromReport(nurse(), 'en'), options());
  assert.equal(requests().length, SECTIONS.length + 1, 'the failing section is asked for twice, no more');
  assert.deepEqual(result, {
    source: 'device',
    reason: 'document-in-parts',
    text: ['[fixed occupation]', ...Array(SECTIONS.length - 1).fill(GOOD)].join('\n\n'),
    fixed: ['occupation'],
  });
  // A second attempt that passes is kept: nothing is fixed.
  const second = keeper('available', { answers: [INVENTED, GOOD] });
  const kept = await second.facade.briefReport(factsFromReport(nurse(), 'en'), options());
  assert.equal(second.requests().length, SECTIONS.length + 1);
  assert.equal('fixed' in kept, false);
});

test('the part number moves on only when the previous part is finished, and each part arrives once', async () => {
  const { facade, requests } = keeper('available');
  const events: string[] = [];
  await facade.briefReport(
    factsFromReport(nurse(), 'en'),
    options({
      onPart: (part: number, parts: number) => events.push(`part ${part} of ${parts} after ${requests().length}`),
      onChunk: () => events.push(`text after ${requests().length}`),
    }),
  );
  assert.deepEqual(
    events,
    SECTIONS.flatMap((_section, index) => [
      `part ${index + 1} of ${SECTIONS.length} after ${index}`,
      `text after ${index + 1}`,
    ]),
  );
});

test('with permission and a connection, the briefing is one request in the cloud, as before', async () => {
  const { facade, requests } = keeper('available', { allowed: true, online: true });
  const result = await facade.briefReport(factsFromReport(nurse(), 'en'), options());
  assert.deepEqual(result, { source: 'cloud', reason: 'long-document', text: GOOD });
  assert.equal(requests().length, 1);
  // A report received from another device has no sheet to split: on the device it is too long.
  const offline = keeper('available');
  assert.deepEqual(await offline.facade.briefReport('Painted report text.', options({ report: undefined })), {
    off: 'too-long',
  });
});

test('the new texts exist in the three languages, with the AI named by {ia} and the part numbers', async () => {
  const dictionaries = await Promise.all(
    ['en', 'es', 'ca'].map(async (language) => (await import(`../../web/idiomas/${language}/keeper.js`)).TEXTOS_KEEPER),
  );
  const ours = (dictionary: Record<string, string>) =>
    Object.keys(dictionary)
      .filter((key) => /^keeper\.(panel\.briefing|briefing|off)\./u.test(key))
      .sort();
  const [english] = dictionaries;
  for (const dictionary of dictionaries) {
    assert.deepEqual(ours(dictionary), ours(english));
    for (const section of SECTIONS) {
      assert.match(dictionary[`keeper.briefing.fixed.${section}`], /\{ia\}/u);
    }
    assert.match(dictionary['keeper.panel.briefing.part'], /\{part\}.*\{parts\}/u);
    assert.ok(ours(dictionary).every((key) => !/Keeper|Workray AI|Lightkeeper/u.test(dictionary[key])));
  }
  assert.ok(ours(english).includes('keeper.off.language'));
});
