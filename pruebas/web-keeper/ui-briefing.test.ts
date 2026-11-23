// The line under "Full briefing" in the report panel (web/scripts/keeper/ui/briefing.js): it says where the briefing
// would be written now, or why it cannot be and what to do, and turns the button off only when nothing on this page
// would help. The step line says the part being written, and the fixed text of a part comes from the dictionary.
import './ui-isolate.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cargarDiccionario } from '../../web/idiomas/cargar.js';
import {
  briefingNeedsConsent,
  briefingNote,
  briefingOptions,
  briefingUnavailable,
} from '../../web/scripts/keeper/ui/briefing.js';
import { fijarIdioma } from '../../web/scripts/textos.js';

/** A briefing of five parts, at its second one. */
const PART = 2;
const PARTS = 5;

test('the line says where the briefing would be written: the cloud, or this device by parts', () => {
  assert.deepEqual(briefingNote({ route: 'cloud' }), { clave: 'keeper.panel.briefing.note', valores: {} });
  assert.deepEqual(briefingNote({ route: 'device' }), { clave: 'keeper.panel.briefing.note.device', valores: {} });
  assert.deepEqual(briefingNote(null), { clave: 'keeper.panel.briefing.note', valores: {} });
  assert.equal(briefingUnavailable({ route: 'device' }), false);
});

test('without the model and without a connection, or in Catalan offline, the button is off and the line says why', () => {
  for (const reason of ['offline', 'language'] as const) {
    assert.equal(briefingUnavailable({ off: reason }), true);
    assert.deepEqual(briefingNote({ off: reason }), { clave: `keeper.panel.briefing.off.${reason}`, valores: {} });
  }
  assert.deepEqual(briefingNote({ off: 'disabled' }), { clave: 'keeper.off.disabled', valores: {} });
});

test('when the permission or the model would help, the button stays on and says how', () => {
  assert.equal(briefingUnavailable({ off: 'needs-consent' }), false);
  assert.equal(briefingNeedsConsent({ off: 'needs-consent' }), true);
  assert.equal(briefingNeedsConsent({ route: 'device' }), false);
  assert.equal(briefingUnavailable({ off: 'no-model' }), false);
  assert.deepEqual(briefingNote({ off: 'no-model' }), { clave: 'keeper.panel.briefing.off.no-model', valores: {} });
});

test('the step line counts the parts, and a part not written gets its fixed text from the dictionary', async () => {
  await cargarDiccionario('en');
  fijarIdioma('en');
  const steps: unknown[] = [];
  const options = briefingOptions({ uiLanguage: 'en' }, { a: 'report' }, (step) => steps.push(step));
  options.onPart?.(PART, PARTS);
  assert.deepEqual(steps, [{ clave: 'keeper.panel.briefing.part', valores: { part: '2', parts: '5' } }]);
  assert.deepEqual(options.report, { a: 'report' });
  const fixed = options.fixedPart?.('tasks') ?? '';
  assert.match(fixed, /^About your tasks: .+ could not write this part on this device\./u);
  assert.doesNotMatch(fixed, /\{ia\}/u);
});
