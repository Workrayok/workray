// Construye el mismo plan para mostrar horarios y guardar las elecciones.
import { idiomaActual, texto } from '../../textos.js';
import { estado } from '../estado.js';
import { crearPlanValidado } from './preferencias-plan.js';
/** @import { SeleccionFormacion, OpcionPlan, PreferenciasSeleccion, Etapa } from '../../../../src/seleccion-formacion/contrato.ts' */
/** @param {{actual:SeleccionFormacion,ia:OpcionPlan,digital:OpcionPlan,preferencias:PreferenciasSeleccion,nivelDigital:Etapa|null,disponibilidad:{dias:number[],minutosPorDia:number,inicio:string}|null,tarea:string}} datos */
export function formarPlan({ actual, ia, digital, preferencias, nivelDigital, disponibilidad, tarea }) {
  if (!disponibilidad) {
    throw new TypeError('Falta la disponibilidad');
  }
  const propia = estado.tareas.find((x) => String(x.id) === tarea);
  const objetivo = propia?.texto ?? texto(`formacion.objetivo.${actual.etapa}`);
  return crearPlanValidado({
    actual,
    ia,
    digital,
    preferencias,
    nivelDigital,
    disponibilidad,
    objetivo,
    idioma: idiomaActual(),
    perfil: estado.ocupacion?.titulo ?? null,
  });
}

/** Conserva las dos elecciones solo si siguen siendo exactamente las mismas en la consulta nueva.
 * @param {SeleccionFormacion} anterior @param {SeleccionFormacion} actual @param {string} ia @param {string} digital
 * @returns {[OpcionPlan,OpcionPlan] | null} */
export function eleccionesVigentes(anterior, actual, ia, digital) {
  const elegidas = (/** @type {SeleccionFormacion} */ s) => [
    s.opciones.ia.find((o) => o.oferta.unidad.id === ia),
    s.opciones.digital.find((o) => o.oferta.unidad.id === digital),
  ];
  const antes = elegidas(anterior);
  const despues = elegidas(actual);
  if (
    !antes[0] ||
    !antes[1] ||
    !despues[0] ||
    !despues[1] ||
    ia === digital ||
    JSON.stringify(antes) !== JSON.stringify(despues)
  ) {
    return null;
  }
  return [despues[0], despues[1]];
}
