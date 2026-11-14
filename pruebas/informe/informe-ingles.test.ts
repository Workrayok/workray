// El informe completo en inglés con el paquete real: sus textos fijos, las fuentes de los textos ingleses, la marca de
// lo traducido con IA, la acreditación y la marca del producto.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { bloqueDeAcreditacion } from '../../src/dominio/acreditacion.ts';
import { construirInforme } from '../../src/dominio/informe.ts';
import { textosDelInforme } from '../../src/dominio/lengua.ts';
import { TEXTOS_ACREDITACION_EN } from '../../src/dominio/textos-acreditacion-en.ts';
import { TEXTOS_INFORME_EN } from '../../src/dominio/textos-informe-en.ts';
import { cargarDatos } from '../../src/plataforma/node/datos.ts';

const DATOS = cargarDatos(fileURLToPath(new URL('../../datos/', import.meta.url)));
const FECHA = '2026-10-23';

function informeEn(idioma: 'es' | 'ca' | 'en', isco08 = '4110') {
  return construirInforme(
    {
      isco08,
      fecha: FECHA,
      sinIa: true,
      tareas: [
        {
          id: 'una',
          texto: 'Tarea oficial',
          tiempo: 'mucho',
          referencia: { tareaOit: `${isco08}-1`, relacion: 'propia' },
        },
      ],
    },
    DATOS,
    { idioma, formacion: null },
  );
}

test('el informe inglés usa sus propios textos fijos', () => {
  assert.equal(textosDelInforme('en'), TEXTOS_INFORME_EN);
  const informe = informeEn('en');
  assert.equal(informe.idioma, 'en');
  assert.deepEqual(informe.plan, TEXTOS_INFORME_EN.plan);
  assert.deepEqual(informe.limites, TEXTOS_INFORME_EN.limites);
});

test('solo el informe inglés cita las fuentes inglesas, con la licencia de ESCO y lo que es traducción', () => {
  const ingles = DATOS.ingles;
  assert.ok(ingles, 'el paquete trae los textos ingleses');
  const citas = informeEn('en').fuentes.map(({ texto }) => texto);
  assert.ok(citas.some((cita) => cita.includes(ingles.fuentes.esco.licencia) && cita.includes('2011/833/EU')));
  assert.ok(citas.some((cita) => cita.includes(ingles.fuentes.esco.modificaciones)));
  const oficiales = TEXTOS_INFORME_EN.fuentes.ingles?.oficiales(ingles.fuentes.esco.version) ?? '';
  assert.ok(citas.includes(oficiales));
  assert.match(oficiales, /Only the short name of each task was translated into English with AI\./u);
  for (const idioma of ['es', 'ca'] as const) {
    const otras = informeEn(idioma).fuentes.map(({ texto }) => texto);
    assert.ok(!otras.some((cita) => cita.includes(ingles.fuentes.esco.modificaciones)), idioma);
  }
});

test('la marca dice que el nombre corto citado está traducido con IA fuera del castellano, y nada más', () => {
  const traducidos = (idioma: 'es' | 'ca' | 'en') =>
    (informeEn(idioma).marcaIa?.conIa ?? []).filter(({ accion }) => accion === 'traducido').map(({ campo }) => campo);
  assert.deepEqual(traducidos('es'), []);
  assert.ok(traducidos('en').includes('/tareas/0/origenValor'));
  assert.ok(traducidos('ca').includes('/tareas/0/origenValor'));
  // En inglés, «La IA podría» y «Lo tuyo» se muestran en su original castellano: no son traducción.
  assert.ok(!traducidos('en').some((campo) => /iaPodria|loTuyo/u.test(campo)));
  assert.equal(
    informeEn('en').marcaIa?.fuenteDigital,
    'http://cv.iptc.org/newscodes/digitalsourcetype/compositeSynthetic',
  );
});

test('la acreditación en inglés usa sus textos y la fecha inglesa', () => {
  const bloque = bloqueDeAcreditacion(DATOS, { esco: null, isco08: '4110' }, FECHA, 'en');
  if (!bloque) {
    return;
  }
  assert.equal(bloque.titulo, TEXTOS_ACREDITACION_EN.titulo);
  assert.match(bloque.fuente, /Checked on [A-Z][a-z]+ \d{1,2}, \d{4}\./u);
  assert.doesNotMatch(JSON.stringify(bloque), /\bFaro\b/u);
});

test('los textos del informe inglés nombran el producto como Lightkeeper', () => {
  const { plan, limites, avisos, fuentes } = informeEn('en');
  assert.doesNotMatch(JSON.stringify({ plan, limites, avisos, fuentes }), /\bFaro\b/u);
});
