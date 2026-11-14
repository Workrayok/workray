/** Agenda personal de inicio y revisión; nunca sustituye las fechas ni confirma la admisión del proveedor. */
import { citaDelCurso } from './agenda-calendario.js';
import { evaluarHorarios } from './compatibilidad-horarios.js';
import { crearCronogramaEstudio } from './cronograma-estudio.js';

/** @import { PlanElegido, OpcionPlan } from './contrato.js' */
const MS_DIA = 86_400_000;

/** @param {OpcionPlan} opcion @returns {number|null} */
export function horasPublicadas(opcion) {
  const hecho = opcion.oferta.hechos.horas_publicadas;
  return hecho.motivo === 'conocido' &&
    typeof hecho.valor === 'number' &&
    Number.isFinite(hecho.valor) &&
    hecho.valor > 0
    ? hecho.valor
    : null;
}

/** @param {string} fecha */
function fechaValida(fecha) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
    throw new TypeError('La agenda necesita una fecha de inicio válida');
  }
  const valor = new Date(`${fecha}T12:00:00Z`);
  if (!Number.isFinite(valor.getTime()) || valor.toISOString().slice(0, 10) !== fecha) {
    throw new TypeError('La agenda necesita una fecha de inicio válida');
  }
  return valor;
}

/** @param {string} fecha @param {number} dias */
export function sumarDias(fecha, dias) {
  if (!Number.isSafeInteger(dias) || dias < 0) {
    throw new TypeError('El desplazamiento de la agenda no es válido');
  }
  return new Date(fechaValida(fecha).getTime() + dias * MS_DIA).toISOString().slice(0, 10);
}

/** Inicio de cada curso y revisión de avance, sin presuponer dedicación ni fechas de finalización.
 * @param {PlanElegido} plan
 */
export function crearAgenda(plan) {
  const { inicio } = plan.preferencias;
  fechaValida(inicio);
  /** @type {[number|null,number|null]} */
  const horas = [horasPublicadas(plan.elecciones[0]), horasPublicadas(plan.elecciones[1])];
  const [primera, segunda] = horas;
  const completas = primera !== null && segunda !== null;
  const citaIa = citaDelCurso(plan.elecciones[0], inicio, inicio, plan.confirmadoEl);
  const citaDigital = citaDelCurso(plan.elecciones[1], inicio, inicio, plan.confirmadoEl);
  const horarios = evaluarHorarios(plan);
  const incorporacionPendiente = citaIa.pendiente || citaDigital.pendiente;
  const porConfirmar = incorporacionPendiente || horarios.estado !== 'compatible';
  return {
    ...(plan.disponibilidad ? { cronograma: crearCronogramaEstudio(plan) } : {}),
    inicio,
    horarios,
    horasPublicadas: horas,
    duracionCompleta: completas,
    porConfirmar,
    hitos: [
      { tipo: 'preparar', fecha: inicio, publicada: false },
      { tipo: 'ia', fecha: citaIa.fecha, publicada: citaIa.publicada },
      { tipo: 'digital', fecha: citaDigital.fecha, publicada: citaDigital.publicada },
      { tipo: 'revisar', fecha: null, publicada: false },
    ],
  };
}
