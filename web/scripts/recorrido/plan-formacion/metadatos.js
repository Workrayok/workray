// Datos publicados y orientaciones con su procedencia. Los huecos conservan su aviso.
import { esCalendario, metadatosClasificados } from '../../../recursos/catalogo-cursos/lector.js';
import { presentarIdiomas } from '../../catalogo-cursos/idiomas.js';
import { requisitoEditorial } from './requisitos-editoriales.js';
import { ritmoGeneralHpLife } from './sincronia-proveedor.js';
import { elector, regionDelPlan } from './textos-documento.js';

/** @import { AfirmacionAprendizaje } from '../../../../src/seleccion-formacion/aprendizaje.ts' */
/** @import { OpcionPlan, IdiomaPlan } from './contrato.js' */
/** @import { CalendarioCatalogo, HechoCatalogo } from '../../../../src/catalogo-cursos/contrato.ts' */
const ROTULOS = {
  es: {
    idioma: 'Idioma',
    modalidad: 'Modalidad',
    horas: 'Duración publicada',
    calendario: 'Sesiones del proveedor',
    acceso: 'Ventana de acceso',
    registro: 'Registro',
    coste: 'Coste de formación',
    nivel: 'Nivel indicado',
    contenido: 'Contenido observado',
    requisitos: 'Requisitos',
    pendiente: 'Por confirmar: no consta en estos datos',
    sinFechas: 'No constan sesiones publicadas; tu agenda será personal',
    gratuito: 'Formación gratuita según declaración publicada',
    si: 'Requiere registro',
    no: 'No requiere registro según declaración publicada',
    sinFicha: 'Sin ficha de objetivos observados; el motivo es editorial',
    sinRequisitos: 'No constan requisitos de acceso verificados; consulta al proveedor',
    conRequisitos: 'Hay requisitos publicados: revísalos y confirma los que cumples',
    objetivos: 'objetivos publicados observados',
    comprobado: 'Comprobación conservada del catálogo',
    aviso: 'Asistencia',
    empezado: 'La actividad ya ha empezado: consulta al centro sobre incorporación y plazas.',
  },
  ca: {
    idioma: 'Idioma',
    modalidad: 'Modalitat',
    horas: 'Durada publicada',
    calendario: 'Sessions del proveïdor',
    acceso: 'Finestra d’accés',
    registro: 'Registre',
    coste: 'Cost de formació',
    nivel: 'Nivell indicat',
    contenido: 'Contingut observat',
    requisitos: 'Requisits',
    pendiente: 'Per confirmar: no consta en aquestes dades',
    sinFechas: 'No consten sessions publicades; la teva agenda serà personal',
    gratuito: 'Formació gratuïta segons declaració publicada',
    si: 'Requereix registre',
    no: 'No requereix registre segons declaració publicada',
    sinFicha: 'Sense fitxa d’objectius observats; el motiu és editorial',
    sinRequisitos: 'No consten requisits d’accés verificats; consulta el proveïdor',
    conRequisitos: 'Hi ha requisits publicats: revisa’ls i confirma els que compleixes',
    objetivos: 'objectius publicats observats',
    comprobado: 'Comprovació conservada del catàleg',
    aviso: 'Assistència',
    empezado: 'L’activitat ja ha començat: consulta el centre sobre incorporació i places.',
  },
  en: {
    idioma: 'Language',
    modalidad: 'Format',
    horas: 'Published duration',
    calendario: 'Provider sessions',
    acceso: 'Access window',
    registro: 'Sign-up',
    coste: 'Training cost',
    nivel: 'Stated level',
    contenido: 'Content reviewed',
    requisitos: 'Requirements',
    pendiente: 'To be confirmed: not stated in this data',
    sinFechas: 'No published sessions; your schedule will be personal',
    gratuito: 'Free training, according to the published statement',
    si: 'Requires signing up',
    no: 'No sign-up required, according to the published statement',
    sinFicha: 'No record of reviewed goals; the reason is editorial',
    sinRequisitos: 'No verified entry requirements; check with the provider',
    conRequisitos: 'There are published requirements: review them and confirm the ones you meet',
    objetivos: 'published goals reviewed',
    comprobado: 'Catalog check on record',
    aviso: 'Attendance',
    empezado: 'The activity has already started: ask the center about joining and available places.',
  },
};
/** @type {Record<IdiomaPlan,Record<string,string>>} */
const MODALIDAD = {
  es: {
    'en-linea': 'En línea',
    presencial: 'Presencial',
    mixta: 'Mixta',
    asincrona: 'Asíncrona',
    sincrona: 'Síncrona',
  },
  ca: {
    'en-linea': 'En línia',
    presencial: 'Presencial',
    mixta: 'Mixta',
    asincrona: 'Asíncrona',
    sincrona: 'Síncrona',
  },
  en: {
    'en-linea': 'Online',
    presencial: 'In person',
    mixta: 'Blended',
    asincrona: 'Self-paced',
    sincrona: 'Live sessions',
  },
};
/** @param {OpcionPlan} opcion @param {'resultado_previsto'|'requisito_entrada'} dimension @returns {AfirmacionAprendizaje[]} */
function afirmacionesUtilizables(opcion, dimension) {
  return (
    opcion.aprendizaje?.aprendizaje.afirmaciones.filter(
      (a) =>
        a.dimension === dimension &&
        a.origen === 'extraccion_oficial' &&
        a.descripcion &&
        a.evidencias.length > 0 &&
        ['extraida', 'revisada'].includes(a.estado) &&
        !a.revision_requerida &&
        a.discrepancias.length === 0,
    ) ?? []
  );
}
/** Resúmenes editoriales de condiciones específicas; las afirmaciones originales siguen en la ficha.
 * El segundo argumento admite el índice de flatMap: solo 'ca' y 'en' eligen su traducción; lo demás, el castellano.
 * @param {OpcionPlan} opcion @param {unknown} [idioma] @returns {{id:string,descripcion:string,idioma:IdiomaPlan}[]} */
export function requisitosDeOpcion(opcion, idioma) {
  const lengua = idioma === 'ca' || idioma === 'en' ? idioma : 'es';
  return afirmacionesUtilizables(opcion, 'requisito_entrada').flatMap((a) => {
    const requisito = requisitoEditorial(opcion.oferta.unidad.programa_id, a, lengua);
    return requisito ? [requisito] : [];
  });
}
/** @param {OpcionPlan} opcion @returns {string[]} */
export function objetivosDeOpcion(opcion) {
  return afirmacionesUtilizables(opcion, 'resultado_previsto').map((a) => a.descripcion ?? '');
}
/** @param {string|null} valor @param {IdiomaPlan} idioma */
function fecha(valor, idioma) {
  if (!valor) {
    return '—';
  }
  const formato = valor.includes('T')
    ? { dateStyle: /** @type {const} */ ('short'), timeStyle: /** @type {const} */ ('short') }
    : { dateStyle: /** @type {const} */ ('short') };
  const region = idioma === 'en' ? regionDelPlan(idioma) : `${idioma}-ES`;
  return new Intl.DateTimeFormat(region, { ...formato, timeZone: 'Europe/Madrid' }).format(
    new Date(valor.includes('T') ? valor : `${valor}T12:00:00Z`),
  );
}
/** @param {CalendarioCatalogo} calendario @param {IdiomaPlan} idioma */
function periodo(calendario, idioma) {
  const filas = calendario.tipo === 'sesiones' ? calendario.sesiones : [calendario];
  return filas.map((p) => `${fecha(p.inicio, idioma)} – ${fecha(p.fin, idioma)}`).join('; ');
}
/** @param {HechoCatalogo} hecho @param {IdiomaPlan} idioma */
function modalidadPublicada(hecho, idioma) {
  return hecho.motivo === 'conocido' && typeof hecho.valor === 'string'
    ? (MODALIDAD[idioma][hecho.valor] ?? ROTULOS[idioma].pendiente)
    : ROTULOS[idioma].pendiente;
}
/** @param {OpcionPlan['oferta']} oferta @param {IdiomaPlan} idioma */
export function idiomasDeOferta(oferta, idioma) {
  return presentarIdiomas(oferta, idioma).compacto ?? ROTULOS[idioma].pendiente;
}
/** @param {HechoCatalogo} hecho @param {IdiomaPlan} idioma */
function horasPublicadas(hecho, idioma) {
  return hecho.motivo === 'conocido' && typeof hecho.valor === 'number'
    ? `${hecho.valor} h`
    : ROTULOS[idioma].pendiente;
}
/** @param {HechoCatalogo} hecho @param {IdiomaPlan} idioma */
function registroPublicado(hecho, idioma) {
  const t = ROTULOS[idioma];
  if (hecho.motivo !== 'conocido' || typeof hecho.valor !== 'boolean') {
    return t.pendiente;
  }
  return hecho.valor ? t.si : t.no;
}
/** @param {HechoCatalogo} hecho @param {IdiomaPlan} idioma */
function calendarioPublicado(hecho, idioma) {
  return hecho.motivo === 'conocido' && esCalendario(hecho.valor)
    ? periodo(hecho.valor, idioma)
    : ROTULOS[idioma].sinFechas;
}
/** @param {OpcionPlan} opcion @param {IdiomaPlan} idioma */
function modalidadConHorario(opcion, idioma) {
  const h = opcion.oferta.hechos;
  const modalidad = modalidadPublicada(h.modalidad, idioma);
  if (ritmoGeneralHpLife(opcion)) {
    const ritmo = elector(idioma)(
      'A tu ritmo, según el proveedor',
      'Al teu ritme, segons el proveïdor',
      'At your own pace, according to the provider',
    );
    return `${modalidad} · ${ritmo}`;
  }
  if (h.sincronia.motivo !== 'conocido') {
    return modalidad;
  }
  return `${modalidad} · ${modalidadPublicada(h.sincronia, idioma)}`;
}
/** @param {OpcionPlan} opcion @param {IdiomaPlan} idioma */
function contenidoObservado(opcion, idioma) {
  const cantidad = objetivosDeOpcion(opcion).length;
  return cantidad ? `${cantidad} ${ROTULOS[idioma].objetivos}` : ROTULOS[idioma].sinFicha;
}
/** Una sesión iniciada no demuestra cierre de matrícula ni impide incorporarse.
 * @param {OpcionPlan} opcion */
function sesionesEmpezadas(opcion) {
  const h = opcion.oferta.hechos.calendario_formacion;
  if (h.motivo !== 'conocido' || !esCalendario(h.valor) || h.valor.tipo !== 'sesiones') {
    return false;
  }
  return h.valor.sesiones.some((p) => p.inicio !== null && Date.parse(p.inicio) < Date.now());
}
/** Cada fila con su texto; `idioma` solo aparece cuando el valor está en otro idioma que el del plan.
 * @param {OpcionPlan} opcion @param {IdiomaPlan} idioma @returns {{campo:string,valor:string,idioma?:string}[]} */
export function metadatosDeOpcion(opcion, idioma) {
  const t = ROTULOS[idioma];
  const h = opcion.oferta.hechos;
  const filas = [
    { campo: t.idioma, valor: idiomasDeOferta(opcion.oferta, idioma) },
    { campo: t.modalidad, valor: modalidadConHorario(opcion, idioma) },
    { campo: t.horas, valor: horasPublicadas(h.horas_publicadas, idioma) },
    { campo: t.nivel, valor: nivelDeOpcion(opcion, idioma) },
    {
      campo: elector(idioma)('Base de la indicación de nivel', 'Base de la indicació de nivell', 'Basis for the level'),
      valor: explicacionDeNivel(opcion, idioma),
      ...(idiomaDeLaRevision(idioma) === idioma ? {} : { idioma: idiomaDeLaRevision(idioma) }),
    },
    { campo: t.calendario, valor: calendarioPublicado(h.calendario_formacion, idioma) },
    { campo: t.registro, valor: registroPublicado(h.requiere_registro_previo, idioma) },
    {
      campo: t.coste,
      valor:
        h.coste_formacion_tipo.motivo === 'conocido' && h.coste_formacion_tipo.valor === 'gratis_formacion'
          ? t.gratuito
          : t.pendiente,
    },
    { campo: t.contenido, valor: contenidoObservado(opcion, idioma) },
    { campo: t.requisitos, valor: requisitosDeOpcion(opcion).length ? t.conRequisitos : t.sinRequisitos },
    { campo: t.comprobado, valor: opcion.oferta.comprobado_el },
  ];
  if (h.calendario_aula.motivo === 'conocido' && esCalendario(h.calendario_aula.valor)) {
    filas.push({ campo: t.acceso, valor: periodo(h.calendario_aula.valor, idioma) });
  }
  if (sesionesEmpezadas(opcion)) {
    filas.push({ campo: t.aviso, valor: t.empezado });
  }
  return filas;
}

/** @param {OpcionPlan} opcion @param {IdiomaPlan} idioma */
export function nivelDeOpcion(opcion, idioma) {
  const nivel = metadatosClasificados(opcion.oferta).nivel;
  const valores = {
    es: { inicial: 'Inicial', intermedio: 'Intermedio', avanzado: 'Avanzado' },
    ca: { inicial: 'Inicial', intermedio: 'Intermedi', avanzado: 'Avançat' },
    en: { inicial: 'Beginner', intermedio: 'Intermediate', avanzado: 'Advanced' },
  };
  const l = elector(idioma);
  if (nivel.valor === null) {
    return l('Nivel por confirmar', 'Nivell per confirmar', 'Level to be confirmed');
  }
  const origenes = {
    es: { fuente: 'publicado por la fuente', faro: 'orientación de Lightkeeper', 'por-confirmar': 'por confirmar' },
    ca: { fuente: 'publicat per la font', faro: 'orientació de Lightkeeper', 'por-confirmar': 'per confirmar' },
    en: { fuente: 'published by the source', faro: 'guidance from Lightkeeper', 'por-confirmar': 'to be confirmed' },
  };
  let origen = origenes[idioma][nivel.origen];
  if (nivel.evidencia?.naturaleza === 'extracto_derivado_historico') {
    origen = l('extracto conservado', 'extracte conservat', 'archived excerpt');
  } else if (nivel.origen === 'fuente' && nivel.alcance === 'actividad') {
    origen = l('publicado para la actividad', 'publicat per a l’activitat', 'published for the activity');
  }
  return `${valores[idioma][nivel.valor]} · ${origen}`;
}
/** @param {OpcionPlan} opcion @param {IdiomaPlan} idioma */
export function resumenDeOpcion(opcion, idioma) {
  return `${nivelDeOpcion(opcion, idioma)} · ${idiomasDeOferta(opcion.oferta, idioma)}`;
}
/** Distingue convocatorias del mismo programa sin mezclar sus fechas ni identidades.
 * @param {OpcionPlan} opcion @param {IdiomaPlan} idioma */
export function convocatoriaDeOpcion(opcion, idioma) {
  if (opcion.oferta.unidad.tipo !== 'edicion') {
    return '';
  }
  const rotulo = elector(idioma)('Convocatoria', 'Convocatòria', 'Course run');
  const h = opcion.oferta.hechos.calendario_formacion;
  const fechas = calendarioPublicado(h, idioma);
  return `${rotulo} · ${fechas}`;
}
/** Condiciones informativas o todavía sin revisión específica: se leen, sin casilla inventada.
 * @param {OpcionPlan} opcion @param {IdiomaPlan} idioma */
export function informacionDeRequisitos(opcion, idioma) {
  return afirmacionesUtilizables(opcion, 'requisito_entrada')
    .filter((a) => !requisitoEditorial(opcion.oferta.unidad.programa_id, a, idioma))
    .map((a) => a.descripcion ?? '');
}

/** El idioma en que se da la revisión editorial del catálogo: solo existe en castellano y catalán, así que en inglés
 * se da la castellana y quien la pinta la marca con ese `lang`.
 * @param {IdiomaPlan} idioma @returns {'es'|'ca'} */
export function idiomaDeLaRevision(idioma) {
  return idioma === 'en' ? 'es' : idioma;
}
/** Conserva las limitaciones de la declaración, incluidas capturas históricas y orientaciones de Lightkeeper.
 * @param {OpcionPlan} opcion @param {IdiomaPlan} idioma */
export function explicacionDeNivel(opcion, idioma) {
  return metadatosClasificados(opcion.oferta).nivel.motivo[idiomaDeLaRevision(idioma)];
}
