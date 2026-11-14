/** Controlador: la fecha describe la entrega, también con cero cursos; un reloj inválido la oculta. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test, { type TestContext } from 'node:test';
import { leerCatalogo } from '../../src/catalogo-cursos/lectura.ts';
import { TEXTOS_CATALOGO_CURSOS as ES } from '../../web/idiomas/es/catalogo-cursos.js';
import { fijarIdioma, registrarDiccionario } from '../../web/scripts/textos.js';
import { navegador } from '../web-controles/ayudas.js';
import { Elemento, html, Texto } from '../web-informe-lectura/dom-doble.ts';

class Campo extends Elemento {
  checked = false;
  get type() {
    return this.getAttribute('type') ?? '';
  }
  set type(valor: string) {
    this.setAttribute('type', valor);
  }
  get name() {
    return this.getAttribute('name') ?? '';
  }
  set name(valor: string) {
    this.setAttribute('name', valor);
  }
  get value() {
    return this.getAttribute('value') ?? '';
  }
  set value(valor: string) {
    this.setAttribute('value', valor);
  }
}
function montarPagina() {
  const raiz = new Elemento('main');
  const piezas = new Map<string, Elemento>();
  for (const nombre of [
    'filtros',
    'grupos',
    'orden',
    'lista',
    'cuenta',
    'recuento',
    'actualizado',
    'fecha',
    'vacio',
    'mas',
    'ver-mas',
    'quitar',
    'quitar-vacio',
    'limpiar',
  ]) {
    const pieza = new Elemento(nombre === 'filtros' ? 'form' : 'div');
    pieza.setAttribute(`data-${nombre}`, '');
    raiz.append(pieza);
    piezas.set(nombre, pieza);
  }
  const consulta = new Campo('input');
  consulta.setAttribute('data-consulta', '');
  raiz.append(consulta);
  return { raiz, piezas };
}
function instalarPagina(t: TestContext, raiz: Elemento) {
  const ventana = new EventTarget();
  const documento = Object.assign(new EventTarget(), {
    documentElement: new Elemento('html'),
    hidden: false,
    createElement: (tag: string) => (tag === 'input' ? new Campo(tag) : new Elemento(tag)),
    createElementNS: (_espacio: string, tag: string) => new Elemento(tag),
    createTextNode: (texto: string) => new Texto(texto),
    querySelectorAll: (selector: string) => raiz.querySelectorAll(selector),
  });
  navegador(t, {
    document: documento,
    window: ventana,
    HTMLElement: Elemento,
    Element: Elemento,
    HTMLInputElement: Campo,
    Node: Elemento,
    location: { href: 'https://example.invalid/cursos.html' },
    history: { replaceState() {} },
  });
  t.after(() => ventana.dispatchEvent(new Event('pagehide')));
  return ventana;
}

test('fecha visible con cero ofertas, oculta ante error de reloj y recuperada al volver a un reloj válido', async (t) => {
  const catalogo = leerCatalogo(
    readFileSync(new URL('../fixtures/catalogo-cursos-publico.utf8', import.meta.url)),
    JSON.parse(readFileSync(new URL('../fixtures/catalogo-cursos-publico.referencia.json', import.meta.url), 'utf8')),
  );
  let ahora = Date.parse('2026-10-22T11:00:00Z');
  t.mock.method(Date, 'now', () => ahora);
  const error = t.mock.method(console, 'error', () => {});
  registrarDiccionario('es', ES);
  fijarIdioma('es');
  const { raiz, piezas } = montarPagina();
  const ventana = instalarPagina(t, raiz);
  const { iniciarVista } = await import('../../web/scripts/catalogo-cursos/vista.js');
  iniciarVista(html(raiz), catalogo);
  assert.equal(piezas.get('lista')?.children.length, 0);
  assert.equal(piezas.get('actualizado')?.hidden, false);
  assert.equal(piezas.get('fecha')?.textContent, 'Actualizado el 22/10/2026');
  ahora = 0;
  ventana.dispatchEvent(new Event('pageshow'));
  assert.equal(piezas.get('actualizado')?.hidden, true);
  assert.equal(piezas.get('cuenta')?.textContent, ES['catalogo.error']);
  assert.equal(error.mock.callCount(), 1);
  ahora = Date.parse('2026-10-22T11:00:00Z');
  ventana.dispatchEvent(new Event('pageshow'));
  assert.equal(piezas.get('actualizado')?.hidden, false);
  assert.equal(piezas.get('fecha')?.textContent, 'Actualizado el 22/10/2026');
});
