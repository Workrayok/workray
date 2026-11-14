// Contrato de idiomas: códigos exactos y rechazo de valores externos sin coerción ni normalización.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  esIdioma,
  IDIOMA_DE_LOS_DATOS,
  IDIOMA_POR_DEFECTO,
  IDIOMAS,
  type Idioma,
  type IdiomaDeDato,
} from '../../src/comun/idioma.ts';

const CODIGOS_AJENOS: readonly unknown[] = Object.freeze([
  '',
  'fr',
  'ES',
  'CA',
  'EN',
  'es-ES',
  'ca-ES',
  'en-US',
  'en-GB',
  ' es',
  'es ',
  'ca\n',
  'castellano',
  'catalán',
  'inglés',
  'english',
]);
const VALORES_AJENOS: readonly unknown[] = Object.freeze([
  null,
  undefined,
  false,
  true,
  0,
  1,
  NaN,
  Infinity,
  [],
  ['es'],
  { idioma: 'ca' },
  Symbol('es'),
  1n,
]);

test('la lista admite castellano, catalán e inglés en ese orden, con el castellano por defecto y de los datos', () => {
  const defecto: 'es' = IDIOMA_POR_DEFECTO;
  const datos: 'es' = IDIOMA_DE_LOS_DATOS;
  assert.deepEqual({ idiomas: IDIOMAS, defecto, datos }, { idiomas: ['es', 'ca', 'en'], defecto: 'es', datos: 'es' });
});

test('la guarda admite los tres códigos exactos y estrecha una entrada externa al tipo Idioma', () => {
  for (const valor of ['es', 'ca', 'en']) {
    assert.equal(esIdioma(valor), true);
    if (esIdioma(valor)) {
      const idioma: Idioma = valor;
      assert.equal(idioma, valor);
    }
  }
});

test('el idioma de un dato usa los códigos de la interfaz: el inglés de la OIT es el de la respuesta', () => {
  const idiomaDeDato: IdiomaDeDato = 'en';
  const comoRespuesta: Idioma = idiomaDeDato;
  assert.equal(esIdioma(comoRespuesta), true);
});

test('la guarda rechaza códigos ajenos sin cambiar mayúsculas, espacios ni variantes regionales', () => {
  for (const valor of CODIGOS_AJENOS) {
    assert.equal(esIdioma(valor), false, String(valor));
  }
});

test('la guarda rechaza entradas no textuales sin coerción ni lectura de sus propiedades', () => {
  const enganoso = {
    toString(): string {
      throw new Error('La guarda no debe convertir objetos a texto');
    },
  };
  for (const valor of [...VALORES_AJENOS, enganoso]) {
    assert.equal(esIdioma(valor), false);
  }
});
