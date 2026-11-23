// The hybrid routing table of the Keeper (web/scripts/keeper/routing.js), row by row, as ARQUITECTURA-KEEPER.md and
// docs/hybrid-ai.md state it, plus the privacy rule behind it: without the person's permission, no decision can name
// an inference mode that reaches the cloud.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CloudConditions, DeviceState, RouteInput, Task } from '../../web/scripts/keeper/routing.js';
import { cloudBlocker, DEFAULT_LIMITS, decideRoute, deviceLanguageFor } from '../../web/scripts/keeper/routing.js';

/** A prompt that fits the on-device window exactly, one that does not, and one the Keeper will not send at all. */
const FITS = DEFAULT_LIMITS.deviceMaxChars;
const BEYOND_DEVICE = DEFAULT_LIMITS.deviceMaxChars + 1;
const BEYOND_ANY = DEFAULT_LIMITS.cloudMaxChars + 1;
/** How many situations the privacy test walks through. */
const COMBINATIONS = 540;

const ALLOWED: CloudConditions = { configured: true, allowed: true, online: true, enabled: true };
const NOT_ALLOWED: CloudConditions = { ...ALLOWED, allowed: false };
const NOT_CONFIGURED: CloudConditions = { ...NOT_ALLOWED, configured: false };

/** A decision for an English explanation that fits, with the model on the device and the cloud allowed. */
function route(input: Partial<RouteInput>) {
  return decideRoute({
    task: 'explain',
    outputLanguage: 'en',
    chars: FITS,
    device: 'available',
    cloud: ALLOWED,
    ...input,
  });
}

test('row 1: model on the device, language supported, text fits, cloud not allowed → device, ONLY_ON_DEVICE', () => {
  assert.deepEqual(route({ cloud: NOT_ALLOWED }), {
    route: 'device',
    mode: 'ONLY_ON_DEVICE',
    reason: 'on-device',
    outputLanguage: 'en',
  });
  // Every reason the cloud cannot be used gives the same row.
  for (const cloud of [NOT_CONFIGURED, { ...ALLOWED, online: false }, { ...ALLOWED, enabled: false }]) {
    assert.equal(route({ cloud }).mode, 'ONLY_ON_DEVICE');
  }
});

test('row 2: the same with the cloud allowed → device, with the cloud as a safety net (PREFER_ON_DEVICE)', () => {
  for (const outputLanguage of ['en', 'es', 'fr', 'de', 'ja']) {
    assert.deepEqual(route({ outputLanguage }), {
      route: 'device',
      mode: 'PREFER_ON_DEVICE',
      reason: 'on-device-with-cloud-net',
      outputLanguage,
    });
  }
});

test('row 3: Catalan output with the cloud allowed → cloud, ONLY_IN_CLOUD, in Catalan', () => {
  assert.deepEqual(route({ outputLanguage: 'ca' }), {
    route: 'cloud',
    mode: 'ONLY_IN_CLOUD',
    reason: 'language-needs-cloud',
    outputLanguage: 'ca',
  });
});

test('row 4: Catalan output without the cloud → device, in Spanish, flagged as a language fallback', () => {
  assert.deepEqual(route({ outputLanguage: 'ca', cloud: NOT_ALLOWED }), {
    route: 'device',
    mode: 'ONLY_ON_DEVICE',
    reason: 'language-fallback',
    outputLanguage: 'es',
  });
  // Any other language the device does not write falls back to English.
  assert.deepEqual(route({ outputLanguage: 'it', cloud: NOT_ALLOWED }), {
    route: 'device',
    mode: 'ONLY_ON_DEVICE',
    reason: 'language-fallback',
    outputLanguage: 'en',
  });
});

test('row 5: the full brief goes to the cloud with permission and a connection, whatever the device has', () => {
  for (const device of ['available', 'downloadable', 'unavailable'] as const) {
    assert.deepEqual(route({ task: 'brief', device }), {
      route: 'cloud',
      mode: 'ONLY_IN_CLOUD',
      reason: 'long-document',
      outputLanguage: 'en',
    });
  }
});

test('row 5: without the cloud and with the model ready, the device writes the brief by sections', () => {
  const byParts = { route: 'device', mode: 'ONLY_ON_DEVICE', reason: 'document-in-parts', outputLanguage: 'en' };
  // Offline with permission, no permission (the person chose the device) and no Firebase project: the same row.
  for (const cloud of [{ ...ALLOWED, online: false }, NOT_ALLOWED, NOT_CONFIGURED]) {
    assert.deepEqual(route({ task: 'brief', cloud }), byParts);
    // Each section fits the window: the size of the whole document does not keep it from the device.
    assert.deepEqual(route({ task: 'brief', cloud, chars: BEYOND_DEVICE }), byParts);
  }
  assert.equal(route({ task: 'brief', outputLanguage: 'es', cloud: NOT_ALLOWED }).reason, 'document-in-parts');
});

test('row 5: without the cloud and without the model, the brief is offered by download, consent, or is off', () => {
  assert.deepEqual(route({ task: 'brief', device: 'downloadable', cloud: NOT_ALLOWED }), {
    route: 'offer-download',
    mode: null,
    reason: 'no-model',
  });
  assert.deepEqual(route({ task: 'brief', device: 'unavailable', cloud: NOT_ALLOWED }), {
    route: 'ask-consent',
    mode: null,
    reason: 'needs-consent',
  });
  assert.deepEqual(route({ task: 'brief', device: 'unavailable', cloud: { ...ALLOWED, online: false } }), {
    route: 'off',
    mode: null,
    reason: 'offline',
  });
});

test('row 5: a Catalan brief is never written by the device in Spanish: the cloud, its permission, or off', () => {
  assert.deepEqual(route({ task: 'brief', outputLanguage: 'ca' }), {
    route: 'cloud',
    mode: 'ONLY_IN_CLOUD',
    reason: 'long-document',
    outputLanguage: 'ca',
  });
  assert.deepEqual(route({ task: 'brief', outputLanguage: 'ca', cloud: NOT_ALLOWED }), {
    route: 'ask-consent',
    mode: null,
    reason: 'needs-consent',
  });
  assert.deepEqual(route({ task: 'brief', outputLanguage: 'ca', cloud: { ...ALLOWED, online: false } }), {
    route: 'off',
    mode: null,
    reason: 'language',
  });
});

test('row 5: a text beyond the on-device window goes to the cloud if allowed; otherwise asks, or is too long', () => {
  assert.deepEqual(route({ chars: BEYOND_DEVICE }), {
    route: 'cloud',
    mode: 'ONLY_IN_CLOUD',
    reason: 'exceeds-device-window',
    outputLanguage: 'en',
  });
  assert.deepEqual(route({ chars: BEYOND_DEVICE, cloud: NOT_ALLOWED }), {
    route: 'ask-consent',
    mode: null,
    reason: 'needs-consent',
  });
  assert.deepEqual(route({ chars: BEYOND_DEVICE, cloud: NOT_CONFIGURED }), {
    route: 'off',
    mode: null,
    reason: 'too-long',
  });
  // Remote Config can tune the window (keeper_device_max_chars).
  assert.equal(route({ chars: FITS, limits: { deviceMaxChars: FITS - 1 } }).reason, 'exceeds-device-window');
});

test('a text beyond what the Keeper sends anywhere is off, whatever else holds', () => {
  for (const task of ['interpret', 'match', 'explain', 'ask', 'brief'] satisfies Task[]) {
    assert.deepEqual(route({ task, chars: BEYOND_ANY }), { route: 'off', mode: null, reason: 'too-long' });
  }
});

test('row 6: a downloadable model without a usable cloud → the Keeper offers the download', () => {
  for (const device of ['downloadable', 'downloading'] as const) {
    assert.deepEqual(route({ device, cloud: NOT_ALLOWED }), {
      route: 'offer-download',
      mode: null,
      reason: 'no-model',
    });
    assert.deepEqual(route({ device, cloud: NOT_CONFIGURED }), {
      route: 'offer-download',
      mode: null,
      reason: 'no-model',
    });
  }
});

test('row 7: no model on the device and the cloud allowed → cloud, ONLY_IN_CLOUD', () => {
  for (const device of ['unavailable', 'downloadable', 'downloading'] as const) {
    assert.deepEqual(route({ device }), {
      route: 'cloud',
      mode: 'ONLY_IN_CLOUD',
      reason: 'no-device-model',
      outputLanguage: 'en',
    });
  }
});

test('row 8: no model, cloud configured but not allowed → the Keeper asks for permission', () => {
  assert.deepEqual(route({ device: 'unavailable', cloud: NOT_ALLOWED }), {
    route: 'ask-consent',
    mode: null,
    reason: 'needs-consent',
  });
});

test('row 9: no model and no usable cloud → off, with the reason', () => {
  const cases: [CloudConditions, string][] = [
    [NOT_CONFIGURED, 'not-configured'],
    [{ ...ALLOWED, online: false }, 'offline'],
    [{ ...ALLOWED, enabled: false }, 'disabled'],
  ];
  for (const [cloud, reason] of cases) {
    assert.deepEqual(route({ device: 'unavailable', cloud }), { route: 'off', mode: null, reason });
  }
});

/** Every combination of the given values, one list per field. */
function combinations<Fields extends Record<string, readonly unknown[]>>(fields: Fields) {
  type One = { [Field in keyof Fields]: Fields[Field][number] };
  return Object.entries(fields).reduce<One[]>(
    (all, [field, values]) => all.flatMap((partial) => values.map((value) => ({ ...partial, [field]: value }))),
    [{} as One],
  );
}

test('privacy: without permission, no combination of task, language, size and device reaches the cloud', () => {
  const all = combinations({
    cloud: [NOT_ALLOWED, NOT_CONFIGURED, { ...NOT_ALLOWED, online: false }],
    task: ['interpret', 'match', 'explain', 'ask', 'brief'] satisfies Task[],
    device: ['available', 'downloadable', 'downloading', 'unavailable'] satisfies DeviceState[],
    outputLanguage: ['en', 'es', 'ca'],
    chars: [FITS, BEYOND_DEVICE, BEYOND_ANY],
  });
  // 3 cloud states × 5 tasks × 4 device states × 3 languages × 3 sizes.
  assert.equal(all.length, COMBINATIONS);
  for (const input of all) {
    const { mode } = route(input);
    assert.ok(mode === null || mode === 'ONLY_ON_DEVICE', JSON.stringify(input));
  }
});

test('the reason the cloud cannot be used: permission is reported last, when asking would help', () => {
  assert.equal(cloudBlocker(ALLOWED), null);
  assert.equal(cloudBlocker(NOT_ALLOWED), 'needs-consent');
  assert.equal(cloudBlocker({ ...NOT_CONFIGURED, enabled: false, online: false }), 'not-configured');
  assert.equal(cloudBlocker({ ...NOT_ALLOWED, enabled: false, online: false }), 'disabled');
  assert.equal(cloudBlocker({ ...NOT_ALLOWED, online: false }), 'offline');
});

test('the languages the device writes: Catalan readers get Spanish, everyone else English', () => {
  assert.deepEqual(['en', 'es', 'fr', 'de', 'ja', 'ca', 'pt'].map(deviceLanguageFor), [
    'en',
    'es',
    'fr',
    'de',
    'ja',
    'es',
    'en',
  ]);
});
