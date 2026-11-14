// La bolsa de cursos: una ficha por curso de las seis fuentes de cursos del paquete (sin los programas del catálogo del
// SEPE, que no son cursos), sin lo terminado ni lo empezado en lo que ya no se puede entrar, con la oferta del
// despliegue, y primero lo que se puede empezar.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { cargarDatos } from '../../../src/plataforma/node/datos.ts';
import { bolsaDeCursos, type CursoDeLaBolsa } from '../src/bolsa-de-cursos.ts';

const DATOS = cargarDatos(fileURLToPath(new URL('../../../datos/', import.meta.url)));
const HOY = '2026-10-21';
const BOLSA = bolsaDeCursos(DATOS, HOY);
const FUENTES: readonly CursoDeLaBolsa['fuente'][] = ['soc', 'consorci', 'fundae', 'citilab', 'cibernarium', 'abierta'];
/** Cuando ya han cerrado todas las preinscripciones de FUNDAE de la copia del 21/10. */
const MAS_ADELANTE = '2027-01-15';
/** Meses después de comprobar las fichas abiertas el 06/10/2026, sin copia nueva. */
const MESES_DESPUES = '2027-03-01';

const deLaFuente = (fuente: CursoDeLaBolsa['fuente'], bolsa = BOLSA) => bolsa.filter((c) => c.fuente === fuente);

test('bolsa: las seis fuentes, una ficha por identificador y ningún programa del catálogo', () => {
  assert.deepEqual([...new Set(BOLSA.map((c) => c.fuente))].sort(), [...FUENTES].sort());
  assert.ok(BOLSA.every((c) => c.tipo === 'curso' || c.tipo === 'prevista'));
  assert.equal(new Set(BOLSA.map((c) => c.id)).size, BOLSA.length);
  for (const c of BOLSA) {
    assert.ok(c.id.startsWith(`${c.fuente}:`) || c.id.startsWith('consorci-prevista:'), c.id);
    assert.ok(c.nombre, c.id);
  }
});

/** El aviso de un curso empezado sin inscripción confirmada, en los tres idiomas de la interfaz. */
const AVISO_EMPEZADO = {
  es: 'Ya ha empezado. Consulta con el centro si aún admite inscripciones.',
  ca: 'Ja ha començat. Consulta amb el centre si encara admet inscripcions.',
  en: 'It has already started. Ask the center whether it still accepts enrollments.',
};

test('bolsa: el momento sale del calendario y la inscripción, de su evidencia; lo terminado, fuera', () => {
  const propias = [...deLaFuente('soc'), ...deLaFuente('consorci'), ...deLaFuente('citilab')];
  for (const c of propias) {
    assert.ok(['por-iniciar', 'iniciado', 'sin-fecha'].includes(c.momento), c.id);
    assert.equal(c.inscripcion, 'sin-verificar', c.id);
    assert.ok(!c.fin || c.fin >= HOY, c.id);
  }
  const empezadas = propias.filter((c) => c.momento === 'iniciado');
  for (const fuente of ['soc', 'consorci', 'citilab'] as const) {
    assert.ok(
      empezadas.some((c) => c.fuente === fuente),
      fuente,
    );
  }
  for (const c of empezadas) {
    assert.ok(c.inicio && c.inicio <= HOY, c.id);
    assert.equal(c.conFecha, false, c.id);
    assert.equal(c.plazo, null, c.id);
    assert.deepEqual(c.aviso, AVISO_EMPEZADO, c.id);
  }
  assert.ok(BOLSA.filter((c) => c.momento !== 'iniciado').every((c) => c.aviso === undefined));
  // Un curso del SOC empezado con «en inscripció» en su estado no queda confirmado: esa etiqueta no es evidencia.
  const enLaBolsa = new Set(BOLSA.map((c) => c.id));
  const empezado = DATOS.formacion?.cursos.find(
    (c) =>
      /inscripci/u.test(c.estado) &&
      c.inicio !== null &&
      c.inicio <= HOY &&
      c.fin !== null &&
      c.fin >= HOY &&
      enLaBolsa.has(`soc:${c.id}`),
  );
  assert.ok(empezado);
  const ficha = BOLSA.find((c) => c.id === `soc:${empezado.id}`);
  assert.equal(ficha?.momento, 'iniciado');
  assert.equal(ficha?.inscripcion, 'sin-verificar');
  assert.deepEqual(ficha?.aviso, AVISO_EMPEZADO);
  assert.ok(!bolsaDeCursos(DATOS, '2099-01-01').some((c) => c.id === `soc:${empezado.id}`));
});

test('bolsa: una inscripción confirmada no se degrada al empezar; sin confirmar, no se presenta como inscribible', () => {
  const confirmadas = BOLSA.filter((c) => c.inscripcion === 'confirmada');
  assert.ok(confirmadas.some((c) => c.momento === 'iniciado'));
  for (const c of confirmadas) {
    assert.equal(c.conFecha, true, c.id);
    assert.equal(c.aviso, undefined, c.id);
  }
  for (const c of BOLSA.filter((x) => x.momento === 'iniciado' && x.inscripcion !== 'confirmada')) {
    assert.equal(c.conFecha, false, c.id);
  }
});

test('bolsa: lo con fecha, antes; lo empezado sin confirmar, al final, sin desplazar a lo que admite inscripción', () => {
  const primeraSinFecha = BOLSA.findIndex((c) => !c.conFecha);
  assert.ok(primeraSinFecha > 0);
  assert.ok(BOLSA.slice(primeraSinFecha).every((c) => !c.conFecha));
  const primeraConAviso = BOLSA.findIndex((c) => c.aviso !== undefined);
  assert.ok(primeraConAviso > primeraSinFecha);
  assert.ok(BOLSA.slice(primeraConAviso).every((c) => c.aviso !== undefined));
  assert.ok(BOLSA.slice(0, primeraConAviso).some((c) => c.momento === 'por-iniciar'));
});

test('bolsa: FUNDAE, a distancia, con su plazo y a quién admite, mientras la preinscripción está abierta', () => {
  const fundae = deLaFuente('fundae');
  assert.ok(fundae.length > 0);
  for (const c of fundae) {
    assert.equal(c.aDistancia, true);
    assert.equal(c.conFecha, true);
    assert.ok(c.plazo && c.plazo >= HOY, c.id);
    assert.match(c.paraQuien ?? '', /^(Para personas|No admite)/u);
    // La ficha del curso en la web de FUNDAE, con sus ediciones a distancia; no su buscador general.
    assert.equal(c.enlace, `https://experienciafundae.es/ficha-curso/oferta/2/${c.especialidad}`);
    assert.equal(c.enlaceEs, 'curso');
  }
  assert.ok(fundae.some((c) => c.especialidad === 'IFCT0049' && c.nombre === 'ChatGPT e inteligencia artificial'));
  assert.equal(deLaFuente('fundae', bolsaDeCursos(DATOS, MAS_ADELANTE)).length, 0);
});

test('bolsa: cada enlace dice qué abre; el del Consorci es la web de la primera entidad, nunca el curso', () => {
  for (const c of BOLSA) {
    assert.equal(c.enlaceEs === null, c.enlace === null, c.id);
  }
  const consorci = deLaFuente('consorci').filter((c) => c.enlace);
  assert.ok(consorci.length > 0);
  for (const c of consorci) {
    assert.equal(c.enlaceEs, 'entidad', c.id);
    assert.ok(c.entidades.length > 0, c.id);
  }
  for (const fuente of ['soc', 'fundae', 'cibernarium', 'abierta'] as const) {
    assert.ok(
      deLaFuente(fuente).every((c) => c.enlaceEs === 'curso'),
      fuente,
    );
  }
});

test('bolsa: la oferta del despliegue decide la formación abierta y los cursos de pago de Citilab', () => {
  assert.ok(deLaFuente('abierta').every((c) => c.aDistancia && c.conFecha));
  const sinAbierta = bolsaDeCursos(DATOS, HOY, { formacionAbierta: 'no', citilabDePago: false });
  assert.equal(deLaFuente('abierta', sinAbierta).length, 0);
  // La antigüedad de la comprobación no retira una ficha abierta: solo su fin publicado.
  const esperadas = (DATOS.formacionAbierta?.fichas ?? [])
    .filter((f) => f.titular === 'publico' && (f.fin === null || f.fin >= MESES_DESPUES))
    .map((f) => `abierta:${f.id}`)
    .sort();
  assert.deepEqual(
    deLaFuente('abierta', bolsaDeCursos(DATOS, MESES_DESPUES))
      .map((c) => c.id)
      .sort(),
    esperadas,
  );
  const gratuitos = DATOS.citilab?.cursos.filter((c) => c.coste.gratuito === true).map((c) => `citilab:${c.id}`) ?? [];
  assert.ok(deLaFuente('citilab').every((c) => gratuitos.includes(c.id)));
  const conPago = bolsaDeCursos(DATOS, HOY, { formacionAbierta: 'publica', citilabDePago: true });
  assert.ok(deLaFuente('citilab', conPago).length >= deLaFuente('citilab').length);
});

test('bolsa: el Cibernàrium, todo de IA y con fecha; nada desfasado', () => {
  const cibernarium = deLaFuente('cibernarium');
  assert.ok(cibernarium.length > 0);
  assert.ok(cibernarium.every((c) => c.conIa && c.conFecha && c.enlace?.startsWith('https://cibernarium.')));
  assert.ok(BOLSA.every((c) => !/covid/iu.test(c.nombre)));
});
