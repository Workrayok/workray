// La caja de cursos de la hoja de ruta («What would you like to learn?», web/scripts/keeper/ui/courses.js y
// course-search.js). Fija que el motor de formación busca con las preferencias del recorrido y el formato que lee el
// Keeper; que solo se muestran cursos de la lista del motor (como mucho tres, sin repetir y con los datos del catálogo);
// la caída sin IA, con fallo y con el tiempo agotado a los cursos del motor sin explicación; el mensaje claro cuando
// nada encaja; y la paridad de las claves nuevas en los tres idiomas.
import './ui-isolate.ts';
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import type { PreferenciasSeleccion, SeleccionFormacion } from '../../src/seleccion-formacion/contrato.ts';
import { TEXTOS_KEEPER as ca } from '../../web/idiomas/ca/keeper.js';
import { cargarDiccionario } from '../../web/idiomas/cargar.js';
import { TEXTOS_KEEPER as en } from '../../web/idiomas/en/keeper.js';
import { TEXTOS_KEEPER as es } from '../../web/idiomas/es/keeper.js';
import type { CourseAdvice, CourseSearch } from '../../web/scripts/keeper/ui/core.js';
import { fijarIdioma } from '../../web/scripts/textos.js';
import type { Nodo } from '../web-recorrido-pasos/dom.ts';
import { prepararDom } from '../web-recorrido-pasos/dom.ts';
import { reiniciarInterfaz } from '../web-recorrido-pasos/interfaz-doble.ts';
import { opcionSintetica } from '../web-recorrido-pasos/opcion-sintetica.ts';
import { avanzar, EN_EL_DISPOSITIVO, keeperDoble, type Preparado, SIN_FIN, SIN_NADA } from './ui-keeper-double.ts';

const { startKeeper, useKeeper } = await import('../../web/scripts/keeper/ui/core.js');
const { KEEPER_WAIT_MS } = await import('../../web/scripts/keeper/ui/question.js');
const { courseBox } = await import('../../web/scripts/keeper/ui/courses.js');
const { soltarEspera } = await import('../../web/scripts/recorrido/pagina.js');
const { cancelarPeticiones } = await import('../../web/scripts/recorrido/api/transporte.js');
const { estado } = await import('../../web/scripts/recorrido/estado.js');
await cargarDiccionario('es');

const PETICION = 'Quiero usar la IA para escribir mis notas más rápido, pero solo tengo las tardes';
/** Un curso del motor, con su título oficial y su ritmo. */
function curso(id: string, titulo: string, sincronia: string) {
  const opcion = opcionSintetica('ia', id, { horas_publicadas: 6, modalidad: 'en-linea', sincronia });
  return { ...opcion, oferta: { ...opcion.oferta, titulo_programa: titulo, url: `https://ejemplo.invalid/${id}` } };
}
const NOTAS = curso('notas', 'Escribir notas con IA', 'asincrona');
const SALUD = curso('salud', 'Competencias digitales en salud', 'asincrona');
const DIRECTO = curso('directo', 'Notas clínicas en directo', 'sincrona');
const BASE: PreferenciasSeleccion = {
  etapa: 'inicial',
  idiomas: ['es'],
  modalidad: 'cualquiera',
  aceptaRegistro: null,
  requisitosConfirmados: [],
  excluidos: [],
};
const VUELTAS = 8;
/** Las claves de la caja: pregunta, ejemplo, botón, dos esperas, entrada, «por qué», gratuito, nota, coincidencias,
 * nada encaja, catálogo y fallo. */
const CLAVES_DE_LA_CAJA = 13;

/** Un motor de formación doble: guarda las preferencias que recibe y entrega estos cursos. */
function motor(cursos: object[]) {
  const recibidas: PreferenciasSeleccion[] = [];
  const select = async (preferencias: PreferenciasSeleccion) => {
    recibidas.push(preferencias);
    return { opciones: { ia: cursos, digital: [cursos[0]] } } as unknown as SeleccionFormacion;
  };
  return { select, recibidas };
}

/** Pone el Keeper, abre la caja con ese motor y envía la petición. */
async function preguntar(inicial: Partial<Preparado>, cursos: object[] = [NOTAS, SALUD, DIRECTO]) {
  const doble = keeperDoble({ estado: EN_EL_DISPOSITIVO, ...inicial });
  useKeeper(doble.keeper);
  await startKeeper();
  const { select, recibidas } = motor(cursos);
  const caja = courseBox({ base: BASE, select, signal: new AbortController().signal }) as unknown as Nodo;
  const [, campo, , resultado] = caja.children as Nodo[];
  (campo as Nodo).value = PETICION;
  caja.dispatchEvent(new Event('submit', { cancelable: true }));
  for (let vuelta = 0; vuelta < VUELTAS; vuelta += 1) {
    await avanzar();
  }
  return { llamadas: doble.llamadas, recibidas, resultado: resultado as Nodo };
}

/** Los títulos de las tarjetas que se ven, en orden. */
const titulos = (resultado: Nodo) =>
  resultado.querySelectorAll('.kp-course').map((tarjeta) => tarjeta.querySelector('h4')?.textContent ?? '');
const explicaciones = (resultado: Nodo) => resultado.querySelectorAll('.kp-course-why').map((p) => p.textContent);
/** Adónde lleva un enlace de la caja. */
const destino = (enlace: { getAttribute(nombre: string): string | null } | null | undefined) =>
  enlace?.getAttribute('href') ?? (enlace as { href?: string } | null | undefined)?.href ?? '';

beforeEach(() => {
  cancelarPeticiones();
  soltarEspera();
  prepararDom();
  reiniciarInterfaz();
  useKeeper(null);
  fijarIdioma('es');
  estado.ocupacion = { palabra: 'enfermera', titulo: 'Enfermeros' } as never;
  estado.tareas = [{ marcada: true, texto: 'Escribo las notas de cuidados' }] as never;
});

test('con el Keeper, el motor busca con su formato; solo se ven cursos de su lista, con su porqué y la nota', async () => {
  const consejo: CourseAdvice = {
    source: 'device',
    lead: 'Dos cursos gratuitos encajan con tus tardes y tus notas.',
    picks: [
      { id: 'notas', why: 'Enseña a redactar notas y lo puedes hacer por la noche.' },
      { id: 'inventado', why: 'Un curso que el motor no encontró.' },
      { id: 'notas', why: 'Repetido.' },
      { id: 'salud', why: null },
    ],
  };
  const busqueda: CourseSearch = { source: 'device', words: ['notas'], mode: 'online', pace: 'self-paced' };
  const { llamadas, recibidas, resultado } = await preguntar({ busqueda, consejo });
  assert.deepEqual(recibidas, [{ ...BASE, modalidad: 'en-linea' }]);
  // El curso con sesiones a hora fija no llega al Keeper: la persona solo tiene las tardes.
  const elegir = llamadas.find(({ tarea }) => tarea === 'elegir-cursos')?.preguntada as {
    occupation: string;
    tasks: string[];
    courses: { id: string; sheet: string }[];
  };
  assert.deepEqual(
    elegir.courses.map(({ id }) => id),
    ['notas', 'salud'],
  );
  assert.equal(elegir.occupation, 'enfermera');
  assert.deepEqual(elegir.tasks, ['Escribo las notas de cuidados']);
  assert.match(elegir.courses[0]?.sheet ?? '', /^Escribir notas con IA\. .*6 h publicadas/u);
  assert.deepEqual(titulos(resultado), ['Escribir notas con IA', 'Competencias digitales en salud']);
  assert.deepEqual(explicaciones(resultado), [
    'Por qué encaja: Enseña a redactar notas y lo puedes hacer por la noche.',
  ]);
  const texto = resultado.textContent;
  assert.match(texto, /En este dispositivo/u);
  assert.match(texto, /Dos cursos gratuitos encajan/u);
  assert.match(
    texto,
    /solo propone cursos que están en el catálogo, con sus datos oficiales\. Nunca se inventa ninguno\./u,
  );
  // Título, enlace y datos salen del catálogo.
  const enlace = resultado.querySelector('.kp-course')?.querySelector('a');
  assert.equal(destino(enlace), 'https://ejemplo.invalid/notas');
  assert.match(resultado.querySelector('.kp-course-meta')?.textContent ?? '', /6 h publicadas.*Gratuito/u);
});

for (const [caso, inicial] of [
  ['sin IA', { estado: SIN_NADA }],
  ['si el Keeper falla', { consejo: new Error('fallo del modelo') }],
  ['si el Keeper rechaza la tarea', { consejo: { off: 'needs-consent' } }],
] as [string, Partial<Preparado>][]) {
  test(`${caso}, la caja muestra los cursos del motor que coinciden, sin explicación`, async (t) => {
    t.mock.method(console, 'warn', () => {});
    const { resultado, recibidas } = await preguntar(inicial);
    assert.deepEqual(recibidas, [BASE]);
    assert.deepEqual(titulos(resultado), ['Escribir notas con IA', 'Notas clínicas en directo']);
    assert.deepEqual(explicaciones(resultado), []);
    assert.match(resultado.textContent, /Estos cursos del catálogo coinciden con tus palabras/u);
    assert.doesNotMatch(resultado.textContent, /solo propone cursos/u);
  });
}

test('con el tiempo agotado, la caja muestra los cursos del motor sin explicación', async (t) => {
  t.mock.method(console, 'warn', () => {});
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { resultado } = await preguntar({ consejo: SIN_FIN });
  assert.deepEqual(titulos(resultado), []);
  t.mock.timers.tick(KEEPER_WAIT_MS);
  for (let vuelta = 0; vuelta < VUELTAS; vuelta += 1) {
    await avanzar();
  }
  assert.deepEqual(titulos(resultado), ['Escribir notas con IA', 'Notas clínicas en directo']);
  assert.deepEqual(explicaciones(resultado), []);
});

test('una caja que se cierra mientras busca corta la petición al Keeper y ya no le pide el consejo', async () => {
  const doble = keeperDoble({ estado: EN_EL_DISPOSITIVO });
  useKeeper(doble.keeper);
  await startKeeper();
  const vida = new AbortController();
  const { select } = motor([NOTAS, SALUD, DIRECTO]);
  // La hoja de ruta se deja mientras el motor selecciona (hoja-de-ruta.js, olvidarHojaDeRuta).
  const cerrando = async (preferencias: PreferenciasSeleccion) => {
    vida.abort();
    return select(preferencias);
  };
  const caja = courseBox({ base: BASE, select: cerrando, signal: vida.signal }) as unknown as Nodo;
  const [, campo] = caja.children as Nodo[];
  (campo as Nodo).value = PETICION;
  caja.dispatchEvent(new Event('submit', { cancelable: true }));
  for (let vuelta = 0; vuelta < VUELTAS; vuelta += 1) {
    await avanzar();
  }
  const tareas = doble.llamadas.map(({ tarea }) => tarea);
  assert.deepEqual(tareas, ['buscar-cursos']);
  const [busqueda] = doble.llamadas;
  const senal = (busqueda?.opciones as { signal?: AbortSignal } | undefined)?.signal;
  assert.equal(senal?.aborted, true, 'la búsqueda en curso recibe el cierre de la caja');
});

test('si nada encaja, lo dice con una frase clara y ofrece el catálogo completo, sin inventar', async () => {
  const otros = [curso('hojas', 'Hojas de cálculo', 'asincrona')];
  const sinIa = await preguntar({ estado: SIN_NADA }, otros);
  assert.deepEqual(titulos(sinIa.resultado), []);
  assert.match(sinIa.resultado.textContent, /Ningún curso del catálogo encaja con lo que pides\./u);
  assert.equal(destino(sinIa.resultado.querySelector('a')), 'cursos.html');
  // Con el Keeper, una lista vacía o solo cursos que el motor no encontró también es «nada encaja».
  const inventado = await preguntar(
    { consejo: { source: 'device', lead: null, picks: [{ id: 'otro', why: null }] } },
    otros,
  );
  assert.deepEqual(titulos(inventado.resultado), []);
  assert.match(inventado.resultado.textContent, /Ningún curso del catálogo encaja/u);
});

test('las claves de la caja existen en los tres idiomas, con el nombre de la IA siempre desde {ia}', () => {
  const claves = (textos: Readonly<Record<string, string>>) =>
    Object.keys(textos).filter((clave) => clave.startsWith('keeper.courses.'));
  assert.equal(claves(en).length, CLAVES_DE_LA_CAJA);
  assert.deepEqual(claves(es), claves(en));
  assert.deepEqual(claves(ca), claves(en));
  for (const textos of [en, es, ca]) {
    for (const clave of claves(textos)) {
      assert.ok(textos[clave]?.trim(), clave);
      assert.ok(!textos[clave]?.includes('Workray'), `${clave} escribe el nombre en vez de {ia}`);
    }
    for (const clave of ['keeper.courses.searching', 'keeper.courses.choosing', 'keeper.courses.note']) {
      assert.match(textos[clave] ?? '', /\{ia\}/u, clave);
    }
  }
  assert.equal(
    en['keeper.courses.note'],
    '{ia} only suggests courses that are in the catalog, with their official details. It never invents one.',
  );
  assert.equal(en['keeper.courses.ask'], 'What would you like to learn?');
  assert.equal(en['keeper.courses.why'], 'Why it fits:');
});
