// The two course-advice tasks of the Keeper (web/scripts/keeper/courses.js and keeper.js). It fixes the closed list
// (only courses of the list the engine found, at most three and without repeats), that a reason citing a figure or a
// price its course's sheet does not have is dropped while the course stays, that the search parameters keep only the
// admitted values, and the route: the device when Gemini Nano is ready, the cloud only with permission and with the
// text scrubbed, and never a reason in another language than the person's.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { KeeperConfig } from '../../web/scripts/keeper/config.js';
import { advisePrompt, MAX_PICKS, readAdvice, readSearch, searchPrompt } from '../../web/scripts/keeper/courses.js';
import { createFirebase } from '../../web/scripts/keeper/firebase.js';
import { CONSENT_KEY, createKeeper } from '../../web/scripts/keeper/keeper.js';
import { createScrubber } from '../../web/scripts/keeper/privacy.js';
import { type DeviceState, decideRoute } from '../../web/scripts/keeper/routing.js';
import { INFERENCE_SOURCE, scopeDouble, sdkDouble } from './sdk-double.ts';

const CONFIG: KeeperConfig = {
  firebase: { apiKey: 'test-key', projectId: 'test-project', appId: 'test-app' },
  appCheckDebugToken: 'test-debug-token',
};
const COURSES = [
  { id: 'a', sheet: 'IA para escribir en el trabajo. Format: Online · Pace: At your own pace. Length: 6 h published' },
  { id: 'b', sheet: 'Competencias digitales en salud. Format: Online. Length: 10 h published' },
  { id: 'c', sheet: 'IA generativa: primeros pasos. Format: In person. Length: 4 h published' },
  { id: 'd', sheet: 'Hojas de cálculo. Format: Online. Length: 20 h published' },
];
const FOUND = { occupation: 'Nurse', tasks: ['Write care notes'], courses: COURSES };
const REQUEST = "I'd like to use AI to write my care notes faster, but I only have evenings.";
const ADVICE = {
  lead: 'I found two free courses that fit your evenings and your notes.',
  picks: [
    { course: 1, why: 'It teaches the drafting of notes and you can do its 6 h at night' },
    { course: 2, why: 'It covers records in a clinical setting' },
  ],
};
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

test('only courses of the list count: numbers outside it, repeats and a fourth pick are dropped', () => {
  const picks = [
    { course: 3, why: 'A short start if you have never used these tools' },
    { course: 9, why: 'Invented' },
    { course: 0, why: 'Invented' },
    { course: '2', why: 'Not a number' },
    { course: 3, why: 'The same course again' },
    { course: 1, why: 'It teaches the drafting of notes' },
    { course: 2, why: 'It covers records in a clinical setting' },
    { course: 4, why: 'A fourth course' },
  ];
  const advice = readAdvice(JSON.stringify({ lead: 'Three courses fit what you asked', picks }), COURSES);
  assert.deepEqual(
    advice?.picks.map(({ id }) => id),
    ['c', 'a', 'b'],
  );
  assert.equal(advice?.lead, 'Three courses fit what you asked.');
  // Not advice at all: no JSON, or no list of picks.
  assert.equal(readAdvice('I would pick the first one.', COURSES), null);
  assert.equal(readAdvice('{"lead": "None"}', COURSES), null);
  // An empty list is the model saying that nothing fits: no lead is shown without courses.
  assert.deepEqual(readAdvice('{"lead": "Nothing fits", "picks": []}', COURSES), { lead: null, picks: [] });
});

test('a reason that cites a figure, a price or an address its sheet does not have is dropped; the course stays', () => {
  const picks = [
    { course: 1, why: 'Its 6 h fit your evenings' },
    { course: 2, why: 'It takes only 3 h a week' },
    { course: 3, why: 'It costs nothing, not even the 50 € certificate' },
    { course: 4, why: 'Sign up at www.example.com tonight' },
  ];
  const advice = readAdvice(JSON.stringify({ lead: 'You can start with 2 courses this week', picks }), COURSES);
  assert.deepEqual(advice?.picks, [
    { id: 'a', why: 'Its 6 h fit your evenings.' },
    { id: 'b', why: null },
    { id: 'c', why: null },
  ]);
  // The lead may only cite what the chosen courses' sheets say.
  assert.equal(advice?.lead, null);
  const offVoice = readAdvice(
    JSON.stringify({ lead: 'Great news!', picks: [{ course: 1, why: '**Perfect**' }] }),
    COURSES,
  );
  assert.deepEqual(offVoice, { lead: null, picks: [{ id: 'a', why: null }] });
});

test('the advice prompt carries the request, the report and the numbered sheets, and bounds the number', () => {
  const prompt = advisePrompt(REQUEST, FOUND, 'en');
  assert.match(prompt.system, /at most three/u);
  assert.match(prompt.system, /Write in English\./u);
  assert.match(prompt.user, /care notes faster/u);
  assert.match(prompt.user, /Occupation: Nurse/u);
  assert.match(prompt.user, /Tasks: Write care notes/u);
  assert.match(prompt.user, /\n4\. Hojas de cálculo/u);
  const schema = prompt.schema as {
    properties: { picks: { maxItems: number; items: { properties: { course: unknown } } } };
  };
  assert.equal(schema.properties.picks.maxItems, MAX_PICKS);
  assert.deepEqual(schema.properties.picks.items.properties.course, {
    type: 'integer',
    minimum: 1,
    maximum: COURSES.length,
  });
});

test('the search parameters keep only admitted values and keywords that look like words', () => {
  assert.deepEqual(
    readSearch(
      JSON.stringify({
        words: ['escritura', 'IA', 'notas', '<script>', 'escritura'],
        mode: 'online',
        pace: 'self-paced',
      }),
    ),
    { words: ['escritura', 'IA', 'notas'], mode: 'online', pace: 'self-paced' },
  );
  assert.deepEqual(readSearch(JSON.stringify({ words: 'notas', mode: 'by mail', pace: 'tomorrow' })), {
    words: [],
    mode: 'any',
    pace: 'any',
  });
  assert.equal(readSearch('online, evenings'), null);
  assert.match(searchPrompt(REQUEST).user, /only have evenings/u);
});

test('route: the device when Gemini Nano is ready; the cloud only with permission; never a reason in Spanish for Catalan', () => {
  const route = (task: 'search' | 'advise', outputLanguage: string, device: DeviceState, cloud = NO_PERMISSION) =>
    decideRoute({ task, outputLanguage, chars: 2500, device, cloud });
  assert.deepEqual(route('advise', 'en', 'available'), {
    route: 'device',
    mode: 'ONLY_ON_DEVICE',
    reason: 'on-device',
    outputLanguage: 'en',
  });
  assert.equal(route('search', 'es', 'available').mode, 'ONLY_ON_DEVICE');
  assert.equal(route('advise', 'en', 'unavailable').mode, null);
  assert.equal(route('search', 'es', 'unavailable').mode, null);
  // Catalan: without permission the reasons are not written at all (the box shows the engine's courses); with it,
  // they are written in the cloud, in Catalan.
  assert.deepEqual(route('advise', 'ca', 'available'), { route: 'ask-consent', mode: null, reason: 'needs-consent' });
  assert.deepEqual(route('advise', 'ca', 'available', ALL_CLEAR), {
    route: 'cloud',
    mode: 'ONLY_IN_CLOUD',
    reason: 'language-needs-cloud',
    outputLanguage: 'ca',
  });
});

test('on the device, without permission: the request is read and the courses chosen, strictly on the device', async () => {
  const searching = keeper('available', { text: '{"words": ["notas"], "mode": "online", "pace": "self-paced"}' });
  assert.deepEqual(await searching.facade.searchCourses(REQUEST, { uiLanguage: 'en' }), {
    source: 'device',
    reason: 'on-device',
    words: ['notas'],
    mode: 'online',
    pace: 'self-paced',
  });
  assert.deepEqual(
    searching.sent().map(({ mode }) => mode),
    ['only_on_device'],
  );
  const advising = keeper('available', { text: JSON.stringify(ADVICE) });
  assert.deepEqual(await advising.facade.adviseCourses(REQUEST, FOUND, { uiLanguage: 'en' }), {
    source: 'device',
    reason: 'on-device',
    lead: 'I found two free courses that fit your evenings and your notes.',
    picks: [
      { id: 'a', why: 'It teaches the drafting of notes and you can do its 6 h at night.' },
      { id: 'b', why: 'It covers records in a clinical setting.' },
    ],
  });
  assert.equal(advising.sent()[0]?.mode, 'only_on_device');
});

test('in the cloud, with permission: the request is scrubbed before it is sent', async () => {
  const { facade, sent } = keeper('unavailable', {
    allowed: true,
    text: JSON.stringify(ADVICE),
    source: INFERENCE_SOURCE.IN_CLOUD,
  });
  const request = `${REQUEST} Write to me at ana.puig@example.com or call 612 345 678.`;
  const advice = await facade.adviseCourses(request, FOUND, { uiLanguage: 'en' });
  assert.equal('source' in advice && advice.source, 'cloud');
  const [sentRequest] = sent();
  assert.equal(sentRequest?.mode, 'only_in_cloud');
  assert.ok(!sentRequest?.text.includes('ana.puig@example.com'), sentRequest?.text);
  assert.ok(!sentRequest?.text.includes('612 345 678'), sentRequest?.text);
});

test('without a model and without permission, nothing is sent: both tasks ask for the permission first', async () => {
  const { facade, sent } = keeper('unavailable', { text: JSON.stringify(ADVICE) });
  assert.deepEqual(await facade.searchCourses(REQUEST, { uiLanguage: 'en' }), { off: 'needs-consent' });
  assert.deepEqual(await facade.adviseCourses(REQUEST, FOUND, { uiLanguage: 'en' }), { off: 'needs-consent' });
  assert.deepEqual(sent(), []);
});

test('in Catalan on the device and without permission, no reason is written: nothing is generated', async () => {
  const { facade, sent } = keeper('available', { text: JSON.stringify(ADVICE) });
  assert.deepEqual(await facade.adviseCourses(REQUEST, FOUND, { uiLanguage: 'ca' }), { off: 'needs-consent' });
  assert.deepEqual(sent(), []);
});

test('an empty request, an empty list or an answer that is not advice is a failure, never a course', async () => {
  const { facade } = keeper('available', { text: 'The first course is great.' });
  assert.deepEqual(await facade.adviseCourses('  ', FOUND, { uiLanguage: 'en' }), { off: 'failed' });
  assert.deepEqual(await facade.adviseCourses(REQUEST, { ...FOUND, courses: [] }, { uiLanguage: 'en' }), {
    off: 'failed',
  });
  assert.deepEqual(await facade.adviseCourses(REQUEST, FOUND, { uiLanguage: 'en' }), { off: 'failed' });
  assert.deepEqual(await facade.searchCourses(REQUEST, { uiLanguage: 'en' }), { off: 'failed' });
});
