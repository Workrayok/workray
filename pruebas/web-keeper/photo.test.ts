// A photo of a CV or a job offer (web/scripts/keeper/photo.js), through the facade: the real router, the SDK double
// and the engine's real personal-data cleaner. It fixes the promise of the step: the photo is read through Firebase
// AI Logic by the device-only app in ONLY_ON_DEVICE mode, whatever the cloud permission, and the cloud app is never
// created for it; without the on-device model it is not read at all and nothing reaches the SDK; only JPEG and PNG up
// to the maximum size are read; what the model writes is scrubbed before the person sees it; a reading can be
// stopped through its signal; and the photo is never written to any storage of the browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { KeeperConfig } from '../../web/scripts/keeper/config.js';
import { createFirebase } from '../../web/scripts/keeper/firebase.js';
import { CONSENT_KEY, createKeeper } from '../../web/scripts/keeper/keeper.js';
import {
  checkPhoto,
  MAX_PHOTO_BYTES,
  MAX_PHOTO_MB,
  PHOTO_FORMATS,
  photoInstruction,
  readPhotoText,
} from '../../web/scripts/keeper/photo.js';
import { createScrubber } from '../../web/scripts/keeper/privacy.js';
import { type DeviceState, decideRoute } from '../../web/scripts/keeper/routing.js';
import { INFERENCE_MODE, type SdkCall, scopeDouble, sdkDouble } from './sdk-double.ts';

const CONFIG: KeeperConfig = {
  firebase: { apiKey: 'test-key', projectId: 'test-project', appId: 'test-app' },
  appCheckDebugToken: 'test-debug-token',
};
/** Bytes written in base64, the way a `data:` address of each format begins. */
const bytes = (base64: string) => Uint8Array.from(atob(base64), (letter) => letter.charCodeAt(0));
/** The first bytes of a JPEG (FF D8 FF E0 00 10) and of a PNG (89 50 4E 47 0D 0A 1A 0A 00). */
const JPEG = bytes('/9j/4AAQ');
const PNG = bytes('iVBORw0KGgoA');
const PDF = new TextEncoder().encode('%PDF-1.7');
const GIF = new TextEncoder().encode('GIF89a');
const BYTES_PER_MB = 1_048_576;
/** The lines of the reading of ANSWER: its title and its three tasks. */
const LINES_READ = 4;
/** When the test stops the reading: soon after it started. */
const STOP_AFTER_MS = 5;
/** What Gemini Nano wrote for the invented CV of prueba-imagen.js, with a phone and an email that slipped through. */
const ANSWER = [
  'Enfermera de planta',
  '- Administración de medicación y control de constantes vitales',
  '- Registro de la historia clínica y notas de enfermería',
  '* Coordinación del equipo de auxiliares. Contacto: 612 345 678, laura.ficticia@example.com',
].join('\n');

/** A file with these first bytes and this declared type. */
function photo(head: Uint8Array, type: string, size = head.length): File {
  const body = new Uint8Array(size);
  body.set(head.slice(0, size));
  return new File([body], 'photo', { type });
}

/** Every way the cloud can be: none of them may ever change where a photo is read. */
const CLOUDS = [false, true].flatMap((configured) =>
  [false, true].flatMap((allowed) =>
    [false, true].flatMap((online) => [false, true].map((enabled) => ({ configured, allowed, online, enabled }))),
  ),
);

/** What the SDK was asked to build for a reading: its parameters, and the create options of its Prompt API session. */
type Built = {
  mode: string;
  inCloudParams?: unknown;
  onDeviceParams: { createOptions: Record<string, unknown>; promptOptions: unknown };
};
/** The models the SDK built, in order. */
const built = (calls: SdkCall[]) =>
  calls.filter((call) => call.name === 'getGenerativeModel').map((call) => call.args[1] as Built);

/** A Keeper with the cloud allowed and configured, so that nothing but the photo rule keeps the photo on the device. */
function keeper(device: DeviceState, scrub?: (text: string) => Promise<{ text: string }>) {
  const double = sdkDouble({ text: ANSWER });
  const { scope } = scopeDouble();
  const stored = new Map<string, string>([[CONSENT_KEY, 'allowed']]);
  const writes: string[] = [];
  const facade = createKeeper({
    firebase: createFirebase({ sdk: double.sdk, scope }),
    loadConfig: async () => CONFIG,
    scrub: scrub ?? createScrubber(() => import('../../src/seguridad/privacidad.ts')),
    availability: async () => device,
    photoAvailability: async () => device,
    storage: () => ({
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => {
        writes.push(key);
        stored.set(key, value);
      },
      removeItem: (key: string) => void stored.delete(key),
    }),
    online: () => true,
    events: null,
  });
  return { facade, ...double, models: () => built(double.calls), writes };
}

test('rule 5: a photo is read on the device when the model is there, and the cloud is never a route for it', () => {
  for (const cloud of CLOUDS) {
    for (const device of ['available', 'downloadable', 'downloading', 'unavailable'] as const) {
      const decision = decideRoute({ task: 'photo', outputLanguage: 'en', chars: 99_999, device, cloud });
      assert.notEqual(decision.route, 'cloud', JSON.stringify({ cloud, device }));
      assert.notEqual(decision.route, 'ask-consent', JSON.stringify({ cloud, device }));
      const expected =
        device === 'available'
          ? { route: 'device', mode: 'ONLY_ON_DEVICE', reason: 'image-on-device', outputLanguage: 'en' }
          : { route: device === 'unavailable' ? 'off' : 'offer-download', mode: null, reason: 'no-model' };
      assert.deepEqual(decision, expected);
    }
  }
});

test('rule 5: in Catalan the photo is read in Spanish, which the engine also reads, and still on the device', () => {
  const cloud = { configured: true, allowed: true, online: true, enabled: true };
  assert.deepEqual(decideRoute({ task: 'photo', outputLanguage: 'ca', chars: 0, device: 'available', cloud }), {
    route: 'device',
    mode: 'ONLY_ON_DEVICE',
    reason: 'image-on-device',
    outputLanguage: 'es',
  });
});

test('formats: JPEG and PNG are read, checked by their bytes; a PDF, a GIF or a disguised file are not', async () => {
  assert.deepEqual(PHOTO_FORMATS, ['image/jpeg', 'image/png']);
  assert.deepEqual(await checkPhoto(photo(JPEG, 'image/jpeg')), { format: 'image/jpeg' });
  assert.deepEqual(await checkPhoto(photo(PNG, 'image/png')), { format: 'image/png' });
  assert.deepEqual(await checkPhoto(photo(PDF, 'application/pdf')), { problem: 'format' });
  assert.deepEqual(await checkPhoto(photo(GIF, 'image/gif')), { problem: 'format' });
  assert.deepEqual(await checkPhoto(photo(PDF, 'image/png')), { problem: 'format' }, 'a PDF renamed as a PNG');
  assert.deepEqual(await checkPhoto(photo(JPEG, 'image/png')), { problem: 'format' }, 'a JPEG that says PNG');
  assert.deepEqual(await checkPhoto(new File([], 'empty.png', { type: 'image/png' })), { problem: 'format' });
  assert.deepEqual(await checkPhoto(null), { problem: 'format' });
});

test('size: a photo of exactly the maximum is read, and one byte more is not', async () => {
  assert.equal(MAX_PHOTO_BYTES, MAX_PHOTO_MB * BYTES_PER_MB);
  assert.deepEqual(await checkPhoto(photo(JPEG, 'image/jpeg', MAX_PHOTO_BYTES)), { format: 'image/jpeg' });
  assert.deepEqual(await checkPhoto(photo(JPEG, 'image/jpeg', MAX_PHOTO_BYTES + 1)), { problem: 'size' });
});

test('the reading goes through the SDK: the device-only app, ONLY_ON_DEVICE, the image declared and sent with the instruction', async () => {
  const { facade, callsTo, loaded, models } = keeper('available');
  const result = await facade.readPhoto(photo(PNG, 'image/png'), { kind: 'cv', uiLanguage: 'en' });
  assert.ok('text' in result, JSON.stringify(result));
  assert.equal(result.source, 'device');
  // The cloud is allowed and configured, and still only the device-only app exists: no App Check, no Remote Config.
  assert.deepEqual([...new Set(loaded)].sort(), ['ai', 'app']);
  assert.deepEqual(
    callsTo('initializeApp').map((call) => call.args[1]),
    ['keeper-device'],
  );
  const [model, ...others] = models();
  assert.deepEqual(others, []);
  assert.equal(model?.mode, INFERENCE_MODE.ONLY_ON_DEVICE);
  assert.equal(model?.inCloudParams, undefined, 'the model has no cloud side');
  assert.deepEqual(model?.onDeviceParams.createOptions, {
    expectedInputs: [{ type: 'text', languages: ['en'] }, { type: 'image' }],
    expectedOutputs: [{ type: 'text', languages: ['en'] }],
  });
  assert.deepEqual(callsTo('generateContent')[0]?.args[0], [
    photoInstruction('cv', 'en'),
    { type: 'inlineData', inlineData: { mimeType: 'image/png', data: btoa(String.fromCharCode(...PNG)) } },
  ]);
});

test('what the model writes is scrubbed before the person sees it, and keeps the title and one task per line', async () => {
  const { facade } = keeper('available');
  const result = await facade.readPhoto(photo(JPEG, 'image/jpeg'), { kind: 'cv', uiLanguage: 'es' });
  assert.ok('text' in result, JSON.stringify(result));
  assert.doesNotMatch(result.text, /612 345 678|laura\.ficticia@example\.com/u);
  const lines = result.text.split('\n');
  assert.equal(lines[0], 'Enfermera de planta');
  assert.equal(lines.length, LINES_READ);
  assert.ok(
    lines.slice(1).every((line) => line.startsWith('- ')),
    result.text,
  );
  assert.match(lines[1] ?? '', /Administración de medicación/u);
});

test('a scrubber that cannot be loaded shows nothing: the added defence fails closed', async () => {
  const { facade, callsTo } = keeper('available', async () => {
    throw new Error('not loaded');
  });
  const warn = console.warn;
  console.warn = () => {};
  try {
    assert.deepEqual(await facade.readPhoto(photo(JPEG, 'image/jpeg'), { kind: 'cv', uiLanguage: 'en' }), {
      off: 'failed',
    });
  } finally {
    console.warn = warn;
  }
  assert.equal(callsTo('generateContent').length, 1, 'the model did read the photo');
});

test('without the on-device model nothing is read, nothing reaches the SDK, and the facade says why', async () => {
  for (const device of ['unavailable', 'downloadable'] as const) {
    const { facade, calls, loaded } = keeper(device);
    assert.deepEqual(await facade.photoRoute('en'), { off: 'no-model' });
    assert.deepEqual(await facade.readPhoto(photo(JPEG, 'image/jpeg'), { kind: 'offer', uiLanguage: 'en' }), {
      off: 'no-model',
    });
    assert.deepEqual(loaded, []);
    assert.deepEqual(calls, []);
  }
});

test('in Catalan the facade says the reading is in Spanish, and the model is asked for Spanish', async () => {
  const { facade, models } = keeper('available');
  assert.deepEqual(await facade.photoRoute('ca'), { route: 'device', reason: 'image-on-device', language: 'es' });
  const result = await facade.readPhoto(photo(JPEG, 'image/jpeg'), { kind: 'offer', uiLanguage: 'ca' });
  assert.ok('language' in result && result.language === 'es', JSON.stringify(result));
  assert.deepEqual(models()[0]?.onDeviceParams.createOptions.expectedOutputs, [{ type: 'text', languages: ['es'] }]);
  assert.match(photoInstruction('offer', 'es'), /job offer[\s\S]*Write in Spanish/u);
});

test('a file that is not a JPEG or PNG is never handed to the model', async () => {
  const { facade, models } = keeper('available');
  assert.deepEqual(await facade.readPhoto(photo(PDF, 'application/pdf'), { kind: 'cv', uiLanguage: 'en' }), {
    off: 'failed',
  });
  assert.deepEqual(
    await facade.readPhoto(photo(JPEG, 'image/jpeg', MAX_PHOTO_BYTES + 1), { kind: 'cv', uiLanguage: 'en' }),
    {
      off: 'failed',
    },
  );
  assert.deepEqual(models(), []);
});

test('an image that is not a CV or an offer, or an empty answer, gives no reading', () => {
  assert.equal(readPhotoText('NONE'), null);
  assert.equal(readPhotoText('none.'), null);
  assert.equal(readPhotoText('  \n '), null);
  assert.equal(readPhotoText(undefined), null);
  assert.equal(
    readPhotoText('# **Nurse**\n1. Give medication\n2) Write the care notes\n24-hour care'),
    'Nurse\n- Give medication\n- Write the care notes\n- 24-hour care',
  );
});

test('a reading that takes too long is stopped through its signal and says so', async () => {
  const controller = new AbortController();
  const { facade, models, script } = keeper('available');
  script.wait = (signal) =>
    new Promise((_resolve, reject) => {
      signal?.addEventListener('abort', () => reject(new DOMException('stopped', 'AbortError')));
    });
  const reading = facade.readPhoto(photo(PNG, 'image/png'), {
    kind: 'cv',
    uiLanguage: 'en',
    signal: controller.signal,
  });
  setTimeout(() => controller.abort(), STOP_AFTER_MS);
  assert.deepEqual(await reading, { off: 'failed', aborted: true });
  const [model] = models();
  // The same signal stops the session while it is created, the answer on the device, and the SDK request.
  assert.equal(model?.onDeviceParams.createOptions.signal, controller.signal);
  assert.deepEqual(model?.onDeviceParams.promptOptions, { signal: controller.signal });
});

test('the photo is never written to localStorage, IndexedDB or the Cache Storage', async () => {
  const touched: string[] = [];
  const spy = (name: string) =>
    new Proxy(
      {},
      {
        get: (_target, property) => {
          touched.push(`${name}.${String(property)}`);
          return () => undefined;
        },
      },
    );
  const names = ['localStorage', 'sessionStorage', 'indexedDB', 'caches'] as const;
  const before = new Map(names.map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
  for (const name of names) {
    Object.defineProperty(globalThis, name, { configurable: true, value: spy(name) });
  }
  try {
    const { facade, writes } = keeper('available');
    await facade.photoRoute('en');
    const result = await facade.readPhoto(photo(PNG, 'image/png'), { kind: 'cv', uiLanguage: 'en' });
    assert.ok('text' in result);
    assert.deepEqual(writes, [], 'the Keeper storage was not written');
  } finally {
    for (const [name, descriptor] of before) {
      if (descriptor) {
        Object.defineProperty(globalThis, name, descriptor);
      } else {
        Reflect.deleteProperty(globalThis, name);
      }
    }
  }
  assert.deepEqual(touched, []);
});
