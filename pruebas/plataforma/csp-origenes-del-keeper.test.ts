// La CSP de las páginas que montan la IA (PAGINAS_CON_LA_IA, y ninguna más) abre exactamente los orígenes declarados
// del Keeper en connect-src, más data: para la foto (que no sale a la red) y, para App Check en la web publicada, las
// rutas /recaptcha/ de reCAPTCHA Enterprise en script-src, frame-src y connect-src, con sus dos políticas de Trusted
// Types. El resto de la web, y la activación privada, conservan la política heredada sin ningún origen ajeno; el
// aislamiento y los permisos son los heredados. Sin servidor, ninguna cabecera cita el punto de avisos ni el catálogo.

import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { modulosDeLaPagina } from '../../herramientas/web/grafo-de-paginas.ts';
import {
  CABECERAS_WEB,
  cabecerasDeLaWeb,
  cabecerasParaRuta,
  conCabecerasWeb,
} from '../../src/plataforma/cabeceras-web.ts';
import {
  IMAGEN_DEL_KEEPER,
  ORIGENES_DEL_KEEPER,
  PAGINAS_CON_LA_IA,
  POLITICA_DE_CONTENIDOS,
  POLITICA_DE_CONTENIDOS_CON_LA_IA,
  POLITICAS_DE_RECAPTCHA,
  politicaDeContenidos,
  RECAPTCHA_DEL_KEEPER,
} from '../../src/plataforma/politica-de-contenidos.ts';

const WEB = fileURLToPath(new URL('../../web/', import.meta.url));

const KEEPER = [
  'https://firebasevertexai.googleapis.com',
  'https://content-firebaseappcheck.googleapis.com',
  'https://firebaseremoteconfig.googleapis.com',
  'https://firebaseinstallations.googleapis.com',
];

/** La política heredada, directiva a directiva y en su orden, con el mapa de módulos neutro. */
const HEREDADA: readonly (readonly [string, string])[] = [
  ['default-src', "'self'"],
  ['script-src', "'self'"],
  ['frame-src', "'none'"],
  ['style-src', "'self'"],
  ['img-src', "'self' data:"],
  ['font-src', "'self'"],
  ['connect-src', "'self'"],
  ['manifest-src', "'self'"],
  ['worker-src', "'self'"],
  ['object-src', "'none'"],
  ['frame-ancestors', "'none'"],
  ['base-uri', "'none'"],
  ['form-action', "'self'"],
  ['require-trusted-types-for', "'script'"],
  ['trusted-types', 'faro-guiones faro-informe'],
  ['report-to', 'avisos'],
];

/** Lo que carga reCAPTCHA, según su documentación para una CSP sin nonce (docs.cloud.google.com/recaptcha/docs/faq). */
const RECAPTCHA = {
  guiones: ['https://www.google.com/recaptcha/', 'https://www.gstatic.com/recaptcha/'],
  marcos: ['https://www.google.com/recaptcha/', 'https://recaptcha.google.com/recaptcha/'],
  conexiones: ['https://www.google.com/recaptcha/'],
};

/** La heredada con los únicos cambios admitidos: data: para la foto, los orígenes del Keeper y lo que carga reCAPTCHA. */
const CAMBIOS_DEL_KEEPER: Readonly<Record<string, string>> = {
  'script-src': ["'self'", ...RECAPTCHA.guiones].join(' '),
  'frame-src': RECAPTCHA.marcos.join(' '),
  'connect-src': ["'self'", 'data:', ...KEEPER, ...RECAPTCHA.conexiones].join(' '),
  'trusted-types': 'faro-guiones faro-informe default goog#html',
};
const CON_EL_KEEPER = HEREDADA.map(([nombre, valor]): [string, string] => [
  nombre,
  CAMBIOS_DEL_KEEPER[nombre] ?? valor,
]);

const PERMISOS_HEREDADOS = [
  'accelerometer',
  'bluetooth',
  'camera',
  'display-capture',
  'geolocation',
  'gyroscope',
  'hid',
  'idle-detection',
  'local-fonts',
  'magnetometer',
  'microphone',
  'midi',
  'payment',
  'screen-wake-lock',
  'serial',
  'usb',
  'xr-spatial-tracking',
];

const HUELLA_SINTETICA = "'sha256-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA='";

/** Las directivas de una CSP, en su orden, sin interpretar sus valores. */
function directivas(politica: string): [string, string][] {
  return politica.split('; ').map((directiva) => {
    const [nombre = '', ...valores] = directiva.split(' ');
    return [nombre, valores.join(' ')];
  });
}

test('los orígenes del Keeper son exactamente cuatro orígenes https de Google, sin rutas ni comodines', () => {
  assert.deepEqual([...ORIGENES_DEL_KEEPER], KEEPER);
  assert.ok(Object.isFrozen(ORIGENES_DEL_KEEPER));
  for (const origen of ORIGENES_DEL_KEEPER) {
    const url = new URL(origen);
    assert.equal(url.origin, origen, origen);
    assert.equal(url.protocol, 'https:', origen);
    assert.ok(url.hostname.endsWith('.googleapis.com'), origen);
    assert.doesNotMatch(origen, /\*/, origen);
  }
});

test('la foto abre solo el esquema data: en connect-src, que el navegador responde sin red, y ningún origen', () => {
  assert.equal(IMAGEN_DEL_KEEPER, 'data:');
  const conexiones = new Map(directivas(POLITICA_DE_CONTENIDOS_CON_LA_IA)).get('connect-src')?.split(' ') ?? [];
  assert.deepEqual(
    conexiones.filter((fuente) => !fuente.startsWith('https://')),
    ["'self'", 'data:'],
    'fuera de los orígenes https declarados, solo el propio sitio y data:',
  );
  for (const directiva of ['default-src', 'script-src', 'frame-src', 'worker-src']) {
    assert.doesNotMatch(
      new Map(directivas(POLITICA_DE_CONTENIDOS_CON_LA_IA)).get(directiva) ?? '',
      /data:/u,
      directiva,
    );
  }
});

test('lo que carga reCAPTCHA son solo sus rutas /recaptcha/ de Google, por https y sin comodines', () => {
  assert.deepEqual(
    { ...RECAPTCHA_DEL_KEEPER },
    { guiones: RECAPTCHA.guiones, marcos: RECAPTCHA.marcos, conexiones: RECAPTCHA.conexiones },
  );
  assert.deepEqual([...POLITICAS_DE_RECAPTCHA], ['default', 'goog#html']);
  for (const direccion of [...RECAPTCHA.guiones, ...RECAPTCHA.marcos, ...RECAPTCHA.conexiones]) {
    const url = new URL(direccion);
    assert.equal(url.protocol, 'https:', direccion);
    assert.equal(url.pathname, '/recaptcha/', direccion);
    assert.doesNotMatch(direccion, /\*/, direccion);
  }
});

test('frente a la política heredada, la de la IA solo cambia sus orígenes y lo que carga reCAPTCHA', () => {
  assert.deepEqual(directivas(POLITICA_DE_CONTENIDOS_CON_LA_IA), CON_EL_KEEPER);
  const conMapa = directivas(politicaDeContenidos(HUELLA_SINTETICA, { conLaIa: true, conAvisos: true }));
  assert.deepEqual(
    conMapa,
    CON_EL_KEEPER.map(([nombre, valor]) => [
      nombre,
      nombre === 'script-src' ? `'self' ${HUELLA_SINTETICA} ${RECAPTCHA.guiones.join(' ')}` : valor,
    ]),
  );
  for (const [nombre, valor] of conMapa.filter(([directiva]) => !(directiva in CAMBIOS_DEL_KEEPER))) {
    assert.doesNotMatch(valor, /https?:|googleapis|gstatic|google\.com|\*/, nombre);
  }
});

test('lo que no monta la IA conserva la política heredada, sin data: en connect-src ni ningún origen ajeno', () => {
  assert.deepEqual(directivas(POLITICA_DE_CONTENIDOS), HEREDADA);
  assert.doesNotMatch(POLITICA_DE_CONTENIDOS, /https?:|googleapis|gstatic|google\.com/);
  assert.equal(new Map(directivas(POLITICA_DE_CONTENIDOS)).get('trusted-types'), 'faro-guiones faro-informe');
});

test('solo las páginas de la IA llevan su CSP, en la web local, en la del Worker y con cualquier mapa', () => {
  assert.deepEqual([...PAGINAS_CON_LA_IA], ['/recorrido.html']);
  const local = cabecerasDeLaWeb(HUELLA_SINTETICA);
  const conLaIa = politicaDeContenidos(HUELLA_SINTETICA, { conLaIa: true, conAvisos: true });
  const sinLaIa = politicaDeContenidos(HUELLA_SINTETICA, { conLaIa: false, conAvisos: true });
  assert.equal(local.web['content-security-policy'], sinLaIa);
  const rutas = {
    '/recorrido.html': true,
    '/inicio.html': false,
    '/scripts/arranque.js': false,
    '/manifest.webmanifest': false,
  };
  for (const [ruta, ia] of Object.entries(rutas)) {
    assert.equal(local.paraRuta(ruta)['content-security-policy'], ia ? conLaIa : sinLaIa, ruta);
    const publicada = ia ? POLITICA_DE_CONTENIDOS_CON_LA_IA : POLITICA_DE_CONTENIDOS;
    assert.equal(cabecerasParaRuta(ruta)['content-security-policy'], publicada, ruta);
    assert.equal(conCabecerasWeb(new Response(''), ruta).headers.get('content-security-policy'), publicada, ruta);
  }
});

/**
 * Los módulos propios (web/scripts/) que alcanza una página por sus importaciones estáticas y dinámicas, desde web/.
 * El código de terceros (web/terceros/) no importa nada propio, y la IA vive en web/scripts/keeper/.
 */
function alcanzados(pagina: string): Set<string> {
  const vistos = new Set<string>();
  const pendientes = modulosDeLaPagina(pagina, readFileSync(join(WEB, pagina), 'utf8'));
  const importacion = /(?:\bfrom\s*|\bimport\s*\(?\s*)['"](\.{1,2}\/[^'"]+)['"]/g;
  for (let modulo = pendientes.pop(); modulo !== undefined; modulo = pendientes.pop()) {
    if (vistos.has(modulo) || !modulo.startsWith('scripts/') || !modulo.endsWith('.js')) {
      continue;
    }
    vistos.add(modulo);
    for (const [, relativa = ''] of readFileSync(join(WEB, modulo), 'utf8').matchAll(importacion)) {
      pendientes.push(posix.normalize(posix.join(dirname(modulo), relativa)));
    }
  }
  return vistos;
}

test('PAGINAS_CON_LA_IA son exactamente las páginas que importan la IA (web/scripts/keeper/)', () => {
  const paginas = readdirSync(WEB).filter((archivo) => archivo.endsWith('.html'));
  const conLaIa = paginas.filter((pagina) =>
    [...alcanzados(pagina)].some((modulo) => modulo.startsWith('scripts/keeper/')),
  );
  assert.deepEqual(
    conLaIa.map((pagina) => `/${pagina}`),
    [...PAGINAS_CON_LA_IA],
  );
});

test('sin servidor, ninguna cabecera cita el punto de avisos ni el catálogo, y la CSP no lleva report-to', () => {
  const hosting = cabecerasDeLaWeb(HUELLA_SINTETICA, { conServidor: false });
  for (const ruta of ['/inicio.html', '/recorrido.html', '/no-existe.html', '/scripts/arranque.js']) {
    const cabeceras = hosting.paraRuta(ruta);
    for (const nombre of ['reporting-endpoints', 'report-to', 'nel', 'link']) {
      assert.equal(cabeceras[nombre], undefined, `${ruta}: ${nombre}`);
    }
    assert.doesNotMatch(cabeceras['content-security-policy'] ?? '', /report-to/, ruta);
  }
  const conServidor = cabecerasDeLaWeb(HUELLA_SINTETICA).paraRuta('/inicio.html');
  for (const nombre of ['reporting-endpoints', 'report-to', 'nel', 'link']) {
    assert.ok(conServidor[nombre], `con servidor: ${nombre}`);
  }
  assert.match(conServidor['content-security-policy'] ?? '', /; report-to avisos$/);
});

test('la activación privada conserva la política heredada sin avisos y sin ningún origen ajeno', () => {
  const sinAvisos = HEREDADA.filter(([nombre]) => nombre !== 'report-to');
  for (const politica of [
    cabecerasParaRuta('/activar-acceso.html')['content-security-policy'] ?? '',
    conCabecerasWeb(new Response(''), '/activar-acceso.html').headers.get('content-security-policy') ?? '',
  ]) {
    assert.deepEqual(directivas(politica), sinAvisos);
  }
  const conMapa = cabecerasDeLaWeb(HUELLA_SINTETICA).paraRuta('/activar-acceso.html')['content-security-policy'];
  assert.deepEqual(
    directivas(conMapa ?? ''),
    sinAvisos.map(([nombre, valor]) => [nombre, nombre === 'script-src' ? `${valor} ${HUELLA_SINTETICA}` : valor]),
  );
});

test('el aislamiento y los permisos denegados son los heredados y dejan a la web usar la Prompt API', () => {
  assert.equal(CABECERAS_WEB['permissions-policy'], PERMISOS_HEREDADOS.map((permiso) => `${permiso}=()`).join(', '));
  assert.doesNotMatch(CABECERAS_WEB['permissions-policy'] ?? '', /language-model/);
  assert.equal(CABECERAS_WEB['cross-origin-embedder-policy'], 'require-corp');
  assert.equal(CABECERAS_WEB['cross-origin-opener-policy'], 'same-origin');
  assert.equal(CABECERAS_WEB['cross-origin-resource-policy'], 'same-origin');
  assert.equal(CABECERAS_WEB['referrer-policy'], 'no-referrer');
});
