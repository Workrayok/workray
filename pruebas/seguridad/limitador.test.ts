import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BARRIDOS_FORZADOS_POR_VENTANA, crearLimitador } from '../../src/seguridad/limitador.ts';

const MAX_PETICIONES = 2;
const VENTANA = 1_000;
const TOPE_CLIENTES = 2;
const FRACCION_MS = 0.5;

test('ventana deslizante, clientes independientes y recuperación en el borde exacto', () => {
  let ahora = 0;
  const limitar = crearLimitador(MAX_PETICIONES, VENTANA, () => ahora);
  assert.equal(limitar('a'), true);
  assert.equal(limitar('a'), true);
  assert.equal(limitar('a'), false);
  assert.equal(limitar('b'), true);
  ahora = VENTANA - 1;
  assert.equal(limitar('a'), false);
  ahora++;
  assert.equal(limitar('a'), true);
});

test('el máximo de clientes barre antes de rechazar y conserva clientes conocidos', () => {
  let ahora = 0;
  const limitar = crearLimitador(MAX_PETICIONES, VENTANA, () => ahora, TOPE_CLIENTES);
  assert.equal(limitar('a'), true);
  assert.equal(limitar('b'), true);
  assert.equal(limitar('nuevo'), false);
  assert.equal(limitar('a'), true);
  ahora = VENTANA;
  assert.equal(limitar('nuevo'), true);
});

test('lleno, un cliente nuevo solo fuerza un barrido por fracción de ventana, no uno en cada petición', () => {
  const intervalo = VENTANA / BARRIDOS_FORZADOS_POR_VENTANA;
  const antesDeCaducar = VENTANA - intervalo / 2;
  let ahora = 0;
  const limitar = crearLimitador(MAX_PETICIONES, VENTANA, () => ahora, TOPE_CLIENTES);
  assert.equal(limitar('a'), true);
  ahora = 1;
  assert.equal(limitar('b'), true);
  ahora = antesDeCaducar;
  assert.equal(limitar('c'), false);
  // a y b ya han caducado, pero el último barrido forzado es reciente: se rechaza sin recorrer la memoria.
  ahora = VENTANA + 1;
  assert.equal(limitar('d'), false);
  ahora = antesDeCaducar + intervalo;
  assert.equal(limitar('d'), true);
});

test('una ventana cero, negativa o no finita no puede configurar el limitador', () => {
  for (const ventana of [0, -1, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
    assert.throws(() => crearLimitador(1, ventana, () => 0), RangeError);
  }
});

test('cero sigue cerrando y una ventana positiva fraccionaria conserva su borde', () => {
  assert.equal(crearLimitador(0, VENTANA, () => 0)('cliente'), false);
  assert.equal(crearLimitador(1, VENTANA, () => 0, 0)('cliente'), false);
  let ahora = 0;
  const limitar = crearLimitador(1, FRACCION_MS, () => ahora);
  assert.equal(limitar('a'), true);
  assert.equal(limitar('a'), false);
  ahora = FRACCION_MS;
  assert.equal(limitar('a'), true);
});
