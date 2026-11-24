// La cabecera de la portada: la marca WORKRAY y el acceso a la muestra del panel no se montan a ningún ancho entre 320
// y 1440 px. La prueba lee las hojas reales y suma lo que mide cada pieza; la comparación en el navegador se hace aparte.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const ESTILOS = new URL('../../web/estilos/', import.meta.url);
const MOVIL = '(width <= 700px)';
/** Lo que mide la palabra con su logotipo, en em: algo menos de 9 (base-adaptaciones.css divide entre 9,4). */
const MARCA_EM = 9.4;
/** Una cota alta del ancho de una letra de la etiqueta del acceso, en em. */
const LETRA_EM = 0.6;
const REM = 16;

function hoja(nombre: string): string {
  return readFileSync(new URL(nombre, ESTILOS), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
}

/** El contenido entre la llave que abre en `inicio` y la que la cierra. */
function cuerpo(css: string, inicio: number): string {
  let nivel = 0;
  for (let i = inicio; i < css.length; i += 1) {
    if (css[i] === '{') {
      nivel += 1;
    } else if (css[i] === '}') {
      nivel -= 1;
      if (nivel === 0) {
        return css.slice(inicio + 1, i);
      }
    }
  }
  throw new Error('Llave sin cerrar');
}

/** Las reglas de primer nivel de `css` (o de su bloque @media `media`), como selector y declaraciones. */
function reglas(css: string, media?: string): { selectores: string[]; cuerpo: string }[] {
  let texto = css;
  if (media) {
    const inicio = css.indexOf(`@media ${media} {`);
    assert.ok(inicio >= 0, `@media ${media}`);
    texto = cuerpo(css, css.indexOf('{', inicio));
  }
  const encontradas: { selectores: string[]; cuerpo: string }[] = [];
  let desde = 0;
  for (let llave = texto.indexOf('{', desde); llave >= 0; llave = texto.indexOf('{', desde)) {
    const selector = texto.slice(desde, llave).trim();
    const dentro = cuerpo(texto, llave);
    desde = llave + dentro.length + 2;
    if (!selector.startsWith('@')) {
      encontradas.push({ selectores: selector.split(',').map((parte) => parte.trim()), cuerpo: dentro });
    }
  }
  return encontradas;
}

/** El valor de `propiedad` en la última regla de `selector`, o undefined. */
function valor(css: string, selector: string, propiedad: string, media?: string): string | undefined {
  let hallado: string | undefined;
  for (const regla of reglas(css, media).filter(({ selectores }) => selectores.includes(selector))) {
    for (const declaracion of regla.cuerpo.split(';')) {
      const [nombre, ...resto] = declaracion.split(':');
      if (nombre?.trim() === propiedad) {
        hallado = resto.join(':').trim();
      }
    }
  }
  return hallado;
}

function px(texto: string | undefined, contexto: string): number {
  const numero = /^(\d+(?:\.\d+)?)px$/.exec(texto ?? '');
  assert.ok(numero, `${contexto}: ${texto}`);
  return Number(numero[1]);
}

const cabecera = hoja('base-cabecera.css');
const adaptaciones = hoja('base-adaptaciones.css');
const acceso = hoja('acceso-muestra.css');
const portada = hoja('portada-adaptaciones.css');
const tokens = hoja('tokens.css');

const BOTON_MENU = px(valor(cabecera, '.menu-boton', 'width'), 'menú');
const BOTON_TEMA = px(valor(cabecera, '.tema-boton', 'width'), 'tema');
const BOTON_IDIOMA = px(valor(cabecera, '.idioma-boton', 'width'), 'idioma');
const BOTON_ACCESO_MOVIL = px(valor(acceso, '.acceso-muestra', 'width', MOVIL), 'acceso en el móvil');
const MARCA_MOVIL = Number(/--texto-marca-movil:\s*([\d.]+)rem/.exec(tokens)?.[1]) * REM;

test('las columnas de los lados no bajan del ancho de sus botones, que no son flotantes', () => {
  assert.equal(
    valor(cabecera, '.cabecera', 'grid-template-columns'),
    'minmax(max-content, 1fr) auto minmax(max-content, 1fr)',
  );
  assert.equal(valor(cabecera, '.cabecera-herramientas', 'display'), 'flex');
  for (const selector of ['.acceso-muestra', '.acceso-muestra-icono', '.cabecera-herramientas']) {
    assert.equal(valor(acceso, selector, 'position'), undefined, selector);
    assert.equal(valor(cabecera, selector, 'position'), undefined, selector);
  }
});

test('en el móvil la holgura de la marca suma de verdad lo que hay a su lado, también el acceso', () => {
  const margenes = 2 * px(valor(adaptaciones, '.cabecera', 'padding-left', MOVIL), 'margen');
  const huecos = 2 * px(valor(adaptaciones, '.cabecera', 'gap', MOVIL), 'hueco');
  const base = px(valor(adaptaciones, '.cabecera', '--marca-holgura', MOVIL), 'holgura de la base');
  assert.equal(base, margenes + huecos + BOTON_MENU + BOTON_IDIOMA + BOTON_TEMA);
  const conAcceso = px(valor(acceso, '.cabecera:has(.acceso-muestra)', '--marca-holgura', MOVIL), 'holgura');
  assert.equal(conAcceso, base + BOTON_ACCESO_MOVIL);
  assert.match(
    valor(adaptaciones, '.marca-nombre', 'font-size', MOVIL) ?? '',
    new RegExp(`/ ${String(MARCA_EM).replace('.', '\\.')}\\)\\)$`),
  );
  // La etiqueta del acceso se oculta en el mismo punto de corte que la cabecera móvil.
  assert.equal(valor(acceso, '.acceso-muestra-texto', 'clip-path', MOVIL), 'inset(50%)');
});

/** Los anchos de ventana que se comprueban, píxel a píxel. */
const ANCHO_MINIMO = 320;
const ANCHO_MAXIMO = 1440;
/** El tamaño por debajo del cual la palabra WORKRAY ya no se lee bien en la cabecera. */
const LETRA_MINIMA = 14;
const OCULTA = '(max-width: 389px)';

/** Un tamaño en rem, en píxeles. */
function rem(texto: string | undefined, contexto: string): number {
  const numero = /^(\d+(?:\.\d+)?)rem$/.exec(texto ?? '');
  assert.ok(numero, `${contexto}: ${texto}`);
  return Number(numero[1]) * REM;
}

/** El último valor en píxeles de una lista como `0 12px` (el relleno horizontal). */
function ultimoPx(texto: string | undefined, contexto: string): number {
  return px(texto?.split(/\s+/).at(-1), contexto);
}

/** Lo que ocupa la cabecera de escritorio de la portada, con la etiqueta del acceso a la vista. */
function escritorio(): number {
  const margen = Number(
    /max\((\d+)px, env\(safe-area-inset-right\)\)/.exec(valor(cabecera, '.cabecera', 'padding') ?? '')?.[1],
  );
  const hueco = px(valor(cabecera, '.cabecera', 'gap'), 'hueco');
  const marca =
    MARCA_EM * rem(valor(cabecera, '.marca-nombre', 'font-size'), 'marca') +
    2 * ultimoPx(valor(cabecera, '.marca', 'padding'), 'relleno de la marca');
  // El acceso: sus bordes, su relleno, el icono, su hueco y una cota alta de la etiqueta más larga de los tres idiomas.
  const etiquetaMasLarga = Math.max('Sign in'.length, 'Ingresar'.length, 'Entrar'.length);
  const letraAcceso = rem(valor(acceso, '.acceso-muestra', 'font-size'), 'letra del acceso');
  const accesoEscritorio =
    2 * px(valor(acceso, '.acceso-muestra', 'border')?.split(/\s+/)[0], 'borde') +
    2 * ultimoPx(valor(acceso, '.acceso-muestra', 'padding'), 'relleno del acceso') +
    px(valor(acceso, '.acceso-muestra-icono', 'width'), 'icono') +
    px(valor(acceso, '.acceso-muestra', 'gap'), 'hueco del acceso') +
    etiquetaMasLarga * LETRA_EM * letraAcceso;
  assert.ok(margen > 0, 'margen de la cabecera');
  return 2 * margen + 2 * hueco + BOTON_MENU + marca + accesoEscritorio + BOTON_IDIOMA + BOTON_TEMA;
}

test('de 320 a 1440 px, la marca y los botones caben en la cabecera de la portada sin montarse', () => {
  // Por debajo de 390 px la portada no muestra la marca de la cabecera: la palabra grande está justo debajo.
  assert.equal(valor(portada, '.cabecera > .marca', 'display', OCULTA), 'none');
  const ultimaOculta = Number(/\d+/.exec(OCULTA)?.[0]);
  const ultimaMovil = Number(/\d+/.exec(MOVIL)?.[0]);
  const holgura = px(valor(acceso, '.cabecera:has(.acceso-muestra)', '--marca-holgura', MOVIL), 'holgura');
  const enEscritorio = escritorio();
  for (let ancho = ANCHO_MINIMO; ancho <= ANCHO_MAXIMO; ancho += 1) {
    if (ancho <= ultimaOculta) {
      continue;
    }
    let ocupado = enEscritorio;
    if (ancho <= ultimaMovil) {
      const letra = Math.min(MARCA_MOVIL, (ancho - holgura) / MARCA_EM);
      assert.ok(letra >= LETRA_MINIMA, `${ancho} px: la marca bajaría a ${letra.toFixed(1)} px`);
      ocupado = holgura + MARCA_EM * letra;
    }
    assert.ok(ocupado <= ancho, `${ancho} px: hacen falta ${ocupado.toFixed(1)} px`);
  }
});
