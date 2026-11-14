// Generado desde src/administracion/estado-activacion.js; no editar esta copia.
/** Registro observado de activación; no acredita qué versión está sirviendo ahora el alojamiento. */
import { esEnteroTrabajo, exigirTrabajo, leerReferenciaTrabajo, objetoTrabajo } from './estado-trabajos.js';

/**
 * @typedef {'reservada'|'preparada'|'subiendo'|'subida'|'promoviendo'|'confirmada'|'rechazada'} FaseActivacion
 * @typedef {'candidato_no_verificable'|'despliegue_no_admitido'|null} ErrorActivacionObservada
 * @typedef {Readonly<{solicitudId:string,revisionReserva:number,fase:FaseActivacion,creadoEn:number,actualizadoEn:number,versionId:string|null,deploymentId:string|null,error:ErrorActivacionObservada}>} ActivacionObservada
 * @typedef {Readonly<{version:1,revision:number,ultimaActivacion:ActivacionObservada|null}>} EstadoActivacion
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** @type {readonly FaseActivacion[]} */
const FASES = ['reservada', 'preparada', 'subiendo', 'subida', 'promoviendo', 'confirmada', 'rechazada'];
/** @param {unknown} entrada @returns {string|null} */
function idVersion(entrada) {
  exigirTrabajo(entrada === null || (typeof entrada === 'string' && UUID.test(entrada)));
  return entrada;
}
/** @param {unknown} entrada @returns {ActivacionObservada} */
function leerActivacion(entrada) {
  const o = objetoTrabajo(
    entrada,
    'actualizadoEn,creadoEn,deploymentId,error,fase,revisionReserva,solicitudId,versionId',
  );
  const referencia = leerReferenciaTrabajo({ solicitudId: o.solicitudId, revisionReserva: o.revisionReserva });
  exigirTrabajo(esEnteroTrabajo(o.creadoEn) && esEnteroTrabajo(o.actualizadoEn) && o.actualizadoEn >= o.creadoEn);
  const fase = FASES.find((valor) => valor === o.fase);
  exigirTrabajo(fase !== undefined);
  const versionId = idVersion(o.versionId),
    deploymentId = idVersion(o.deploymentId);
  exigirTrabajo(o.error === null || o.error === 'candidato_no_verificable' || o.error === 'despliegue_no_admitido');
  exigirTrabajo((versionId !== null) === (fase === 'subida' || fase === 'promoviendo' || fase === 'confirmada'));
  exigirTrabajo((deploymentId !== null) === (fase === 'confirmada'));
  exigirTrabajo((o.error !== null) === (fase === 'rechazada'));
  return Object.freeze({
    ...referencia,
    fase,
    creadoEn: o.creadoEn,
    actualizadoEn: o.actualizadoEn,
    versionId,
    deploymentId,
    error: o.error,
  });
}
/** Copia cerrada e inmutable; las revisiones de trabajo y activación pertenecen a registros distintos. */
/** @param {unknown} entrada @returns {EstadoActivacion} */
export function leerEstadoActivacion(entrada) {
  const o = objetoTrabajo(entrada, 'revision,ultimaActivacion,version');
  exigirTrabajo(o.version === 1 && esEnteroTrabajo(o.revision));
  exigirTrabajo(o.ultimaActivacion === null ? o.revision === 0 : o.revision > 0);
  return Object.freeze({
    version: 1,
    revision: o.revision,
    ultimaActivacion: o.ultimaActivacion === null ? null : leerActivacion(o.ultimaActivacion),
  });
}
