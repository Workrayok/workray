import './aislar.ts';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { after, mock, test } from 'node:test';
import { cargarDiccionario } from '../../web/idiomas/cargar.js';
import { estado, reiniciarEstado } from '../../web/scripts/recorrido/estado.js';
import { fijarIdioma } from '../../web/scripts/textos.js';
import { type Nodo, pagina, prepararDom } from './dom.ts';
import { moverRelojFormacion, peticionesFormacion, prepararFormacionLocal } from './formacion-local-doble.ts';
import { observadas, reiniciarInterfaz } from './interfaz-doble.ts';

registerHooks({
  resolve(spec, contexto, siguiente) {
    if (contexto.parentURL?.endsWith('/recorrido/formacion/cliente.js') && spec === '../../motor-local/cliente.js') {
      return { url: new URL('./formacion-local-doble.ts', import.meta.url).href, shortCircuit: true };
    }
    if (spec.includes('/motor/src/catalogo-cursos/calendarios.js')) {
      return { url: new URL('../../src/catalogo-cursos/calendarios.ts', import.meta.url).href, shortCircuit: true };
    }
    if (spec.includes('/motor/src/catalogo-cursos/forma.js')) {
      return { url: new URL('../../src/catalogo-cursos/forma.ts', import.meta.url).href, shortCircuit: true };
    }
    return siguiente(spec, contexto);
  },
});
mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-11-07T00:00:00Z') });
after(() => mock.timers.reset());
const { empezarHojaDeRuta, olvidarHojaDeRuta } = await import('../../web/scripts/recorrido/hoja-de-ruta.js');
await cargarDiccionario('es');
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
const vuelta = () => new Promise((r) => setTimeout(r, 0));
async function propuesta(
  obtenerAcreditaciones?: (
    signal: AbortSignal,
  ) => Promise<import('../../web/scripts/recorrido/plan-formacion/contrato.js').AcreditacionPlan[]>,
) {
  prepararDom();
  Object.defineProperty(pagina, 'baseURI', { configurable: true, value: 'https://dispositivo.test/recorrido.html' });
  reiniciarEstado();
  reiniciarInterfaz();
  fijarIdioma('es');
  olvidarHojaDeRuta();
  prepararFormacionLocal(async () => ({ catalogo, companero }), Date.parse('2026-11-07T00:00:00Z'));
  empezarHojaDeRuta({
    dicho: 'Preparar formación',
    alAcabar: () => {},
    ...(obtenerAcreditaciones ? { obtenerAcreditaciones } : {}),
  });
  const form = observadas.nodos.at(-1) as Nodo;
  const controles = form.querySelectorAll('select');
  (controles.find((s) => s.id.endsWith('-registro')) as Nodo).value = 'si';
  (controles.find((s) => s.id.endsWith('-etapa')) as Nodo).value = 'inicial';
  (controles.find((s) => s.id.endsWith('-agenda.nivel-digital')) as Nodo).value = 'intermedio';
  const inputs = form.querySelectorAll('input') as Nodo[];
  (inputs.find((x) => x.id.startsWith('idioma-') && x.id.endsWith('-ca')) as Nodo).checked = true;
  (inputs.find((x) => x.id.startsWith('dia-') && x.id.endsWith('-1')) as Nodo).checked = true;
  (inputs.find((x) => x.id.startsWith('minutos-')) as Nodo).value = '45';
  (inputs.find((x) => x.id.startsWith('inicio-')) as Nodo).value = '2026-11-09';
  form.dispatchEvent(new Event('submit'));
  await vuelta();
  const vista = observadas.nodos.at(-1) as Nodo;
  const entradas = vista.querySelectorAll('input') as Nodo[];
  assert.ok(entradas.some((x) => x.name.endsWith('-ia')));
  assert.ok(entradas.some((x) => x.name.endsWith('-digital')));
  (entradas.find((x) => x.name.endsWith('-ia')) as Nodo).checked = true;
  (entradas.find((x) => x.name.endsWith('-digital')) as Nodo).checked = true;
  return vista;
}
test('sin días, tiempo y fecha explícitos no prepara ni inventa una agenda', async () => {
  prepararDom();
  Object.defineProperty(pagina, 'baseURI', { configurable: true, value: 'https://dispositivo.test/recorrido.html' });
  reiniciarEstado();
  reiniciarInterfaz();
  fijarIdioma('es');
  olvidarHojaDeRuta();
  prepararFormacionLocal(async () => ({ catalogo, companero }), Date.parse('2026-11-07T00:00:00Z'));
  empezarHojaDeRuta({ dicho: 'Preparar formación', alAcabar: () => {} });
  const form = observadas.nodos.at(-1) as Nodo;
  const controles = form.querySelectorAll('select');
  (controles.find((s) => s.id.endsWith('-registro')) as Nodo).value = 'si';
  (controles.find((s) => s.id.endsWith('-etapa')) as Nodo).value = 'inicial';
  (controles.find((s) => s.id.endsWith('-agenda.nivel-digital')) as Nodo).value = 'intermedio';
  form.dispatchEvent(new Event('submit'));
  await vuelta();
  assert.equal(peticionesFormacion.length, 0);
  assert.match(form.textContent, /Indica al menos un día/u);
});
test('confirma exactamente las dos ofertas elegidas tras revalidar en el dispositivo', async () => {
  const vista = await propuesta();
  (vista.querySelector('.rc-boton-principal') as Nodo).dispatchEvent(new Event('click'));
  await vuelta();
  assert.deepEqual(
    estado.hojaDeRuta?.plan.elecciones.map((o) => o.bloque),
    ['ia', 'digital'],
  );
  assert.equal(estado.hojaDeRuta?.plan.elecciones.length, 2);
  assert.deepEqual(estado.hojaDeRuta?.plan.disponibilidad, { dias: [1], minutosPorDia: 45 });
  assert.equal(estado.hojaDeRuta?.plan.preferencias.inicio, '2026-11-09');
  assert.equal(estado.hojaDeRuta?.plan.preferencias.nivelDigital, 'intermedio');
  for (const peticion of peticionesFormacion) {
    assert.doesNotMatch(peticion.cuerpo, /2026-11-09|minutosPorDia|nivelDigital|dias/u);
  }
});
test('si las ofertas dejan de estar vigentes antes de confirmar no guarda el plan', async () => {
  const vista = await propuesta();
  moverRelojFormacion(Date.parse('2099-01-01T00:00:00Z'));
  (vista.querySelector('.rc-boton-principal') as Nodo).dispatchEvent(new Event('click'));
  await vuelta();
  assert.equal(estado.hojaDeRuta, null);
});

test('una respuesta antigua de formación no se confunde con el contrato de dos cursos', async () => {
  const { seleccionarFormacion } = await import('../../src/seleccion-formacion/seleccionar.ts');
  const { leerSeleccion } = await import('../../web/scripts/recorrido/formacion/cliente.js');
  const p = {
    etapa: 'inicial',
    idiomas: ['es'],
    modalidad: 'cualquiera',
    aceptaRegistro: true,
    requisitosConfirmados: [],
    excluidos: [],
  } as const;
  const nueva = seleccionarFormacion(catalogo, companero, p, Date.parse('2026-11-07T00:00:00Z'));
  assert.equal(nueva.schema_version, 2);
  assert.equal(leerSeleccion(nueva).schema_version, 2);
  const { opciones: _opciones, ...anterior } = nueva;
  assert.throws(() => leerSeleccion({ ...anterior, schema_version: 1 }), /incompatible/u);
  assert.throws(() => leerSeleccion({ ...nueva, schema_version: 1 }), /incompatible/u);
});

test('ofertas reales muestran por separado límite y acceso al aula, sin inventar matrícula o ficha', async () => {
  const vista = await propuesta();
  assert.match(vista.textContent ?? '', /Límite publicado aplicable/u);
  assert.match(vista.textContent ?? '', /Acceso al aula/u);
  assert.match(vista.textContent ?? '', /2026-12-31T23:59:00\+01:00/u);
  assert.match(vista.textContent ?? '', /Sin fecha de matrícula acreditada/u);
  assert.match(vista.textContent ?? '', /Sin ficha de aprendizaje acreditada/u);
});

test('si cambia el día antes de confirmar, explica que hay que elegir otra fecha', async () => {
  const vista = await propuesta();
  moverRelojFormacion(Date.parse('2026-11-09T23:30:00Z'));
  (vista.querySelector('.rc-boton-principal') as Nodo).dispatchEvent(new Event('click'));
  await vuelta();
  assert.equal(estado.hojaDeRuta, null);
  assert.ok(observadas.mensajes.some((m) => JSON.stringify(m).includes('agenda.fecha-pasada')));
});

const certificado = {
  codigo: 'ABCD1234',
  nombre: 'Transporte',
  nivel: 2 as const,
  relacion: 'ocupacion' as const,
  enlaceBoe: 'https://www.boe.es/ejemplo',
  ocupacion: '8331.1',
  idioma: 'es' as const,
  tramite: 'https://tramits.gencat.cat/ca/21900_Acreditat',
  fuente: 'Fuente oficial',
  comprobado: '2026-10-20',
  ofertaActualizada: '2026-10-01',
};
test('la elección de acreditación se incorpora sin alterar los dos cursos', async () => {
  const vista = await propuesta(async () => [certificado]);
  (vista.querySelector('.rc-boton-principal') as Nodo).dispatchEvent(new Event('click'));
  await vuelta();
  const eleccion = observadas.nodos.at(-1) as Nodo;
  assert.match(eleccion.textContent, /ABCD1234/u);
  (eleccion.querySelector('button') as Nodo).dispatchEvent(new Event('click'));
  await vuelta();
  assert.deepEqual(estado.hojaDeRuta?.plan.acreditacion, certificado);
  assert.deepEqual(
    estado.hojaDeRuta?.plan.elecciones.map((o) => o.bloque),
    ['ia', 'digital'],
  );
});
test('una oferta caducada mientras se elige acreditación no se guarda', async () => {
  const vista = await propuesta(async () => [certificado]);
  (vista.querySelector('.rc-boton-principal') as Nodo).dispatchEvent(new Event('click'));
  await vuelta();
  const eleccion = observadas.nodos.at(-1) as Nodo;
  moverRelojFormacion(Date.parse('2099-01-01T00:00:00Z'));
  (eleccion.querySelector('button') as Nodo).dispatchEvent(new Event('click'));
  await vuelta();
  assert.equal(estado.hojaDeRuta, null);
});
