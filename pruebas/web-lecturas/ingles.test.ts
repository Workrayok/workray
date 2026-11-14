import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { diferenciasDelIngles, RUTA_DEL_INGLES } from '../../herramientas/web/lecturas/ingles.ts';
import {
  comoRegistro,
  IDIOMA_A_MANO,
  IDIOMAS_GENERADOS,
  leerRegistro,
} from '../../herramientas/web/lecturas/registro.ts';
import { archivosDeBiblioteca, generar, inglesDesalineado } from '../../herramientas/web/lecturas.ts';
import { IDIOMAS } from '../../src/comun/idioma.ts';
import { TEXTOS_LECTURAS as en } from '../../web/idiomas/en/lecturas.js';

const registro = leerRegistro();
const MARCAS = [
  '  // ---------- Guías y Biblioteca: lo escribe herramientas/web/lecturas.ts ----------',
  '  // ---------- Fin de Guías y Biblioteca ----------',
] as const;
const ARCHIVO = `{\n${MARCAS[0]}\n${MARCAS[1]}\n}`;

test('los idiomas generados y el que se mantiene a mano son, sin repetirse, todos los de la interfaz', () => {
  assert.deepEqual([...IDIOMAS_GENERADOS, IDIOMA_A_MANO].sort(), [...IDIOMAS].sort());
  assert.ok(!(IDIOMAS_GENERADOS as readonly string[]).includes(IDIOMA_A_MANO));
});

test('el generador nunca escribe el inglés: solo da los diccionarios de castellano y catalán', () => {
  assert.deepEqual(Object.keys(generar(registro).diccionarios), [...IDIOMAS_GENERADOS]);
  const rutas = [...archivosDeBiblioteca().keys()];
  assert.ok(!rutas.includes(RUTA_DEL_INGLES), rutas.join(', '));
  assert.ok(rutas.includes('web/idiomas/es/lecturas.js') && rutas.includes('web/idiomas/ca/lecturas.js'));
});

test('el inglés escrito a mano tiene las mismas claves, en el mismo orden, y los mismos marcadores', async () => {
  assert.deepEqual(await inglesDesalineado(), []);
  assert.deepEqual(Object.keys(en), Object.keys(generar(registro).diccionarios.es).sort());
});

test('una lectura nueva sin inglés se detecta con sus claves', async () => {
  const [primera] = registro.lecturas;
  assert.ok(primera);
  const nueva = { ...primera, id: 'lectura-sin-ingles' };
  const diferencias = await inglesDesalineado(comoRegistro({ ...registro, lecturas: [...registro.lecturas, nueva] }));
  assert.equal(diferencias.length, 1, diferencias.join('\n'));
  for (const campo of ['titulo', 'resumen', 'interes']) {
    assert.ok(diferencias[0]?.includes(`«lecturas.lectura-sin-ingles.${campo}»`), campo);
  }
});

test('marcadores distintos, textos vacíos, claves de más, otro orden y marcas perdidas se nombran', () => {
  const castellano = { a: 'Comprobado el {fecha}', b: '{vistas} de {total}', c: 'Texto' };
  const comparar = (ingles: unknown, archivo = ARCHIVO) =>
    diferenciasDelIngles({ castellano, ingles, archivo, marcas: MARCAS });
  assert.deepEqual(comparar({ a: 'Checked on {fecha}', b: '{vistas} of {total}', c: 'Text' }), []);
  assert.deepEqual(comparar({ a: 'Checked on {date}', b: '{total} readings', c: ' ' }), [
    `${RUTA_DEL_INGLES}: «a» no lleva los mismos marcadores que el castellano`,
    `${RUTA_DEL_INGLES}: «b» no lleva los mismos marcadores que el castellano`,
    `${RUTA_DEL_INGLES}: «c» está vacío`,
  ]);
  assert.deepEqual(comparar({ a: '{fecha}', b: '{vistas} {total}', c: 'Text', d: 'Extra' }), [
    `${RUTA_DEL_INGLES}: sobran «d»`,
  ]);
  assert.deepEqual(comparar({ b: '{vistas} {total}', a: '{fecha}', c: 'Text' }), [
    `${RUTA_DEL_INGLES}: las claves no siguen el orden del castellano generado`,
  ]);
  assert.deepEqual(comparar({ a: '{fecha}', b: '{vistas} {total}', c: 'Text' }, '{}'), [
    `${RUTA_DEL_INGLES}: faltan las marcas del tramo de Guías y Biblioteca`,
  ]);
  assert.deepEqual(comparar(undefined), [`${RUTA_DEL_INGLES}: no exporta TEXTOS_LECTURAS como objeto`]);
});

test('cada enlace lleva la decisión del inglés, la misma que la del enlace principal', () => {
  const html = readFileSync(new URL('../../web/biblioteca.html', import.meta.url), 'utf8');
  const enlaces = [...html.matchAll(/<a\s[^>]*data-enlace-es=[^>]*>/g)].map(([etiqueta]) => etiqueta);
  assert.ok(enlaces.length > 0);
  for (const etiqueta of enlaces) {
    const valor = (atributo: string) => new RegExp(`${atributo}="([^"]*)"`).exec(etiqueta)?.[1];
    for (const dato of ['abrir', 'comprobado', 'incidencia']) {
      assert.equal(valor(`data-${dato}-en`), valor(`data-${dato}-es`), etiqueta);
    }
  }
});
