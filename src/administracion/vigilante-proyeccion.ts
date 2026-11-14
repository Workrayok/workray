/** Proyección deliberadamente pequeña: nunca salen soportes, referencias ni huellas. */

import { leerHistorialVigilantePanel, leerVigilantePanel } from './vigilante-panel.js';
import type { ComprobacionVigilanteSesion, HistorialVigilanteSesion } from './vigilante-resultados.ts';

const MAX_DTO_BYTES = 126_976;
function acotar<T>(valor: T): T {
  if (new TextEncoder().encode(JSON.stringify(valor)).byteLength > MAX_DTO_BYTES) {
    throw new Error('Proyección del vigilante fuera de cota');
  }
  return valor;
}
function proyectarFila(fila: {
  id: number;
  clave: string;
  estado: string;
  motivo: string;
  observadoEn: number;
  evaluadoEn: number;
  origen: string;
}) {
  return {
    id: fila.id,
    clave: fila.clave,
    estado: fila.estado,
    motivo: fila.motivo,
    observadoEn: fila.observadoEn,
    evaluadoEn: fila.evaluadoEn,
    origen: fila.origen,
  };
}
export function proyectarComprobacion(resultado: ComprobacionVigilanteSesion) {
  if (resultado.estado !== 'activa') {
    return resultado;
  }
  const { evaluacion, incidencias, origenDatos, revision } = resultado.vigilante;
  const trabajo = evaluacion.trabajoObservado?.ultimoTrabajo;
  const ultimoTrabajo = trabajo
    ? {
        estado: trabajo.estado,
        accion: trabajo.accion,
        creadoEn: trabajo.creadoEn,
        actualizadoEn: trabajo.actualizadoEn,
        resultado: trabajo.resultado?.resultado ?? null,
      }
    : null;
  return {
    estado: 'activa' as const,
    sesion: resultado.sesion,
    vigilante: acotar(
      leerVigilantePanel({
        version: 1,
        origenDatos,
        evaluadoEn: evaluacion.evaluadoEn,
        pulsoContinuo: evaluacion.pulsoContinuo,
        entregaActiva: evaluacion.entregaActiva,
        revision,
        incidencias: incidencias.map(proyectarFila),
        areas: evaluacion.decisiones.map(({ clave, estado, motivo, observadoEn }) => ({
          clave,
          estado,
          motivo,
          observadoEn,
        })),
        fechaDatos: evaluacion.fechaDatos,
        ultimoTrabajo,
      }),
    ),
  };
}
export function proyectarHistorial(resultado: HistorialVigilanteSesion) {
  if (resultado.estado !== 'activa') {
    return resultado;
  }
  const { revision, decisiones, siguiente } = resultado.historial;
  return {
    estado: 'activa' as const,
    sesion: resultado.sesion,
    historial: acotar(
      leerHistorialVigilantePanel({
        version: 1,
        revision,
        decisiones: decisiones.map(proyectarFila),
        siguiente,
      }),
    ),
  };
}
