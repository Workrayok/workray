import { crear } from '../../dom.js';
import { elector, fechaDelPlan, fechaOficial, regionDelPlan } from './textos-documento.js';

/** @import { PlanElegido } from './contrato.js' */
/** @typedef {NonNullable<ReturnType<typeof import('./agenda.js').crearAgenda>['cronograma']>} Cronograma */
const MS_DIA = 86_400_000;
const DIAS_INICIALES = 7;
const DIAS_SEMANA = 7;
/** @param {number} minutos */
function duracion(minutos) {
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return [h ? `${h} h` : '', m ? `${m} min` : ''].filter(Boolean).join(' ') || '0 min';
}
/** @typedef {{orden:string,diaMadrid:string,indice:number,oficial:boolean,fecha:string,tiempo:string,minutos:number}} FilaInicial */
/** @param {string|null} fecha @returns {boolean} */
export function horaConZonaValida(fecha) {
  return Boolean(
    fecha &&
      !fecha.endsWith('-00:00') &&
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/.test(fecha) &&
      Number.isFinite(Date.parse(fecha)),
  );
}
/** @param {string} instante */
function diaEnMadrid(instante) {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Madrid',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(instante));
}
/** @param {PlanElegido} plan @param {string|null} fecha */
function sesionFutura(plan, fecha) {
  if (!fecha || !horaConZonaValida(fecha) || !Number.isFinite(Date.parse(plan.confirmadoEl))) {
    return false;
  }
  return diaEnMadrid(fecha) >= plan.preferencias.inicio && Date.parse(fecha) >= Date.parse(plan.confirmadoEl);
}
/** @param {PlanElegido} plan @param {Cronograma} agenda @returns {FilaInicial[]} */
function filasOficiales(plan, agenda) {
  const filas = [];
  const l = elector(plan.idioma);
  for (const sesion of agenda.sesiones) {
    if (!sesionFutura(plan, sesion.inicio)) {
      continue;
    }
    if (!sesion.inicio) {
      continue;
    }
    const sinFin = l('fin por confirmar', 'fi per confirmar', 'end to be confirmed');
    const tiempo = sesion.fin ? `${l('hasta', 'fins a', 'until')} ${fechaOficial(sesion.fin, plan.idioma)}` : sinFin;
    filas.push({
      orden: sesion.inicio,
      diaMadrid: diaEnMadrid(sesion.inicio),
      indice: sesion.indice,
      oficial: true,
      fecha: fechaOficial(sesion.inicio, plan.idioma),
      tiempo,
      minutos: 0,
    });
  }
  return filas;
}
/** @param {PlanElegido} plan @param {Cronograma} agenda @returns {FilaInicial[]} */
function filasIniciales(plan, agenda) {
  const slots = agenda.semanas.flatMap((semana) => semana.slots);
  /** @type {FilaInicial[]} */
  const filas = slots.map((slot) => ({
    orden: slot.fecha,
    diaMadrid: slot.fecha,
    indice: slot.indice,
    oficial: false,
    fecha: fechaDelPlan(slot.fecha, plan.idioma),
    tiempo: duracion(slot.minutos),
    minutos: slot.minutos,
  }));
  filas.push(...filasOficiales(plan, agenda));
  filas.sort((a, b) => {
    const dia = a.diaMadrid.localeCompare(b.diaMadrid);
    if (dia) {
      return dia;
    }
    if (a.oficial && b.oficial) {
      return Date.parse(a.orden) - Date.parse(b.orden) || a.indice - b.indice;
    }
    return Number(a.oficial) - Number(b.oficial) || a.indice - b.indice;
  });
  return filas.filter((fila) => {
    const primero = filas.find((f) => f.indice === fila.indice && f.oficial === fila.oficial)?.diaMadrid;
    return (
      primero &&
      new Date(`${fila.diaMadrid}T12:00:00Z`).getTime() <
        new Date(`${primero}T12:00:00Z`).getTime() + DIAS_INICIALES * MS_DIA
    );
  });
}
/** @param {PlanElegido} plan @param {FilaInicial[]} filas @param {string} dia */
function filaDia(plan, filas, dia) {
  const fecha = new Date(`${dia}T12:00:00Z`);
  const etiqueta = new Intl.DateTimeFormat(regionDelPlan(plan.idioma), {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(fecha);
  const delDia = filas.filter((fila) => fila.diaMadrid === dia);
  const total = delDia.reduce((suma, fila) => suma + fila.minutos, 0);
  const diaSemana = ((fecha.getUTCDay() + DIAS_SEMANA - 1) % DIAS_SEMANA) + 1;
  const capacidad = plan.disponibilidad?.dias.includes(diaSemana) ? plan.disponibilidad.minutosPorDia : 0;
  const encabezado = crear(
    'th',
    { scope: 'row' },
    crear('span', { textContent: etiqueta }),
    crear('small', { className: 'pe-capacidad-dia', textContent: `${duracion(total)} / ${duracion(capacidad)}` }),
  );
  return crear('tr', {}, encabezado, ...[0, 1].map((indice) => celdaCurso(plan, delDia, indice)));
}
/** @param {PlanElegido} plan @param {FilaInicial[]} filas @param {number} indice */
function celdaCurso(plan, filas, indice) {
  return crear(
    'td',
    {},
    ...filas
      .filter((fila) => fila.indice === indice)
      .map((fila) =>
        crear('span', {
          className: `pe-bloque-agenda pe-bloque-${indice}${fila.oficial ? ' pe-bloque-oficial' : ''}`,
          textContent: fila.oficial
            ? `${elector(plan.idioma)('Sesión oficial', 'Sessió oficial', 'Official session')} · ${fila.fecha} · ${fila.tiempo}`
            : fila.tiempo,
        }),
      ),
  );
}
/** Cada fecha aparece una sola vez; las celdas conservan el origen y el tiempo de cada reserva.
 * @param {PlanElegido} plan @param {FilaInicial[]} primeras */
function tablaInicial(plan, primeras) {
  const l = elector(plan.idioma);
  const dias = [...new Set(primeras.map((fila) => fila.diaMadrid))];
  return crear(
    'table',
    { className: 'pe-tabla-agenda' },
    crear(
      'thead',
      {},
      crear(
        'tr',
        {},
        crear('th', { scope: 'col', textContent: l('Fecha', 'Data', 'Date') }),
        ...plan.elecciones.map((_, indice) =>
          crear('th', {
            scope: 'col',
            textContent: `${l('Curso', 'Curs', 'Course')} ${indice + 1}`,
          }),
        ),
      ),
    ),
    crear('tbody', {}, ...dias.map((dia) => filaDia(plan, primeras, dia))),
  );
}
/** @param {PlanElegido} plan @param {Cronograma} agenda */
export function vistaAgendaInicial(plan, agenda) {
  const l = elector(plan.idioma);
  const primeras = filasIniciales(plan, agenda);
  const dudosas = agenda.sesiones.some((sesion) => !horaConZonaValida(sesion.inicio));
  const seccion = crear(
    'section',
    { className: 'pe-arranque' },
    crear('h3', { textContent: l('Tus primeras sesiones', 'Les teves primeres sessions', 'Your first sessions') }),
    crear('p', {
      className: 'pe-nota',
      textContent: l(
        'Primeros siete días de cada curso · En cada fecha: reservas personales mostradas / disponibilidad. Las sesiones oficiales se indican aparte.',
        'Primers set dies de cada curs · A cada data: reserves personals mostrades / disponibilitat. Les sessions oficials s’indiquen a part.',
        'First seven days of each course · For each date: study time shown / time available. Official sessions are listed separately.',
      ),
    }),
  );
  if (dudosas) {
    seccion.append(
      crear('p', {
        className: 'pe-nota',
        textContent: l(
          'Confirma con el proveedor las sesiones sin hora y zona acreditadas.',
          'Confirma amb el proveïdor les sessions sense hora i zona acreditades.',
          'Confirm with the provider any sessions without a stated time and time zone.',
        ),
      }),
    );
  }
  if (!primeras.length) {
    seccion.append(
      crear('p', {
        textContent: l(
          'Consulta el calendario con el proveedor.',
          'Consulta el calendari amb el proveïdor.',
          'Check the calendar with the provider.',
        ),
      }),
    );
    return seccion;
  }
  agregarAgenda(seccion, plan, agenda, primeras);
  return seccion;
}

/** @param {HTMLElement} seccion @param {PlanElegido} plan @param {Cronograma} agenda @param {FilaInicial[]} primeras */
function agregarAgenda(seccion, plan, agenda, primeras) {
  const l = elector(plan.idioma);
  seccion.append(
    crear(
      'div',
      { className: 'pe-leyenda-agenda' },
      ...plan.elecciones.map((opcion, indice) =>
        crear('p', {
          className: `pe-leyenda-${indice}`,
          textContent: `${indice + 1} · ${opcion.oferta.titulo_programa}`,
        }),
      ),
    ),
    tablaInicial(plan, primeras),
  );
  if (agenda.cursos.some((curso) => curso.horasPublicadas === null || curso.provisional)) {
    seccion.append(
      crear('p', {
        className: 'pe-nota',
        textContent: l(
          'Esta agenda cubre el comienzo. Ajústala cuando consultes el programa y la duración.',
          'Aquesta agenda cobreix el començament. Ajusta-la quan consultis el programa i la durada.',
          'This schedule covers the start. Adjust it once you have checked the program and the duration.',
        ),
      }),
    );
  }
}
