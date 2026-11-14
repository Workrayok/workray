import { texto as textoPanel } from '../scripts/textos.js';
import { detallesDelRegistro } from './estado-visible-panel.js';

/** Registro de activación observado: no coteja la versión que se sirve actualmente. */
/** @typedef {import('./estado-activacion.js').EstadoActivacion} EstadoActivacion */

/** @param {HTMLElement} destino @param {string} texto */
function parrafo(destino, texto) {
  const nodo = document.createElement('p');
  nodo.textContent = texto;
  destino.append(nodo);
}
/** @param {number} instante */
function fecha(instante) {
  const valor = new Date(instante);
  return Number.isNaN(valor.getTime()) ? textoPanel('panel.fecha-no-representable') : valor.toISOString();
}
/** @param {HTMLElement} destino @param {EstadoActivacion|null} estado */
export function mostrarEstadoActivacion(destino, estado) {
  destino.replaceChildren();
  if (!estado) {
    parrafo(destino, textoPanel('panel.activacion.consulta-inicial'));
    return;
  }
  const activacion = estado.ultimaActivacion;
  if (!activacion) {
    parrafo(destino, textoPanel('panel.activacion.sin-registro'));
    return;
  }
  const fases = {
    reservada: textoPanel('panel.activacion.fase.reservada'),
    preparada: textoPanel('panel.activacion.fase.preparada'),
    subiendo: textoPanel('panel.activacion.fase.subiendo'),
    subida: textoPanel('panel.activacion.fase.subida'),
    promoviendo: textoPanel('panel.activacion.fase.promoviendo'),
    confirmada: textoPanel('panel.activacion.fase.confirmada'),
    rechazada: textoPanel('panel.activacion.fase.rechazada'),
  };
  parrafo(destino, fases[activacion.fase]);
  const detalle = detallesDelRegistro(destino, { revision: estado.revision, ...activacion });
  parrafo(detalle, textoPanel('panel.solicitud-id', { v0: activacion.solicitudId }));
  parrafo(
    detalle,
    textoPanel('panel.activacion.fechas', { v0: fecha(activacion.creadoEn), v1: fecha(activacion.actualizadoEn) }),
  );
  if (activacion.versionId) {
    parrafo(detalle, textoPanel('panel.activacion.version', { v0: activacion.versionId }));
  }
  if (activacion.deploymentId) {
    parrafo(detalle, textoPanel('panel.activacion.despliegue', { v0: activacion.deploymentId }));
  }
  if (activacion.error) {
    const errores = {
      candidato_no_verificable: textoPanel('panel.activacion.error.candidato_no_verificable'),
      despliegue_no_admitido: textoPanel('panel.activacion.error.despliegue_no_admitido'),
    };
    parrafo(destino, errores[activacion.error]);
  }
  parrafo(destino, textoPanel('panel.activacion.limite'));
}
