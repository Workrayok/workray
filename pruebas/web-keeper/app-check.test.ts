// App Check on the published site (web/scripts/keeper/firebase.js and recaptcha.js), with the SDK replaced by a
// double (sdk-double.ts): the reCAPTCHA Enterprise provider with the site key and automatic renewal, no debug token,
// and a Trusted Types default policy that admits the two reCAPTCHA script addresses and nothing else.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { KeeperConfig } from '../../web/scripts/keeper/config.js';
import { createFirebase } from '../../web/scripts/keeper/firebase.js';
import { allowRecaptchaScripts, isRecaptchaScript, RECAPTCHA_LOADER } from '../../web/scripts/keeper/recaptcha.js';
import { scopeDouble, sdkDouble } from './sdk-double.ts';

const PUBLISHED: KeeperConfig = {
  firebase: { apiKey: 'test-key', projectId: 'test-project', appId: 'test-app' },
  appCheckSiteKey: 'test-site-key',
};
const SPEC = { system: 'Answer briefly.', languages: { inputs: ['en'], output: 'en' } };
const RELEASE = 'https://www.gstatic.com/recaptcha/releases/4i3aN5wAweL7i3ADI7BSX4B-/recaptcha__en.js';

type Rules = { createScriptURL(address: string): string | null };

/** A Trusted Types factory that records the policies created on it. */
function trustedTypesDouble() {
  const created: { name: string; rules: Rules }[] = [];
  const factory = {
    createPolicy(name: string, rules: Rules) {
      if (created.some((policy) => policy.name === name)) {
        throw new TypeError(`Policy ${name} already exists`);
      }
      created.push({ name, rules });
      if (name === 'default') {
        factory.defaultPolicy = rules;
      }
      return rules;
    },
    defaultPolicy: null as Rules | null,
  };
  return { factory, created };
}

/** A gateway over a fresh double, in a browser with Trusted Types. */
function gateway() {
  const double = sdkDouble();
  const scope = scopeDouble();
  const trusted = trustedTypesDouble();
  scope.raw.trustedTypes = trusted.factory;
  return { ...double, ...scope, trusted, firebase: createFirebase({ sdk: double.sdk, scope: scope.scope }) };
}

test('the published site uses the reCAPTCHA Enterprise provider with its site key and automatic renewal', async () => {
  const { firebase, callsTo, raw } = gateway();
  await firebase.hybridModel(SPEC, { mode: 'ONLY_IN_CLOUD', config: PUBLISHED, cloudModel: 'gemini-3.5-flash-lite' });
  const options = callsTo('initializeAppCheck')[0]?.args[1] as {
    provider: { constructor: { name: string }; siteKey: string };
    isTokenAutoRefreshEnabled: boolean;
  };
  assert.equal(options.provider.constructor.name, 'ReCaptchaEnterpriseProvider');
  assert.equal(options.provider.siteKey, 'test-site-key');
  assert.equal(options.isTokenAutoRefreshEnabled, true);
  assert.equal('FIREBASE_APPCHECK_DEBUG_TOKEN' in raw, false);
});

test('the default policy exists only once the cloud app exists, and admits only the reCAPTCHA scripts', async () => {
  const { firebase, trusted } = gateway();
  await firebase.deviceModel(SPEC);
  assert.equal(trusted.created.length, 0);
  await firebase.hybridModel(SPEC, { mode: 'ONLY_IN_CLOUD', config: PUBLISHED, cloudModel: 'gemini-3.5-flash-lite' });
  await firebase.forgetCloud();
  await firebase.hybridModel(SPEC, { mode: 'ONLY_IN_CLOUD', config: PUBLISHED, cloudModel: 'gemini-3.5-flash-lite' });
  assert.deepEqual(
    trusted.created.map(({ name }) => name),
    ['default'],
  );
  const [policy] = trusted.created;
  assert.equal(policy?.rules.createScriptURL(RECAPTCHA_LOADER), RECAPTCHA_LOADER);
  assert.equal(policy?.rules.createScriptURL(RELEASE), RELEASE);
  assert.equal(policy?.rules.createScriptURL('https://www.google.com/recaptcha/api.js'), null);
  assert.deepEqual(Object.keys(policy?.rules ?? {}), ['createScriptURL']);
});

test('only the two reCAPTCHA addresses pass, with no other path, origin, query or scheme', () => {
  for (const address of [RECAPTCHA_LOADER, RELEASE, RELEASE.replace('recaptcha__en', 'recaptcha__es_419')]) {
    assert.equal(isRecaptchaScript(address), true, address);
  }
  for (const address of [
    'https://www.google.com/recaptcha/enterprise.js',
    `${RECAPTCHA_LOADER}&onload=x`,
    'https://www.google.com/recaptcha/api.js?render=explicit',
    'http://www.gstatic.com/recaptcha/releases/a/recaptcha__en.js',
    'https://www.gstatic.com/recaptcha/releases/a/b/recaptcha__en.js',
    'https://www.gstatic.com/recaptcha/releases/a/recaptcha__en.js?x=1',
    'https://evil.example/www.gstatic.com/recaptcha/releases/a/recaptcha__en.js',
    'data:text/javascript,alert(1)',
    '/scripts/arranque.js',
  ]) {
    assert.equal(isRecaptchaScript(address), false, address);
  }
});

test('without Trusted Types, or with a default policy already in place, nothing is created', () => {
  assert.doesNotThrow(() => allowRecaptchaScripts({} as typeof globalThis));
  const { factory, created } = trustedTypesDouble();
  allowRecaptchaScripts({ trustedTypes: factory } as unknown as typeof globalThis);
  allowRecaptchaScripts({ trustedTypes: factory } as unknown as typeof globalThis);
  assert.equal(created.length, 1);
});
