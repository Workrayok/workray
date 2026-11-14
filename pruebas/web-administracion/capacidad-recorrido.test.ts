import assert from 'node:assert/strict';
import { test } from 'node:test';
import { consultarCapacidades } from '../../web/administracion/capacidades.js';

for (const [campo, esperado] of [
  [undefined, false],
  [false, false],
  [true, true],
] as const) {
  test(`capacidad de recorrido ${String(campo)} se interpreta como ${esperado}`, async (t) => {
    t.mock.method(globalThis, 'fetch', async () =>
      Response.json({ version: 1, controles: true, actualizacion: false, recorrido: campo }),
    );
    const capacidad = await new Promise<Parameters<Parameters<typeof consultarCapacidades>[0]>[0]>((resolver) =>
      consultarCapacidades(resolver),
    );
    assert.equal(capacidad.recorrido, esperado);
  });
}
