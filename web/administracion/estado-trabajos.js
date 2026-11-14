// Generado desde src/administracion/estado-trabajos.js; no editar esta copia.
/** Contrato público de seguimiento; leer un resultado no activa ninguna generación. */
/**
 * @typedef {'actualizar-datos'|'reintentar-pendientes'|'comprobar-programada'} AccionActualizacion
 * @typedef {Readonly<{solicitudId:string,revisionReserva:number}>} ReferenciaTrabajo
 * @typedef {'actualizacion_no_completada'|'actualizacion_no_admitida'|'candidato_no_verificable'|null} ErrorTrabajo
 * @typedef {Readonly<{resultado:'validado'|'sin-pendientes'|'rechazado'|'despacho-rechazado'|'retirado'|'ejecucion-sin-recibo',veredicto:'verde'|'ámbar'|'rojo'|null,terminadoEn:string,huellaPaquete:string|null,error:ErrorTrabajo}>} ResultadoTrabajo
 * @typedef {Readonly<ReferenciaTrabajo & {accion:AccionActualizacion,revisionBase:number,creadoEn:number,actualizadoEn:number,estado:'despacho-incierto'|'despachado'|'terminado',runId:string|null,runAttempt:'1',resultado:ResultadoTrabajo|null}>} TrabajoActualizacion
 * @typedef {Readonly<{version:1,revision:number,ultimoTrabajo:TrabajoActualizacion|null}>} EstadoTrabajos
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
/** @param {unknown} valor @returns {valor is string} */
export function esIdSolicitudTrabajo(valor) {
  return typeof valor === 'string' && UUID.test(valor);
}
/** @type {readonly ErrorTrabajo[]} */
const ERRORES = ['actualizacion_no_completada', 'actualizacion_no_admitida', 'candidato_no_verificable', null];
/** Margen entre reloj remoto y local; nunca se adelanta el reloj durable al instante del recibo. */
export const MARGEN_RELOJ_GITHUB_MS = 30_000;
const MS_SEGUNDO = 1000;
/** @param {boolean} condicion @returns {asserts condicion} */
export function exigirTrabajo(condicion) {
  if (!condicion) {
    throw new Error('Estado de actualización no válido');
  }
}
/** @param {unknown} valor @returns {valor is number} */
export function esEnteroTrabajo(valor) {
  return typeof valor === 'number' && Number.isSafeInteger(valor) && valor >= 0;
}
/** @param {unknown} valor @returns {valor is string} */
export function esIdEjecucion(valor) {
  return (
    typeof valor === 'string' && /^[1-9][0-9]{0,15}$/.test(valor) && BigInt(valor) <= BigInt(Number.MAX_SAFE_INTEGER)
  );
}
/** Descriptores propios antes de leer: no ejecuta accesores ni normaliza prototipos ajenos. */
/** @param {unknown} entrada @param {string} campos @returns {Record<string, unknown>} */
export function objetoTrabajo(entrada, campos) {
  exigirTrabajo(entrada !== null && typeof entrada === 'object' && !Array.isArray(entrada));
  exigirTrabajo([Object.prototype, null].includes(Object.getPrototypeOf(entrada)));
  exigirTrabajo(Object.getOwnPropertySymbols(entrada).length === 0);
  exigirTrabajo(Object.getOwnPropertyNames(entrada).sort().join(',') === campos);
  /** @type {Record<string, unknown>} */
  const copia = {};
  for (const clave of Object.getOwnPropertyNames(entrada)) {
    const descriptor = Object.getOwnPropertyDescriptor(entrada, clave);
    exigirTrabajo(descriptor !== undefined && 'value' in descriptor && descriptor.enumerable === true);
    Object.defineProperty(copia, clave, { value: descriptor.value, enumerable: true });
  }
  return copia;
}
/** @param {unknown} valor @returns {valor is Exclude<AccionActualizacion, 'comprobar-programada'>} */
export function accionManual(valor) {
  return valor === 'actualizar-datos' || valor === 'reintentar-pendientes';
}
/** @param {unknown} valor @returns {valor is AccionActualizacion} */
export function accion(valor) {
  return accionManual(valor) || valor === 'comprobar-programada';
}
/** @param {unknown} entrada @returns {ReferenciaTrabajo} */
export function leerReferenciaTrabajo(entrada) {
  const o = objetoTrabajo(entrada, 'revisionReserva,solicitudId');
  exigirTrabajo(esIdSolicitudTrabajo(o.solicitudId));
  exigirTrabajo(esEnteroTrabajo(o.revisionReserva) && o.revisionReserva > 0);
  return Object.freeze({ solicitudId: o.solicitudId, revisionReserva: o.revisionReserva });
}
/** @param {unknown} valor @returns {number} */
export function instanteRecibo(valor) {
  exigirTrabajo(typeof valor === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(valor));
  const ms = Date.parse(valor);
  exigirTrabajo(esEnteroTrabajo(ms) && new Date(ms).toISOString() === valor.replace('Z', '.000Z'));
  return ms;
}
/** @param {string} terminadoEn @param {number} creadoEn @param {number} recibidoEn @returns {boolean} */
export function tiempoReciboAdmitido(terminadoEn, creadoEn, recibidoEn) {
  const terminado = instanteRecibo(terminadoEn);
  return (
    terminado >= Math.floor(creadoEn / MS_SEGUNDO) * MS_SEGUNDO - MARGEN_RELOJ_GITHUB_MS &&
    terminado <= recibidoEn + MARGEN_RELOJ_GITHUB_MS
  );
}
/** @param {unknown} entrada @returns {ResultadoTrabajo} */
export function leerResultado(entrada) {
  const o = objetoTrabajo(entrada, 'error,huellaPaquete,resultado,terminadoEn,veredicto');
  instanteRecibo(o.terminadoEn);
  exigirTrabajo(typeof o.terminadoEn === 'string');
  exigirTrabajo(o.veredicto === null || o.veredicto === 'verde' || o.veredicto === 'ámbar' || o.veredicto === 'rojo');
  exigirTrabajo(
    o.huellaPaquete === null || (typeof o.huellaPaquete === 'string' && /^[0-9a-f]{16}$/.test(o.huellaPaquete)),
  );
  exigirTrabajo(ERRORES.includes(/** @type {ErrorTrabajo} */ (o.error)));
  if (o.resultado === 'validado') {
    exigirTrabajo(o.veredicto === 'verde' && o.huellaPaquete !== null && o.error === null);
  } else if (
    o.resultado === 'sin-pendientes' ||
    o.resultado === 'despacho-rechazado' ||
    o.resultado === 'retirado' ||
    o.resultado === 'ejecucion-sin-recibo'
  ) {
    exigirTrabajo(o.veredicto === null && o.huellaPaquete === null && o.error === null);
  } else {
    exigirTrabajo(o.resultado === 'rechazado' && o.huellaPaquete === null && o.error !== null);
  }
  return Object.freeze({
    resultado: o.resultado,
    veredicto: o.veredicto,
    terminadoEn: o.terminadoEn,
    huellaPaquete: o.huellaPaquete,
    error: /** @type {ErrorTrabajo} */ (o.error),
  });
}
/** @param {Record<string,unknown>} t @param {ResultadoTrabajo|null} resultado @param {number} creadoEn @param {number} actualizadoEn @returns {TrabajoActualizacion['estado']} */
function estadoDelTrabajo(t, resultado, creadoEn, actualizadoEn) {
  if (t.estado === 'despacho-incierto') {
    exigirTrabajo(t.runId === null && resultado === null);
  } else if (t.estado === 'despachado') {
    exigirTrabajo(t.runId !== null && resultado === null);
  } else {
    exigirTrabajo(t.estado === 'terminado' && resultado !== null);
    exigirTrabajo(tiempoReciboAdmitido(resultado.terminadoEn, creadoEn, actualizadoEn));
    if (resultado.resultado !== 'retirado') {
      exigirTrabajo(resultado.resultado === 'despacho-rechazado' ? t.runId === null : t.runId !== null);
    }
  }
  exigirTrabajo(t.estado === 'despacho-incierto' || t.estado === 'despachado' || t.estado === 'terminado');
  return t.estado;
}
/** @param {Record<string,unknown>} t @param {number} revision @returns {TrabajoActualizacion} */
export function leerTrabajoBase(t, revision) {
  const referencia = leerReferenciaTrabajo({ solicitudId: t.solicitudId, revisionReserva: t.revisionReserva });
  exigirTrabajo(accion(t.accion) && esEnteroTrabajo(t.revisionBase));
  exigirTrabajo(t.revisionBase + 1 === referencia.revisionReserva && referencia.revisionReserva <= revision);
  exigirTrabajo(esEnteroTrabajo(t.creadoEn) && esEnteroTrabajo(t.actualizadoEn) && t.actualizadoEn >= t.creadoEn);
  exigirTrabajo(t.runAttempt === '1' && (t.runId === null || esIdEjecucion(t.runId)));
  const resultado = t.resultado === null ? null : leerResultado(t.resultado);
  const estado = estadoDelTrabajo(t, resultado, t.creadoEn, t.actualizadoEn);
  return Object.freeze({
    ...referencia,
    accion: t.accion,
    revisionBase: t.revisionBase,
    creadoEn: t.creadoEn,
    actualizadoEn: t.actualizadoEn,
    estado,
    runId: t.runId,
    runAttempt: '1',
    resultado,
  });
}
/** @param {unknown} entrada @param {number} revision @returns {TrabajoActualizacion} */
function leerTrabajoPublico(entrada, revision) {
  const t = objetoTrabajo(
    entrada,
    'accion,actualizadoEn,creadoEn,estado,resultado,revisionBase,revisionReserva,runAttempt,runId,solicitudId',
  );
  return leerTrabajoBase(t, revision);
}
/** Copia cerrada e inmutable del estado público, sin contratos de autenticación. */
/** @param {unknown} entrada @returns {EstadoTrabajos} */
export function leerEstadoTrabajos(entrada) {
  const o = objetoTrabajo(entrada, 'revision,ultimoTrabajo,version');
  exigirTrabajo(o.version === 1 && esEnteroTrabajo(o.revision));
  if (o.ultimoTrabajo === null) {
    exigirTrabajo(o.revision === 0);
  }
  return Object.freeze({
    version: 1,
    revision: o.revision,
    ultimoTrabajo: o.ultimoTrabajo === null ? null : leerTrabajoPublico(o.ultimoTrabajo, o.revision),
  });
}
