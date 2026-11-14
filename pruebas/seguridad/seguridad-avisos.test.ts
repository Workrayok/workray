// Los textos visibles de los avisos, incluidos ES/CA y cifras de los límites.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as avisos from '../../src/seguridad/avisos.ts';
import referencia from '../fixtures/avisos-referencia.json' with { type: 'json' };

test('cada aviso conserva su texto exacto y los límites se escriben con sus cifras', () => {
  assert.deepEqual({ ...avisos }, referencia);
});
