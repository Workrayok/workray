// La reserva inglesa del buscador (ocupaciones.ts): cuando la página está en inglés y el Keeper no ha pasado lo escrito
// al castellano (apagado o sin conexión), al motor le llega inglés. El índice castellano no lo entiende: «I work as a
// nurse at the hospital» no separaba el lugar, contaba «work», «as» y «the» como palabras del oficio y corregía las
// palabras inglesas hacia otras castellanas parecidas. Aquí se lee el inglés con un índice propio, construido con
// datos oficiales: las etiquetas inglesas de ESCO, sus alternativas y los títulos ingleses de los grupos de 4 cifras
// de la CIUO-08 (OIT), que dan a cada ocupación el nombre corriente de su grupo («Hairdressers», «Accountants»).
// Lo escrito con la página en inglés puede estar en inglés o en castellano (el del Keeper): lecturaInglesa decide, con
// las palabras que solo tiene cada lengua, si se lee solo en inglés, solo como hasta ahora o con los dos índices.
// El inglés y el catálogo se preparan igual (formaInglesa): ortografía americana (los textos de ESCO son británicos:
// «call centre»), singular y sin «-ing», y sin las palabras que no dicen el oficio («I», «am», «work», «as», «the»).
// Después pasan por las mismas piezas que el castellano (palabras.ts, consulta.ts, puntuacion.ts).

import { normalizar } from '../../../../src/comun/texto.ts';
import { alternativasEscoEn, tituloEscoEn, tituloIscoEn } from '../../../../src/dominio/datos-en-idioma.ts';
import type { Datos } from '../../../../src/dominio/tipos-paquete.ts';
import type { TextoPartido } from './contexto.ts';
import { formasCompletas } from './denominaciones.ts';
import { construirIndice, type Indice, indiceDe, reservaCatalana } from './indice.ts';
import { enFormaComun, esPalabraVacia, formaComun, fraseSinGenero } from './palabras.ts';
import { palabrasDeNombre } from './palabras-de-nombre.ts';

/**
 * Palabras inglesas que no distinguen una ocupación de otra: pronombres, artículos, verbos auxiliares, preposiciones
 * y las fórmulas con que se presenta el oficio («I work as a…», «I'm a…», «my job is…», «for a living»). «m», «s»,
 * «re», «ve», «ll» y «d» son restos del apóstrofo («I'm» → «i m»). «it» no está: es también la sigla («soporte IT»).
 */
const VACIAS_INGLESAS = new Set([
  ...['i', 'me', 'my', 'mine', 'myself', 'we', 'us', 'our', 'you', 'your', 'he', 'him', 'his', 'she', 'her'],
  ...['they', 'them', 'their', 'its', 'a', 'an', 'the', 'this', 'that', 'these', 'those', 'some', 'one'],
  ...['am', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'm', 's', 're', 've', 'll', 'd', 'im'],
  ...['have', 'has', 'had', 'do', 'does', 'did', 'work', 'works', 'working', 'worked', 'job', 'jobs', 'living'],
  ...['as', 'at', 'in', 'on', 'for', 'of', 'to', 'from', 'with', 'by', 'and', 'or', 'but', 'so', 'also', 'now'],
  ...['currently', 'here', 'there', 'where', 'which', 'who', 'what', 'employed', 'occupation', 'profession'],
  ...['hello', 'hi', 'make', 'kind', 'sort', 'like', 'just', 'very', 'really', 'years', 'year', 'ago'],
]);

/** Preposiciones que abren el lugar de trabajo con un determinante o un lugar conocido («in a hospital»). */
const ABREN_EL_LUGAR = new Set(['in', 'for', 'with', 'on']);
/** «at» abre siempre el lugar: «nurse at Clínic», «teacher at a primary school». */
const ABRE_SIEMPRE = 'at';
/** Determinantes y posesivos que siguen a la preposición de un lugar. */
const DETERMINANTES = new Set(['a', 'an', 'the', 'my', 'our', 'this', 'that', 'their', 'his', 'her', 'some', 'one']);
/** Lugares donde se trabaja (no oficios): abren el lugar sin determinante («in hospital», «on site»). */
const LUGARES = new Set([
  ...['hospital', 'clinic', 'school', 'college', 'university', 'nursery', 'restaurant', 'hotel', 'bar', 'pub'],
  ...['cafe', 'shop', 'store', 'supermarket', 'mall', 'warehouse', 'factory', 'plant', 'office', 'bank'],
  ...['company', 'firm', 'farm', 'airport', 'port', 'site', 'home', 'kitchen', 'call', 'care', 'nursing'],
]);
/** Lo que separa frases: ahí acaba el tramo de un lugar. */
const SEPARADORES = /[,.;:!?¡¿()\n]+/;

/** Ortografía británica de ESCO → americana, la que escribe quien usa la página (y la de la casa). */
const ORTOGRAFIA: readonly (readonly [RegExp, string])[] = [
  [/^(.{3,})our(s|er|ers|ed|ing|ite|ites|hood)?$/, '$1or$2'],
  [/^(.{2,})tre(s)?$/, '$1ter$2'],
  [/^(.{3,})is(e|es|er|ers|ed|ing|ation|ations)$/, '$1iz$2'],
  [/^(.{2,})ys(e|es|er|ers|ed|ing|is)$/, '$1yz$2'],
  [/^(.{2,}[aeiou])ll(er|ers|or|ors|ing|ed)$/, '$1l$2'],
  [/^programme(s)?$/, 'program$1'],
  [/^catalogue(s)?$/, 'catalog$1'],
  [/^jewellery$/, 'jewelry'],
  [/^tyre(s)?$/, 'tire$1'],
  [/^aluminium$/, 'aluminum'],
  [/^(licen|defen)ce(s)?$/, '$1se$2'],
];

/** Letras mínimas para quitar «-ing»: «nursing» → «nurs» (como «nurse»), «engineering» → «engineer»; «king», no. */
const MIN_LETRAS_ING = 6;
/** Letras mínimas para quitar la «s» del plural: «bus» o «gas» se quedan. */
const MIN_LETRAS_PLURAL = 4;

/** La palabra con ortografía americana; «ae» dentro de la palabra es «e» («paediatric», «anaesthetist»). */
function americana(palabra: string): string {
  const sinAe = palabra.slice(0, 1) + palabra.slice(1).replaceAll('ae', 'e');
  return ORTOGRAFIA.reduce((resto, [britanica, comoAqui]) => resto.replace(britanica, comoAqui), sinAe);
}

/** El singular de una palabra inglesa, por sus terminaciones regulares («nurses», «secretaries», «waitresses»). */
function singular(palabra: string): string {
  if (palabra.length > MIN_LETRAS_PLURAL && palabra.endsWith('ies')) {
    return palabra.replace(/ies$/, 'y');
  }
  if (/(sses|ches|shes|xes)$/.test(palabra)) {
    return palabra.replace(/es$/, '');
  }
  return palabra.length >= MIN_LETRAS_PLURAL && !/(ss|us|is)$/.test(palabra) ? palabra.replace(/s$/, '') : palabra;
}

/**
 * La forma con que se compara una palabra inglesa, igual en el catálogo y en la búsqueda: ortografía americana,
 * singular y sin «-ing», para que «cleaning» encuentre «cleaner» y «nursing», «nurse» (palabras.ts los acerca por su
 * principio, como en castellano «limpio» y «limpiador»).
 *
 * @param palabra - Palabra normalizada.
 * @returns Su forma inglesa.
 */
export function formaInglesa(palabra: string): string {
  const una = singular(americana(palabra));
  return una.length >= MIN_LETRAS_ING ? una.replace(/ing$/, '') : una;
}

/**
 * Un texto inglés como lo lee el índice inglés: normalizado, sin las palabras que no dicen el oficio y con cada palabra
 * en su forma inglesa.
 *
 * @param texto - Un nombre del catálogo o un tramo de la búsqueda.
 * @returns Las palabras que cuentan, separadas por un espacio.
 */
export function textoInglesLimpio(texto: string): string {
  return normalizar(texto)
    .split(' ')
    .filter((palabra) => palabra && !VACIAS_INGLESAS.has(palabra))
    .map(formaInglesa)
    .join(' ');
}

/** Si en la posición `i` de la frase empieza el lugar de trabajo. */
function abreUnLugar(palabras: readonly string[], i: number): boolean {
  const preposicion = palabras[i] as string;
  const siguiente = palabras[i + 1] ?? '';
  if (preposicion === ABRE_SIEMPRE) {
    return siguiente !== '';
  }
  return ABREN_EL_LUGAR.has(preposicion) && (DETERMINANTES.has(siguiente) || LUGARES.has(singular(siguiente)));
}

/** Un texto inglés partido: como se escribió (normalizado) y como lo lee el índice inglés. */
export interface PartidoEnIngles {
  natural: TextoPartido;
  limpio: TextoPartido;
}

/**
 * Parte un texto inglés en oficio y lugar de trabajo, como partirOficioYLugar (contexto.ts) en castellano: en cada
 * frase, el lugar empieza en la primera preposición que lo abre después de alguna palabra del oficio («I work in a
 * warehouse» no abre el lugar: antes de «in» no hay oficio) y llega hasta el final de la frase. «teacher in primary
 * school» tampoco: «primary» no es un lugar, y la frase repite el nombre «primary school teacher».
 *
 * @param texto - El texto ya limpio de datos personales.
 * @returns El oficio y el lugar, normalizados y limpios.
 */
export function partirEnIngles(texto: string): PartidoEnIngles {
  const oficio: string[] = [];
  const lugar: string[] = [];
  for (const frase of texto.split(SEPARADORES)) {
    const palabras = normalizar(frase).split(' ').filter(Boolean);
    let desde = palabras.length;
    for (let i = 1; i < palabras.length && desde === palabras.length; i++) {
      if (textoInglesLimpio(palabras.slice(0, i).join(' ')) && abreUnLugar(palabras, i)) {
        desde = i;
      }
    }
    oficio.push(palabras.slice(0, desde).join(' '));
    lugar.push(palabras.slice(desde).join(' '));
  }
  const unir = (partes: string[]) => partes.filter(Boolean).join(' ');
  const natural = { oficio: unir(oficio), lugar: unir(lugar) };
  return { natural, limpio: { oficio: textoInglesLimpio(natural.oficio), lugar: textoInglesLimpio(natural.lugar) } };
}

/** El índice inglés y los vocabularios con que se decide si un texto está en inglés. */
interface ReservaInglesa {
  indice: Indice;
  /** Las palabras de los índices castellano y catalán, en su forma común. */
  deLasOtras: ReadonlySet<string>;
  /** La etiqueta preferida de ESCO de cada ocupación, como la lee el índice y sin género (esElTituloIngles). */
  titulos: ReadonlyMap<string, readonly string[]>;
}

/** La reserva inglesa de cada paquete, construida una vez, con la vida de su paquete; null si no trae el inglés. */
const reservasInglesas = new WeakMap<Datos, ReservaInglesa | null>();

/** Los nombres ingleses oficiales de una ocupación: su etiqueta, sus alternativas y el título de su grupo. */
function nombresInglesesDe(datos: Datos): (esco: string) => string[] {
  return (esco) => {
    const ocupacion = datos.esco.ocupaciones[esco];
    if (!ocupacion) {
      return [];
    }
    const oficiales = [
      tituloEscoEn(datos, esco, 'en'),
      ...alternativasEscoEn(datos, esco, 'en'),
      tituloIscoEn(datos, ocupacion.isco08, 'en'),
    ].flatMap((dato) => (dato?.idioma === 'en' ? formasCompletas(dato.texto) : []));
    return [...new Set(oficiales.map(textoInglesLimpio).filter(Boolean))];
  };
}

/**
 * El índice de los nombres ingleses de reserva, o null si el paquete no trae los datos ingleses (ingles.json).
 *
 * @param datos - Paquete de datos cargado.
 * @returns La reserva, construida la primera vez y la misma después para el mismo paquete, o null.
 */
export function reservaInglesa(datos: Datos): ReservaInglesa | null {
  if (reservasInglesas.has(datos)) {
    return reservasInglesas.get(datos) ?? null;
  }
  let nueva: ReservaInglesa | null = null;
  if (datos.ingles) {
    const castellano = indiceDe(datos);
    const catalan = reservaCatalana(datos)?.indice;
    const titulos = Object.entries(datos.ingles.ocupaciones).map(
      ([esco, titulo]) =>
        [esco, formasCompletas(titulo).map((forma) => fraseSinGenero(textoInglesLimpio(forma)))] as const,
    );
    nueva = {
      indice: construirIndice(datos, nombresInglesesDe(datos), castellano, true),
      deLasOtras: new Set([...castellano.vocabulario, ...(catalan?.vocabulario ?? [])]),
      titulos: new Map(titulos),
    };
  }
  reservasInglesas.set(datos, nueva);
  return nueva;
}

/**
 * Si lo escrito es la etiqueta preferida de ESCO de la ocupación y no solo una alternativa: «welder» es la etiqueta de
 * la soldadura (7212) y una alternativa de la chapistería (7213), y las dos dan los mismos puntos.
 *
 * @param reserva - La reserva inglesa del paquete.
 * @param esco - El código ESCO.
 * @param partido - Lo escrito, partido y limpio (partirEnIngles).
 * @returns Si el oficio escrito repite la etiqueta preferida.
 */
export function esElTituloIngles(reserva: ReservaInglesa, esco: string, partido: TextoPartido): boolean {
  return reserva.titulos.get(esco)?.includes(fraseSinGenero(partido.oficio)) ?? false;
}

/**
 * De qué lengua es solo una palabra: del inglés, del castellano o el catalán (`otra`) o de ninguna sola (null). Una
 * palabra vacía inglesa («am», «in», «the») solo es de las dos si también es vacía en castellano o catalán («a»): que
 * salga en algún nombre raro del catálogo castellano no la hace castellana.
 */
function lenguaDeLaPalabra(reserva: ReservaInglesa, palabra: string): 'en' | 'otra' | null {
  const vaciaInglesa = VACIAS_INGLESAS.has(palabra);
  const enIngles = vaciaInglesa || reserva.indice.apariciones.has(formaComun(formaInglesa(palabra)));
  const enOtra = esPalabraVacia(palabra) || (!vaciaInglesa && reserva.deLasOtras.has(formaComun(palabra)));
  if (enIngles === enOtra) {
    return null;
  }
  return enIngles ? 'en' : 'otra';
}

/** Cómo se lee lo escrito con la página en inglés: solo en inglés o con los dos índices. */
export type LecturaInglesa = 'en' | 'ambos';

/**
 * Cómo se lee un texto escrito con la página en inglés. Cuentan las palabras que solo tiene una lengua: las de los
 * nombres ingleses del catálogo que no están en los castellanos ni en los catalanes, y las inglesas que no dicen el
 * oficio («work», «the»), frente a las que solo tienen el castellano o el catalán («enfermera», «en», «un»). Si ganan
 * las inglesas, solo en inglés; si empatan con alguna de cada lengua, con los dos; si no, como hasta ahora: el texto
 * del Keeper, en castellano, y el que solo tiene palabras de las dos lenguas («nurse», que también es un anglicismo del
 * índice castellano; «maestra», «conductor» o «monitora», que en inglés nombran otros oficios). No cuentan las palabras
 * que parecen un nombre propio (palabras-de-nombre.ts), como en escritoEnCatalan.
 *
 * @param reserva - La reserva inglesa del paquete.
 * @param texto - Lo escrito.
 * @returns 'en', 'ambos' o null (se lee como castellano).
 */
export function lecturaInglesa(reserva: ReservaInglesa, texto: string): LecturaInglesa | null {
  const { probables, sinValor } = palabrasDeNombre(texto);
  const nombres = new Set([...probables, ...sinValor]);
  const comunesDeNombres = enFormaComun(nombres);
  const lenguas = normalizar(texto)
    .split(' ')
    .filter((palabra) => palabra && !nombres.has(palabra) && !comunesDeNombres.has(formaComun(palabra)))
    .map((palabra) => lenguaDeLaPalabra(reserva, palabra));
  const inglesas = lenguas.filter((lengua) => lengua === 'en').length;
  const otras = lenguas.filter((lengua) => lengua === 'otra').length;
  if (inglesas > otras) {
    return 'en';
  }
  return inglesas === otras && inglesas > 0 ? 'ambos' : null;
}
