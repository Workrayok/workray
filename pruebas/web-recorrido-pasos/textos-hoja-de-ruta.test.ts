// La hoja de ruta en inglés: textos propios, fechas con la convención de Estados Unidos y revisiones editoriales de
// requisitos (las del motor, src/seleccion-formacion) completas, sin que nada caiga en castellano o catalán por descuido.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { REVISION_REQUISITOS } from '../../src/seleccion-formacion/requisitos-revisados.ts';
import {
  fechaDelPlan,
  fechaOficial,
  NOTA_ORIGINAL_EN,
  regionDelPlan,
  segunIdioma,
  textoDocumento,
} from '../../web/scripts/recorrido/plan-formacion/textos-documento.js';

/** La cabecera del documento lleva la marca en el propio guion, no en el diccionario. */
const DOCUMENTO = readFileSync(
  new URL('../../web/scripts/recorrido/plan-formacion/documento.js', import.meta.url),
  'utf8',
);
/** Claves del diccionario del documento que comparten los tres idiomas. */
const CLAVES_DEL_DOCUMENTO = [
  'objetivo',
  'nivel',
  'idiomas',
  'modalidad',
  'inicio',
  'alcance',
  'hoja',
  'comprobado',
] as const;

test('los textos propios de la hoja de ruta tienen su versión inglesa y la marca Lightkeeper', () => {
  assert.equal(textoDocumento('en', 'objetivo'), 'Your goal');
  assert.equal(textoDocumento('ca', 'objetivo'), 'El teu objectiu');
  assert.equal(textoDocumento('es', 'objetivo'), 'Tu objetivo');
  for (const clave of CLAVES_DEL_DOCUMENTO) {
    for (const idioma of ['es', 'ca', 'en'] as const) {
      assert.ok(textoDocumento(idioma, clave)?.trim(), `${clave} · ${idioma}`);
    }
  }
  assert.match(DOCUMENTO, /'LIGHTKEEPER'/u);
  assert.match(DOCUMENTO, /`LIGHTKEEPER \/ /u);
  assert.doesNotMatch(DOCUMENTO, /FARO|Faro/u);
  assert.equal(segunIdioma('en', 'y', 'i', 'and'), 'and');
  assert.equal(segunIdioma('ca', 'y', 'i', 'and'), 'i');
  assert.match(NOTA_ORIGINAL_EN, /in Spanish or Catalan/u);
});

test('en inglés, fechas y horas siguen la convención de Estados Unidos', () => {
  assert.equal(regionDelPlan('en'), 'en-US');
  assert.equal(regionDelPlan('ca'), 'ca');
  assert.equal(fechaDelPlan('2026-11-14', 'en'), 'Nov 14, 2026');
  assert.equal(fechaOficial('2026-11-14T09:30:00+01:00', 'en'), 'Nov 14, 2026, 09:30');
  assert.equal(fechaOficial('2026-11-14T08:30:00+00:00', 'en'), 'Nov 14, 2026, 09:30');
  assert.equal(fechaOficial('2026-11-14T09:30:00-00:00', 'en'), 'Nov 14, 2026, 09:30 (time zone to be confirmed)');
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
