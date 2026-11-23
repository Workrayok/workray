// Las cuatro tarjetas de cifras de la hoja del mercado (informe-breve/hoja-mercado.ts): contratación, comparación con
// la demanda, empleo y salario. Viven aparte de la hoja porque cada una decide su estado y su frase con reglas propias.
import { numero, porcentaje } from '../../comun/formato.ts';
import type { Idioma } from '../../comun/idioma.ts';
import { numeroEn, porcentajeEn } from '../../dominio/formato-en-idioma.ts';
import type {
  ComparacionContratacionDemandaBreve,
  ContratacionBreve,
  Direccion,
  EmpleoBreve,
  InformeBreve,
  SalarioBreve,
} from '../../dominio/tipos-informe-breve.ts';
import { escapar } from '../html.ts';
import type { LenguaHtml } from '../lengua-html.ts';
import { icono, type NombreDeIcono } from './graficos.ts';
import { texto as t } from './idioma.ts';
import { finDelPeriodo, periodo } from './periodos.ts';
import { estado, tonoDe } from './piezas.ts';
import { fuenteBreve, OBSERVATORI, POR_CIEN } from './tarjetas-contexto.ts';
import { GRANDES_GRUPOS, proximaEaes, variacionEnPalabras } from './textos.ts';

/** Una tarjeta del mercado: icono, título, estado, cifra y su frase. */
function tarjeta(
  nombre: NombreDeIcono,
  titulo: string,
  direccion: Direccion,
  cuerpo: {
    cifra: string;
    texto: string;
    neutro?: boolean;
    idioma: Idioma;
    etiquetaEstado?: string;
    fuente: string;
    estimacion?: boolean;
  },
): string {
  const { idioma } = cuerpo;
  const neutro = cuerpo.neutro ?? false;
  return `<div class="ib-tarjeta" data-tono="${tonoDe(direccion, neutro)}"${cuerpo.etiquetaEstado ? ' data-comparacion' : ''}${cuerpo.estimacion ? ' data-estimacion' : ''}><div class="ib-tarjeta-cabeza">${icono(nombre)}<h2 class="ib-tarjeta-titulo">${titulo}</h2>${estado(direccion, neutro, idioma, cuerpo.etiquetaEstado)}</div><div class="ib-cifra">${cuerpo.cifra}</div><p>${cuerpo.texto}</p>${fuenteBreve(cuerpo.fuente, idioma)}</div>`;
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
    cifra: numero(contratacion.personas, 0, idioma),
    fuente: OBSERVATORI,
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
    sube: 'Sube',
    baja: 'Baja',
    estable: 'Estable',
    'sin-dato': 'Sin comparación',
  } as const;
  return tarjeta(
    'ofertas',
    { es: 'Búsqueda laboral', ca: 'Cerca laboral', en: 'Job search' }[idioma],
    comparacion.direccion,
    {
      cifra: `${numero(comparacion.contratadasPorDemandante * POR_CIEN, 0, idioma)} / 100`,
      fuente: OBSERVATORI,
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
    },
  );
}

/**
 * La frase de la EPA, que es una encuesta por muestreo: las dos cifras y la variación, con la advertencia de que la
 * diferencia puede deberse en parte a la muestra. Sin la media del año anterior, solo la cifra.
 */
function fraseDeLaEpa(empleo: EmpleoBreve, grupo: string, idioma: Idioma): string {
  const base = {
    es: `Personas ${grupo} en Cataluña, de media durante los últimos cuatro trimestres.`,
    ca: `Persones ${grupo} a Catalunya, de mitjana durant els últims quatre trimestres.`,
    en: `People ${grupo} in Catalonia, on average over the last four quarters.`,
  }[idioma];
  if (empleo.anterior === null || empleo.variacion === null) {
    return base;
  }
  const personas = numero(empleo.personas, 0, idioma);
  const anterior = numero(empleo.anterior, 0, idioma);
  return {
    es: `La encuesta estima ${personas} personas ${grupo} en Cataluña. El año anterior estimaba ${anterior}. La diferencia puede deberse al muestreo.`,
    ca: `L’enquesta estima ${personas} persones ${grupo} a Catalunya. L’any anterior n’estimava ${anterior}. La diferència pot deure’s al mostreig.`,
    en: `The survey estimates ${personas} people ${grupo} in Catalonia. The year before, it estimated ${anterior}. The difference may be partly due to sampling.`,
  }[idioma];
}

/** La tarjeta de la EPA con las dos cifras no dice hacia dónde va el empleo: lo que puede afirmar es «no concluyente». */
function noConcluyente(empleo: EmpleoBreve): boolean {
  return empleo.fuente === 'epa' && empleo.anterior !== null && empleo.variacion !== null;
}

/** Empleo: personas ocupadas en su gran grupo (EPA) o en su grupo del censo. */
function delEmpleo(empleo: EmpleoBreve, lengua: LenguaHtml): string {
  const idioma = lengua.idioma;
  const gran = GRANDES_GRUPOS[empleo.codigo];
  const texto =
    empleo.fuente === 'epa' && gran
      ? fraseDeLaEpa(empleo, t(idioma, gran.en), idioma)
      : t(
          idioma,
          'personas en el grupo «{0}» en Cataluña (a 1 de enero de {1}){2}.',
          lengua.dato(empleo.grupo ?? ''),
          escapar(empleo.hasta),
          comparacion(empleo.variacion, t(idioma, 'un año antes'), idioma),
        );
  const cambio =
    empleo.variacion === null
      ? undefined
      : `${empleo.variacion > 0 ? '+' : ''}${porcentaje(empleo.variacion, 1, idioma).replace(/^-/, '−')}`;
  return tarjeta('empleo', t(idioma, 'Empleo'), empleo.direccion, {
    cifra: numero(empleo.personas, 0, idioma),
    fuente: empleo.fuente === 'epa' ? 'INE · EPA' : 'Idescat · INE',
    texto,
    idioma,
    ...(noConcluyente(empleo) && cambio
      ? {
          neutro: true,
          estimacion: true,
          etiquetaEstado: cambio,
        }
      : {}),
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
    cifra: `${numero(salario.euros, 0, idioma)} <small>${t(idioma, '€ al año')}</small>`,
    fuente: 'INE · EAES',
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
export function tarjetas(mercado: InformeBreve['mercado'], lengua: LenguaHtml): string {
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
