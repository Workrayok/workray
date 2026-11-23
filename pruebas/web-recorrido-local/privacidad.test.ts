import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { TEXTOS_RECORRIDO as CA } from '../../web/idiomas/ca/recorrido.js';
import { TEXTOS_RECORRIDO as EN } from '../../web/idiomas/en/recorrido.js';
import { TEXTOS_KEEPER as KEEPER_ES } from '../../web/idiomas/es/keeper.js';
import { TEXTOS_RECORRIDO as ES } from '../../web/idiomas/es/recorrido.js';
import { conMarcadoresDelDiccionario } from '../../web/scripts/textos.js';

const html = readFileSync(new URL('../../web/recorrido.html', import.meta.url), 'utf8');
const avisos = [...html.matchAll(/<p\b[^>]*data-texto="(recorrido\.privacidad\.[\w-]+)"[^>]*>([\s\S]*?)<\/p\s*>/gu)];
const textoPlano = (texto: string) =>
  texto
    .replace(/<[^>]*>/gu, '')
    .replace(/\s+/gu, ' ')
    .trim();
/** El aviso retirado de Faro: un interruptor de IA y la promesa de modelos propios sin un proveedor externo. */
const modeloRetirado = /\bIA\s+(?:ON|OFF)\b|proveedor|proveïdor|provider|modelos propios|models propis|own models/iu;

/**
 * Lo que el aviso tiene que decir en cada idioma (texto canónico de la privacidad): los motores en el dispositivo y
 * ningún servidor de Workray; el Keeper, que solo envía texto a Gemini, de Google, si la persona permite la nube y
 * después de quitar los datos personales; y que ese permiso se puede retirar.
 */
const VERDAD = {
  es: [
    /motores funcionan en este dispositivo/u,
    /ningún servidor de Workray/u,
    /Gemini, de Google, si permites la nube/u,
    /quite los datos personales/u,
    /retirar el permiso de nube/u,
  ],
  ca: [
    /motors funcionen en aquest dispositiu/u,
    /cap servidor de Workray/u,
    /Gemini, de Google, si permets el núvol/u,
    /tregui les dades personals/u,
    /retirar el permís de núvol/u,
  ],
  en: [
    /engines run on this device/u,
    /any Workray server/u,
    /Gemini, from Google, only if you allow the cloud/u,
    /removes the personal data/u,
    /withdraw the cloud permission/u,
  ],
} as const;

test('el aviso inicial de privacidad describe los motores locales y el Keeper, que usa Gemini solo con permiso', () => {
  assert.ok(avisos.length >= 2, 'el HTML inicial conserva el aviso y su explicación');
  for (const aviso of avisos) {
    assert.doesNotMatch(textoPlano(aviso[2] ?? ''), modeloRetirado);
    assert.doesNotMatch(aviso[2] ?? '', /data-proveedor-ia/u);
  }
});

for (const [idioma, diccionario] of [
  ['es', ES],
  ['ca', CA],
  ['en', EN],
] as const) {
  test(`el idioma ${idioma} dice la verdad del Keeper y no repone el aviso retirado`, () => {
    for (const aviso of avisos) {
      const clave = aviso[1] ?? '';
      const texto = diccionario[clave];
      assert.ok(texto, clave);
      assert.doesNotMatch(texto, modeloRetirado, clave);
      if (idioma === 'es') {
        // El HTML lleva escrito el castellano con el nombre de la IA ya puesto.
        const escrito = conMarcadoresDelDiccionario(texto, (otra) => KEEPER_ES[otra]);
        assert.equal(textoPlano(aviso[2] ?? ''), textoPlano(escrito), clave);
      }
    }
    const juntos = avisos.map((aviso) => diccionario[aviso[1] ?? ''] ?? '').join(' ');
    for (const patron of VERDAD[idioma]) {
      assert.match(juntos, patron, `${idioma}: ${patron}`);
    }
  });
}
