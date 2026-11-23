import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { TEXTOS_PAGINAS as ca } from '../../web/idiomas/ca/paginas.js';
import { TEXTOS_PAGINAS as en } from '../../web/idiomas/en/paginas.js';
import { TEXTOS_KEEPER as keeperEs } from '../../web/idiomas/es/keeper.js';
import { TEXTOS_PAGINAS as es } from '../../web/idiomas/es/paginas.js';
import { conMarcadoresDelDiccionario } from '../../web/scripts/textos.js';

const html = readFileSync(new URL('../../web/informacion-y-creditos.html', import.meta.url), 'utf8');

test('la privacidad inicial es visible sin JavaScript y no ofrece un proveedor ni elección de modo', () => {
  assert.doesNotMatch(html, /data-modos=|data-proveedor-ia|data-interruptor-modo|src="scripts\/datos-segun-modo\.js"/);
  const parrafo = html.match(/<li\b[^>]*data-texto="informacion-y-creditos\.datos\.local"[^>]*>([\s\S]*?)<\/li\s*>/);
  assert.ok(parrafo);
  assert.doesNotMatch(parrafo[0], /\bhidden\b/);
  assert.equal(parrafo[1]?.replace(/\s+/g, ' ').trim(), escrito('informacion-y-creditos.datos.local'));
});

test('ambos idiomas distinguen filtro reconocido de garantía absoluta y no anuncian un modo externo', () => {
  for (const diccionario of [es, ca]) {
    const local = diccionario['informacion-y-creditos.datos.local'];
    assert.ok(local);
    assert.doesNotMatch(local, /IA ON|IA OFF|proveedor|proveïdor/);
    assert.match(local, /reconoce|reconeix/);
    assert.equal(diccionario['comun.modo.on'], undefined);
    assert.equal(diccionario['informacion-y-creditos.datos.3'], undefined);
    assert.equal(diccionario['informacion-y-creditos.datos.4'], undefined);
  }
});

test('la explicación de almacenamiento no presenta preferencias de modo como configuración', () => {
  for (const diccionario of [es, ca]) {
    const texto = diccionario['informacion-y-creditos.datos.2'];
    assert.ok(texto);
    assert.doesNotMatch(texto, /IA ON|IA OFF|los modos|els modes|cuatro cosas|quatre coses/);
  }
});

/** El castellano de una clave como lo lleva escrito el HTML: con el nombre de la IA ya puesto. */
const escrito = (clave: string) => conMarcadoresDelDiccionario(es[clave] ?? '', (otra) => keeperEs[otra]);

/** Lo que la sección del Keeper tiene que decir en cada idioma: el texto canónico de la privacidad, entero. */
const VERDAD_DEL_KEEPER = {
  es: [
    /Gemini Nano/,
    /nada sale de él/,
    /queda en pausa hasta que le permites usar la nube/,
    /Gemini, de Google, a través de Firebase AI Logic/,
    /No se envía nada a Google antes de que lo permitas/,
    /correos, teléfonos, documentos de identidad/,
    /nivel gratuito/,
    /mejorar sus productos/,
    /«En este dispositivo» o «Gemini en la nube»/,
    /Retirar el permiso de nube/,
    /recorrido completo a mano/,
  ],
  ca: [
    /Gemini Nano/,
    /no en surt res/,
    /queda en pausa fins que li permets fer servir el núvol/,
    /Gemini, de Google, a través de Firebase AI Logic/,
    /No s’envia res a Google abans que ho permetis/,
    /correus, telèfons, documents d’identitat/,
    /nivell gratuït/,
    /millorar els seus productes/,
    /«En aquest dispositiu» o «Gemini al núvol»/,
    /Retirar el permís de núvol/,
    /recorregut complet a mà/,
  ],
  en: [
    /Gemini Nano/,
    /nothing leaves it/,
    /stays off until you allow it to use the cloud/,
    /Gemini, from Google, through Firebase AI Logic/,
    /Nothing is sent to Google before you allow it/,
    /email addresses, phone numbers, identity documents/,
    /free tier/,
    /improve its products/,
    /“On this device” or “Gemini in the cloud”/,
    /Withdraw cloud permission/,
    /whole journey by hand/,
  ],
} as const;
const seccionDelKeeper = html.match(/<section\b[^>]*aria-labelledby="t-keeper"[^>]*>([\s\S]*?)<\/section\s*>/);
const clavesDelKeeper = [
  ...(seccionDelKeeper?.[1] ?? '').matchAll(/data-texto="(informacion-y-creditos\.keeper\.[\w.-]+)"/g),
].map(([, clave]) => clave ?? '');

test('la página de privacidad explica entero el Keeper: dispositivo, permiso, Google, limpieza, nivel gratuito y retirada', () => {
  assert.ok(seccionDelKeeper, 'sección «El Keeper y la nube»');
  assert.doesNotMatch(seccionDelKeeper[0], /\bhidden\b/);
  assert.deepEqual(clavesDelKeeper, [
    'informacion-y-creditos.keeper.titulo',
    'informacion-y-creditos.keeper.dispositivo',
    'informacion-y-creditos.keeper.nube',
    'informacion-y-creditos.keeper.limpieza',
    'informacion-y-creditos.keeper.google',
    'informacion-y-creditos.keeper.google.enlace',
    'informacion-y-creditos.keeper.control',
  ]);
  for (const [idioma, diccionario] of [
    ['es', es],
    ['ca', ca],
    ['en', en],
  ] as const) {
    const juntos = clavesDelKeeper.map((clave) => diccionario[clave] ?? '').join(' ');
    for (const patron of VERDAD_DEL_KEEPER[idioma]) {
      assert.match(juntos, patron, `${idioma}: ${patron}`);
    }
  }
});

test('el castellano escrito en la sección del Keeper es el de su diccionario', () => {
  const parrafos = [
    ...(seccionDelKeeper?.[1] ?? '').matchAll(/<p\b[^>]*data-texto="([\w.-]+)"[^>]*>([\s\S]*?)<\/p\s*>/g),
  ];
  // Un párrafo por cada clave de la sección, salvo el título y la etiqueta del enlace.
  assert.equal(parrafos.length, clavesDelKeeper.length - 2);
  for (const [, clave = '', contenido = ''] of parrafos) {
    const plano = contenido
      .replace(/<a\b[\s\S]*?<\/a\s*>/g, '{0}')
      .replace(/<[^>]*>/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    assert.equal(plano.replace(/\{0\} \./, '{0}.'), escrito(clave), clave);
  }
});
