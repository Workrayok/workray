// A photo of a CV or a job offer (web/scripts/keeper/photo.js), through the facade: the real router, a double of
// Chrome's Prompt API, the SDK double and the engine's real personal-data cleaner. It fixes the promise of the step:
// the photo is read only on the device, whatever the cloud permission; without the on-device model it is not read at
// all and nothing reaches the SDK; only JPEG and PNG up to the maximum size are read; what the model writes is
// scrubbed before the person sees it; and the photo is never written to any storage of the browser.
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
import { scopeDouble, sdkDouble } from './sdk-double.ts';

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

/** A double of Chrome's `LanguageModel`: what each session was created with and asked, and whether it was destroyed. */
function promptApiDouble(answer: string | (() => Promise<string>) = ANSWER) {
  const sessions: { options: Record<string, unknown>; messages: unknown[]; destroyed: boolean }[] = [];
  const api = {
    create: async (options: Record<string, unknown>) => {
      const session = { options, messages: [] as unknown[], destroyed: false };
      sessions.push(session);
      return {
        prompt: async (messages: unknown[]) => {
          session.messages.push(...messages);
          return typeof answer === 'string' ? answer : answer();
        },
        destroy: () => {
          session.destroyed = true;
        },
      };
    },
  };
  return { api, sessions };
}

/** A Keeper with the cloud allowed and configured, so that nothing but the photo rule keeps the photo on the device. */
function keeper(device: DeviceState, api = promptApiDouble(), scrub?: (text: string) => Promise<{ text: string }>) {
  const double = sdkDouble({ text: 'unused' });
  const { scope } = scopeDouble();
  const stored = new Map<string, string>([[CONSENT_KEY, 'allowed']]);
  const writes: string[] = [];
  const facade = createKeeper({
    firebase: createFirebase({ sdk: double.sdk, scope }),
    loadConfig: async () => CONFIG,
    scrub: scrub ?? createScrubber(() => import('../../src/seguridad/privacidad.ts')),
    availability: async () => device,
    photoAvailability: async () => device,
    promptApi: () => api.api,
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
  return { facade, ...double, ...api, writes };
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

test('the reading goes to the Prompt API with the image declared and sent in one turn, never to the SDK', async () => {
  const image = photo(PNG, 'image/png');
  const { facade, sessions, calls, loaded } = keeper('available');
  const result = await facade.readPhoto(image, { kind: 'cv', uiLanguage: 'en' });
  assert.ok('text' in result, JSON.stringify(result));
  assert.equal(result.source, 'device');
  assert.equal(sessions.length, 1);
  const [session] = sessions;
  assert.deepEqual(session?.options, {
    expectedInputs: [{ type: 'text', languages: ['en'] }, { type: 'image' }],
    expectedOutputs: [{ type: 'text', languages: ['en'] }],
  });
  assert.deepEqual(session?.messages, [
    {
      role: 'user',
      content: [
        { type: 'text', value: photoInstruction('cv', 'en') },
        { type: 'image', value: image },
      ],
    },
  ]);
  assert.equal(session?.destroyed, true, 'the session that held the image is destroyed');
  // The cloud is allowed and configured, and still nothing of the SDK is loaded or called.
  assert.deepEqual(loaded, []);
  assert.deepEqual(calls, []);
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
  const { facade, sessions } = keeper('available', promptApiDouble(), async () => {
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
  assert.equal(sessions[0]?.destroyed, true);
});

test('without the on-device model nothing is read, nothing reaches the SDK, and the facade says why', async () => {
  for (const device of ['unavailable', 'downloadable'] as const) {
    const { facade, sessions, calls, loaded } = keeper(device);
    assert.deepEqual(await facade.photoRoute('en'), { off: 'no-model' });
    assert.deepEqual(await facade.readPhoto(photo(JPEG, 'image/jpeg'), { kind: 'offer', uiLanguage: 'en' }), {
      off: 'no-model',
    });
    assert.deepEqual(sessions, []);
    assert.deepEqual(loaded, []);
    assert.deepEqual(calls, []);
  }
});

test('in Catalan the facade says the reading is in Spanish, and the model is asked for Spanish', async () => {
  const { facade, sessions } = keeper('available');
  assert.deepEqual(await facade.photoRoute('ca'), { route: 'device', language: 'es' });
  const result = await facade.readPhoto(photo(JPEG, 'image/jpeg'), { kind: 'offer', uiLanguage: 'ca' });
  assert.ok('language' in result && result.language === 'es', JSON.stringify(result));
  assert.deepEqual(sessions[0]?.options.expectedOutputs, [{ type: 'text', languages: ['es'] }]);
  assert.match(photoInstruction('offer', 'es'), /job offer[\s\S]*Write in Spanish/u);
});

test('a file that is not a JPEG or PNG is never handed to the model', async () => {
  const { facade, sessions } = keeper('available');
  assert.deepEqual(await facade.readPhoto(photo(PDF, 'application/pdf'), { kind: 'cv', uiLanguage: 'en' }), {
    off: 'failed',
  });
  assert.deepEqual(
    await facade.readPhoto(photo(JPEG, 'image/jpeg', MAX_PHOTO_BYTES + 1), { kind: 'cv', uiLanguage: 'en' }),
    {
      off: 'failed',
    },
  );
  assert.deepEqual(sessions, []);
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
  const api = promptApiDouble(
    () =>
      new Promise((_resolve, reject) => {
        controller.signal.addEventListener('abort', () => reject(new DOMException('stopped', 'AbortError')));
      }),
  );
  const { facade, sessions } = keeper('available', api);
  const reading = facade.readPhoto(photo(PNG, 'image/png'), {
    kind: 'cv',
    uiLanguage: 'en',
    signal: controller.signal,
  });
  setTimeout(() => controller.abort(), STOP_AFTER_MS);
  assert.deepEqual(await reading, { off: 'failed', aborted: true });
  assert.equal(sessions[0]?.destroyed, true);
  assert.equal(sessions[0]?.options.signal, controller.signal);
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
