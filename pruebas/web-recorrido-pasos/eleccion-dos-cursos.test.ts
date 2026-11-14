import './dom.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { SeleccionFormacion } from '../../src/seleccion-formacion/contrato.ts';
import { cargarDiccionario } from '../../web/idiomas/cargar.js';
import { crearPropuesta } from '../../web/scripts/recorrido/propuesta-hoja.js';
import { fijarIdioma } from '../../web/scripts/textos.js';
import { type Nodo, prepararDom } from './dom.ts';

await cargarDiccionario('es');
function opcion(bloque: string, id: string) {
  return {
    bloque,
    oferta: {
      unidad: { id, programa_id: `programa-${id}` },
      titulo_programa: `Curso ${id}`,
      url: 'https://ejemplo.invalid/curso',
    },
    proveedor: 'Proveedor',
    motivo: { es: 'Materia revisada', ca: 'Matèria revisada' },
  };
}
test('exige dos elecciones explícitas en bloques distintos y permite acceder a la oferta', () => {
  prepararDom();
  fijarIdioma('es');
  const llamadas: string[][] = [];
  const excluidos: string[] = [];
  const vista = crearPropuesta(
    { opciones: { ia: [opcion('ia', 'a')], digital: [opcion('digital', 'b')] } } as unknown as SeleccionFormacion,
    {
      alConfirmar: (a: string, b: string) => llamadas.push([a, b]),
      alRevisar: () => {},
      alExcluir: (programa: string) => {
        excluidos.push(programa);
      },
    },
  );
  const nodos = vista.querySelectorAll('input') as unknown as Nodo[];
  const boton = vista.querySelector('.rc-boton-principal') as unknown as Nodo;
  assert.equal(nodos.length, 2);
  boton.dispatchEvent(new Event('click'));
  assert.deepEqual(llamadas, []);
  assert.ok(nodos[0]);
  nodos[0].checked = true;
  boton.dispatchEvent(new Event('click'));
  assert.deepEqual(llamadas, []);
  assert.ok(nodos[1]);
  nodos[1].checked = true;
  boton.dispatchEvent(new Event('click'));
  assert.deepEqual(llamadas, [['a', 'b']]);
  assert.equal(vista.querySelectorAll('a').length, 2);
  (vista.querySelector('.rc-hoja-curso button') as unknown as Nodo).dispatchEvent(new Event('click'));
  assert.deepEqual(excluidos, ['programa-a']);
});
test('si falta un grupo lo explica y nunca permite confirmar', () => {
  prepararDom();
  fijarIdioma('es');
  let llamadas = 0;
  const vista = crearPropuesta(
    { opciones: { ia: [opcion('ia', 'a')], digital: [] } } as unknown as SeleccionFormacion,
    {
      alConfirmar: () => llamadas++,
      alRevisar: () => {},
      alExcluir: () => {},
    },
  );
  assert.match(vista.textContent ?? '', /No hay ofertas/u);
  (vista.querySelector('.rc-boton-principal') as unknown as Nodo).dispatchEvent(new Event('click'));
  assert.equal(llamadas, 0);
});

test('cada propuesta conserva identificadores propios cuando las anteriores siguen en el chat', () => {
  prepararDom();
  fijarIdioma('es');
  const seleccion = {
    opciones: { ia: [opcion('ia', 'a')], digital: [opcion('digital', 'b')] },
  } as unknown as SeleccionFormacion;
  const acciones = { alConfirmar: () => {}, alRevisar: () => {}, alExcluir: () => {} };
  const primera = crearPropuesta(seleccion, acciones);
  const segunda = crearPropuesta(seleccion, acciones);
  const a = [...primera.querySelectorAll('input')].map((i) => i.id);
  const b = [...segunda.querySelectorAll('input')].map((i) => i.id);
  assert.ok(a.every((id) => !b.includes(id)));
});

test('enseña el aviso de horarios al elegir ambos cursos y lo actualiza al cambiar una elección', () => {
  prepararDom();
  fijarIdioma('es');
  const seleccion = {
    opciones: { ia: [opcion('ia', 'a')], digital: [opcion('digital', 'b'), opcion('digital', 'c')] },
  } as unknown as SeleccionFormacion;
  const vista = crearPropuesta(seleccion, {
    alConfirmar: () => {},
    alRevisar: () => {},
    alExcluir: () => {},
    avisoHorarios: (ia: string, digital: string) => {
      const nodo = document.createElement('p');
      nodo.textContent = `Horarios ${ia} ${digital}`;
      return nodo;
    },
  });
  const entradas = vista.querySelectorAll('input');
  assert.ok(entradas[0] && entradas[1] && entradas[2]);
  entradas[0].checked = true;
  entradas[0].dispatchEvent(new Event('change'));
  assert.doesNotMatch(vista.textContent ?? '', /Horarios a b/u);
  entradas[1].checked = true;
  entradas[1].dispatchEvent(new Event('change'));
  assert.match(vista.textContent ?? '', /Horarios a b/u);
  entradas[1].checked = false;
  entradas[2].checked = true;
  entradas[2].dispatchEvent(new Event('change'));
  assert.match(vista.textContent ?? '', /Horarios a c/u);
  assert.doesNotMatch(vista.textContent ?? '', /Horarios a b/u);
});
