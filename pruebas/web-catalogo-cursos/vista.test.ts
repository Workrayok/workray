import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { comprobarCspHtml } from '../../herramientas/web/csp.ts';
import { comprobarPagina } from '../../herramientas/web/paginas.ts';
import { leerCatalogo } from '../../src/catalogo-cursos/lectura.ts';
import { TEXTOS_CATALOGO_CURSOS as CA } from '../../web/idiomas/ca/catalogo-cursos.js';
import { TEXTOS_CATALOGO_CURSOS as EN } from '../../web/idiomas/en/catalogo-cursos.js';
import { TEXTOS_CATALOGO_CURSOS as ES } from '../../web/idiomas/es/catalogo-cursos.js';
import { metadatosClasificados } from '../../web/recursos/catalogo-cursos/lector.js';
import { pintarOfertas } from '../../web/scripts/catalogo-cursos/pintar.js';
import { fijarIdioma, registrarDiccionario } from '../../web/scripts/textos.js';
import { CATALOGO_CLASIFICACION } from '../ayudas/catalogo-clasificacion.ts';
import { dom } from '../web-datos-globales-comunes/dom.ts';

const bytes = readFileSync(new URL('../fixtures/catalogo-cursos-publico.utf8', import.meta.url));
const referencia = JSON.parse(
  readFileSync(new URL('../fixtures/catalogo-cursos-publico.referencia.json', import.meta.url), 'utf8'),
);
const catalogo = leerCatalogo(bytes, referencia);

test('ficha de seis datos conserva desconocidos y texto literal sin HTML ajeno, también en catalán', (t) => {
  const d = dom(t);
  registrarDiccionario('es', ES);
  registrarDiccionario('ca', CA);
  const lista = document.createElement('ul');
  const oferta = catalogo.ofertas[0];
  assert.ok(oferta);
  const malicioso = { ...oferta, titulo_programa: '<script>programación</script>' };
  fijarIdioma('es');
  pintarOfertas(lista, catalogo, [malicioso], 'programacion');
  assert.match(lista.textContent ?? '', /<script>programación<\/script>/);
  assert.match(lista.textContent ?? '', /No indicado/);
  assert.match(lista.textContent ?? '', /0,0000001 horas/);
  assert.match(lista.textContent ?? '', /Comprobado el 22\/10\/2026/);
  const NUMERO_DATOS = 6;
  assert.equal(lista.querySelectorAll('dt').length, NUMERO_DATOS);
  assert.equal(lista.querySelector('mark')?.textContent, 'programación');
  assert.ok(!d.creados.some((n) => ['SCRIPT', 'DETAILS'].includes(n.tagName)));
  assert.ok(!lista.textContent?.includes('sin_soporte') && !lista.textContent?.includes('Válida hasta'));
  const enlace = lista.querySelector('a');
  assert.equal(enlace?.target, '_blank');
  assert.equal(enlace?.rel, 'noopener noreferrer');
  fijarIdioma('ca');
  pintarOfertas(lista, catalogo, [malicioso]);
  assert.match(lista.textContent ?? '', /No indicat/);
  assert.match(lista.textContent ?? '', /Comprovat el 22\/10\/2026/);
  assert.equal(Object.isFrozen(catalogo), true);
});

test('no atribuye nivel o marca del título ni convierte asincronía en fechas abiertas', (t) => {
  dom(t);
  fijarIdioma('es');
  registrarDiccionario('es', ES);
  const lista = document.createElement('ul');
  const oferta = catalogo.ofertas[0];
  assert.ok(oferta);
  const hechos = {
    ...oferta.hechos,
    sincronia: { ...oferta.hechos.sincronia, motivo: 'conocido' as const, valor: 'asincrona' },
  };
  pintarOfertas(lista, catalogo, [{ ...oferta, titulo_programa: 'Excel avanzado de Microsoft', hechos }]);
  assert.ok(!lista.textContent?.includes('Cuando quieras'));
  assert.ok(!lista.textContent?.includes('Enseña a usar'));
  assert.equal(lista.querySelector('dd .lecturas-nivel')?.textContent, 'No indicado');
  assert.match(lista.querySelector('dd')?.textContent ?? '', /Nivel por confirmar/);
});

test('certificado general conserva su alcance y precio conocido no inventa opcionalidad', (t) => {
  dom(t);
  fijarIdioma('es');
  registrarDiccionario('es', ES);
  const lista = document.createElement('ul');
  const oferta = catalogo.ofertas[0];
  assert.ok(oferta);
  const hechos = {
    ...oferta.hechos,
    certificado_gratuito: {
      ...oferta.hechos.certificado_gratuito,
      motivo: 'conocido' as const,
      valor: true,
      alcance: 'declaracion_general' as const,
    },
  };
  pintarOfertas(lista, catalogo, [{ ...oferta, hechos }]);
  assert.match(lista.textContent ?? '', /Certificado gratuito según la entidad/);
  pintarOfertas(lista, catalogo, [
    {
      ...oferta,
      hechos: {
        ...hechos,
        certificado_gratuito: { ...hechos.certificado_gratuito, valor: null, motivo: 'no_consta_en_evidencia' },
        coste_certificado: { ...oferta.hechos.coste_certificado, motivo: 'conocido', valor: 25, moneda: 'EUR' },
      },
    },
  ]);
  assert.match(lista.textContent ?? '', /Certificado: 25/);
  assert.ok(!lista.textContent?.includes('opcional'));
});

test('página accesible y sin controles IA; diccionarios mantienen claves/marcadores', () => {
  const html = readFileSync(new URL('../../web/cursos.html', import.meta.url), 'utf8');
  assert.deepEqual(comprobarPagina('cursos.html', html), []);
  assert.deepEqual(comprobarCspHtml('cursos.html', html), []);
  assert.ok(!html.includes('data-interruptor-modo') && !html.includes('turnstile'));
  assert.match(html, /<title data-texto="catalogo.pagina-titulo">Cursos · Lightkeeper<\/title>/);
  assert.equal(ES['catalogo.pagina-titulo'], 'Cursos · Lightkeeper');
  assert.equal(CA['catalogo.pagina-titulo'], 'Cursos · Lightkeeper');
  assert.match(html, /data-texto="comun.pie.doctor">Comprobar Lightkeeper<\/a/);
  assert.match(html, /data-cuenta hidden/);
  assert.deepEqual(Object.keys(ES).sort(), Object.keys(CA).sort());
  for (const clave of Object.keys(ES)) {
    assert.deepEqual(ES[clave as keyof typeof ES].match(/\{\w+\}/gu), CA[clave as keyof typeof CA].match(/\{\w+\}/gu));
  }
});

test('fechas muestran formación y matrícula por separado sin sustituir el idioma o la hora publicada', (t) => {
  dom(t);
  registrarDiccionario('es', ES);
  registrarDiccionario('ca', CA);
  const original = catalogo.ofertas[0];
  assert.ok(original);
  const base = { motivo: 'conocido' as const, alcance: 'edicion' as const, unidad: null, moneda: null };
  const oferta = {
    ...original,
    hechos: {
      ...original.hechos,
      calendario_formacion: {
        ...base,
        valor: { tipo: 'sesiones' as const, sesiones: [{ inicio: '2026-10-25T10:00', fin: '2026-10-25T12:00' }] },
      },
      calendario_matricula: { ...base, valor: { tipo: 'matricula' as const, inicio: null, fin: '2026-10-24' } },
    },
  };
  const lista = document.createElement('ul');
  fijarIdioma('es');
  pintarOfertas(lista, catalogo, [oferta]);
  assert.match(lista.textContent ?? '', /Formación: 25\/10\/2026 10:00 – 25\/10\/2026 12:00/);
  assert.match(lista.textContent ?? '', /Inscripción: Hasta 24\/10\/2026/);
  assert.ok(!lista.textContent?.includes('UTC'));
  fijarIdioma('ca');
  pintarOfertas(lista, catalogo, [oferta]);
  assert.match(lista.textContent ?? '', /Formació:/);
  assert.match(lista.textContent ?? '', /Inscripció: Fins al 24\/10\/2026/);
});

test('una incidencia del enlace conserva el curso y su enlace, con un aviso junto a él, en castellano y catalán', (t) => {
  dom(t);
  registrarDiccionario('es', ES);
  registrarDiccionario('ca', CA);
  const lista = document.createElement('ul');
  const oferta = catalogo.ofertas[0];
  assert.ok(oferta);
  fijarIdioma('es');
  pintarOfertas(lista, catalogo, [oferta]);
  assert.doesNotMatch(lista.textContent ?? '', /no respondió como se esperaba/u);
  const conIncidencia = { ...oferta, incidencia_enlace_el: '2026-10-22T09:00:00Z' };
  pintarOfertas(lista, catalogo, [conIncidencia]);
  assert.equal(lista.querySelector('a')?.href, oferta.url);
  assert.match(
    lista.textContent ?? '',
    /este enlace no respondió como se esperaba\. Si no se abre, el curso puede buscarse/u,
  );
  fijarIdioma('ca');
  pintarOfertas(lista, catalogo, [conIncidencia]);
  assert.match(lista.textContent ?? '', /aquest enllaç no va respondre com s’esperava/u);
});

test('en inglés, la razón del nivel se lee en inglés y sin marca de otro idioma, con revisión o sin ella', (t) => {
  const d = dom(t);
  registrarDiccionario('en', EN);
  fijarIdioma('en');
  const lista = document.createElement('ul');
  const revisada = CATALOGO_CLASIFICACION.ofertas.find((o) => metadatosClasificados(o).nivel.origen === 'faro');
  assert.ok(revisada);
  const motivo = metadatosClasificados(revisada).nivel.motivo;
  pintarOfertas(lista, CATALOGO_CLASIFICACION, [revisada]);
  assert.equal(lista.querySelector('small')?.textContent, `${EN['catalogo.nivel.origen.faro']}. ${motivo.en}`);
  assert.ok(!lista.textContent?.includes(motivo.es));
  const sinRevision = catalogo.ofertas[0];
  assert.ok(sinRevision);
  pintarOfertas(lista, catalogo, [sinRevision]);
  assert.match(
    lista.querySelector('small')?.textContent ?? '',
    /Level to be confirmed\. There is no difficulty review/u,
  );
  assert.ok(!d.creados.some((nodo) => nodo.lang));
  fijarIdioma('es');
});
