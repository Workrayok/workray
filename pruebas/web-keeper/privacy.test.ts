// The scrubbing before the cloud (web/scripts/keeper/privacy.js) with the engine's real cleaner
// (src/seguridad/privacidad.ts), and its failure mode: if the cleaner cannot be loaded or is not what the Keeper
// expects, the scrubber rejects, so the caller has nothing it may send.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createScrubber, ScrubberUnavailable } from '../../web/scripts/keeper/privacy.js';

const real = () => import('../../src/seguridad/privacidad.ts');

test('the real cleaner removes emails and phone numbers and counts them', async () => {
  const scrub = createScrubber(real);
  const { text, removed } = await scrub('Escribidme a ana.puig@example.com o al 612 345 678');
  assert.doesNotMatch(text, /ana\.puig|612 345 678/u);
  assert.equal(removed, 2);
});

test('a cleaner that cannot be loaded rejects, and the next call tries to load it again', async () => {
  let attempts = 0;
  const scrub = createScrubber(async () => {
    attempts += 1;
    if (attempts === 1) {
      throw new Error('the engine build is missing');
    }
    return real();
  });
  await assert.rejects(scrub('ana.puig@example.com'), ScrubberUnavailable);
  assert.doesNotMatch((await scrub('ana.puig@example.com')).text, /ana\.puig/u);
});

test('a module without the cleaner, or a cleaner that does not return text, rejects', async () => {
  await assert.rejects(createScrubber(async () => ({}))('text'), ScrubberUnavailable);
  const broken = createScrubber(async () => ({ limpiarDatosPersonales: () => ({ texto: null }) }));
  await assert.rejects(broken('text'), ScrubberUnavailable);
});
