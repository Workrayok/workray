import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { seleccionarFormacion } from '../../src/seleccion-formacion/seleccionar.ts';

const catalogo = JSON.parse(
  readFileSync(
    new URL(
      '../../web/datos/catalogo-cursos/2c5c0efdbaf46d4eb147d52061707079268ab1a98eef0f8af2f0083b09d0df5e.json',
      import.meta.url,
    ),
    'utf8',
  ),
);
const companero = JSON.parse(
  readFileSync(
    new URL(
      '../../web/datos/catalogo-aprendizaje/a2d0a76053bea290cdc61ab59db4b66d384cadc2b8d82ee1002c019f5438c4dd.json',
      import.meta.url,
    ),
    'utf8',
  ),
);
const p = {
  etapa: 'inicial',
  idiomas: ['es', 'ca'],
  modalidad: 'cualquiera',
  aceptaRegistro: true,
  requisitosConfirmados: [],
  excluidos: [],
} as const;
test('el catálogo acreditado ofrece opciones reales separadas y no fabrica fichas digitales', () => {
  const s = seleccionarFormacion(catalogo, companero, p, Date.parse('2026-11-07T00:00:00Z'));
  assert.ok(s.opciones.ia.length > 0);
  assert.ok(s.opciones.digital.length > 0);
  for (const [bloque, opciones] of Object.entries(s.opciones)) {
    for (const o of opciones) {
      assert.equal(o.bloque, bloque);
      assert.ok(catalogo.ofertas.some((v: { unidad: { id: string } }) => v.unidad.id === o.oferta.unidad.id));
      assert.equal(
        o.aprendizaje,
        o.oferta.unidad.tipo === 'recurso'
          ? (companero.fichas.find((f: { programa_id: string }) => f.programa_id === o.oferta.unidad.programa_id) ??
              null)
          : null,
      );
      assert.ok(o.proveedor);
    }
  }
});
test('sin coincidencias legítimas los grupos quedan vacíos, sin rellenar', () => {
  const s = seleccionarFormacion(catalogo, companero, { ...p, idiomas: ['zz'] }, Date.parse('2026-11-07T00:00:00Z'));
  assert.deepEqual(s.opciones, { ia: [], digital: [] });
});
