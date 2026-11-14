import { texto as textoPanel } from '../scripts/textos.js';
import { detallesDelRegistro } from './estado-visible-panel.js';
/** El trabajo construye un candidato: su resultado no acredita activación ni cobertura de todas las fuentes. */
/** @typedef {import('../../src/administracion/trabajos.ts').EstadoTrabajos} EstadoTrabajos */
/** @typedef {import('../../src/administracion/trabajos.ts').TrabajoActualizacion} TrabajoActualizacion */

/** @param {EstadoTrabajos|null} trabajos */
export function trabajoPendiente(trabajos) {
  return Boolean(trabajos?.ultimoTrabajo && trabajos.ultimoTrabajo.estado !== 'terminado');
}

/** @param {TrabajoActualizacion} trabajo @returns {string} */
function resultadoDelTrabajo(trabajo) {
  if (trabajo.estado === 'despacho-incierto') {
    return textoPanel('panel.trabajo.solicitada-incierta');
  }
  if (trabajo.estado === 'despachado') {
    return textoPanel('panel.trabajo.en-curso');
  }
  const resultados = {
    validado: textoPanel('panel.trabajo.resultado.validado'),
    'sin-pendientes': textoPanel('panel.trabajo.resultado.sin-pendientes'),
    rechazado: textoPanel('panel.trabajo.resultado.rechazado'),
    'despacho-rechazado': textoPanel('panel.trabajo.resultado.despacho-rechazado'),
    retirado: textoPanel('panel.trabajo.resultado.retirado'),
    'ejecucion-sin-recibo': textoPanel('panel.trabajo.resultado.ejecucion-sin-recibo'),
  };
  return trabajo.resultado ? resultados[trabajo.resultado.resultado] : textoPanel('panel.trabajo.sin-resultado');
}

/** @param {HTMLElement} destino @param {string} texto */
function parrafo(destino, texto) {
  const nodo = document.createElement('p');
  nodo.textContent = texto;
  destino.append(nodo);
}

function fechaTrabajo(/** @type {number} */ instante) {
  const fecha = new Date(instante);
  return Number.isNaN(fecha.getTime()) ? textoPanel('panel.fecha-no-representable') : fecha.toISOString();
}

/** @param {HTMLElement} destino @param {EstadoTrabajos|null} trabajos */
export function mostrarEstadoTrabajos(destino, trabajos) {
  destino.replaceChildren();
  if (!trabajos) {
    parrafo(destino, textoPanel('panel.trabajo.consulta-inicial'));
    return;
  }
  const trabajo = trabajos.ultimoTrabajo;
  if (!trabajo) {
    parrafo(destino, textoPanel('panel.trabajo.sin-trabajos'));
    return;
  }
  parrafo(destino, resultadoDelTrabajo(trabajo));
  const { resultado, ...campos } = trabajo;
  const detalle = detallesDelRegistro(destino, { revision: trabajos.revision, ...campos, ...resultado });
  parrafo(detalle, textoPanel('panel.solicitud-id', { v0: trabajo.solicitudId }));
  const acciones = {
    'actualizar-datos': textoPanel('panel.trabajos.buscar'),
    'reintentar-pendientes': textoPanel('panel.trabajos.reintentar'),
    'comprobar-programada': textoPanel('panel.trabajo.programada'),
  };
  parrafo(
    detalle,
    textoPanel('panel.trabajo.fecha-solicitud', { v0: acciones[trabajo.accion], v1: fechaTrabajo(trabajo.creadoEn) }),
  );
  if (trabajo.resultado) {
    parrafo(detalle, textoPanel('panel.trabajo.finalizada', { v0: trabajo.resultado.terminadoEn }));
    const errores = {
      actualizacion_no_completada: textoPanel('panel.trabajo.error.actualizacion_no_completada'),
      actualizacion_no_admitida: textoPanel('panel.trabajo.error.actualizacion_no_admitida'),
      candidato_no_verificable: textoPanel('panel.trabajo.error.candidato_no_verificable'),
    };
    if (trabajo.resultado.error) {
      parrafo(destino, errores[trabajo.resultado.error]);
    }
  }
}
