import assert from 'node:assert/strict';
import { test } from 'node:test';
import { idiomaClasificadoDelCurso, metadatosClasificados } from '../../web/recursos/catalogo-cursos/lector.js';
import { presentarIdiomas } from '../../web/scripts/catalogo-cursos/idiomas.js';
import { CATALOGO_CLASIFICACION as catalogo } from '../ayudas/catalogo-clasificacion.ts';

test('las estimaciones conservan el aviso en fichas y en su texto compacto', () => {
  const estimadas = catalogo.ofertas.filter((o) => idiomaClasificadoDelCurso(o)?.origen === 'faro');
  assert.ok(estimadas.length > 0);
  for (const oferta of estimadas) {
    for (const idioma of ['es', 'ca', 'en'] as const) {
      const vista = presentarIdiomas(oferta, idioma);
      assert.ok(vista.valor);
      assert.match(vista.nota, /Lightkeeper/u);
      assert.match(vista.nota, { es: /Confianza baja/u, ca: /Confiança baixa/u, en: /Low confidence/u }[idioma]);
      assert.match(vista.compacto ?? '', idioma === 'en' ? /estimated by Lightkeeper/u : /orientaci[oó]/u);
      assert.match(vista.compacto ?? '', /confirm/u);
    }
  }
});

test('una norma de subtítulos no se presenta como voz castellana confirmada en esa edición', () => {
  const normativas = catalogo.ofertas.filter((o) => idiomaClasificadoDelCurso(o)?.alcance === 'norma-general');
  assert.ok(normativas.length > 0);
  for (const oferta of normativas) {
    for (const idioma of ['es', 'ca'] as const) {
      const vista = presentarIdiomas(oferta, idioma);
      assert.match(vista.valor ?? '', /Vídeo en catal/u);
      assert.match(vista.valor ?? '', /subt[íi]t[uo]l/u);
      assert.match(vista.nota, /norma general/u);
      assert.match(vista.compacto ?? '', /norma general/u);
      assert.doesNotMatch(vista.nota, /esta edici[oó]/u);
    }
    const vista = presentarIdiomas(oferta, 'en');
    assert.equal(vista.valor, 'Video in Catalan; subtitles in Spanish');
    assert.match(vista.nota, /general terms/u);
    assert.match(vista.compacto ?? '', /general terms/u);
    assert.doesNotMatch(vista.nota, /course run/u);
  }
});

test('una declaración nueva prevalece sobre la estimación y desaparece su etiqueta Faro', () => {
  const oferta = structuredClone(catalogo.ofertas.find((o) => idiomaClasificadoDelCurso(o)?.origen === 'faro'));
  assert.ok(oferta);
  const corregida = {
    ...oferta,
    hechos: {
      ...oferta.hechos,
      idiomas_declarados: { ...oferta.hechos.idiomas_declarados, motivo: 'conocido' as const, valor: ['en'] },
    },
  };
  assert.deepEqual(presentarIdiomas(corregida, 'es'), { valor: 'Inglés', nota: '', compacto: 'Inglés' });
  assert.deepEqual(presentarIdiomas(corregida, 'en'), { valor: 'English', nota: '', compacto: 'English' });
});

test('una unidad sin revisión conserva los desconocidos en nivel e idioma de presentación', () => {
  const oferta = catalogo.ofertas.find((o) => idiomaClasificadoDelCurso(o)?.origen === 'faro');
  assert.ok(oferta);
  const nueva = { ...oferta, unidad: { ...oferta.unidad, id: 'edicion-sin-revision' } };
  const nivel = metadatosClasificados(nueva).nivel;
  assert.equal(nivel.valor, null);
  assert.equal(nivel.origen, 'por-confirmar');
  assert.match(nivel.motivo.es, /No hay una revisión/u);
  assert.match(nivel.motivo.ca, /No hi ha una revisió/u);
  assert.match(nivel.motivo.en, /There is no difficulty review/u);
  for (const idioma of ['es', 'ca', 'en'] as const) {
    assert.deepEqual(presentarIdiomas(nueva, idioma), { valor: null, nota: '', compacto: null });
  }
});

test('los nombres de idioma de producción conservan las lenguas y los códigos no válidos', async () => {
  const { nombreIdioma } = await import('../../web/scripts/catalogo-cursos/idiomas.js');
  assert.equal(nombreIdioma('es', 'es'), 'Castellano');
  assert.equal(nombreIdioma('es', 'ca'), 'Castellà');
  assert.equal(nombreIdioma('en', 'es'), 'Inglés');
  assert.equal(nombreIdioma('en', 'ca'), 'Anglès');
  assert.equal(nombreIdioma('es', 'en'), 'Spanish');
  assert.equal(nombreIdioma('ca', 'en'), 'Catalan');
  assert.equal(nombreIdioma('fr', 'en'), 'French');
  assert.equal(nombreIdioma('código no válido', 'es'), 'código no válido');
  assert.equal(nombreIdioma('código no válido', 'ca'), 'código no válido');
});
