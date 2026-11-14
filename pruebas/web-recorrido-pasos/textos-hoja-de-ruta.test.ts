// La hoja de ruta en inglés: textos propios, fechas con la convención de Estados Unidos y revisiones editoriales
// completas, sin que nada caiga en castellano o catalán por descuido.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { REVISION_REQUISITOS } from '../../web/scripts/recorrido/plan-formacion/requisitos-editoriales.js';
import {
  fechaDelPlan,
  fechaOficial,
  NOTA_ORIGINAL_EN,
  regionDelPlan,
  segunIdioma,
  textoDocumento,
} from '../../web/scripts/recorrido/plan-formacion/textos-documento.js';

test('los textos propios de la hoja de ruta tienen su versión inglesa y la marca Lightkeeper', () => {
  assert.equal(textoDocumento('en', 'titulo'), 'Your training plan');
  assert.equal(textoDocumento('ca', 'titulo'), 'El teu pla de formació');
  assert.equal(textoDocumento('es', 'titulo'), 'Tu plan de formación');
  for (const idioma of ['es', 'ca', 'en'] as const) {
    assert.match(textoDocumento(idioma, 'pie'), /^Lightkeeper · /u);
    assert.match(textoDocumento(idioma, 'seleccion'), /^Lightkeeper \/ /u);
    assert.doesNotMatch(textoDocumento(idioma, 'independiente'), /Faro/u);
  }
  assert.equal(segunIdioma('en', 'y', 'i', 'and'), 'and');
  assert.equal(segunIdioma('ca', 'y', 'i', 'and'), 'i');
  assert.match(NOTA_ORIGINAL_EN, /in Spanish or Catalan/u);
});

test('en inglés, fechas y horas siguen la convención de Estados Unidos', () => {
  assert.equal(regionDelPlan('en'), 'en-US');
  assert.equal(regionDelPlan('ca'), 'ca');
  assert.equal(fechaDelPlan('2026-11-14', 'en'), 'Nov 14, 2026');
  assert.equal(fechaOficial('2026-11-14T09:30:00+01:00', 'en'), 'Nov 14, 2026, 09:30 UTC+01:00');
  assert.equal(fechaOficial('2026-11-14T09:30:00-00:00', 'en'), 'Nov 14, 2026, 09:30 · time zone to be confirmed');
});

test('cada revisión editorial de requisitos tiene su razón y su resumen en los tres idiomas', () => {
  for (const [id, decision] of Object.entries(REVISION_REQUISITOS)) {
    for (const texto of [decision.razon, decision.resumen].filter((t) => t !== undefined)) {
      for (const idioma of ['es', 'ca', 'en'] as const) {
        assert.ok(texto[idioma]?.trim(), `${id} · ${idioma}`);
      }
      assert.notEqual(texto.en, texto.es, id);
    }
  }
});
