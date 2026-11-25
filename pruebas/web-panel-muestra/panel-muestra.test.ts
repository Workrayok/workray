// La muestra del panel de control (panel-muestra.html) y su acceso desde la portada: el acceso está en la cabecera en
// los tres idiomas y abre un diálogo; la simulación termina en el panel sin red ni credenciales; la etiqueta de la
// demostración está en la barra fija, común a todas las vistas; las acciones que cambiarían algo lo dicen y no
// guardan nada; los textos tienen las mismas claves en los tres idiomas, y la página es pública como las demás.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { comprobarCspHtml, comprobarCspScript } from '../../herramientas/web/csp.ts';
import { sinComentariosHtml } from '../../herramientas/web/etiquetas.ts';
import { comprobarPagina } from '../../herramientas/web/paginas.ts';
import { archivosPublicados } from '../../herramientas/web/publicados.ts';
import { TEXTOS_PANEL_MUESTRA as CA } from '../../web/idiomas/ca/panel-muestra.js';
import { TEXTOS_PANEL_MUESTRA as EN } from '../../web/idiomas/en/panel-muestra.js';
import { TEXTOS_PANEL_MUESTRA as ES } from '../../web/idiomas/es/panel-muestra.js';
import { DESTINO, type Paso, PUNTOS_DE_LA_CLAVE, simularAcceso } from '../../web/scripts/panel-muestra/acceso.js';
import { coincide, normalizar } from '../../web/scripts/panel-muestra/busqueda.js';
import { DATOS } from '../../web/scripts/panel-muestra/datos.js';
import { SERVICIOS } from '../../web/scripts/panel-muestra/servicios.js';
import type { Apartado } from '../../web/scripts/panel-muestra/tarjetas.js';
import { seccionDeLaRuta } from '../../web/scripts/secciones-contrato.js';

const WEB = new URL('../../web/', import.meta.url);
const leer = (ruta: string) => readFileSync(new URL(ruta, WEB), 'utf8');
const INICIO = sinComentariosHtml(leer('inicio.html'));
const PANEL = sinComentariosHtml(leer('panel-muestra.html'));
const GUIONES = [
  'scripts/acceso-muestra.js',
  'scripts/panel-muestra.js',
  ...readdirSync(new URL('scripts/panel-muestra/', WEB)).map((nombre) => `scripts/panel-muestra/${nombre}`),
];
const IDIOMAS = { es: ES, ca: CA, en: EN } as Record<string, Readonly<Record<string, string>>>;
const marcadores = (texto: string) => [...texto.matchAll(/\{[^}]+\}/g)].map(([marca]) => marca).sort();

test('el acceso está en la cabecera de la portada, en los tres idiomas, y abre un diálogo modal con nombre', () => {
  const cabecera = /<header class="cabecera">[\s\S]*?<\/header>/.exec(INICIO)?.[0] ?? '';
  assert.match(cabecera, /<a\s+class="acceso-muestra"\s+id="acceso-muestra"\s+href="panel-muestra\.html"/);
  assert.match(cabecera, /aria-haspopup="dialog"/);
  assert.match(cabecera, /data-texto="muestra\.acceso\.boton">Ingresar</);
  assert.deepEqual(
    [ES['muestra.acceso.boton'], CA['muestra.acceso.boton'], EN['muestra.acceso.boton']],
    ['Ingresar', 'Entrar', 'Sign in'],
  );
  const dialogo = /<dialog[\s\S]*?<\/dialog>/.exec(INICIO)?.[0] ?? '';
  assert.match(dialogo, /id="acceso-muestra-dialogo"/);
  assert.match(dialogo, /aria-labelledby="acceso-muestra-titulo"/);
  assert.match(dialogo, /<h2 id="acceso-muestra-titulo"/);
  assert.match(dialogo, /data-texto="muestra\.acceso\.simulacion"/, 'el diálogo dice que es una simulación');
  assert.match(dialogo, /id="acceso-muestra-estado" role="status"/, '«Sesión iniciada» se anuncia');
  assert.match(INICIO, /<script type="module" src="scripts\/acceso-muestra\.js"><\/script>/);
  const guion = leer('scripts/acceso-muestra.js');
  assert.match(guion, /evento\.preventDefault\(\);\s+reiniciar\(\);\s+dialogo\.showModal\(\);/);
  assert.match(guion, /window\.matchMedia\('\(prefers-reduced-motion: reduce\)'\)/);
});

test('la confirmación de acceso conserva el icono de acierto junto al mensaje anunciado', () => {
  const estado = /<p class="acceso-muestra-estado"[^>]*role="status">([\s\S]*?)<\/p>/.exec(INICIO)?.[1] ?? '';
  assert.match(estado, /<svg[^>]+aria-hidden="true"[\s\S]*?<circle\b[\s\S]*?<path\b/);
  assert.match(estado, /id="acceso-muestra-confirmacion"/);
});

test('la simulación escribe una vez usuario y puntos, dice «Sesión iniciada» y abre el panel', async () => {
  const pintados: Paso[] = [];
  const abiertos: string[] = [];
  const abierto = await simularAcceso({
    usuario: EN['muestra.acceso.usuario-valor'] ?? '',
    conMovimiento: true,
    pintar: (paso) => pintados.push(paso),
    abrir: (destino) => abiertos.push(destino),
    senal: new AbortController().signal,
    esperar: async () => true,
  });
  assert.equal(abierto, true);
  assert.deepEqual(abiertos, [DESTINO]);
  assert.equal(DESTINO, 'panel-muestra.html');
  assert.deepEqual(pintados[0], { usuario: 'A', clave: '', iniciada: false });
  assert.deepEqual(pintados.at(-1), {
    usuario: 'Administrator',
    clave: '•'.repeat(PUNTOS_DE_LA_CLAVE),
    iniciada: true,
  });
  assert.equal(pintados.filter((paso) => paso.iniciada).length, 1, 'una sola pasada, sin bucle');
});

test('con movimiento reducido todo aparece de una vez; al cerrar el diálogo no se abre nada', async () => {
  const pintados: Paso[] = [];
  const abiertos: string[] = [];
  await simularAcceso({
    usuario: 'Administrador',
    conMovimiento: false,
    pintar: (paso) => pintados.push(paso),
    abrir: (destino) => abiertos.push(destino),
    senal: new AbortController().signal,
    esperar: async () => true,
  });
  assert.deepEqual(pintados, [{ usuario: 'Administrador', clave: '•'.repeat(PUNTOS_DE_LA_CLAVE), iniciada: true }]);
  assert.deepEqual(abiertos, [DESTINO]);

  const cancelar = new AbortController();
  const cancelados: string[] = [];
  // Se cierra el diálogo a media escritura del usuario.
  const PASO_DEL_CIERRE = 3;
  let pasos = 0;
  const abierto = await simularAcceso({
    usuario: 'Administrador',
    conMovimiento: true,
    pintar: () => {
      pasos += 1;
      if (pasos === PASO_DEL_CIERRE) {
        cancelar.abort();
      }
    },
    abrir: (destino) => cancelados.push(destino),
    senal: cancelar.signal,
  });
  assert.equal(abierto, false);
  assert.deepEqual(cancelados, []);
});

test('ni la red ni el almacenamiento ni las credenciales: sin formularios, sin contraseñas y sin APIs de red', () => {
  for (const [nombre, html] of [
    ['inicio.html', /<dialog[\s\S]*?<\/dialog>/.exec(INICIO)?.[0] ?? ''],
    ['panel-muestra.html', PANEL],
  ] as const) {
    assert.doesNotMatch(html, /<form\b/, nombre);
    assert.doesNotMatch(html, /type="password"/, nombre);
  }
  const RED_O_ALMACEN =
    /\b(?:fetch|XMLHttpRequest|sendBeacon|WebSocket|EventSource|localStorage|sessionStorage|indexedDB|caches|credentials|cookie|PasswordCredential|import\()\b/;
  for (const guion of GUIONES) {
    assert.doesNotMatch(leer(guion), RED_O_ALMACEN, guion);
  }
});

test('la etiqueta «Demo · read-only» está en la barra fija, común a todas las vistas, en los tres idiomas', () => {
  const barra = /<header class="pm-app">[\s\S]*?<\/header>/.exec(PANEL)?.[0] ?? '';
  assert.match(barra, /<p class="pm-etiqueta" data-texto="muestra\.etiqueta">Demo · solo lectura<\/p>/);
  assert.ok(PANEL.indexOf('class="pm-app"') < PANEL.indexOf('data-vista='), 'la barra va antes de las vistas');
  assert.match(leer('estilos/panel-muestra.css'), /\.pm-app \{[^}]*position: sticky;[^}]*top: 0;/);
  assert.deepEqual(
    [ES['muestra.etiqueta'], CA['muestra.etiqueta'], EN['muestra.etiqueta']],
    ['Demo · solo lectura', 'Demo · només lectura', 'Demo · read-only'],
  );
  const vistas = [...PANEL.matchAll(/<section data-vista="([a-z]+)"/g)].map(([, vista]) => vista);
  assert.deepEqual(vistas, ['inicio', 'registro', 'administradores']);
  assert.equal(PANEL.match(/<h1\b/g)?.length, 1, 'un solo título, común a todas las vistas');
});

function comprobarTarjeta(tarjeta: Apartado['cards'][number], claves: Set<string>) {
  claves.add(tarjeta.title);
  assert.ok(tarjeta.rows.length && tarjeta.actions.length);
  for (const [label, value] of tarjeta.rows) {
    claves.add(label);
    claves.add(value);
  }
  for (const accion of tarjeta.actions) {
    claves.add(accion.label);
    claves.add(accion.result);
    if (accion.change) {
      assert.ok(tarjeta.rows[accion.change[0]]);
      claves.add(accion.change[1]);
    }
  }
}

test('cada destino del menú tiene vista y cada tarjeta describe una acción con resultado en los tres idiomas', () => {
  const menu = [...PANEL.matchAll(/class="pm-nav" type="button" data-ir="([a-z]+)"/g)].map((m) => m[1]);
  const apartados: Record<string, Apartado> = { ...DATOS, ...SERVICIOS };
  assert.deepEqual(menu.sort(), ['inicio', 'registro', 'administradores', ...Object.keys(apartados)].sort());
  const claves = new Set<string>();
  for (const apartado of Object.values(apartados)) {
    claves.add(apartado.intro);
    assert.ok(apartado.cards.length);
    for (const tarjeta of apartado.cards) {
      comprobarTarjeta(tarjeta, claves);
    }
  }
  for (const idioma of Object.values(IDIOMAS)) {
    for (const clave of claves) {
      assert.ok(idioma[clave], clave);
    }
  }
});

test('las acciones que cambiarían algo se pueden pulsar, no guardan nada y lo dicen con una frase', () => {
  const botones = [...PANEL.matchAll(/<button\b[^>]*>/g)].map(([boton]) => boton);
  const deOrdenes = [...PANEL.matchAll(/<div class="pm-ordenes"[\s\S]*?<\/div>/g)].flatMap(([barra]) =>
    [...barra.matchAll(/<button\b[^>]*>/g)].map(([boton]) => boton),
  );
  const acciones = [...deOrdenes, ...botones.filter((boton) => /class="pm-boton/.test(boton))];
  // Solo dos no llevan el aviso, porque no cambian nada: una lleva al formulario y la otra lo vacía.
  const sinAviso = acciones.filter((boton) => !/data-sin-cambios|data-ir=/.test(boton));
  assert.deepEqual(
    sinAviso.map((boton) => /id="([^"]+)"/.exec(boton)?.[1]),
    ['pm-mostrar-alta', 'pm-alta-cancelar'],
  );
  assert.ok(acciones.length - sinAviso.length >= 10, 'actualizar, exportar, ver, activar, retirar y añadir');
  assert.match(PANEL, /<p class="pm-aviso" id="pm-aviso" role="status"><\/p>/);
  assert.equal(ES['muestra.sin-cambios'], 'Esta demostración es de solo lectura: «{accion}» no guarda ni cambia nada.');
  assert.equal(CA['muestra.sin-cambios'], 'Aquesta demostració és de només lectura: «{accion}» no desa ni canvia res.');
  assert.equal(
    EN['muestra.sin-cambios'],
    'This demonstration is read-only: “{accion}” does not save or change anything.',
  );
  const entrada = leer('scripts/panel-muestra.js');
  assert.match(entrada, /closest\('\[data-sin-cambios\]'\)/);
  assert.match(entrada, /traducible\('muestra\.sin-cambios', \{ accion:/);
});

test('los textos tienen las mismas claves y marcadores en los tres idiomas, y todos se usan', () => {
  const claves = Object.keys(ES).sort();
  for (const [idioma, textos] of Object.entries(IDIOMAS)) {
    assert.deepEqual(Object.keys(textos).sort(), claves, idioma);
    for (const clave of claves) {
      assert.ok(textos[clave], `${idioma}: ${clave}`);
      assert.deepEqual(marcadores(textos[clave] ?? ''), marcadores(ES[clave] ?? ''), `${idioma}: ${clave}`);
    }
  }
  const usadas = new Set(
    [INICIO, PANEL].flatMap((html) =>
      [...html.matchAll(/data-texto(?:-[a-z-]+)?="(muestra\.[^"]+)"/g)].map(([, clave]) => clave),
    ),
  );
  for (const clave of usadas) {
    assert.ok(Object.hasOwn(ES, clave ?? ''), `${clave} falta en el diccionario`);
  }
  const guiones = GUIONES.map(leer).join('\n');
  const sinUso = claves.filter((clave) => !usadas.has(clave) && !guiones.includes(`'${clave}'`));
  assert.deepEqual(sinUso, []);
});

test('los datos son de ejemplo: correos de dominios reservados y nada de Faro ni de instituciones reales', () => {
  const textos = [PANEL, ...Object.values(IDIOMAS).flatMap((t) => Object.values(t))].join('\n');
  const correos = [...textos.matchAll(/[\w.+-]+@[\w.-]+\.[a-z]+/g)].map(([correo]) => correo);
  assert.ok(correos.length > 0);
  for (const correo of correos) {
    assert.match(correo, /@(?:example\.(?:org|edu)|institu[a-z]+\.example)$/u, correo);
  }
  // Las rutas no cuentan: los nombres de archivo heredados (que-es-faro.html) no se renombran (DIRECCION.md).
  assert.doesNotMatch(textos.replace(/href="[^"]*"/g, ''), /faroapp|citilab|\bFaro\b|Generalitat/iu);
});

test('la página es pública como las demás: entra en lo publicado, sin sección que la apague, y pasa sus guardias', () => {
  const publicados = archivosPublicados();
  for (const archivo of ['panel-muestra.html', 'estilos/panel-muestra.css', 'estilos/acceso-muestra.css', ...GUIONES]) {
    assert.ok(publicados.includes(archivo), archivo);
  }
  for (const idioma of Object.keys(IDIOMAS)) {
    assert.ok(publicados.includes(`idiomas/${idioma}/panel-muestra.js`), idioma);
  }
  assert.equal(seccionDeLaRuta('/panel-muestra.html'), undefined, 'siempre servida, como instalar.html');
  assert.ok(!publicados.some((archivo) => archivo.startsWith('administracion/panel-muestra')));
  const html = leer('panel-muestra.html');
  assert.deepEqual(comprobarPagina('panel-muestra.html', html), []);
  assert.deepEqual(comprobarCspHtml('panel-muestra.html', html), []);
  assert.deepEqual(comprobarPagina('inicio.html', leer('inicio.html')), []);
  assert.deepEqual(comprobarCspHtml('inicio.html', leer('inicio.html')), []);
  for (const guion of GUIONES) {
    assert.deepEqual(comprobarCspScript(guion, leer(guion)), [], guion);
  }
});

test('la búsqueda del panel no distingue mayúsculas ni acentos', () => {
  assert.equal(normalizar('  Revisión Editorial '), 'revision editorial');
  assert.ok(coincide('Administradores', 'ADMIN'));
  assert.ok(coincide('Revisió editorial', 'revisio'));
  assert.ok(coincide('Registro del panel', ''));
  assert.ok(!coincide('Fuentes', 'web'));
});
