// Hoja 2 del informe breve, «El mercado laboral»: cuatro tarjetas (contratación, ofertas, empleo y salario), los
// contratos por año, dónde se contrata, quién trabaja en la ocupación, qué vigilar (que-vigilar.ts), cómo leer el
// informe y sus fuentes.
// Cada bloque sale solo si hay datos para la ocupación; las frases salen de las reglas de textos.ts.

import { IDIOMAS, type Idioma } from '../../comun/idioma.ts';
import { fechaEn, listaEn, mesEn, numeroEn, porcentajeEn } from '../../dominio/formato-en-idioma.ts';
import { FUENTES_GENERALES } from '../../dominio/hechos-del-informe-breve.ts';
import { mesesDelPeriodoAnual, redondear } from '../../dominio/informe-breve.ts';
import type {
  AnualBreve,
  ComarcasBreve,
  ComparacionContratacionDemandaBreve,
  ContratacionBreve,
  Direccion,
  EmpleoBreve,
  FilaPerfil,
  InformeBreve,
  PerfilBreve,
  SalarioBreve,
} from '../../dominio/tipos-informe-breve.ts';
import { escapar } from '../html.ts';
import type { LenguaHtml } from '../lengua-html.ts';
import { periodoEmpresarial } from './contexto-de-datos.ts';
import { columnasPorAnio, icono, type NombreDeIcono } from './graficos.ts';
import type { AmbitoDeLaHoja } from './hoja-ia.ts';
import { type ClaveBreve, texto as t } from './idioma.ts';
import { finDelPeriodo, periodo } from './periodos.ts';
import { banda, cierre, confianza, estado, MARCA, sello, tonoDe } from './piezas.ts';
import { queVigilar } from './que-vigilar.ts';
import { fraseDeLaMedia, GRANDES_GRUPOS, proximaEaes, titularDelPerfil, variacionEnPalabras } from './textos.ts';

const POR_CIEN = 100;
/** Por debajo de esta variación (en %) los contratos de un año se dicen «casi los mismos» que los del anterior. */
const CASI_IGUAL = 0.5;
const NOMBRE_DEL_DATO: Readonly<Record<FilaPerfil['dato'], ClaveBreve>> = Object.freeze({
  mujeres: 'Mujeres',
  menores30: 'Menores de 30 años',
  mayores55: '55 años o más',
  universitarios: 'Estudios universitarios',
});

/** Una tarjeta del mercado: icono, título, estado, cifra y su frase. */
function tarjeta(
  nombre: NombreDeIcono,
  titulo: string,
  direccion: Direccion,
  cuerpo: { cifra: string; texto: string; neutro?: boolean; idioma: Idioma; etiquetaEstado?: string },
): string {
  const { idioma } = cuerpo;
  const neutro = cuerpo.neutro ?? false;
  return `<div class="ib-tarjeta" data-tono="${tonoDe(direccion, neutro)}"${cuerpo.etiquetaEstado ? ' data-comparacion' : ''}><div class="ib-tarjeta-cabeza">${icono(nombre)}<h3 class="ib-tarjeta-titulo">${titulo}</h3>${estado(direccion, neutro, idioma, cuerpo.etiquetaEstado)}</div><div class="ib-cifra">${cuerpo.cifra}</div><p>${cuerpo.texto}</p></div>`;
}

/** «… que el año anterior», o nada si no hay comparación. */
function comparacion(variacion: number | null, conQue: string, idioma: Idioma): string {
  if (variacion === null) {
    return '';
  }
  const palabras = variacionEnPalabras(variacion, idioma);
  return palabras === t(idioma, 'lo mismo')
    ? t(idioma, ': las mismas que {0}', conQue)
    : t(idioma, ': {0} que {1}', palabras, conQue);
}

/** Contratación: personas contratadas en 12 meses y su variación anual. */
function deLaContratacion(contratacion: ContratacionBreve, idioma: Idioma): string {
  const hasta = contratacion.hasta ? t(idioma, ', hasta {0}', finDelPeriodo(contratacion.hasta, idioma)) : '';
  const recuento =
    contratacion.gruposCno.length > 1
      ? t(
          idioma,
          'suma de los recuentos de personas contratadas en {0} grupos de ocupación durante',
          contratacion.gruposCno.length,
        )
      : t(idioma, 'personas contratadas en');
  return tarjeta('contratacion', t(idioma, 'Contratación'), contratacion.direccion, {
    cifra: numeroEn(idioma, contratacion.personas),
    texto: t(
      idioma,
      '{0} el último año{1}{2}.',
      recuento,
      hasta,
      comparacion(contratacion.variacion, t(idioma, 'el año anterior'), idioma),
    ),
    idioma,
  });
}

/** Comparación de la relación entre recuentos, nunca de una tasa individual de colocación. */
function comparadoConElAnioAnterior(comparacion: ComparacionContratacionDemandaBreve, idioma: Idioma): string {
  if (comparacion.anteriorContratadasPorDemandante === null || comparacion.direccion === 'sin-dato') {
    return '';
  }
  return t(
    idioma,
    ' Hace un año: ≈{0}/100.',
    numeroEn(idioma, comparacion.anteriorContratadasPorDemandante * POR_CIEN),
  );
}

/** La relación de dos recuentos distintos, sin presentarla como probabilidad individual. */
function deLaComparacionContratacionDemanda(comparacion: ComparacionContratacionDemandaBreve, idioma: Idioma): string {
  const alcance =
    comparacion.gruposCno.length > 1
      ? t(idioma, 'Suma de recuentos de {0} grupos de ocupación: ', comparacion.gruposCno.length)
      : '';
  const etiquetas = {
    sube: 'Relación al alza',
    baja: 'Relación a la baja',
    estable: 'Relación estable',
    'sin-dato': 'Sin comparación',
  } as const;
  return tarjeta('ofertas', t(idioma, 'Contratación y demanda'), comparacion.direccion, {
    cifra: `${numeroEn(idioma, comparacion.contratadasPorDemandante * POR_CIEN)} / 100 <small>${t(idioma, 'contratadas / demandantes · aprox.')}</small>`,
    etiquetaEstado: t(idioma, etiquetas[comparacion.direccion]),
    texto: t(
      idioma,
      '{0}{1} personas contratadas; {2} demandantes no ocupados ({3}). Grupos distintos: no predice tus opciones de empleo.{4}',
      alcance,
      numeroEn(idioma, comparacion.personasContratadas),
      numeroEn(idioma, comparacion.personasDemandantes),
      periodo(comparacion.periodo, idioma),
      comparadoConElAnioAnterior(comparacion, idioma),
    ),
    idioma,
  });
}

/** Empleo: personas ocupadas en su gran grupo (EPA) o en su grupo del censo. */
function delEmpleo(empleo: EmpleoBreve, lengua: LenguaHtml): string {
  const idioma = lengua.idioma;
  const gran = GRANDES_GRUPOS[empleo.codigo];
  const texto =
    empleo.fuente === 'epa' && gran
      ? t(
          idioma,
          'personas {0} en Cataluña{1}.',
          t(idioma, gran.en),
          comparacion(empleo.variacion, t(idioma, 'hace un año'), idioma),
        )
      : t(
          idioma,
          'personas en el grupo «{0}» en Cataluña (a 1 de enero de {1}){2}.',
          lengua.dato(empleo.grupo ?? ''),
          escapar(empleo.hasta),
          comparacion(empleo.variacion, t(idioma, 'un año antes'), idioma),
        );
  return tarjeta('empleo', t(idioma, 'Empleo'), empleo.direccion, {
    cifra: numeroEn(idioma, empleo.personas),
    texto,
    idioma,
  });
}

/** Lo que cobran las mujeres frente a los hombres, en una frase. */
function fraseDeLaBrecha(brecha: number | null, idioma: Idioma): string {
  if (brecha === null) {
    return '';
  }
  if (brecha >= 1) {
    return t(idioma, ' Las mujeres cobran un {0} menos.', porcentajeEn(idioma, brecha, 0));
  }
  return brecha <= -1
    ? t(idioma, ' Las mujeres cobran un {0} más.', porcentajeEn(idioma, -brecha, 0))
    : t(idioma, ' Mujeres y hombres cobran lo mismo de media.');
}

/** Salario: ganancia media anual del grupo en España, su variación y la diferencia entre mujeres y hombres. */
function delSalario(salario: SalarioBreve, idioma: Idioma): string {
  const variacion =
    salario.variacion === null
      ? ''
      : t(idioma, ': {0} que en {1}', variacionEnPalabras(salario.variacion, idioma), salario.anioAnterior);
  return tarjeta('salario', t(idioma, 'Salario'), salario.direccion, {
    cifra: `${numeroEn(idioma, salario.euros)} <small>${t(idioma, '€ al año')}</small>`,
    texto: t(
      idioma,
      'España, {0}{1}.{2} Próximo dato: {3}.',
      salario.anio,
      variacion,
      fraseDeLaBrecha(salario.brecha, idioma),
      proximaEaes(salario.anio),
    ),
    idioma,
  });
}

/**
 * Las cuatro tarjetas, en su orden: contratación, comparación con la demanda, empleo y salario. Las ofertas del SOC no salen: solo
 * las 50 ocupaciones más ofertadas tienen cifra propia (quedan en el dominio para el cuaderno del mercado).
 */
function tarjetas(mercado: InformeBreve['mercado'], lengua: LenguaHtml): string {
  const idioma = lengua.idioma;
  return [
    mercado.contratacion ? deLaContratacion(mercado.contratacion, idioma) : '',
    mercado.comparacionContratacionDemanda
      ? deLaComparacionContratacionDemanda(mercado.comparacionContratacionDemanda, idioma)
      : '',
    mercado.empleo ? delEmpleo(mercado.empleo, lengua) : '',
    mercado.salario ? delSalario(mercado.salario, idioma) : '',
  ].join('');
}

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
function contratosPorAnio(anual: AnualBreve, idioma: Idioma): string {
  const [desde, hasta] = (anual.periodo === undefined ? ['julio', 'junio'] : mesesDelPeriodoAnual(anual.periodo)).map(
    (mes) => mesEn(idioma, mes),
  );
  const meses = t(idioma, 'de {0} a {1}', desde ?? '', hasta ?? '');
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
  const cabecerasImpresas = anual.etiquetas.map((etiqueta) => `<th scope="col">${escapar(etiqueta)}</th>`).join('');
  const cifrasImpresas = anual.valores
    .map((valor, i) => `<td>${numeroEn(idioma, valor)}${anual.publicado[i] ? '' : '*'}</td>`)
    .join('');
  const tablaImpresa = `<div class="ib-serie-papel"><table class="ib-tabla"><thead><tr>${cabecerasImpresas}</tr></thead><tbody><tr>${cifrasImpresas}</tr></tbody></table>${rotuloCaida ? `<p>${escapar(rotuloCaida)}</p>` : ''}${reconstruidos ? `<p>* ${t(idioma, 'Cálculo de Lightkeeper')} · ${t(idioma, 'años anteriores')}</p>` : ''}</div>`;
  return `<section aria-label="${t(idioma, 'Contratos por año')}">
    <h2 class="ib-seccion"><span>${t(idioma, 'Contratos por año')}</span><small>${t(idioma, 'De {0} a {1}.', desde ?? '', hasta ?? '')}</small></h2>
    <figure class="ib-figura-ancha">${columnasPorAnio({ ...anual, caida: rotuloCaida, rotulo, letrasDeLaCaida, idioma })}</figure>
    ${tablaImpresa}
    <p class="ib-texto">${escapar(fraseDelUltimoAnio(anual.valores, idioma))}</p>
    <div class="ib-origen">${sello('oficial', 'Observatori', idioma)}${reconstruidos}</div>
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
    const nombre =
      comarcas.resto.comarcas === 1
        ? t(idioma, 'La otra comarca')
        : t(idioma, 'Las otras {0} comarcas', comarcas.resto.comarcas);
    filas.push(filaDeComarca(nombre, comarcas.resto.deCada100, true));
  }
  return `<section aria-label="${t(idioma, 'Dónde se contrata')}">
    <h2 class="ib-seccion"><span>${t(idioma, 'Dónde se contrata')}</span><small>${t(idioma, 'De cada 100 contratos, último año.')}</small></h2>
    <ol class="ib-comarcas">${filas.join('')}</ol>
    <div class="ib-origen">${sello('oficial', 'Observatori', idioma)}</div>
  </section>`;
}

/** Una fila del perfil: rótulo, cifra, barra con la media marcada y rotulada, y la comparación en palabras. */
function filaDelPerfil(fila: FilaPerfil, idioma: Idioma): string {
  const tuya = Math.round(fila.grupo);
  const media = Math.round(fila.conjunto);
  const nombre = t(idioma, NOMBRE_DEL_DATO[fila.dato]);
  return `<li class="ib-p2"><span class="ib-p2-nombre">${nombre}</span><span class="ib-p2-cifra">${t(idioma, '<b>{0}</b> de cada 100', tuya)}</span><span class="ib-p2-barra" role="img" aria-label="${t(idioma, '{0}: {1} de cada 100; media de Cataluña, {2}', nombre, tuya, media)}"><span class="ib-p2-relleno" data-ancho="${tuya}"></span><span class="ib-p2-media" data-valor="${media}"><i>${t(idioma, 'media {0}', media)}</i></span></span><span class="ib-p2-frase">${fraseDeLaMedia(fila.grupo, fila.conjunto, idioma)}</span></li>`;
}

/** «Quién trabaja en tu ocupación»: titular, filas y relevo de edades. */
function quienTrabaja(perfil: PerfilBreve, idioma: Idioma): string {
  const dato = (clave: FilaPerfil['dato']) => perfil.filas.find((fila) => fila.dato === clave);
  const mujeres = dato('mujeres');
  const jovenes = dato('menores30');
  const universitarios = dato('universitarios');
  const titular = titularDelPerfil(
    {
      ...(mujeres ? { mujeres: mujeres.grupo } : {}),
      ...(jovenes ? { jovenes: [jovenes.grupo, jovenes.conjunto] as [number, number] } : {}),
      ...(universitarios
        ? { universitarios: [universitarios.grupo, universitarios.conjunto] as [number, number] }
        : {}),
    },
    idioma,
  );
  const relevo = perfil.relevo
    ? `<p class="ib-texto">${t(idioma, 'Por cada 10 menores de 30 años hay {0} personas de 55 o más (en todas las ocupaciones, {1}).', perfil.relevo.grupo, perfil.relevo.conjunto)}</p>`
    : '';
  const anios = listaEn(idioma, perfil.cuando);
  return `<section aria-label="${t(idioma, 'Quién trabaja en tu ocupación')}">
  <h2 class="ib-seccion"><span>${t(idioma, 'Quién trabaja en tu ocupación')}</span><small>${t(idioma, 'Cataluña.')} ${sello('oficial', t(idioma, 'Idescat e INE, {0}', anios), idioma)}</small></h2>
  <p class="ib-titular-bloque">${escapar(titular)}</p>
  <ol class="ib-perfil2">${perfil.filas.map((fila) => filaDelPerfil(fila, idioma)).join('')}</ol>
  ${relevo}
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
    t(idioma, 'Reglamento (UE) 2024/1689 y 2026/1744'),
  ];
  return `<p class="ib-fuentes"><b>${t(idioma, 'Fuentes')}</b> ${partes.join(' · ')}.</p>`;
}

/** El cuerpo de la hoja 2: cabecera, tarjetas y los bloques con datos; las fuentes van en su cierre. */
function cuerpo(ambito: AmbitoDeLaHoja): string {
  const { breve, tituloVisto, tituloTexto, lengua } = ambito;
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
  return `<header class="ib-cabecera ib-cabecera-2">
  <div class="ib-titular"><span class="ib-antetitulo">${MARCA}<span>${t(idioma, 'Informe Lightkeeper · {0}', tituloVisto)}</span></span><h1>${t(idioma, 'El mercado laboral')}</h1></div>
</header>
<section aria-label="${t(idioma, '{0} en Cataluña', tituloTexto)}">
  <h2 class="ib-seccion"><span>${t(idioma, '{0} en Cataluña', tituloVisto)}</span><small>${sello('oficial', t(idioma, 'Observatori del Treball e INE'), idioma)}</small></h2>
  ${cartas ? `<div class="ib-mercado" data-tarjetas="${cuantas}">${cartas}</div>` : sinDatos}
</section>
${dos ? `<div class="ib-dos">${dos}</div>` : ''}
${mercado.perfil ? quienTrabaja(mercado.perfil, idioma) : ''}
${queVigilar(breve, lengua)}
${comoLeer(idioma)}`;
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
  return `<section class="hoja ib" aria-label="${t(idioma, 'Hoja 2, el mercado laboral')}">${banda(2, hojas, idioma, ejemplo)}<div class="ib-cuerpo">${cuerpo(ambito)}</div>${cierre(fuentes(ambito.breve, lengua), 2, hojas, t(idioma, 'Lightkeeper · Informe de {0} · {1}', tituloVisto, escapar(fechaEn(idioma, ambito.breve.fecha))))}</section>`;
}
