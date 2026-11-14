// Ofertas exclusivamente sintéticas; no activan una entrega ni sustituyen sus decisiones de vigencia.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { contieneBusqueda, palabrasBuscadas, rangosEncontrados } from '../../src/catalogo-cursos/busqueda.ts';
import { consultarCatalogo, type FiltrosCatalogo } from '../../src/catalogo-cursos/consulta.ts';
import type { CampoHecho, EntregaCatalogo, HechoCatalogo, OfertaCatalogo } from '../../src/catalogo-cursos/contrato.ts';
import { leerCatalogo } from '../../src/catalogo-cursos/lectura.ts';
import { temasDelCurso } from '../../src/catalogo-cursos/temas.ts';

const BASE = leerCatalogo(
  readFileSync(new URL('../fixtures/catalogo-cursos-publico.utf8', import.meta.url)),
  JSON.parse(readFileSync(new URL('../fixtures/catalogo-cursos-publico.referencia.json', import.meta.url), 'utf8')),
);
const AHORA = Date.parse('2026-10-22T11:00:00Z');
const FILTROS: FiltrosCatalogo = { texto: '', idioma: '', modalidad: '', nivel: '', tema: '', orden: 'proximos' };
function hecho(oferta: OfertaCatalogo, campo: CampoHecho, valor: HechoCatalogo['valor']): OfertaCatalogo {
  return {
    ...oferta,
    hechos: {
      ...oferta.hechos,
      [campo]: {
        ...oferta.hechos[campo],
        valor,
        motivo: valor === null ? 'no_consta_en_evidencia' : 'conocido',
      },
    },
  };
}
function oferta(id: string, titulo: string): OfertaCatalogo {
  const original = BASE.ofertas[0];
  assert.ok(original);
  return hecho(
    hecho(
      {
        ...original,
        titulo_programa: titulo,
        unidad: {
          ...original.unidad,
          id,
          programa_id: id,
        },
      },
      'coste_formacion_tipo',
      'gratis_formacion',
    ),
    'coste_formacion',
    0,
  );
}
function entrega(ofertas: readonly OfertaCatalogo[]): EntregaCatalogo {
  return Object.freeze({
    ...BASE,
    ofertas: Object.freeze(ofertas),
    cobertura: { recurso: ofertas.length, edicion: 0 },
  });
}
function consultar(datos: EntregaCatalogo, filtros: Partial<FiltrosCatalogo> = {}) {
  return consultarCatalogo(datos, { ...FILTROS, ...filtros }, AHORA);
}
const MIXTA = hecho(hecho(oferta('b', 'Excel avanzado'), 'modalidad', 'mixta'), 'idiomas_declarados', ['ca']);
const LINEA = hecho(hecho(oferta('a', 'Introducción a la IA'), 'modalidad', 'en-linea'), 'idiomas_declarados', ['es']);
const PRESENCIAL = hecho(hecho(oferta('c', 'Ciberseguridad'), 'modalidad', 'presencial'), 'idiomas_declarados', ['en']);
const DESCONOCIDA = oferta('d', 'Farmacia avanzada');
const DATOS = entrega([LINEA, MIXTA, PRESENCIAL, DESCONOCIDA]);
const TOTAL_SINTETICO = 4;

test('solo formación gratuita acreditada antes de su límite publicado; no transforma desconocidos ni reescribe el asset', () => {
  const original = JSON.stringify(DATOS);
  const desconocida = BASE.ofertas[0];
  assert.ok(desconocida);
  assert.equal(consultar(entrega([desconocida])).total, 0);
  assert.equal(consultar(entrega([hecho(LINEA, 'coste_formacion', 10)])).total, 0);
  assert.equal(consultar(entrega([hecho(LINEA, 'coste_formacion_tipo', 'gratis_parcial')])).total, 0);
  const semanasDespues = Date.parse('2026-12-01T10:00:00Z');
  assert.equal(consultarCatalogo(DATOS, FILTROS, semanasDespues).total, TOTAL_SINTETICO);
  const limite = '2026-11-02T10:00:00Z';
  const conLimite = entrega([{ ...LINEA, cierra_el: limite }, MIXTA]);
  assert.equal(consultarCatalogo(conLimite, FILTROS, Date.parse(limite) - 1).total, 2);
  assert.deepEqual(
    consultarCatalogo(conLimite, FILTROS, Date.parse(limite)).ofertas.map((o) => o.unidad.id),
    ['b'],
  );
  assert.equal(JSON.stringify(DATOS), original);
});

test('mixta cuenta y filtra en ambas modalidades; desconocida solo con Todos', () => {
  assert.deepEqual(
    consultar(DATOS, { modalidad: 'en-linea' }).ofertas.map((o) => o.unidad.id),
    ['b', 'a'],
  );
  assert.deepEqual(
    consultar(DATOS, { modalidad: 'presencial' }).ofertas.map((o) => o.unidad.id),
    ['c', 'b'],
  );
  const cuentas = consultar(DATOS).cuentas.get('modalidad');
  assert.equal(cuentas?.get('todo'), TOTAL_SINTETICO);
  assert.equal(cuentas?.get('en-linea'), 2);
  assert.equal(cuentas?.get('presencial'), 2);
});

test('recuentos cruzados excluyen solo su filtro propio y conservan búsqueda y demás elecciones', () => {
  const q = consultar(DATOS, { texto: 'excel', idioma: 'es', modalidad: 'en-linea' });
  assert.equal(q.ofertas.length, 0);
  assert.equal(q.cuentas.get('idioma')?.get('ca'), 1);
  assert.equal(q.cuentas.get('idioma')?.get('todo'), 1);
  assert.equal(q.cuentas.get('modalidad')?.get('todo'), 0);
  assert.equal(q.total, TOTAL_SINTETICO);
});

test('nivel y calendarios sin soporte no se infieren del título; órdenes sin fechas acreditadas son alfabéticos', () => {
  assert.equal(consultar(DATOS, { nivel: 'avanzado' }).ofertas.length, 0);
  assert.equal(consultar(DATOS, { nivel: 'no-indicado' }).ofertas.length, TOTAL_SINTETICO);
  const porNombre = consultar(DATOS, { orden: 'nombre' }).ofertas;
  assert.deepEqual(porNombre, consultar(DATOS, { orden: 'proximos' }).ofertas);
  assert.deepEqual(
    porNombre.map((o) => o.titulo_programa),
    ['Ciberseguridad', 'Excel avanzado', 'Farmacia avanzada', 'Introducción a la IA'],
  );
});

test('búsqueda usa normalización común, todas las palabras y límites completos para IA/AI', () => {
  assert.equal(consultar(DATOS, { texto: 'INTRODUCCION ia' }).ofertas[0], LINEA);
  assert.equal(consultar(DATOS, { texto: 'ia farmacia' }).ofertas.length, 0);
  assert.equal(contieneBusqueda('Farmacia avanzada', palabrasBuscadas('ia')), false);
  assert.equal(contieneBusqueda('AI: tareas y datos', palabrasBuscadas('ai datos')), true);
  assert.equal(contieneBusqueda('Programación', palabrasBuscadas('programa')), true);
  // Una oferta sintética sin revisión no adquiere una materia por contener una marca en su título.
  assert.equal(consultar(DATOS, { texto: 'ofimatica' }).ofertas.length, 0);
  assert.deepEqual(consultar(DATOS, { texto: 'excel' }).ofertas, [MIXTA]);
});

test('los rangos conservan caracteres y acentos combinados; el título sigue siendo texto literal', () => {
  const titulo = '😀 Cafe\u0301 y programación <script>';
  const rangos = rangosEncontrados(titulo, 'cafe programacion');
  assert.deepEqual(
    rangos.map(([a, b]) => titulo.slice(a, b)),
    ['Cafe\u0301', 'programación'],
  );
  const frase = 'farmacia IA';
  assert.deepEqual(rangosEncontrados(frase, 'ia'), [['farmacia '.length, frase.length]]);
  assert.deepEqual(rangosEncontrados('Excel', '<script>'), []);
});

test('la API de títulos conserva sus indicadores; la consulta exige la identidad revisada de la oferta', () => {
  for (const [titulo, temas] of [
    ['Introducción a la IA', ['ia']],
    ['Farmacia avanzada', ['oficio']],
    ['Excel avanzado', ['ofimatica']],
    ['Ciberseguridad', ['seguridad']],
    ['Programación en Python', ['datos']],
    ['Marketing', ['empresa']],
    ['Competències digitals', ['digital']],
    ['Competencias digitales con Excel', ['digital', 'ofimatica']],
    ['Python y marketing', ['datos', 'empresa']],
    ['IA con Excel', ['ia', 'ofimatica']],
    ['Desarrollo profesional', ['no-indicado']],
  ] as const) {
    assert.deepEqual(temasDelCurso(titulo), temas, titulo);
  }
  const mixta = oferta('temas', 'IA con Excel');
  const python = oferta('python', 'Python y marketing');
  const datos = entrega([mixta, python, oferta('generico', 'Desarrollo profesional')]);
  for (const tema of ['datos', 'empresa', 'ia', 'ofimatica', 'oficio']) {
    assert.equal(consultar(datos, { tema }).ofertas.length, 0, tema);
  }
  assert.deepEqual(consultar(datos, { tema: 'no-indicado' }).ofertas, consultar(datos).ofertas);
  assert.equal(consultar(datos).total, datos.ofertas.length);
});

test('un idioma conocido distinto de ES/CA/EN no se convierte en No indicado', () => {
  const francesa = hecho(oferta('frances', 'Formación general'), 'idiomas_declarados', ['fr']);
  const datos = entrega([francesa, DESCONOCIDA]);
  assert.equal(consultar(datos).cuentas.get('idioma')?.get('no-indicado'), 1);
  assert.deepEqual(consultar(datos, { idioma: 'no-indicado' }).ofertas, [DESCONOCIDA]);
  assert.equal(consultar(datos).total, 2);
});

test('una oferta sin revisión se busca por su título y no por una materia que aún no tiene', () => {
  const artificial = oferta('artificial', 'Inteligencia artificial aplicada');
  const datos = entrega([artificial, DESCONOCIDA]);
  assert.deepEqual(consultar(datos, { texto: 'inteligencia artificial' }).ofertas, [artificial]);
  assert.equal(consultar(datos, { texto: 'ia' }).ofertas.length, 0);
});
