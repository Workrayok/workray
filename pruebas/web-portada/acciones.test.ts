// La portada no lleva botones sobre la foto. El menú y las tarjetas ofrecen «Qué es Faro» y «Empezar»; el pie
// ofrece «Instalar Faro» (pruebas/web-informacion/pie.test.ts). No hay «Explorar Faro» ni su clave ni sus estilos.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { sinComentariosHtml } from '../../herramientas/web/etiquetas.ts';
import ca from '../../web/idiomas/ca.js';
import es from '../../web/idiomas/es.js';

const WEB = new URL('../../web/', import.meta.url);
const ESTILOS = new URL('estilos/', WEB);
const INICIO = sinComentariosHtml(readFileSync(new URL('inicio.html', WEB), 'utf8'));
const HOJAS = readdirSync(ESTILOS, { recursive: true, encoding: 'utf8' }).filter((ruta) => ruta.endsWith('.css'));
const css = (hoja: string) => readFileSync(new URL(hoja, ESTILOS), 'utf8');

test('la portada solo lleva el logotipo y la entradilla: ningún botón ni enlace sobre la foto', () => {
  const apertura = /<section[^>]*class="apertura"[\s\S]*?<\/section>/.exec(INICIO)?.[0] ?? '';
  assert.ok(apertura, 'la portada');
  assert.match(apertura, /<h1 id="apertura-titulo" class="apertura-marca"/);
  assert.match(apertura, /<p class="apertura-entradilla" data-texto="inicio\.portada\.intro"/);
  assert.doesNotMatch(apertura, /<a\s|apertura-acciones/);
});

test('ninguna hoja define estilos para botones de apertura sin uso', () => {
  const ausentes = ['.apertura-acciones', '.apertura-principal', '.apertura-secundaria', '.apertura-instalar'];
  for (const hoja of HOJAS) {
    for (const ausente of ausentes) {
      assert.ok(!css(hoja).includes(ausente), `${hoja}: ${ausente}`);
    }
  }
});

test('«Qué es Faro», «Empezar» e «Instalar Faro» están en el menú, las tarjetas de inicio y el pie', () => {
  const menu = /<nav id="menu"[^>]*>[\s\S]*?<\/nav>/.exec(INICIO)?.[0] ?? '';
  assert.match(menu, /<a href="que-es-faro\.html"/);
  assert.match(menu, /<a href="recorrido\.html"/);
  const tarjetas = [...INICIO.matchAll(/<a class="historia [^"]*" href="([^"]+)"/g)].map(([, href]) => href);
  assert.deepEqual(tarjetas, ['entender-ia.html', 'que-es-faro.html', 'biblioteca.html']);
  assert.match(INICIO, /<a class="pie-instalar" href="instalar\.html" data-texto="comun\.pie\.instalar">/);
});

test('la portada no tiene «Explorar Faro» ni sitio para un botón de instalar: ni enlace, ni clave, ni estilos', () => {
  assert.ok(!INICIO.includes('href="#explorar"'));
  assert.ok(!INICIO.includes('data-instalar-aqui'));
  assert.ok(!Object.hasOwn(es, 'inicio.portada.explorar'));
  assert.ok(!Object.hasOwn(ca, 'inicio.portada.explorar'));
  for (const hoja of HOJAS) {
    for (const ausente of ['.apertura-explorar', '.apertura-empezar', '.instalacion-boton', '.instalacion-dialogo']) {
      assert.ok(!css(hoja).includes(ausente), `${hoja}: ${ausente}`);
    }
  }
});
