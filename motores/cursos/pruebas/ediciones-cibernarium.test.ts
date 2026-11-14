// Hechos de edición revisados: sin IA, sin HTML y sin cambiar el paquete de datos.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import type { ActividadCibernarium, EdicionCibernarium } from '../../../compartido/contratos/tipos-barcelona-activa.ts';
import { cargarDatos } from '../../../src/plataforma/node/datos.ts';
import { cibernariumDelInforme } from '../src/barcelona-activa.ts';
import { bolsaDeCursos } from '../src/bolsa-de-cursos.ts';

const HOY = '2026-10-21';
const TRES_HORAS = 3;
const DOS_HORAS = 2;
const HORA_Y_MEDIA = 1.5;
const VINCULADAS = 44;
const REVISION = new URL(
  '../../../plataforma_datos/cursos/fuentes/barcelonactiva/cibernarium-ediciones-revisadas.json',
  import.meta.url,
);
const entradas = (
  JSON.parse(readFileSync(REVISION, 'utf8')) as {
    entradas: { original: ActividadCibernarium; edicion: EdicionCibernarium }[];
  }
).entradas;
const datos = cargarDatos(fileURLToPath(new URL('../../../datos/', import.meta.url)));
assert.ok(datos.barcelonaActiva);
const base = datos.barcelonaActiva;
const revisados = { ...base, cibernarium: entradas.map(({ original, edicion }) => ({ ...original, edicion })) };
const bolsa = bolsaDeCursos({ ...datos, barcelonaActiva: revisados }, HOY);
function curso(id: string) {
  const encontrado = bolsa.find((c) => c.id === `cibernarium:${id}`);
  assert.ok(encontrado, id);
  return encontrado;
}

const sinPlazas = (r: (typeof entradas)[number]) =>
  r.edicion.vinculacion !== 'pendiente' && r.edicion.plazas === 'sin-plazas';

test('las cuarenta y cinco revisiones conservan ID público y separan cuarenta y cuatro vinculadas de una pendiente', () => {
  assert.equal(entradas.filter((r) => r.edicion.vinculacion !== 'pendiente').length, VINCULADAS);
  // Las vinculadas con «sin-plazas» acreditado no se ofrecen; el resto sí, cada una con su evidencia.
  assert.deepEqual(
    new Set(bolsa.filter((c) => c.fuente === 'cibernarium').map((c) => c.id)),
    new Set(entradas.filter((r) => !sinPlazas(r)).map((r) => `cibernarium:${r.original.id}`)),
  );
  assert.ok(entradas.every((r) => r.edicion.evidencia.sha256Captura));
  assert.ok(entradas.filter((r) => !sinPlazas(r)).every((r) => curso(r.original.id).edicion?.evidencia.sha256Captura));
});

test('1493667 conserva continuidad declarada, horas e idioma; plazas desconocidas siguen pendientes', () => {
  const c = curso('1493667');
  assert.equal(c.horas, DOS_HORAS);
  assert.equal(c.idioma, 'ca');
  assert.equal(c.edicion?.sincronia, 'a-tu-ritmo');
  assert.equal(c.edicion?.inscripcion.continuaDeclarada, true);
  assert.equal(c.edicion?.plazas, null);
});

test('1603906 es Zoom con sesión fija y tres horas; conserva la falta de plazas y no se ofrece', () => {
  const edicion = entradas.find((r) => r.original.id === '1603906')?.edicion;
  assert.equal(edicion?.modalidad, 'en-linea');
  assert.equal(edicion?.horas, TRES_HORAS);
  assert.equal(edicion?.sincronia, 'horario-fijo');
  assert.equal(edicion?.plazas, 'sin-plazas');
  assert.ok(!bolsa.some((c) => c.id === 'cibernarium:1603906'));
  const informe = cibernariumDelInforme(revisados, HOY);
  assert.ok(!informe?.formaciones.some((f) => f.enlace.endsWith('=1603906')));
});

test('1567420 no toma la disponibilidad de otras ediciones y conserva su falta de plazas', () => {
  const r = entradas.find((e) => e.original.id === '1567420');
  assert.ok(r);
  assert.equal(r.edicion.disponibilidad, null);
  assert.deepEqual(r.edicion.sesiones.map((x) => x.fecha).sort(), ['2026-10-22', '2026-10-23']);
  assert.equal(r.edicion.inscripcion.apertura, null);
  assert.equal(r.edicion.plazas, 'sin-plazas');
  assert.ok(!bolsa.some((c) => c.id === 'cibernarium:1567420'));
});

test('con los datos del paquete el 24/10/2026, las cinco ediciones sin plazas acreditadas no se ofrecen', () => {
  const dia = '2026-10-24';
  const cinco = ['1583112', '1603906', '1588261', '1587938', '1589041'];
  for (const id of cinco) {
    assert.equal(base.cibernarium.find((a) => a.id === id)?.edicion?.plazas, 'sin-plazas', id);
  }
  const ofrecidas = new Set(bolsaDeCursos(datos, dia).map((c) => c.id));
  const informe = cibernariumDelInforme(base, dia);
  for (const id of cinco) {
    assert.ok(!ofrecidas.has(`cibernarium:${id}`), id);
    assert.ok(!informe?.formaciones.some((f) => f.enlace.endsWith(`=${id}`)), id);
  }
});

test('1587950 sin vinculación no hereda ni fechas nuevas ni plazas de una edición distinta', () => {
  const c = curso('1587950');
  assert.equal(c.inicio, '2026-11-25');
  assert.equal(c.fin, '2026-11-26');
  assert.equal(c.horas, null);
  assert.equal(c.aDistancia, null);
  assert.equal(c.edicion?.vinculacion, 'pendiente');
});

test('1607444 conserva original y hechos actuales, sin afirmar una causa para el cambio de fechas', () => {
  const r = entradas.find((r) => r.original.id === '1607444');
  assert.equal(r?.original.inicio, '2026-10-29');
  assert.equal(curso('1607444').inicio, '2026-11-10');
  assert.equal(curso('1607444').horas, HORA_Y_MEDIA);
  assert.equal(curso('1607444').idioma, 'es');
  assert.equal(curso('1607444').edicion?.idFuente, '1607444');
});

test('fuente antigua sigue legible, pero ausencia de estado no acredita inscripción ni plazas', () => {
  const antigua = {
    ...base,
    cibernarium: [{ id: 'antigua', titulo: 'Curso', inicio: HOY, fin: '2026-12-31', modalidad: 'en-linea' as const }],
  };
  assert.ok(cibernariumDelInforme(antigua, HOY));
  const c = bolsaDeCursos({ ...datos, barcelonaActiva: antigua }, HOY).find((c) => c.id === 'cibernarium:antigua');
  assert.ok(c);
  assert.equal(c.momento, 'iniciado');
  assert.equal(c.edicion, undefined);
});
