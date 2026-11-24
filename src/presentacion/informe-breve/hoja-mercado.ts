// Hoja 2 del informe breve, «El mercado laboral»: las tarjetas de cifras (cifras-del-mercado.ts), los
// contratos por año, dónde se contrata, quién trabaja en la ocupación, qué vigilar, cómo leer el informe y sus fuentes.
// Cada bloque sale solo si hay datos para la ocupación; las frases salen de las reglas de textos.ts. «Qué vigilar» se
// escribe en que-vigilar.ts.

import { deCatalan } from '../../comun/fechas.js';
import { mesEnIdioma, numero } from '../../comun/formato.ts';
import { IDIOMAS, type Idioma } from '../../comun/idioma.ts';
import { fechaEn, numeroEn, porcentajeEn } from '../../dominio/formato-en-idioma.ts';
import { CORTE_ANTERIOR, FUENTES_GENERALES } from '../../dominio/hechos-del-informe-breve.ts';
import { mesesDelPeriodoAnual, redondear } from '../../dominio/informe-breve.ts';
import type {
  AnualBreve,
  ComarcasBreve,
  FilaPerfil,
  InformeBreve,
  PerfilBreve,
} from '../../dominio/tipos-informe-breve.ts';
import { escapar } from '../html.ts';
import type { LenguaHtml } from '../lengua-html.ts';
import { tarjetas } from './cifras-del-mercado.ts';
import { periodoEmpresarial } from './contexto-de-datos.ts';
import { columnasPorAnio } from './graficos.ts';
import { type AmbitoDeLaHoja, fichaDeLaOcupacion } from './hoja-ia.ts';
import { type ClaveBreve, texto as t, textoRegistrado } from './idioma.ts';
import { periodo } from './periodos.ts';
import { banda, cierre, confianza, estado, MARCA, sello, tituloDelPie } from './piezas.ts';
import { queVigilar } from './que-vigilar.ts';
import { OBSERVATORI, POR_CIEN } from './tarjetas-contexto.ts';
import { graficosDelMercado, senalesDelMercado } from './tarjetas-mercado.ts';

/** Por debajo de esta variación (en %) los contratos de un año se dicen «casi los mismos» que los del anterior. */
const CASI_IGUAL = 0.5;
/** Cómo se llama cada dato del perfil. */
const NOMBRE_DEL_DATO: Readonly<Record<FilaPerfil['dato'], ClaveBreve>> = Object.freeze({
  mujeres: 'Mujeres',
  menores30: 'Menores de 30 años',
  mayores55: '55 años o más',
  universitarios: 'Estudios universitarios',
});

/** «El último año se firmaron un 4 % más de contratos que el anterior.» */
function fraseDelUltimoAnio(valores: readonly number[], idioma: Idioma): string {
  const ultimo = valores.at(-1) ?? 0;
  const anterior = valores.at(-2) ?? 0;
  if (!anterior) {
    return '';
  }
  const variacion = POR_CIEN * (ultimo / anterior - 1);
  if (Math.abs(variacion) < CASI_IGUAL) {
    return t(idioma, 'Contratos: casi los mismos que el año anterior. No son personas.');
  }
  return t(
    idioma,
    'Contratos: un {0} {1} que el año anterior. No son personas.',
    porcentajeEn(idioma, Math.abs(variacion), 0),
    t(idioma, variacion > 0 ? 'más' : 'menos'),
  );
}

/** «Contratos por año», con su gráfico y su frase. */
function tablaDeContratos(
  anual: AnualBreve,
  idioma: Idioma,
  rotuloCaida: string | null,
  reconstruidos: boolean,
): string {
  const cabecerasImpresas = anual.etiquetas.map((etiqueta) => `<th scope="col">${escapar(etiqueta)}</th>`).join('');
  const cifrasImpresas = anual.valores
    .map((valor, i) => `<td>${numero(valor, 0, idioma)}${anual.publicado[i] ? '' : '*'}</td>`)
    .join('');
  return `<div class="ib-serie-papel"><table class="ib-tabla"><thead><tr>${cabecerasImpresas}</tr></thead><tbody><tr>${cifrasImpresas}</tr></tbody></table>${rotuloCaida ? `<p>${escapar(rotuloCaida)}</p>` : ''}${reconstruidos ? `<p>* ${t(idioma, 'Cálculo de Workray')} · ${t(idioma, 'años anteriores')}</p>` : ''}</div>`;
}

/**
 * El rango de meses del corte: en el rótulo de la serie («de octubre a septiembre», «d’octubre a setembre», «October
 * to September») y tras la coma del título de la sección (en castellano y catalán, el mismo rango; en inglés empieza
 * por el mes, con su mayúscula). En catalán, «de» se apostrofa ante vocal, con la misma regla que las fechas.
 */
function rangoDeMeses(desde: string, hasta: string, idioma: Idioma): { rotulo: string; frase: string } {
  if (idioma === 'en') {
    return { rotulo: t(idioma, 'de {0} a {1}', desde, hasta), frase: t(idioma, 'De {0} a {1}.', desde, hasta) };
  }
  const rotulo = idioma === 'ca' ? `${deCatalan(desde)} a ${hasta}` : t(idioma, 'de {0} a {1}', desde, hasta);
  return { rotulo, frase: `${rotulo}.` };
}

function contratosPorAnio(anual: AnualBreve, idioma: Idioma): string {
  const [desde, hasta] = (anual.periodo === undefined ? CORTE_ANTERIOR : mesesDelPeriodoAnual(anual.periodo)).map(
    (mes) => mesEnIdioma(mes, idioma),
  );
  const { rotulo: meses, frase: periodoEnFrase } = rangoDeMeses(desde ?? '', hasta ?? '', idioma);
  const maximo = Math.max(...anual.valores);
  const ultimo = anual.valores.at(-1) ?? 0;
  const caida = redondear(POR_CIEN * (1 - ultimo / maximo));
  const rotuloCaida = caida > 0 ? t(idioma, '−{0} desde el máximo', porcentajeEn(idioma, caida, 0)) : null;
  // El rótulo se coloca con su ancho en el idioma en que es más largo: el gráfico es igual en todos.
  const letrasDeLaCaida = Math.max(
    ...IDIOMAS.map((otro) => [...t(otro, '−{0} desde el máximo', porcentajeEn(otro, caida, 0))].length),
  );
  const lista = anual.etiquetas
    .map((etiqueta, i) => `${etiqueta} ${numeroEn(idioma, anual.valores[i] ?? 0)}`)
    .join(', ');
  const rotulo = t(
    idioma,
    'Contratos por año, {0}: {1}.{2}',
    meses,
    lista,
    rotuloCaida ? t(idioma, ' Desde el máximo, {0} menos.', porcentajeEn(idioma, caida, 0)) : '',
  );
  const reconstruidos = anual.publicado.some((publicado) => !publicado)
    ? sello('faro', t(idioma, 'años anteriores'), idioma)
    : '';
  const tipos = { es: 'Indefinidos y temporales', ca: 'Indefinits i temporals', en: 'Permanent and temporary' }[idioma];
  const titulo = {
    es: 'Total de contratos por año',
    ca: 'Total de contractes per any',
    en: 'Total contracts per year',
  }[idioma];
  const tablaImpresa = tablaDeContratos(anual, idioma, rotuloCaida, Boolean(reconstruidos));
  return `<section aria-label="${t(idioma, 'Contratos por año')}">
    <h2 class="ib-seccion"><span>${titulo}</span><small>${t(idioma, 'Cataluña')} · ${tipos}, ${periodoEnFrase}</small></h2>
    <figure class="ib-figura-ancha">${columnasPorAnio({ ...anual, caida: rotuloCaida, rotulo, letrasDeLaCaida, idioma })}</figure>
    ${tablaImpresa}
    <p class="ib-texto">${escapar(fraseDelUltimoAnio(anual.valores, idioma))}</p>
    <div class="ib-origen">${sello('oficial', OBSERVATORI, idioma)}${reconstruidos}</div>
  </section>`;
}

/** Una fila de comarca con su barra de 0 a 100. */
function filaDeComarca(nombre: string, valor: number, resto = false): string {
  return `<li class="ib-comarca"${resto ? ' data-resto' : ''}><span>${escapar(nombre)}</span><span class="ib-comarca-pista"><span data-ancho="${valor}"></span></span><b>${valor}</b></li>`;
}

/** «Dónde se contrata»: las tres comarcas con más contratos y las demás juntas. */
function dondeSeContrata(comarcas: ComarcasBreve, idioma: Idioma): string {
  const filas = comarcas.primeras.map((comarca) => filaDeComarca(comarca.nombre, comarca.deCada100));
  if (comarcas.resto.comarcas > 0) {
    const otras = { es: 'Resto de comarcas', ca: 'Resta de comarques', en: 'Other counties' }[idioma];
    const nombre = comarcas.resto.comarcas === 1 ? t(idioma, 'La otra comarca') : otras;
    filas.push(filaDeComarca(nombre, comarcas.resto.deCada100, true));
  }
  return `<section aria-label="${t(idioma, 'Dónde se contrata')}">
    <h2 class="ib-seccion"><span>${t(idioma, 'Dónde se contrata')}</span><small>${t(idioma, 'De cada 100 contratos, último año.')}</small></h2>
    <ol class="ib-comarcas">${filas.join('')}</ol>
    <div class="ib-origen">${sello('oficial', OBSERVATORI, idioma)}</div>
  </section>`;
}

/** Una fila del perfil: rótulo, cifra, barra con la media marcada y rotulada, y la comparación en palabras. */
function filaDelPerfil(fila: FilaPerfil, idioma: Idioma): string {
  const tuya = Math.round(fila.grupo);
  const nombre = t(idioma, NOMBRE_DEL_DATO[fila.dato]);
  return `<li class="ib-p2"><span class="ib-p2-nombre">${nombre}</span><span class="ib-p2-cifra">${t(idioma, '<b>{0}</b> de cada 100', tuya)}</span><span class="ib-p2-barra" aria-hidden="true"><span class="ib-p2-relleno" data-ancho="${tuya}"></span></span></li>`;
}

function descripcionDelPerfil(perfil: PerfilBreve, idioma: Idioma): string {
  const { grupo } = perfil;
  if (!grupo) {
    return '';
  }
  if (grupo.cno === '441') {
    return {
      es: 'Perfil del personal de información y recepción en Cataluña, un grupo profesional que incluye la recepción médica.',
      ca: 'Perfil del personal d’informació i recepció a Catalunya, un grup professional que inclou la recepció mèdica.',
      en: 'Profile of information and reception staff in Catalonia, an occupational group that includes medical reception.',
    }[idioma];
  }
  return {
    es: `Perfil del grupo ${grupo.nombre} en Cataluña (CNO ${grupo.cno}).`,
    ca: `Perfil del grup ${grupo.nombre} a Catalunya (CNO ${grupo.cno}).`,
    en: `Profile of the group ${grupo.nombre} in Catalonia (CNO ${grupo.cno}).`,
  }[idioma];
}

/** «Quién trabaja en tu ocupación»: titular, filas y relevo de edades. */
function quienTrabaja(perfil: PerfilBreve, idioma: Idioma): string {
  const relevo = perfil.relevo
    ? `<p class="ib-texto">${t(idioma, 'Por cada 10 menores de 30 años hay {0} personas de 55 o más (en todas las ocupaciones, {1}).', perfil.relevo.grupo, perfil.relevo.conjunto)}</p>`
    : '';
  const anios = perfil.cuando.join(' · ');
  const recepcion = perfil.grupo?.cno === '441';
  const tituloRecepcion = {
    es: 'Quién trabaja en información y recepción',
    ca: 'Qui treballa en informació i recepció',
    en: 'Who works in information and reception',
  }[idioma];
  const titulo = recepcion ? tituloRecepcion : t(idioma, 'Quién trabaja en tu ocupación');
  const explicacion = descripcionDelPerfil(perfil, idioma);
  return `<section id="perfil-laboral" class="ib-perfil-retrato" aria-label="${escapar(titulo)}">
  <h2 class="ib-seccion"><span>${escapar(titulo)}</span><small>${t(idioma, 'Cataluña')}</small></h2>
  <p class="ib-titular-bloque">${escapar(explicacion)}</p>
  <ol class="ib-perfil2">${perfil.filas.map((fila) => filaDelPerfil(fila, idioma)).join('')}</ol>
  <div class="ib-origen" title="${escapar(anios)}">${sello('oficial', { es: 'Idescat e INE', ca: 'Idescat i INE', en: 'Idescat and INE' }[idioma], idioma)}</div>
  <div class="solo-lectores">${relevo}</div>
</section>`;
}

/** «Cómo leer este informe»: sellos, confianza, colores y lo que hay que tener en cuenta. */
function comoLeer(idioma: Idioma): string {
  const sellos = `${sello('tu', t(idioma, 'lo que contaste'), idioma)}${sello('oficial', '', idioma)}${sello('estudio', '', idioma)}${sello('norma', '', idioma)}${sello('faro', '', idioma)}${sello('ia', t(idioma, 'lo propuso la IA'), idioma)}`;
  const confianzas = `${confianza('alta', '', true, idioma)}${confianza('media', '', true, idioma)}${confianza('baja', '', true, idioma)}`;
  return `<section class="ib-leer" aria-label="${t(idioma, 'Cómo leer este informe')}">
  <div class="ib-leer-rejilla">
    <div><h2 class="ib-leyenda-titulo">${t(idioma, 'De dónde sale cada dato')}</h2><p class="ib-sellos">${sellos}</p></div>
    <div><h2 class="ib-leyenda-titulo">${t(idioma, 'Confianza y colores')}</h2><p class="ib-confs ib-confs-linea">${confianzas}</p>
    <p class="ib-colores">${estado('sube', false, idioma)} ${estado('estable', false, idioma)} ${estado('baja', false, idioma)}${t(idioma, ' · azul: exposición a la IA.')}</p></div>
    <div><h2 class="ib-leyenda-titulo">${t(idioma, 'Ten en cuenta')}</h2><p>${t(idioma, 'Las cifras son de grupos de personas y no sirven para predecir tu caso ni para evaluarte. La IA puede equivocarse.')}</p></div>
  </div>
</section>`;
}

/** Un trimestre de la EPA como se escribe en las fuentes: «2026T2» → «2T 2026» (en inglés, «Q2 2026»). */
function trimestre(codigo: string, idioma: Idioma): string {
  const [anio = '', numeroDelTrimestre = ''] = codigo.split('T');
  return t(idioma, '{0}T {1}', numeroDelTrimestre, anio);
}

/** Las fuentes de los bloques que salen en el informe, y las generales. */
function fuentes(breve: InformeBreve, lengua: LenguaHtml): string {
  const idioma = lengua.idioma;
  const { mercado } = breve;
  const ine = [
    ...(breve.uso ? [`TIC-H ${breve.uso.anio}`] : []),
    ...(mercado.empleo?.fuente === 'epa' ? [`EPA ${trimestre(mercado.empleo.hasta, idioma)}`] : []),
    ...(mercado.salario ? [`EAES ${mercado.salario.anio}`] : []),
  ];
  const partes = [
    escapar(t(idioma, FUENTES_GENERALES.oit)),
    ...(ine.length ? [escapar(`INE: ${ine.join(', ')}`)] : []),
    ...(mercado.perfil || mercado.empleo?.fuente === 'censo' ? [t(idioma, 'Idescat e INE: censos')] : []),
    ...(breve.empresas
      ? [t(idioma, 'INE ETICCE ({0})', escapar(periodoEmpresarial(breve.empresas.vigencia.periodo, idioma)))]
      : []),
    escapar(FUENTES_GENERALES.osworld),
    ...(mercado.contratacion || mercado.anual || mercado.comarcas
      ? [`Observatori del Treball${breve.datosHasta ? ` (${periodo(breve.datosHasta, idioma)})` : ''}`]
      : []),
    escapar(FUENTES_GENERALES.indeed),
    textoRegistrado(idioma, FUENTES_GENERALES.normas),
  ];
  return `<p class="ib-fuentes"><b>${t(idioma, 'Fuentes')}</b> ${partes.join(' · ')}.</p>`;
}

/** El cuerpo de la hoja 2: cabecera, tarjetas y los bloques con datos; las fuentes van en su cierre. */
function cuerpo(ambito: AmbitoDeLaHoja): string {
  const { breve, tituloTexto, lengua } = ambito;
  const idioma = lengua.idioma;
  const { mercado } = breve;
  const cartas = tarjetas(mercado, lengua);
  const cuantas = [
    mercado.contratacion,
    mercado.comparacionContratacionDemanda,
    mercado.empleo,
    mercado.salario,
  ].filter(Boolean).length;
  const dos = [
    mercado.anual ? contratosPorAnio(mercado.anual, idioma) : '',
    mercado.comarcas ? dondeSeContrata(mercado.comarcas, idioma) : '',
  ].join('');
  const sinDatos = `<p class="ib-texto">${t(idioma, 'No hay datos del mercado de trabajo de esta ocupación en Cataluña.')}</p>`;
  return `<header class="ib-cabecera ib-cabecera-2 ib-cabecera-retrato">
  <div class="ib-titular"><h1>${{ es: 'Tu mercado laboral', ca: 'El teu mercat laboral', en: 'Your job market' }[idioma]}</h1></div>${MARCA}
</header>
${fichaDeLaOcupacion(ambito)}
<section aria-label="${t(idioma, '{0} en Cataluña', tituloTexto)}">
  ${cartas ? `<div class="ib-mercado" data-tarjetas="${cuantas}">${cartas}</div>` : sinDatos}
</section>
${dos ? `<div class="ib-dos ib-contratos-territorio">${dos}</div>` : ''}
${graficosDelMercado(breve, idioma)}
${mercado.perfil ? quienTrabaja(mercado.perfil, idioma) : ''}
${senalesDelMercado(breve, idioma)}`;
}

export function detalleDelMercado({ breve, lengua }: AmbitoDeLaHoja): string {
  const { idioma } = lengua;
  const nombre = {
    es: 'Fuentes y contexto del mercado laboral',
    ca: 'Fonts i context del mercat laboral',
    en: 'Sources and context for the job market',
  }[idioma];
  return `<details class="ib-contexto metodo"><summary>${nombre}</summary>
    ${queVigilar(breve, lengua)}${comoLeer(idioma)}</details>`;
}

/**
 * La hoja 2 entera.
 *
 * @param ambito - El informe breve, el título de la ocupación y la lengua.
 * @returns El HTML de la hoja.
 */
export function hojaDelMercado(ambito: AmbitoDeLaHoja): string {
  const { hojas, tituloVisto, lengua, ejemplo } = ambito;
  const idioma = lengua.idioma;
  return `<section class="hoja ib" aria-label="${t(idioma, 'Hoja 2, el mercado laboral')}">${banda(2, hojas, idioma, ejemplo)}<div class="ib-cuerpo">${cuerpo(ambito)}</div>${cierre(fuentes(ambito.breve, lengua), 2, hojas, t(idioma, 'Workray · Informe de {0} · {1}', tituloDelPie(tituloVisto), escapar(fechaEn(idioma, ambito.breve.fecha))))}</section>`;
}
