import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { EntregaCatalogo } from '../../src/catalogo-cursos/contrato.ts';
import { comprobarDatosDeFicha, comprobarTotalDePaginas, consultaDelCatalogo } from './formacion.ts';
import { comprobarCorrespondenciaAnual } from './recorrido.ts';

const catalogo = JSON.parse(
  readFileSync(new URL('../fixtures/catalogo-cursos-publico.utf8', import.meta.url), 'utf8'),
) as EntregaCatalogo;

test('el cotejo vincula ID, oferta y proveedor del catálogo', () => {
  const consulta = consultaDelCatalogo(catalogo);
  const oferta = catalogo.ofertas[0];
  assert.ok(oferta);
  const dato = consulta.buscar(oferta.unidad.id);
  assert.ok(dato);
  assert.equal(dato.oferta.url, oferta.url);
  assert.equal(dato.proveedor, catalogo.proveedores.find((p) => p.id === oferta.proveedor_id)?.nombre);
  assert.equal(consulta.buscar('unidad-inexistente'), null);
});

test('la ficha no puede omitir el límite, comprobación o modalidad publicados', () => {
  const original = catalogo.ofertas[0];
  assert.ok(original);
  const oferta = {
    ...original,
    comprobado_el: '2026-10-01T00:00:00Z',
    cierra_el: '2026-12-31T22:59:00Z',
    hechos: {
      ...original.hechos,
      modalidad: { ...original.hechos.modalidad, motivo: 'conocido' as const, valor: 'en-linea' },
    },
  };
  const texto = '01/10/2026, 00:00 UTC 31/12/2026, 22:59 UTC En línea';
  comprobarDatosDeFicha(texto, oferta, 'es');
  assert.throws(() => comprobarDatosDeFicha('01/10/2026, 00:00 UTC En línea', oferta, 'es'));
  assert.throws(() => comprobarDatosDeFicha('31/12/2026, 22:59 UTC En línea', oferta, 'es'));
  assert.throws(() => comprobarDatosDeFicha('01/10/2026, 00:00 UTC 31/12/2026, 22:59 UTC', oferta, 'es'));
});

test('la guardia del PDF laboral admite dos páginas y rechaza tres', async () => {
  const { comprobarPdfDelInforme } = await import('./recorrido.ts');
  assert.equal(comprobarPdfDelInforme(['1/2 primera', '2/2 segunda'], ['primera', 'segunda']), 2);
  assert.throws(() => comprobarPdfDelInforme(['1/3 primera', '2/3 segunda', '3/3 tercera'], ['primera', 'segunda']));
});

test('la guardia física exige dos páginas de formación y cuatro para ambos', () => {
  const DOS = 2;
  const TRES = 3;
  const CUATRO = 4;
  const CINCO = 5;
  comprobarTotalDePaginas(DOS, false);
  comprobarTotalDePaginas(CUATRO, true);
  assert.throws(() => comprobarTotalDePaginas(TRES, false));
  assert.throws(() => comprobarTotalDePaginas(CINCO, true));
});

test('cada año y cifra del gráfico coincide en orden con la tabla impresa', () => {
  comprobarCorrespondenciaAnual(['2024', '2025'], ['1.234*', '987'], ['1.234', '2024', '987', '2025']);
  assert.throws(() =>
    comprobarCorrespondenciaAnual(['2024', '2025'], ['1.234*', '987'], ['1.234', '2024', '988', '2025']),
  );
  assert.throws(() =>
    comprobarCorrespondenciaAnual(['2024', '2025'], ['1.234*', '987'], ['1.234', '2025', '987', '2024']),
  );
});
