// La aplicación respeta la elección guardada y el idioma del navegador. Un enlace de idioma explícito se aplica y se
// limpia conservando el resto de la dirección.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const INICIAL = readFileSync(new URL('../../web/scripts/idioma-inicial.js', import.meta.url), 'utf8');

/** Lo que encuentra el guion al abrirse la página. */
interface Situacion {
  direccion: string;
  guardado?: string | null;
  bloqueado?: boolean;
  idiomas?: string[];
}
/** Lo que deja: el idioma de la página, la dirección de la barra y lo guardado. */
interface Resultado {
  idioma: string;
  direccion: string;
  guardado: string | null;
}

/** El entorno común: dirección, historial, almacenamiento y navegador. */
function entorno({ direccion, guardado = null, bloqueado = false, idiomas = [] }: Situacion) {
  const estado = { direccion, guardado };
  const contexto = {
    URL,
    URLSearchParams,
    location: { href: direccion, search: new URL(direccion).search },
    history: {
      state: null,
      replaceState: (_estado: unknown, _titulo: string, nueva: string) => {
        estado.direccion = nueva;
      },
    },
    localStorage: {
      getItem: (clave: string) => {
        if (bloqueado) {
          throw new Error('Bloqueado');
        }
        return clave === 'faro-idioma' ? estado.guardado : null;
      },
      setItem: (clave: string, valor: string) => {
        if (bloqueado) {
          throw new Error('Bloqueado');
        }
        if (clave === 'faro-idioma') {
          estado.guardado = valor;
        }
      },
    },
    navigator: { languages: idiomas },
    setTimeout: () => 0,
    clearTimeout: () => {},
  };
  return { contexto, estado };
}

function enLaAplicacion(situacion: Situacion): Resultado {
  const { contexto, estado } = entorno(situacion);
  const dataset: Record<string, string> = {};
  const document = {
    documentElement: { dataset },
    baseURI: situacion.direccion,
    currentScript: { getAttribute: () => 'scripts/idioma-inicial.js' },
    createElement: () => ({}),
    head: { append: () => {} },
    querySelector: (selector: string) => (selector === 'link[rel=manifest]' ? { setAttribute: () => {} } : null),
  };
  runInNewContext(INICIAL, { ...contexto, document });
  return { idioma: dataset.idioma ?? '', ...estado };
}

/**
 * Resultado de la aplicación. Sin elección guardada, abre en catalán con un navegador en `ca`, en castellano con uno en
 * `es` y en inglés en cualquier otro caso, también cuando el navegador no declara idiomas.
 */
const CASOS: [string, Situacion, Resultado][] = [
  [
    'primera visita con el navegador en inglés',
    { direccion: 'https://faro.invalid/', idiomas: ['en'] },
    { idioma: 'en', direccion: 'https://faro.invalid/', guardado: null },
  ],
  [
    'primera visita sin idiomas del navegador',
    { direccion: 'https://faro.invalid/' },
    { idioma: 'en', direccion: 'https://faro.invalid/', guardado: null },
  ],
  [
    'navegador en catalán',
    { direccion: 'https://faro.invalid/', idiomas: ['ca-ES', 'es'] },
    { idioma: 'ca', direccion: 'https://faro.invalid/', guardado: null },
  ],
  [
    'navegador en castellano aunque después admita el catalán',
    { direccion: 'https://faro.invalid/', idiomas: ['es-ES', 'ca'] },
    { idioma: 'es', direccion: 'https://faro.invalid/', guardado: null },
  ],
  [
    'la elección guardada manda sobre el navegador',
    { direccion: 'https://faro.invalid/', guardado: 'ca', idiomas: ['es'] },
    { idioma: 'ca', direccion: 'https://faro.invalid/', guardado: 'ca' },
  ],
  [
    'el castellano guardado manda sobre el navegador en catalán',
    { direccion: 'https://faro.invalid/', guardado: 'es', idiomas: ['ca'] },
    { idioma: 'es', direccion: 'https://faro.invalid/', guardado: 'es' },
  ],
  [
    'una elección guardada que no es un idioma de Faro no cuenta',
    { direccion: 'https://faro.invalid/', guardado: 'fr', idiomas: ['ca'] },
    { idioma: 'ca', direccion: 'https://faro.invalid/', guardado: 'fr' },
  ],
  [
    '?idioma manda, se guarda y sale de la barra sin perder el resto de la dirección',
    { direccion: 'https://faro.invalid/inicio.html?volver=%2Fx&idioma=ca#arriba', guardado: 'es', idiomas: ['es'] },
    { idioma: 'ca', direccion: 'https://faro.invalid/inicio.html?volver=%2Fx#arriba', guardado: 'ca' },
  ],
  [
    'el castellano explícito manda sobre lo guardado',
    { direccion: 'https://faro.invalid/?idioma=es&otro=1#pie', guardado: 'ca', idiomas: ['ca'] },
    { idioma: 'es', direccion: 'https://faro.invalid/?otro=1#pie', guardado: 'es' },
  ],
  [
    'un ?idioma que no es de Faro no se toca',
    { direccion: 'https://faro.invalid/?idioma=fr', idiomas: ['ca'] },
    { idioma: 'ca', direccion: 'https://faro.invalid/?idioma=fr', guardado: null },
  ],
  [
    '?idioma sin almacenamiento vale para la página abierta',
    { direccion: 'https://faro.invalid/?idioma=ca', bloqueado: true, idiomas: ['es'] },
    { idioma: 'ca', direccion: 'https://faro.invalid/', guardado: null },
  ],
  [
    'sin almacenamiento se sigue al navegador',
    { direccion: 'https://faro.invalid/', bloqueado: true, idiomas: ['ca'] },
    { idioma: 'ca', direccion: 'https://faro.invalid/', guardado: null },
  ],
];

for (const [nombre, situacion, esperado] of CASOS) {
  test(`idioma inicial en la aplicación: ${nombre}`, () => {
    assert.deepEqual(enLaAplicacion(situacion), esperado);
  });
}
