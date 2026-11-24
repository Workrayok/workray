// Why a Keeper result was produced where it was (web/scripts/keeper/ui/badge.js): beside the source badge, one short
// sentence chosen from the routing reason the core sends with the result. Every reason the router can return has its
// sentence in the three languages, and the sentence shown is the one of the real reason, never fixed text.
import './ui-isolate.ts';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { TEXTOS_KEEPER as CA } from '../../web/idiomas/ca/keeper.js';
import { cargarDiccionario } from '../../web/idiomas/cargar.js';
import { TEXTOS_KEEPER as EN } from '../../web/idiomas/en/keeper.js';
import { TEXTOS_KEEPER as ES } from '../../web/idiomas/es/keeper.js';
import type { DeviceState, Task } from '../../web/scripts/keeper/routing.js';
import { DEFAULT_LIMITS, decideRoute } from '../../web/scripts/keeper/routing.js';
import { sourceFoot, WHY, whyKey } from '../../web/scripts/keeper/ui/badge.js';
import { fijarIdioma } from '../../web/scripts/textos.js';
import { prepararDom } from '../web-recorrido-pasos/dom.ts';

const TASKS: readonly Task[] = [
  'interpret',
  'match',
  'explain',
  'ask',
  'brief',
  'phrase',
  'read',
  'search',
  'advise',
  'photo',
];
const DEVICES: readonly DeviceState[] = ['available', 'downloadable', 'downloading', 'unavailable'];
/** Within the device window, beyond it, and beyond what the cloud accepts. */
const SIZES = [1, DEFAULT_LIMITS.deviceMaxChars + 1, DEFAULT_LIMITS.cloudMaxChars + 1];
/** The site's languages: Catalan is the one the device does not write. */
const LANGUAGES = ['en', 'es', 'ca'];
const SWITCHES = [true, false];

/** Every combination of the values of each list, as tuples. */
function combinations(...lists: readonly (readonly unknown[])[]): unknown[][] {
  return lists.reduce<unknown[][]>(
    (done, list) => done.flatMap((tuple) => list.map((value) => [...tuple, value])),
    [[]],
  );
}

/** Every reason the router returns for a task that runs, over the whole space of its inputs. */
function reasonsOfTheRouter(): Set<string> {
  const inputs = combinations(TASKS, DEVICES, SIZES, LANGUAGES, SWITCHES, SWITCHES, SWITCHES);
  const decisions = inputs.map(([task, device, chars, outputLanguage, configured, allowed, online]) =>
    decideRoute({
      task: task as Task,
      device: device as DeviceState,
      chars: chars as number,
      outputLanguage: outputLanguage as string,
      cloud: { configured: Boolean(configured), allowed: Boolean(allowed), online: Boolean(online), enabled: true },
    }),
  );
  return new Set(decisions.flatMap((decision) => (decision.mode === null ? [] : [decision.reason])));
}

test('every reason the router returns has its sentence, and no sentence is kept for a reason it never returns', () => {
  assert.deepEqual(Object.keys(WHY).sort(), [...reasonsOfTheRouter()].sort());
});

test('each sentence exists, not empty, in English, Spanish and Catalan', () => {
  const keys = [...Object.values(WHY), whyKey({ source: 'cloud', reason: 'on-device-with-cloud-net' })];
  for (const [name, dictionary] of Object.entries({ EN, ES, CA })) {
    for (const key of keys) {
      assert.ok(key && dictionary[key]?.trim(), `${name} has no sentence for ${key}`);
    }
  }
});

test('the sentence is the one of the real reason; a device route the cloud answered says so; no reason, no sentence', () => {
  for (const [reason, key] of Object.entries(WHY)) {
    assert.equal(whyKey({ source: 'device', reason: reason as keyof typeof WHY }), key);
  }
  assert.equal(whyKey({ source: 'cloud', reason: 'on-device-with-cloud-net' }), 'keeper.why.device-to-cloud');
  assert.equal(whyKey({ source: 'device' }), null);
});

test('under an answer, the foot shows the badge and the sentence of its reason', async () => {
  prepararDom();
  await cargarDiccionario('en');
  fijarIdioma('en');
  const photo = sourceFoot({ source: 'device', reason: 'image-on-device' });
  assert.match(photo.textContent ?? '', /^On this device/u);
  assert.match(photo.textContent ?? '', /Your photo never leaves this device\./u);
  const briefing = sourceFoot({ source: 'cloud', reason: 'long-document' });
  assert.match(briefing.textContent ?? '', /A long document reads better in the cloud/u);
  assert.doesNotMatch(briefing.textContent ?? '', /photo/u);
  assert.equal(sourceFoot({ source: 'device' }).querySelector('.kp-why'), null);
});

test('the permission dialog links to the section of «Your data» that tells about the free tier', () => {
  const page = readFileSync(new URL('../../web/informacion-y-creditos.html', import.meta.url), 'utf8');
  const section = page.slice(page.indexOf('id="t-keeper"'), page.indexOf('id="t-alojamiento"'));
  assert.ok(section.length > 0, 'the page has the section #t-keeper');
  assert.match(section, /nivel gratuito de la API/u);
});
