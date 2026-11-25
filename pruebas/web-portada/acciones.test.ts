// La apertura de Inicio es la del diseño aprobado: etiqueta, la palabra WORKRAY, el lema, la entradilla y, por este
// orden, «Start» (al recorrido) y «How it works» (a la misma portada). Con el recorrido cerrado desde el panel, el
// grupo de las dos acciones se oculta como el enlace del menú. Debajo, cómo funciona, la IA híbrida y los motores. El
// menú ofrece «Qué es Workray» y el pie, «Instalar Workray» (pruebas/web-informacion/pie.test.ts).
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { sinComentariosHtml } from '../../herramientas/web/etiquetas.ts';
import ca from '../../web/idiomas/ca.js';
import en from '../../web/idiomas/en.js';
import es from '../../web/idiomas/es.js';
import { seccionDeLaRuta } from '../../web/scripts/secciones-contrato.js';

const WEB = new URL('../../web/', import.meta.url);
const ESTILOS = new URL('estilos/', WEB);
const INICIO = sinComentariosHtml(readFileSync(new URL('inicio.html', WEB), 'utf8'));
const HOJAS = readdirSync(ESTILOS, { recursive: true, encoding: 'utf8' }).filter((ruta) => ruta.endsWith('.css'));
const css = (hoja: string) => readFileSync(new URL(hoja, ESTILOS), 'utf8');
const APERTURA = /<section[^>]*class="apertura"[\s\S]*?<\/section>/.exec(INICIO)?.[0] ?? '';
const DICCIONARIOS = { es, ca, en } as Record<string, Record<string, string>>;
/** Los textos de la portada: la apertura (5), cómo funciona (7), la IA híbrida (11) y los motores (13). */
const MINIMO_DE_CLAVES = 36;
/** Las claves de los textos de la apertura y de los bloques de debajo. */
const CLAVES_PORTADA = [...INICIO.matchAll(/data-texto(?:-alt)?="(inicio\.(?:portada|como|hibrido|motores)[^"]*)"/g)]
  .map(([, clave]) => clave ?? '')
  .filter((clave, i, todas) => todas.indexOf(clave) === i);

test('la apertura lleva la etiqueta, la marca, el lema, la entradilla y, por este orden, «Start» y «How it works»', () => {
  assert.ok(APERTURA, 'la portada');
  const orden = ['apertura-etiqueta', 'apertura-marca', 'apertura-lema', 'apertura-entradilla', 'apertura-acciones'];
  const posiciones = orden.map((clase) => APERTURA.indexOf(`class="${clase}"`));
  assert.ok(
    posiciones.every((posicion, i) => posicion > 0 && (i === 0 || posicion > (posiciones[i - 1] ?? 0))),
    orden.join(' → '),
  );
  assert.match(APERTURA, /<h1 id="apertura-titulo" class="apertura-marca"/);
  assert.match(APERTURA, /<span class="apertura-palabra" aria-hidden="true">WORKRAY<\/span>/);
  assert.match(APERTURA, /<span class="solo-lectores"\s*>Workray\.\s+<span data-texto="inicio\.portada\.lema">/);
  const enlaces = [...APERTURA.matchAll(/<a\s+class="([^"]+)"\s+href="([^"]+)"/g)].map(([, clase, href]) => [
    clase,
    href,
  ]);
  assert.deepEqual(enlaces, [
    ['boton-empezar', 'recorrido.html'],
    ['apertura-como', '#como-funciona'],
  ]);
  assert.match(INICIO, /<section id="como-funciona" class="portada-bloque"/);
  assert.match(
    APERTURA,
    /<a class="boton-empezar" href="recorrido\.html"\s*><span data-texto="comun\.seccion\.empezar">/,
  );
  assert.ok(!APERTURA.includes('<button'), 'los dos son enlaces: se abren, se copian y funcionan sin JavaScript');
});

test('la foto de la portada es la de la primera luz, con su texto alternativo en los tres idiomas', () => {
  assert.match(APERTURA, /src="imagenes\/fotografias\/primera-luz\.webp"/);
  assert.match(APERTURA, /data-texto-alt="inicio\.portada\.foto"/);
  assert.doesNotMatch(INICIO, /faro-penmon|faro-portland/);
});

test('los textos de la portada existen en los tres idiomas, distintos, sin duraciones ni promesas de resultado', () => {
  assert.ok(CLAVES_PORTADA.length >= MINIMO_DE_CLAVES, `${CLAVES_PORTADA.length} claves`);
  for (const clave of [...CLAVES_PORTADA, 'comun.seccion.empezar']) {
    const [castellano, catalan, ingles] = ['es', 'ca', 'en'].map((idioma) => DICCIONARIOS[idioma]?.[clave]);
    assert.ok(castellano && catalan && ingles, clave);
    // Las fichas técnicas de los motores pueden coincidir («Firebase AI Logic · híbrida»): el resto, no.
    if (!clave.endsWith('.ficha')) {
      assert.notEqual(castellano, catalan, clave);
    }
    for (const texto of [castellano, catalan, ingles]) {
      assert.doesNotMatch(texto, /\d\s*(min|hora|segund|hour|second)/iu, `${clave}: sin duración`);
      assert.doesNotMatch(
        texto,
        /empleabilidad|ocupabilitat|garantiza|garanteix|guarantee|prototip|demo|beta/iu,
        clave,
      );
      assert.doesNotMatch(texto, /keeper|\bRex\b/iu, `${clave}: la IA se nombra con {ia}`);
    }
  }
});

test('«Start» es de la sección del recorrido y secciones.js oculta su grupo entero', () => {
  assert.equal(seccionDeLaRuta('/recorrido.html'), 'recorrido');
  // El grupo es una unidad de secciones.js (pruebas/web-controles/secciones.test.js): sin depender de :has().
  assert.match(APERTURA, /<div class="apertura-acciones"\s*><a class="boton-empezar"/);
  assert.match(readFileSync(new URL('scripts/secciones.js', WEB), 'utf8'), /, \.apertura-acciones'\)/);
  assert.ok(!css('portada-apertura.css').includes(':has('));
});

test('la portada identifica los dos orígenes en sus tarjetas y omite la franja de insignias', () => {
  const tarjetas = [...INICIO.matchAll(/<div class="portada-lado" data-source="(device|cloud)"/g)].map(
    ([, origen]) => origen,
  );
  assert.deepEqual(tarjetas, ['device', 'cloud']);
  assert.doesNotMatch(INICIO, /class="kp-badge"|class="portada-franja"/);
  assert.match(INICIO, /<span data-texto="keeper\.source\.device">/);
  assert.match(INICIO, /<span data-texto="keeper\.source\.cloud">/);
  const conInsignia = HOJAS.filter((hoja) => /\.kp-badge \{/.test(css(hoja)));
  assert.deepEqual(conInsignia, ['insignia-origen.css']);
  assert.match(css('base.css'), /@import url\("\.\/insignia-origen\.css"\);/);
});

/** Un valor en px de una regla de una hoja: el primero de `propiedad` dentro del bloque de `selector`. */
function pixeles(bloque: string, selector: string, propiedad: string): number {
  const reglas = new RegExp(`${selector.replace(/[.]/g, '\\.')} \\{([^}]*)\\}`).exec(bloque)?.[1] ?? '';
  const valor = new RegExp(`${propiedad}: (\\d+)px`).exec(reglas)?.[1];
  assert.ok(valor, `${selector} { ${propiedad} }`);
  return Number(valor);
}

// Las pantallas del encaje: anchos y altos visibles (con las barras del navegador en Safari) de los móviles comunes.
const ANCHO_ESTRECHO = 320;
const ANCHO_MEDIO = 360;
const ANCHO_COMUN = 375;
const ALTO_SAFARI_ESTRECHO = 460;
const ALTO_ESTRECHO = 568;
const ALTO_MEDIO = 584;
const ALTO_SAFARI_COMUN = 548;
const ALTO_COMUN = 667;
const PANTALLAS = [
  [ANCHO_ESTRECHO, ALTO_SAFARI_ESTRECHO],
  [ANCHO_ESTRECHO, ALTO_ESTRECHO],
  [ANCHO_MEDIO, ALTO_MEDIO],
  [ANCHO_COMUN, ALTO_SAFARI_COMUN],
  [ANCHO_COMUN, ALTO_COMUN],
];
/** Alturas fijas: cabecera móvil, línea de la etiqueta (12,5 px × 1,5) y su margen, línea del lema (21 px × 1,25) y
 * el botón. El lema ocupa 3 líneas en el peor idioma (el catalán) a 320 px. */
const CABECERA = 72;
const LINEA_ETIQUETA = 18.75;
const MARGEN_ETIQUETA = 22;
const LINEA_LEMA = 26.25;
const LINEAS_LEMA = 3;
const BOTON = 48;
const PIXELES_POR_REM = 16;

test('en móvil «Start» queda en la primera pantalla, también a 320 px con las barras de Safari', () => {
  const hoja = css('portada-adaptaciones.css');
  const movil = /@media \(max-width: 700px\) \{([\s\S]*?)\n\}/.exec(hoja)?.[1] ?? '';
  assert.match(movil, /\.apertura-entradilla,\n\s+\.apertura-como \{\n\s+display: none;/);
  const [, tope, margen, divisor] =
    /\.apertura-marca \{\s*font-size: min\(([\d.]+)rem, calc\(\(100vw - (\d+)px\) \/ ([\d.]+)\)\);/.exec(movil) ?? [];
  assert.ok(tope && margen && divisor, 'la marca grande se mide con el ancho');
  const arriba = Number(/\.apertura-cuerpo \{\s*padding: (\d+)px/.exec(movil)?.[1]);
  const lemaArriba = Number(/\.apertura-lema \{[^}]*margin: (\d+)px/.exec(css('portada-apertura.css'))?.[1]);
  const lemaAbajo = pixeles(movil, '.apertura-lema', 'margin-bottom');
  assert.ok(arriba > 0 && lemaArriba > 0);
  for (const [ancho = 0, alto = 0] of PANTALLAS) {
    const marca = Math.min(Number(tope) * PIXELES_POR_REM, (ancho - Number(margen)) / Number(divisor));
    const borde =
      CABECERA +
      arriba +
      LINEA_ETIQUETA +
      MARGEN_ETIQUETA +
      marca +
      lemaArriba +
      LINEAS_LEMA * LINEA_LEMA +
      lemaAbajo +
      BOTON;
    assert.ok(borde <= alto, `${ancho}×${alto}: el botón acaba en ${Math.round(borde)} px`);
  }
});

test('ninguna hoja define estilos de la portada antigua: botones sin uso, hechos, historias ni el informe de ejemplo', () => {
  const ausentes = [
    '.apertura-principal',
    '.apertura-secundaria',
    '.apertura-instalar',
    '.apertura-hechos',
    '.apertura-ejemplo',
    '.historia',
    '.explorar',
    '.marca-inicial',
    '.marca-luz',
  ];
  for (const hoja of HOJAS) {
    for (const ausente of ausentes) {
      assert.ok(!css(hoja).includes(ausente), `${hoja}: ${ausente}`);
    }
  }
});

test('«Qué es Workray» y «Start» están en el menú, e «Instalar Workray» en el pie', () => {
  const menu = /<nav id="menu"[^>]*>[\s\S]*?<\/nav>/.exec(INICIO)?.[0] ?? '';
  assert.match(menu, /<a href="que-es-faro\.html"/);
  assert.match(menu, /<a href="recorrido\.html"/);
  assert.match(INICIO, /<a class="pie-instalar" href="instalar\.html" data-texto="comun\.pie\.instalar">/);
});

test('la portada no tiene «Explorar» ni sitio para un botón de instalar: ni enlace, ni clave, ni estilos', () => {
  assert.ok(!INICIO.includes('href="#explorar"'));
  assert.ok(!INICIO.includes('data-instalar-aqui'));
  for (const idioma of ['es', 'ca', 'en']) {
    assert.ok(!Object.hasOwn(DICCIONARIOS[idioma] ?? {}, 'inicio.portada.explorar'), idioma);
  }
  for (const hoja of HOJAS) {
    for (const ausente of ['.apertura-explorar', '.apertura-empezar', '.instalacion-boton', '.instalacion-dialogo']) {
      assert.ok(!css(hoja).includes(ausente), `${hoja}: ${ausente}`);
    }
  }
});
