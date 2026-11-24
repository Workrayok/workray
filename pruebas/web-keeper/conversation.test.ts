// The two conversation tasks of the Keeper (web/scripts/keeper/conversation.js and keeper.js): saying the engine's
// question like a person and mapping a free answer to one of its options. It fixes the closed list (only an option of
// the question counts; anything else is "not sure" or nothing at all), the checks on a wording, and the route: the
// device when Gemini Nano is ready, the cloud only with permission and with the text scrubbed, never the cloud without
// permission, and never a question in another language than the person's.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { KeeperConfig } from '../../web/scripts/keeper/config.js';
import { mustName, phrasePrompt, readChoice, readPhrased, readPrompt } from '../../web/scripts/keeper/conversation.js';
import { createFirebase } from '../../web/scripts/keeper/firebase.js';
import { CONSENT_KEY, createKeeper } from '../../web/scripts/keeper/keeper.js';
import { createScrubber } from '../../web/scripts/keeper/privacy.js';
import { type DeviceState, decideRoute } from '../../web/scripts/keeper/routing.js';
import { INFERENCE_SOURCE, scopeDouble, sdkDouble } from './sdk-double.ts';

const CONFIG: KeeperConfig = {
  firebase: { apiKey: 'test-key', projectId: 'test-project', appId: 'test-app' },
  appCheckDebugToken: 'test-debug-token',
};
const OPTIONS = [
  { id: 'si', text: 'Yes' },
  { id: 'a_veces', text: 'Sometimes' },
  { id: 'no', text: 'No' },
  { id: 'no_lo_se', text: 'Not sure' },
];
const ASKED = {
  question: 'Do you coordinate the rest of the team?',
  options: OPTIONS,
  story: 'I work nights as a nurse on a hospital ward with 12 beds.',
};
const PHRASED = 'Thanks, that helps a lot. On your night shifts, are you the one who coordinates the rest of the team?';
const ALL_CLEAR = { configured: true, allowed: true, online: true, enabled: true };
const NO_PERMISSION = { ...ALL_CLEAR, allowed: false };

/** A Keeper over the SDK double, with the engine's real personal-data cleaner. */
function keeper(device: DeviceState, { allowed = false, text = '{}', source = '' } = {}) {
  const double = sdkDouble({ text, ...(source ? { source } : {}) });
  const { scope } = scopeDouble();
  const stored = new Map<string, string>(allowed ? [[CONSENT_KEY, 'allowed']] : []);
  const facade = createKeeper({
    firebase: createFirebase({ sdk: double.sdk, scope }),
    loadConfig: async () => CONFIG,
    scrub: createScrubber(() => import('../../src/seguridad/privacidad.ts')),
    availability: async () => device,
    storage: () => ({
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => void stored.set(key, value),
      removeItem: (key: string) => void stored.delete(key),
    }),
    online: () => true,
    events: null,
  });
  const sent = () =>
    double.calls
      .filter(({ name }) => name === 'generateContent' || name === 'generateContentStream')
      .map(({ args }) => ({ text: String(args[0]), mode: (args[1] as { mode: string }).mode }));
  return { facade, sent };
}

test('a free answer counts only as one option of the closed list: good, ambiguous, empty and invented answers', () => {
  assert.equal(readChoice('{"choice": 2}', OPTIONS), 'a_veces');
  assert.equal(readChoice('```json\n{"choice": 4}\n```', OPTIONS), 'no_lo_se');
  // Ambiguous: the model is not sure, so the Keeper does not decide.
  assert.equal(readChoice('{"choice": 0}', OPTIONS), null);
  // Empty or not JSON: not an answer at all.
  for (const answer of ['', '{}', 'Sometimes', '{"choice": null}']) {
    assert.equal(readChoice(answer, OPTIONS), undefined, answer);
  }
  // Invented: a number outside the list, a fraction, a negative, or the option's name instead of its number.
  for (const answer of ['{"choice": 5}', '{"choice": 1.5}', '{"choice": -1}', '{"choice": "a_veces"}']) {
    assert.equal(readChoice(answer, OPTIONS), undefined, answer);
  }
});

test('the read prompt numbers the options in the engine order and bounds the number with the schema', () => {
  const prompt = readPrompt(ASKED, 'Sometimes, when the supervisor is off.');
  assert.match(prompt.user, /1\. Yes\n2\. Sometimes\n3\. No\n4\. Not sure/);
  assert.match(prompt.user, /when the supervisor is off/);
  assert.deepEqual(prompt.schema, {
    type: 'object',
    properties: { choice: { type: 'integer', minimum: 0, maximum: OPTIONS.length } },
    required: ['choice'],
  });
});

test('a wording passes only as one question, in the product voice, without figures the model did not read', () => {
  const read = phrasePrompt(ASKED, 'en').user;
  assert.equal(readPhrased(JSON.stringify({ question: PHRASED }), read), PHRASED);
  // The figure is in the story: it may be repeated.
  const withFigure = 'On a ward with 12 beds, do you coordinate the rest of the team?';
  assert.equal(readPhrased(JSON.stringify({ question: withFigure }), read), withFigure);
  for (const question of [
    'On your night shifts, do you coordinate the team? And do you train new nurses?',
    'Do you coordinate the rest of the team.',
    'Great! Do you coordinate the rest of the team?',
    'With 30 people, do you coordinate the rest of the team?',
    '**Do you coordinate the rest of the team?**',
    '¿?',
    `${'Thanks for telling me all of this. '.repeat(10)}Do you coordinate the team?`,
  ]) {
    assert.equal(readPhrased(JSON.stringify({ question }), read), null, question);
  }
  assert.equal(readPhrased('not json', read), null);
});

test('a choice among occupations stays a choice: the wording names every one of them, or the engine question is shown', () => {
  const asked = {
    question: 'Which of these is your work?',
    options: [
      { id: 'a', text: 'Transport Clerks', named: true },
      { id: 'b', text: 'Trade Brokers', named: true },
      { id: 'otra', text: 'Something else' },
      { id: 'no-se', text: 'I don’t know' },
    ],
    story: 'I work at the port. I check containers and talk to the ship crews.',
  };
  assert.deepEqual(mustName(asked.options), ['Transport Clerks', 'Trade Brokers']);
  const prompt = phrasePrompt(asked, 'en');
  assert.match(prompt.user, /MUST NAME EACH OF THESE[^\n]*\nTransport Clerks\nTrade Brokers/u);
  const named = mustName(asked.options);
  // What Gemini Nano wrote on 23/11: a yes or no about one of them. It is not the engine's question.
  const aboutOne = 'Given that you check containers at the port, would you describe your role as Transport Clerks?';
  assert.equal(readPhrased(JSON.stringify({ question: aboutOne }), prompt.user, named), null);
  const both = 'At the port, is your work closer to transport clerks or to trade brokers?';
  assert.equal(readPhrased(JSON.stringify({ question: both }), prompt.user, named), both);
  // A question with yes, no or a scale names no options: nothing is required.
  assert.deepEqual(mustName(OPTIONS), []);
  assert.doesNotMatch(phrasePrompt(ASKED, 'en').user, /MUST NAME/u);
});

test('the phrase prompt carries the story, the question and the options in one turn, in the person language', () => {
  const prompt = phrasePrompt(ASKED, 'es');
  assert.match(prompt.system, /Write in Spanish\.$/);
  // The story is repeated as one line, without its final period.
  for (const part of [ASKED.story.replace(/\.$/u, ''), ASKED.question, '4. Not sure']) {
    assert.ok(prompt.user.includes(part), part);
  }
});

test('route: the device when Gemini Nano is ready; the cloud only with permission; never a question in Spanish for Catalan', () => {
  const route = (task: 'phrase' | 'read', outputLanguage: string, device: DeviceState, cloud = NO_PERMISSION) =>
    decideRoute({ task, outputLanguage, chars: 900, device, cloud });
  assert.deepEqual(route('phrase', 'en', 'available'), {
    route: 'device',
    mode: 'ONLY_ON_DEVICE',
    reason: 'on-device',
    outputLanguage: 'en',
  });
  assert.equal(route('read', 'en', 'available').mode, 'ONLY_ON_DEVICE');
  // Without a model and without permission, nothing runs: there is no cloud mode to fall into.
  assert.equal(route('phrase', 'en', 'unavailable').mode, null);
  assert.equal(route('read', 'en', 'unavailable').mode, null);
  // Catalan: the device does not write it. Without permission the question is not phrased at all (the engine's own
  // words are shown); with permission it is written in the cloud, in Catalan.
  assert.deepEqual(route('phrase', 'ca', 'available'), { route: 'ask-consent', mode: null, reason: 'needs-consent' });
  assert.deepEqual(route('phrase', 'ca', 'available', ALL_CLEAR), {
    route: 'cloud',
    mode: 'ONLY_IN_CLOUD',
    reason: 'language-needs-cloud',
    outputLanguage: 'ca',
  });
  // The report tasks keep their fallback: only the conversation refuses to switch language.
  assert.equal(
    decideRoute({ task: 'ask', outputLanguage: 'ca', chars: 900, device: 'available', cloud: NO_PERMISSION }).reason,
    'language-fallback',
  );
});

test('on the device, without permission: the question is phrased and the answer read, strictly on the device', async () => {
  const phrasing = keeper('available', { text: JSON.stringify({ question: PHRASED }) });
  assert.deepEqual(await phrasing.facade.phraseQuestion(ASKED, { uiLanguage: 'en' }), {
    source: 'device',
    reason: 'on-device',
    text: PHRASED,
  });
  assert.deepEqual(
    phrasing.sent().map(({ mode }) => mode),
    ['only_on_device'],
  );
  const reading = keeper('available', { text: '{"choice": 2}' });
  assert.deepEqual(
    await reading.facade.readAnswer('Sometimes, when the supervisor is off.', ASKED, { uiLanguage: 'en' }),
    {
      source: 'device',
      reason: 'on-device',
      option: 'a_veces',
    },
  );
  assert.equal(reading.sent()[0]?.mode, 'only_on_device');
});

test('in the cloud, with permission: the free answer is scrubbed before it is sent', async () => {
  const { facade, sent } = keeper('unavailable', {
    allowed: true,
    text: '{"choice": 1}',
    source: INFERENCE_SOURCE.IN_CLOUD,
  });
  const answer = 'Yes. Write to me at ana.puig@example.com or call 612 345 678.';
  assert.deepEqual(await facade.readAnswer(answer, ASKED, { uiLanguage: 'en' }), {
    source: 'cloud',
    reason: 'no-device-model',
    option: 'si',
  });
  const [request] = sent();
  assert.equal(request?.mode, 'only_in_cloud');
  assert.ok(!request?.text.includes('ana.puig@example.com'), request?.text);
  assert.ok(!request?.text.includes('612 345 678'), request?.text);
});

test('without a model and without permission, nothing is sent: both tasks ask for the permission first', async () => {
  const { facade, sent } = keeper('unavailable', { text: '{"choice": 1}' });
  assert.deepEqual(await facade.readAnswer('Yes', ASKED, { uiLanguage: 'en' }), { off: 'needs-consent' });
  assert.deepEqual(await facade.phraseQuestion(ASKED, { uiLanguage: 'en' }), { off: 'needs-consent' });
  assert.deepEqual(sent(), []);
});

test('in Catalan on the device and without permission, the question is not phrased: nothing is generated', async () => {
  const { facade, sent } = keeper('available', { text: JSON.stringify({ question: PHRASED }) });
  assert.deepEqual(await facade.phraseQuestion(ASKED, { uiLanguage: 'ca' }), { off: 'needs-consent' });
  assert.deepEqual(sent(), []);
});

test('an invented option, a wording that fails its checks or an empty answer is a failure, never a decision', async () => {
  const invented = keeper('available', { text: '{"choice": 9}' });
  assert.deepEqual(await invented.facade.readAnswer('Maybe', ASKED, { uiLanguage: 'en' }), { off: 'failed' });
  const unsure = keeper('available', { text: '{"choice": 0}' });
  assert.deepEqual(await unsure.facade.readAnswer('Hmm', ASKED, { uiLanguage: 'en' }), {
    source: 'device',
    reason: 'on-device',
    option: null,
  });
  const offVoice = keeper('available', { text: JSON.stringify({ question: 'Great! Do you lead the team?' }) });
  assert.deepEqual(await offVoice.facade.phraseQuestion(ASKED, { uiLanguage: 'en' }), { off: 'failed' });
  const empty = keeper('available', { text: '{"choice": 1}' });
  assert.deepEqual(await empty.facade.readAnswer('   ', ASKED, { uiLanguage: 'en' }), { off: 'failed' });
  assert.deepEqual(empty.sent(), []);
});
