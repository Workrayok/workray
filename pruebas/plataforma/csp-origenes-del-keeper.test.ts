// La CSP abre exactamente los orígenes declarados del Keeper en connect-src, más data: para la foto (que no sale a la
// red) y, para App Check en la web publicada, las
// rutas /recaptcha/ de reCAPTCHA Enterprise en script-src, frame-src y connect-src, con sus dos políticas de Trusted
// Types: el resto de la política, el aislamiento y los permisos son los heredados, y la activación privada no admite
// ningún origen ajeno.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CABECERAS_WEB,
  cabecerasDeLaWeb,
  cabecerasParaRuta,
  conCabecerasWeb,
  IMAGEN_DEL_KEEPER,
  ORIGENES_DEL_KEEPER,
  POLITICA_DE_CONTENIDOS,
  POLITICAS_DE_RECAPTCHA,
  politicaDeContenidos,
  RECAPTCHA_DEL_KEEPER,
} from '../../src/plataforma/cabeceras-web.ts';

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
  const conexiones = new Map(directivas(POLITICA_DE_CONTENIDOS)).get('connect-src')?.split(' ') ?? [];
  assert.deepEqual(
    conexiones.filter((fuente) => !fuente.startsWith('https://')),
    ["'self'", 'data:'],
    'fuera de los orígenes https declarados, solo el propio sitio y data:',
  );
  for (const directiva of ['default-src', 'script-src', 'frame-src', 'worker-src']) {
    assert.doesNotMatch(new Map(directivas(POLITICA_DE_CONTENIDOS)).get(directiva) ?? '', /data:/u, directiva);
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

test('frente a la política heredada solo cambian los orígenes del Keeper y lo que carga reCAPTCHA', () => {
  assert.deepEqual(directivas(POLITICA_DE_CONTENIDOS), CON_EL_KEEPER);
  const conMapa = directivas(politicaDeContenidos(HUELLA_SINTETICA));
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

test('la web local y la del Worker sirven la misma CSP con el Keeper en páginas, guiones y respuestas', () => {
  const local = cabecerasDeLaWeb(HUELLA_SINTETICA);
  const esperada = politicaDeContenidos(HUELLA_SINTETICA);
  assert.equal(local.web['content-security-policy'], esperada);
  for (const ruta of ['/inicio.html', '/recorrido.html', '/scripts/arranque.js', '/manifest.webmanifest']) {
    assert.equal(local.paraRuta(ruta)['content-security-policy'], esperada, ruta);
    assert.equal(cabecerasParaRuta(ruta)['content-security-policy'], POLITICA_DE_CONTENIDOS, ruta);
    assert.equal(
      conCabecerasWeb(new Response(''), ruta).headers.get('content-security-policy'),
      POLITICA_DE_CONTENIDOS,
      ruta,
    );
  }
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
