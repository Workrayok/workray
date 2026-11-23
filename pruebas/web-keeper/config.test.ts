// The deployment's Firebase configuration (web/scripts/keeper/config.js): the example file in the repository has
// exactly the shape the loader reads, its placeholders never count as a configuration, a missing or unusable file
// leaves the cloud "not configured" without breaking the device route, and App Check is in exactly one of its two
// modes: the debug token (local development) or the reCAPTCHA Enterprise site key (the published site).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parseKeeperConfig } from '../../web/scripts/keeper/config.js';

const EXAMPLE: { firebase: Record<string, string>; appCheckDebugToken: string; appCheckSiteKey: string } = JSON.parse(
  readFileSync(new URL('../../web/keeper.config.example.json', import.meta.url), 'utf8'),
);

/** The example filled in, as a deployment would. */
function filled() {
  const firebase = Object.fromEntries(Object.keys(EXAMPLE.firebase).map((key) => [key, `test-${key}`]));
  return { firebase, appCheckDebugToken: ' test-token ' };
}

test('the example file, as published, is not a configuration: its placeholders are not values', () => {
  assert.equal(parseKeeperConfig(EXAMPLE), null);
  assert.deepEqual(Object.keys(EXAMPLE).sort(), ['appCheckDebugToken', 'appCheckSiteKey', 'firebase']);
});

test('the example filled in is a configuration, passed through as the Firebase console gives it', () => {
  const config = parseKeeperConfig(filled());
  assert.deepEqual(config, { firebase: filled().firebase, appCheckDebugToken: 'test-token' });
});

test('without the three fields the SDK requires, or without an App Check token, there is no configuration', () => {
  for (const field of ['apiKey', 'projectId', 'appId']) {
    const value = filled();
    value.firebase[field] = ' ';
    assert.equal(parseKeeperConfig(value), null, field);
  }
  assert.equal(parseKeeperConfig({ ...filled(), appCheckDebugToken: '' }), null);
  assert.equal(
    parseKeeperConfig({ ...filled(), appCheckDebugToken: '', appCheckSiteKey: EXAMPLE.appCheckSiteKey }),
    null,
  );
  for (const value of [null, 'config', [], { firebase: null, appCheckDebugToken: 'x' }]) {
    assert.equal(parseKeeperConfig(value), null);
  }
});

test('the published site key is the other mode; a debug token wins, and only the field of the mode is kept', () => {
  const { firebase } = filled();
  assert.deepEqual(parseKeeperConfig({ firebase, appCheckSiteKey: ' test-site-key ' }), {
    firebase,
    appCheckSiteKey: 'test-site-key',
  });
  assert.deepEqual(parseKeeperConfig({ ...filled(), appCheckSiteKey: 'test-site-key' }), {
    firebase,
    appCheckDebugToken: 'test-token',
  });
});
