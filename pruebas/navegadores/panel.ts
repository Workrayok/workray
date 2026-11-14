/** Sesión única y retirada/restauración pública, a través del formulario y HTTP reales. */
import assert from 'node:assert/strict';
import type { BrowserContext, Page, Request, Route } from 'playwright-core';
import { ESTADO_HTTP } from '../../src/comun/estados-http.ts';
import { IDENTIDAD_WEB } from '../../src/comun/identidad-web.ts';
import { huella } from './artefacto.ts';
import type { FixtureDelPanel } from './fixture-panel.ts';

async function abrir(contexto: BrowserContext, origen: string): Promise<Page> {
  const pagina = await contexto.newPage();
  assert.equal((await pagina.goto(`${origen}/administracion`))?.status(), ESTADO_HTTP.correcto);
  await pagina.locator('#abrir:enabled').click();
  await pagina.waitForFunction(() => document.querySelector<HTMLFieldSetElement>('#campos')?.disabled === false);
  return pagina;
}

type Activacion = 'raton' | 'Space' | 'Enter';
const SONDEO_PANEL_MS = 5000;
const COMPROBAR_DOM_MS = 100;

/** Un gesto nativo atraviesa el turno del sondeo: no se reintenta ni se acepta perder la pulsación. */
async function pulsarConSondeo(pagina: Page, selector: string, control: string, activacion: Activacion): Promise<void> {
  const liberar = Promise.withResolvers<void>();
  let retener = false;
  const lectura = async (ruta: Route) => {
    if (retener) {
      await liberar.promise;
    }
    await ruta.continue();
  };
  await pagina.route('**/administracion/api/controles/leer', lectura);
  try {
    const objetivo = pagina.locator(selector);
    assert(await pagina.locator(control).isEnabled(), 'El gesto debe empezar con el control habilitado');
    if (activacion === 'raton') {
      await objetivo.scrollIntoViewIfNeeded();
      const caja = await objetivo.boundingBox();
      assert(caja);
      await pagina.mouse.move(caja.x + caja.width / 2, caja.y + caja.height / 2);
      await pagina.mouse.down();
    } else {
      await objetivo.focus();
      await pagina.keyboard.down(activacion);
    }
    retener = true;
    await pagina.clock.fastForward(SONDEO_PANEL_MS);
    if (activacion !== 'Enter') {
      assert(await pagina.locator(control).isEnabled(), 'El sondeo no debe anular el gesto iniciado');
    }
    if (activacion === 'raton') {
      await pagina.mouse.up();
    } else {
      await pagina.keyboard.up(activacion);
    }
  } finally {
    liberar.resolve();
    await pagina.unrouteAll({ behavior: 'wait' });
  }
}

async function solicitarConSondeo(pagina: Page, operacion: 'leer' | 'cambiar', activacion: Activacion): Promise<void> {
  const ruta = `/administracion/api/secciones/${operacion}`;
  const control = operacion === 'leer' ? '#consultar-secciones' : '#guardar-secciones';
  const pedidos: string[] = [];
  const anotar = (peticion: Request) => {
    if (peticion.url().endsWith(ruta)) {
      pedidos.push(peticion.method());
    }
  };
  pagina.on('request', anotar);
  const respuesta = pagina.waitForResponse((r) => r.url().endsWith(ruta));
  // Si falla la guardia del gesto, cerrar el contexto cancela esta espera; la aserción original conserva el fallo.
  void respuesta.catch(() => {});
  try {
    await pulsarConSondeo(pagina, `${control}:enabled`, control, activacion);
    assert.equal((await respuesta).status(), ESTADO_HTTP.correcto);
    assert.deepEqual(pedidos, ['POST'], 'Un gesto debe producir una sola consulta o escritura, sin reintentos');
  } finally {
    pagina.off('request', anotar);
  }
}

/** El panel está dividido en apartados: se llega al de Secciones con su enlace de la barra, como una persona. */
async function irASecciones(pagina: Page): Promise<void> {
  if (await pagina.locator('#panel-secciones').isVisible()) {
    return;
  }
  await pagina.locator('[data-etapas-barra] a[href="#panel-secciones"]').click();
  await pagina.locator('#consultar-secciones').waitFor({ state: 'visible' });
}

async function biblioteca(pagina: Page, abierta: boolean, activacion: Activacion = 'raton'): Promise<void> {
  await irASecciones(pagina);
  await solicitarConSondeo(pagina, 'leer', activacion);
  await pagina.waitForFunction(
    () => document.querySelector<HTMLFieldSetElement>('#campos-secciones')?.disabled === false,
  );
  if ((await pagina.locator('#seccion-biblioteca').isChecked()) !== abierta) {
    await pulsarConSondeo(pagina, 'label[for="seccion-biblioteca"] span', '#seccion-biblioteca', 'raton');
  }
  assert.equal(await pagina.locator('#seccion-biblioteca').isChecked(), abierta, 'La etiqueta conserva su activación');
  await solicitarConSondeo(pagina, 'cambiar', activacion);
  await pagina.waitForFunction(
    () => document.querySelector('#estado-secciones')?.textContent?.includes('Secciones guardadas') === true,
  );
}

async function rutas(fixture: FixtureDelPanel) {
  const respuestas: { ruta: string; status: number; sha256: string }[] = [];
  for (const ruta of ['/biblioteca.html', '/%62iblioteca.html', '//biblioteca.html', '/x/%2f../biblioteca.html']) {
    const respuesta = await fetch(`${fixture.origen}${ruta}`, {
      headers: { ...IDENTIDAD_WEB },
      redirect: 'manual',
    });
    respuestas.push({ ruta, status: respuesta.status, sha256: huella(new Uint8Array(await respuesta.arrayBuffer())) });
  }
  return respuestas;
}

async function sustituirSesion(contexto: BrowserContext, fixture: FixtureDelPanel, primera: Page): Promise<Page> {
  const respuesta = primera.waitForResponse(
    (r) => r.url().endsWith('/administracion/api/controles/leer') && r.status() === ESTADO_HTTP.conflicto,
  );
  void respuesta.catch(() => {});
  const segunda = await abrir(contexto, fixture.origen);
  await primera.bringToFront();
  await contexto.clock.fastForward(SONDEO_PANEL_MS);
  assert.deepEqual(await (await respuesta).json(), { error: 'sesion_sustituida' });
  await primera.waitForFunction(
    () => document.querySelector('#estado')?.textContent?.includes('se ha abierto en otro lugar') === true,
    undefined,
    { polling: COMPROBAR_DOM_MS },
  );
  assert(await primera.locator('#secciones').isHidden(), 'La sesión expulsada debe retirar controles');
  await segunda.bringToFront();
  return segunda;
}

export async function probarPanel(contexto: BrowserContext, fixture: FixtureDelPanel): Promise<void> {
  // Los temporizadores del panel solo avanzan en los turnos explícitos; las esperas de Playwright siguen siendo reales.
  assert.equal(contexto.pages().length, 0, 'El reloj se controla antes de crear páginas');
  const inicio = Date.now();
  await contexto.clock.install({ time: inicio });
  await contexto.clock.pauseAt(inicio);
  const noAutorizada = await fetch(`${fixture.origen}/administracion`, { headers: { ...IDENTIDAD_WEB } });
  assert.equal(noAutorizada.status, ESTADO_HTTP.prohibido);
  await noAutorizada.arrayBuffer();
  const jwtInvalido = await fetch(`${fixture.origen}/administracion`, {
    headers: { ...IDENTIDAD_WEB, 'cf-access-jwt-assertion': 'no-es-un-jwt' },
  });
  assert.equal(jwtInvalido.status, ESTADO_HTTP.prohibido);
  await jwtInvalido.arrayBuffer();
  const iniciales = await rutas(fixture);
  assert.equal(iniciales[0]?.status, ESTADO_HTTP.correcto, 'Biblioteca canónica disponible antes del cierre');
  const primera = await abrir(contexto, fixture.origen);
  await biblioteca(primera, false);
  for (const respuesta of await rutas(fixture)) {
    assert.equal(respuesta.status, ESTADO_HTTP.noEncontrado, respuesta.ruta);
  }
  await biblioteca(primera, true, 'Space');
  await biblioteca(primera, false, 'Enter');
  const segunda = await sustituirSesion(contexto, fixture, primera);
  await biblioteca(segunda, true);
  assert.deepEqual(await rutas(fixture), iniciales, 'Restauración exacta de estado y bytes de cada variante');
  await primera.close();
  await segunda.close();
}
