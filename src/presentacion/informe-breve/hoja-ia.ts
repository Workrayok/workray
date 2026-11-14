// Hoja 1 del informe breve, «Tu trabajo y la IA»: cabecera, «En pocas palabras», tres conclusiones con su procedencia
// y su confianza, las tareas de la persona una a una y lo que sigue siendo suyo. Todo sale de las cifras del dominio
// (dominio/informe-breve.ts) con las reglas de textos.ts: ninguna frase está escrita para una ocupación.

import type { Idioma } from '../../comun/idioma.ts';
import { fechaEn } from '../../dominio/formato-en-idioma.ts';
import type { CapacidadBreve, ExposicionBreve, InformeBreve, UsoBreve } from '../../dominio/tipos-informe-breve.ts';
import { escapar } from '../html.ts';
import { comoFrase, type LenguaHtml } from '../lengua-html.ts';
import type { TareaConsultable } from './consulta-tareas.ts';
import { cuadricula, medidor, semicirculo } from './graficos.ts';
import { type ClaveBreve, texto } from './idioma.ts';
import { finDelPeriodo } from './periodos.ts';
import { banda, cierre, confianza, MARCA, sello } from './piezas.ts';
import {
  FRASE_DE_ATRIBUCION,
  fraseDeLaExposicion,
  fraseDeLosMetodos,
  fraseDelMercado,
  fraseDelUso,
  GRANDES_GRUPOS,
  LO_QUE_NO_HACE,
  motivoDeLaExposicion,
  motivoDelUso,
  personasDelUso,
  TITULO_EXPOSICION,
  tituloDelUso,
} from './textos.ts';

/** Cómo se dice el tiempo que la persona dedica a cada tarea. */
const TIEMPO = { mucho: 'Mucho', algo: 'Algo', poco: 'Poco' } as const satisfies Record<string, ClaveBreve>;
/** La fuente de la OIT, en los sellos. */
const OIT = 'OIT, 2025' satisfies ClaveBreve;
/** El número de cada conclusión. */
const CONCLUSION = Object.freeze({ exposicion: 1, uso: 2, capacidad: 3 });

/** Lo que necesita cada hoja: el informe breve, el título de la ocupación como se ve y la lengua del informe. */
export interface AmbitoDeLaHoja {
  breve: InformeBreve;
  ejemplo?: boolean;
  tareas: readonly TareaConsultable[];
  /** El título de la ocupación, ya escapado, con su forma breve si es segura y sus dos formas para los lectores. */
  titulo: string;
  /** El mismo título tal como se ve, ya escapado; puede llevar su marca de idioma (para el pie y los rótulos). */
  tituloVisto: string;
  /** El título tal como se ve, escapado y en texto plano, sin etiquetas: el único que puede ir dentro de un atributo. */
  tituloTexto: string;
  lengua: LenguaHtml;
  hojas: number;
}

/** La cabecera de la hoja 1: título, ocupación, ámbito y fecha. */
function cabecera({ breve, titulo, lengua }: AmbitoDeLaHoja): string {
  const idioma = lengua.idioma;
  const codigo = breve.ocupacion.esco
    ? `ESCO ${breve.ocupacion.esco}`
    : texto(idioma, 'Grupo {0}', breve.ocupacion.isco08);
  const hasta = breve.datosHasta
    ? ` <small>${texto(idioma, 'datos hasta {0}', finDelPeriodo(breve.datosHasta, idioma))}</small>`
    : '';
  return `<header class="ib-cabecera">
  <div class="ib-titular"><span class="ib-antetitulo">${MARCA}<span>${texto(idioma, 'Informe Lightkeeper')}</span></span><h1 id="titulo">${texto(idioma, 'Tu trabajo y la IA')}</h1></div>
  <dl class="ib-meta">
    <div><dt>${texto(idioma, 'Ocupación')}</dt><dd>${titulo} <small>${escapar(codigo)}</small></dd></div>
    <div><dt>${texto(idioma, 'Ámbito')}</dt><dd>${texto(idioma, 'Cataluña')}</dd></div>
    <div><dt>${texto(idioma, 'Fecha')}</dt><dd>${escapar(fechaEn(idioma, breve.fecha))}${hasta}</dd></div>
  </dl>
</header>`;
}

/** El empleo del que habla la frase del mercado: el de su gran grupo (EPA) o el de su grupo del censo. */
function nombreDelEmpleo(breve: InformeBreve, idioma: Idioma): string {
  const empleo = breve.mercado.empleo;
  const gran = empleo?.fuente === 'epa' ? GRANDES_GRUPOS[empleo.codigo] : undefined;
  return texto(idioma, gran ? gran.empleo : 'el empleo de tu grupo');
}

/** «En pocas palabras»: exposición, uso, mercado y atribución, con reglas fijas. */
function enPocasPalabras(breve: InformeBreve, lengua: LenguaHtml): string {
  const idioma = lengua.idioma;
  const { mercado } = breve;
  const movimientos = [
    ...(mercado.empleo ? [{ nombre: nombreDelEmpleo(breve, idioma), direccion: mercado.empleo.direccion }] : []),
    ...(mercado.contratacion
      ? [{ nombre: texto(idioma, 'la contratación'), direccion: mercado.contratacion.direccion }]
      : []),
  ];
  const frases = [
    fraseDeLaExposicion(breve.exposicion, idioma),
    ...(breve.uso ? [fraseDelUso(breve.uso, idioma)] : []),
    fraseDelMercado(movimientos, idioma),
    texto(idioma, FRASE_DE_ATRIBUCION),
  ].filter((frase): frase is string => frase !== null);
  return `<section class="ib-bluf" aria-label="${texto(idioma, 'En pocas palabras')}">
  <span class="ib-etiqueta">${texto(idioma, 'En pocas palabras')}</span>
  <p>${lengua.texto(frases.join(' '))}</p>
</section>`;
}

/** Una conclusión numerada: título, figura, texto, procedencia y confianza. */
function conclusion(
  numero: number,
  partes: { titulo: string; texto: string; sellos: string; conf: string; figura: string },
): string {
  return `<li class="ib-juicio"><div class="ib-juicio-cabeza"><span class="ib-num">${String(numero).padStart(2, '0')}</span><h2 class="ib-juicio-titulo">${escapar(partes.titulo)}</h2></div><figure class="ib-figura">${partes.figura}</figure><p>${partes.texto}</p><div class="ib-origen">${partes.sellos}</div>${partes.conf}</li>`;
}

/** Conclusión 01: la exposición de sus tareas. */
function deLaExposicion(exposicion: ExposicionBreve, idioma: Idioma): string {
  const sinNota = exposicion.sinNota
    ? ` ${exposicion.sinNota === 1 ? texto(idioma, 'Una de tus tareas no tiene nota y no cuenta') : texto(idioma, '{0} de tus tareas no tienen nota y no cuentan', exposicion.sinNota)}${texto(idioma, ' en la media.')}`
    : '';
  const rotulo = texto(
    idioma,
    '{0} de 100, con un margen de {1} a {2}',
    exposicion.valor,
    exposicion.minimo,
    exposicion.maximo,
  );
  return conclusion(CONCLUSION.exposicion, {
    titulo: texto(idioma, TITULO_EXPOSICION[exposicion.nivel]),
    texto: `${texto(idioma, 'La OIT puntúa cada tarea de 0 (la IA no puede hacerla) a 100 (podría hacerla entera). La media de tus tareas, según el tiempo que dedicas a cada una, es <b>{0}</b>.', exposicion.valor)}${escapar(sinNota)} ${escapar(fraseDeLosMetodos(exposicion, idioma))}`,
    sellos:
      sello('estudio', texto(idioma, OIT), idioma) +
      sello('tu', texto(idioma, 'tus tiempos'), idioma) +
      sello('faro', '', idioma),
    conf: confianza(exposicion.confianza, motivoDeLaExposicion(exposicion, idioma), false, idioma),
    figura: `${semicirculo(exposicion.valor, [exposicion.minimo, exposicion.maximo], rotulo, texto(idioma, 'de 100'))}<figcaption>${texto(idioma, 'Las estimaciones van de {0} a {1}', exposicion.minimo, exposicion.maximo)}</figcaption>`,
  });
}

/** Conclusión 02: cuántas personas de su grupo usan la IA para trabajar. */
function delUso(uso: UsoBreve, lengua: LenguaHtml): string {
  const idioma = lengua.idioma;
  const donde = texto(idioma, uso.ambito === 'cataluna' ? 'En Cataluña' : 'En España');
  const aviso =
    uso.ambito === 'espana' ? texto(idioma, ' No hay respuestas suficientes de Cataluña para este grupo.') : '';
  const personas = lengua.texto(personasDelUso(uso, idioma));
  const rotulo = texto(idioma, '{0} de cada 100 {1}', uso.deCada100, personasDelUso(uso, idioma));
  return conclusion(CONCLUSION.uso, {
    titulo: tituloDelUso(uso.deCada100, idioma),
    texto: texto(
      idioma,
      '{0}, <b>{1} de cada 100</b> {2} usaron IA generativa para trabajar en {3}.{4}',
      donde,
      uso.deCada100,
      personas,
      escapar(uso.anio),
      aviso,
    ),
    sellos: sello('oficial', `INE, ${uso.anio}`, idioma),
    conf: confianza(uso.confianza, motivoDelUso(uso, idioma), false, idioma),
    figura: `<div class="ib-cifra-figura">${uso.deCada100}<small>${texto(idioma, 'de cada 100')}</small></div>${cuadricula(uso.deCada100, rotulo)}<figcaption>${texto(idioma, 'Margen de la encuesta: de {0} a {1}', uso.intervalo[0], uso.intervalo[1])}</figcaption>`,
  });
}

/** Conclusión 03: lo que completa hoy la IA en trabajos largos (dato general). */
function deLaCapacidad(capacidad: CapacidadBreve, idioma: Idioma): string {
  return conclusion(CONCLUSION.capacidad, {
    titulo: texto(idioma, 'Aún completa pocos trabajos largos'),
    texto: texto(
      idioma,
      'En una prueba de {0}, el mejor sistema de IA hizo trabajos de ordenador que a una persona le llevan una hora y media. Solo terminó bien <b>{1} de cada 100</b>. Además puede equivocarse o inventar datos, así que su trabajo hay que revisarlo.',
      capacidad.anio,
      capacidad.deCada100,
    ),
    sellos: sello('estudio', `OSWorld 2.0, ${capacidad.anio}`, idioma),
    conf: confianza('media', texto(idioma, 'pruebas de laboratorio, no tu puesto de trabajo.'), false, idioma),
    figura: `<div class="ib-cifra-figura">${capacidad.deCada100}<small>${texto(idioma, 'de 100')}</small></div>${medidor(capacidad.deCada100, texto(idioma, '{0} de cada 100 trabajos completados', capacidad.deCada100))}<figcaption>${texto(idioma, 'Trabajos largos completados')}</figcaption>`,
  });
}

/** Una tarea con su tiempo y su barra de 0 a 100 (más oscura, más expuesta); sin nota, lo dice. */
function filaDeTarea({ tarea }: TareaConsultable, lengua: LenguaHtml): string {
  const idioma = lengua.idioma;
  const barra =
    tarea.valor === null
      ? `<span class="ib-tarea-pista" data-sin-nota><span class="ib-sin-nota">${texto(idioma, 'Sin nota')}</span></span><span class="ib-tarea-valor"><span class="ib-guion">—</span></span>`
      : `<span class="ib-tarea-pista" role="img" aria-label="${texto(idioma, '{0} de 100', tarea.valor)}"><span class="ib-tarea-relleno" data-franja="${tarea.franja}" data-ancho="${tarea.valor}"></span></span><span class="ib-tarea-valor">${tarea.valor}</span>`;
  return `<li class="ib-tarea" data-tiempo="${tarea.tiempo}"><span class="ib-tarea-nombre">${lengua.dato(tarea.nombre, comoFrase(tarea.nombre))}</span><span class="ib-tarea-tiempo">${texto(idioma, TIEMPO[tarea.tiempo])}</span>${barra}</li>`;
}

/** «Tus tareas, una a una». */
function tareasUnaAUna(tareas: readonly TareaConsultable[], lengua: LenguaHtml): string {
  const idioma = lengua.idioma;
  return `<section class="ib-bloque-tareas" aria-label="${texto(idioma, 'Tus tareas, una a una')}">
  <h2 class="ib-seccion"><span>${texto(idioma, 'Tus tareas, una a una')}</span><small>${texto(idioma, 'De 0 a 100: cuánto podría hacer la IA. Es potencial, no lo que ya pasa en tu trabajo.')}</small></h2>
  <div class="ib-tareas-cabeza"><span>${texto(idioma, 'Tarea')}</span><span>${texto(idioma, 'Tiempo')}</span><span class="ib-escala"><span>0</span><span>50</span><span>100</span></span><span></span></div>
  <ol class="ib-tareas">${tareas.map((tarea) => filaDeTarea(tarea, lengua)).join('')}</ol>
  <p class="ib-leyenda-tareas"><i class="ib-l-rampa"></i>${texto(idioma, 'Más oscuro, más expuesta')} ${sello('estudio', texto(idioma, OIT), idioma)} ${sello('tu', texto(idioma, 'el tiempo de cada tarea'), idioma)}</p>
</section>`;
}

/** Lo que sigue siendo tuyo: las tareas menos expuestas y lo que la IA no hace por ti. */
function loTuyo(breve: InformeBreve, lengua: LenguaHtml): string {
  const idioma = lengua.idioma;
  const menos = breve.menosExpuestas.length
    ? `<section aria-label="${texto(idioma, 'Tus tareas menos expuestas')}">
    <h2 class="ib-seccion"><span>${texto(idioma, 'Tus tareas menos expuestas')}</span></h2>
    <ul class="ib-menos">${breve.menosExpuestas.map((tarea) => `<li><b class="ib-menos-nombre">${lengua.dato(tarea.nombre, comoFrase(tarea.nombre))}</b></li>`).join('')}</ul>
    <p class="ib-texto">${texto(idioma, 'Según la OIT, son las que la IA podría hacer en menor parte.')}</p>
  </section>`
    : '';
  const noHace = LO_QUE_NO_HACE.map(
    ([titulo, explicacion]) =>
      `<li><b>${escapar(texto(idioma, titulo))}</b> ${escapar(texto(idioma, explicacion))}</li>`,
  ).join('');
  return `<div class="ib-tuyo">
  ${menos}
  <section aria-label="${texto(idioma, 'Lo que la IA no hace por ti')}">
    <h2 class="ib-seccion"><span>${texto(idioma, 'Lo que la IA no hace por ti')}</span><small>${sello('ia', texto(idioma, 'redactado con IA'), idioma)}</small></h2>
    <ul class="ib-no-hace">${noHace}</ul>
  </section>
</div>`;
}

/**
 * La hoja 1 entera.
 *
 * @param ambito - El informe breve, el título de la ocupación y la lengua.
 * @returns El HTML de la hoja.
 */
export function hojaDeLaIa(ambito: AmbitoDeLaHoja): string {
  const { breve, lengua, tituloVisto, hojas, tareas, ejemplo } = ambito;
  const idioma = lengua.idioma;
  const conclusiones = [
    breve.exposicion ? deLaExposicion(breve.exposicion, idioma) : '',
    breve.uso ? delUso(breve.uso, lengua) : '',
    deLaCapacidad(breve.capacidad, idioma),
  ].join('');
  const cuerpo = `${cabecera(ambito)}${enPocasPalabras(breve, lengua)}<section aria-label="${texto(idioma, 'Conclusiones')}"><ol class="ib-juicios">${conclusiones}</ol></section>${tareasUnaAUna(tareas, lengua)}`;
  return `<section class="hoja ib" aria-label="${texto(idioma, 'Hoja 1, tu trabajo y la IA')}">${banda(1, hojas, idioma, ejemplo)}<div class="ib-cuerpo">${cuerpo}</div>${cierre(loTuyo(breve, lengua), 1, hojas, texto(idioma, 'Lightkeeper · Informe de {0} · Las fuentes, en la hoja 2', tituloVisto))}</section>`;
}
