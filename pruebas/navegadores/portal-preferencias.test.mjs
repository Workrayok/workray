import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chromium } from 'playwright-core';
import { paginaAcceso } from '../../src/plataforma/cloudflare/acceso-web-pagina.ts';
import {
  BANDERA_CA,
  BANDERA_EN,
  BANDERA_ES,
  PORTADA_PUBLICA,
} from '../../src/plataforma/cloudflare/portada-publica.ts';
import { TEXTOS_ACCESO } from '../../src/plataforma/cloudflare/textos-acceso.ts';
import { cerrarSinSustituir, lanzarConPlazo, recursosDelCaso } from './recursos-del-caso.mjs';

const ORIGEN = 'https://ejemplo.invalid';
const OK = 200;
const PROHIBIDO = 403;
// biome-ignore lint/complexity/noExcessiveLinesPerFunction: Comprueba ambas pantallas, error y persistencia en una sesión real.
test('portal comienza oscuro con SO claro y conserva bandera, idioma y preferencia explícita en el ciclo de tres idiomas', async (t) => {
  const recursos = recursosDelCaso(t);
  const navegador = await lanzarConPlazo(chromium, { headless: true }, t.name, { recursos });
  // Sin elección guardada manda el idioma del navegador: con «ca» el portal empieza en catalán.
  const pagina = await navegador.newPage({ colorScheme: 'light', reducedMotion: 'reduce', locale: 'ca-ES' });
  try {
    await pagina.route(`${ORIGEN}/**`, async (ruta) => {
      const request = ruta.request();
      const camino = new URL(request.url()).pathname;
      if (camino === '/acceso-web/entrar') {
        return ruta.fulfill({ status: PROHIBIDO, body: '' });
      }
      if (camino === '/') {
        return ruta.fulfill({ status: OK, contentType: 'text/html', body: PORTADA_PUBLICA });
      }
      const respuesta = paginaAcceso(
        new Request(request.url(), { method: request.method(), headers: await request.allHeaders() }),
      );
      return ruta.fulfill({
        status: respuesta.status,
        headers: Object.fromEntries(respuesta.headers),
        body: await respuesta.text(),
      });
    });
    await pagina.goto(`${ORIGEN}/`);
    assert.equal(await pagina.locator('html').getAttribute('data-tema'), 'oscuro');
    assert.equal(await pagina.locator('#idioma-entrada img').getAttribute('src'), BANDERA_CA);
    assert.equal((await pagina.locator('#idioma-entrada').textContent())?.trim(), '');
    assert.ok(await pagina.locator('#idioma-entrada').getAttribute('aria-label'));
    await pagina.locator('#idioma-entrada').click();
    assert.equal(await pagina.locator('#idioma-entrada img').getAttribute('src'), BANDERA_EN);
    await pagina.locator('#tema-entrada').click();
    assert.equal(await pagina.locator('html').getAttribute('data-tema'), 'claro');
    await pagina.reload();
    assert.equal(await pagina.locator('html').getAttribute('data-tema'), 'claro');
    assert.equal(await pagina.locator('#idioma-entrada img').getAttribute('src'), BANDERA_EN);
    await pagina.goto(`${ORIGEN}/acceso-web`);
    assert.equal(await pagina.locator('html').getAttribute('data-tema'), 'claro');
    assert.equal(await pagina.locator('#idioma-entrada img').getAttribute('src'), BANDERA_EN);
    assert.equal((await pagina.locator('#idioma-entrada').textContent())?.trim(), '');
    await pagina.locator('#campo-usuario').fill('Faro');
    await pagina.locator('#continuar').click();
    await pagina.locator('#entrar').hover();
    assert.equal(
      await pagina.locator('#entrar').evaluate((nodo) => getComputedStyle(nodo).backgroundColor),
      'rgb(36, 38, 37)',
    );
    await pagina.locator('#campo-clave').fill('incorrecta');
    await pagina.locator('#entrar').click();
    await pagina.locator('#error-acceso').waitFor({ state: 'visible' });
    assert.equal(await pagina.locator('#idioma-entrada img').getAttribute('src'), BANDERA_EN);
    assert.equal(await pagina.locator('#error-acceso').textContent(), TEXTOS_ACCESO.en['error-credenciales']);
    for (const [idioma, bandera] of [
      ['es', BANDERA_ES],
      ['ca', BANDERA_CA],
    ]) {
      await pagina.locator('#idioma-entrada').click();
      assert.equal(await pagina.locator('#idioma-entrada img').getAttribute('src'), bandera);
      assert.equal(await pagina.locator('#error-acceso').textContent(), TEXTOS_ACCESO[idioma]['error-credenciales']);
    }
    await pagina.locator('#tema-entrada').click();
    assert.equal(await pagina.locator('html').getAttribute('data-tema'), 'oscuro');
    await pagina.locator('#entrar').hover();
    assert.equal(
      await pagina.locator('#entrar').evaluate((nodo) => getComputedStyle(nodo).backgroundColor),
      'rgb(236, 232, 224)',
    );
    await pagina.reload();
    assert.equal(await pagina.locator('html').getAttribute('data-tema'), 'oscuro');
  } finally {
    await cerrarSinSustituir(() => recursos.cerrar(navegador), 'el navegador no se cerró');
  }
});

test('el acceso nuevo también empieza oscuro cuando el sistema prefiere claro, con la bandera del idioma del navegador', async (t) => {
  const recursos = recursosDelCaso(t);
  const navegador = await lanzarConPlazo(chromium, { headless: true }, t.name, { recursos });
  try {
    for (const [locale, idioma, bandera] of [
      ['ca-ES', 'ca', BANDERA_CA],
      ['es-ES', 'es', BANDERA_ES],
      ['fr-FR', 'en', BANDERA_EN],
    ]) {
      const pagina = await navegador.newPage({ colorScheme: 'light', locale });
      const respuesta = paginaAcceso(new Request(`${ORIGEN}/acceso-web`, { headers: { accept: 'text/html' } }));
      await pagina.setContent(await respuesta.text());
      assert.equal(await pagina.locator('html').getAttribute('data-tema'), 'oscuro', locale);
      assert.equal(await pagina.locator('html').getAttribute('lang'), idioma, locale);
      assert.equal(await pagina.locator('#idioma-entrada img').getAttribute('src'), bandera, locale);
      await pagina.close();
    }
  } finally {
    await cerrarSinSustituir(() => recursos.cerrar(navegador), 'el navegador no se cerró');
  }
});
