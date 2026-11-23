// The facts sheet (web/scripts/keeper/facts.js and wording.js) over a real brief report, built by the engine from the
// product's data (pruebas/ayudas/informe-contexto.ts). The brief carries periods, month names and group names as
// Spanish text; in the sheet, dates and periods must read in the person's language, official names must stay as
// published inside quotes, and no Spanish keyword may pass without its English label.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { InformeBreve } from '../../src/dominio/tipos-informe-breve.ts';
import { factsFromReport } from '../../web/scripts/keeper/facts.js';
import { wordingFor } from '../../web/scripts/keeper/wording.js';
import { caso } from '../ayudas/informe-contexto.ts';

/** A nurse's report in Spanish, with the period fields fixed so the expectations do not follow data updates. */
function report(): InformeBreve {
  const { breve } = caso(undefined, 'es', '2221');
  const brief = structuredClone(breve);
  brief.fecha = '2026-10-23';
  brief.datosHasta = 'septiembre de 2026';
  const { contratacion, comparacionContratacionDemanda, ofertas, empleo, anual } = brief.mercado;
  assert.ok(
    contratacion && comparacionContratacionDemanda && ofertas && empleo && anual,
    'the nurse report has a job market',
  );
  contratacion.hasta = 'junio de 2026';
  anual.periodo = '12 meses a junio de 2026';
  comparacionContratacionDemanda.periodo = '12 meses a junio de 2026';
  ofertas.periodo = 'enero-septiembre de 2026';
  ofertas.nivel = 'grupo';
  ofertas.grupo = 'Profesionales de la salud';
  empleo.hasta = '2026T2';
  return brief;
}

/** The limits of the sheet (facts.js): about 1,500 tokens, and the twelve tasks that matter most. */
const MAX_SHEET_CHARS = 6000;
const MAX_SHEET_TASKS = 12;
/** More tasks than any report has. */
const MANY_TASKS = 40;

/** The sheet without the text inside double quotes, which is kept as published on purpose. */
function unquoted(sheet: string): string {
  return sheet.replace(/"[^"]*"/gu, '""');
}

const SPANISH_MONTHS =
  /\b(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)\b/iu;
const SPANISH_KEYWORDS =
  /\b(?:alta|alto|media|medio|baja|bajo|sube|estable|sin-dato|mucho|algo|poco|meses|de \d{4})\b/u;

test('in English, every period and date of the report reads in English', () => {
  const sheet = factsFromReport(report(), 'en');
  for (const expected of [
    'Report date: October 23, 2026. Most recent data: September 2026.',
    'People hired (July 2025 – June 2026)',
    'People hired and registered job seekers (July 2025 – June 2026)',
    'job offers (January – September 2026)',
    'labor force survey, Q2 2026',
    'the latest: July 2025 – June 2026',
  ]) {
    assert.ok(sheet.includes(expected), expected);
  }
  assert.doesNotMatch(unquoted(sheet), SPANISH_MONTHS);
});

test('in Catalan and in Spanish, the same periods read in each language', () => {
  const catalan = factsFromReport(report(), 'ca');
  assert.ok(catalan.includes('People hired (juliol del 2025 – juny del 2026)'));
  assert.ok(catalan.includes('Report date: 23 d’octubre del 2026.'));
  assert.ok(catalan.includes('2n trimestre del 2026'));
  const spanish = factsFromReport(report(), 'es');
  assert.ok(spanish.includes('People hired (julio de 2025 – junio de 2026)'));
  assert.ok(spanish.includes('(enero–septiembre de 2026)'));
});

test('official names published only in Spanish stay as published, quoted and said to be official', () => {
  const sheet = factsFromReport(report(), 'en');
  assert.ok(sheet.includes('(figure for the group "Profesionales de la salud" (official Spanish name))'));
  assert.match(sheet, /Average yearly earnings \(Spain, \d{4}, "[^"]+" \(official Spanish name\)\)/u);
  assert.match(sheet, /Measure: "[^"]+" \(the survey's own wording, in Spanish\)/u);
  assert.match(sheet, /Where contracts are signed \(official county names\), of every 100: "Barcelonès" /u);
  // The report is in Spanish and the person reads English: its own names say so.
  assert.match(sheet, /^Occupation: "[^"]+" \(official name, in Spanish\) \(ISCO-08 2221/u);
  // Read in the report's own language, they are quoted without the note.
  assert.match(factsFromReport(report(), 'es'), /^Occupation: "[^"]+" \(ISCO-08 2221/u);
});

test('no Spanish keyword passes without its English label, and a value without a label is left out', () => {
  const brief = report();
  assert.doesNotMatch(unquoted(factsFromReport(brief, 'en')), SPANISH_KEYWORDS);
  const exposure = brief.exposicion;
  assert.ok(exposure);
  Object.assign(exposure, { nivel: 'muy-alta', confianza: 'regular', motivo: 'nuevo' });
  const [task] = brief.tareas;
  assert.ok(task);
  Object.assign(task, { tiempo: 'bastante', franja: 'extrema' });
  const sheet = factsFromReport(brief, 'en');
  assert.doesNotMatch(unquoted(sheet), /muy-alta|regular|nuevo|bastante|extrema|undefined/u);
  assert.match(sheet, /\| time not stated \| exposure \d+ of 100\n/u);
});

test('wording the sheet cannot parse is quoted as the source wrote it, never passed on bare', () => {
  const brief = report();
  const { ofertas } = brief.mercado;
  assert.ok(ofertas);
  ofertas.periodo = 'primer semestre de 2026';
  assert.ok(factsFromReport(brief, 'en').includes(`("primer semestre de 2026" (the source's wording))`));
});

test('the wording recognizes the Catalan forms of the sources too', () => {
  const english = wordingFor('en');
  assert.equal(english.period('juny de 2026'), 'June 2026');
  assert.equal(english.period("d'abril de 2026"), 'April 2026');
  assert.equal(english.period('12 mesos fins al juny de 2026'), 'July 2025 – June 2026');
  assert.equal(english.period('de gener a setembre de 2026'), 'January – September 2026');
  assert.equal(english.period('2026-T1'), 'Q1 2026');
  assert.equal(english.period('2020-21'), '2020-21');
  assert.equal(wordingFor('xx-invalid-!').language, 'en');
});

test('the sheet stays within its size and names at most twelve tasks', () => {
  const brief = report();
  const [task] = brief.tareas;
  assert.ok(task);
  const longName = 'x'.repeat(MAX_SHEET_TASKS * MAX_SHEET_TASKS);
  brief.tareas = Array.from({ length: MANY_TASKS }, (_, index) => ({ ...task, nombre: `Task ${index} ${longName}` }));
  const sheet = factsFromReport(brief, 'en');
  assert.ok(sheet.length <= MAX_SHEET_CHARS, String(sheet.length));
  assert.equal(sheet.match(/^- "Task \d+/gmu)?.length, MAX_SHEET_TASKS);
});

test('something that is not a brief report gives no sheet, so the Keeper declines to explain', () => {
  for (const value of [null, undefined, 'report', {}, { ocupacion: { titulo: 'X' } }]) {
    assert.equal(factsFromReport(value, 'en'), '');
  }
  const broken = { ...report(), capacidad: null };
  assert.equal(factsFromReport(broken, 'en'), '');
});
