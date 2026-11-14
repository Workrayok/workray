// Generado desde src/administracion/vigilante-panel.js; no editar esta copia.
/** Contrato acotado de la presentación; no contiene soportes, referencias ni huellas. */
import { accion, esEnteroTrabajo, exigirTrabajo, objetoTrabajo } from './estado-trabajos.js';

/** @typedef {Readonly<{id:number,clave:string,estado:'incidencia'|'conforme',motivo:string,observadoEn:number,evaluadoEn:number,origen:'recibo'|'lectura-local'|'no-registrado'}>} FilaVigilantePanel */
/** @typedef {Readonly<{clave:string,estado:'incidencia'|'conforme',motivo:string,observadoEn:number}>} AreaVigilantePanel */
/** @typedef {Readonly<{estado:'despacho-incierto'|'despachado'|'terminado',accion:import('./estado-trabajos.js').AccionActualizacion,creadoEn:number,actualizadoEn:number,resultado:'validado'|'sin-pendientes'|'rechazado'|'despacho-rechazado'|'retirado'|'ejecucion-sin-recibo'|null}>} UltimoTrabajoVigilante */
/** @typedef {Readonly<{areas:readonly AreaVigilantePanel[],version:1,origenDatos:'recibo'|'lectura-local',evaluadoEn:number,pulsoContinuo:'no-instrumentado',entregaActiva:'sin-observacion-actual',revision:number,incidencias:readonly FilaVigilantePanel[],fechaDatos:readonly Readonly<{fuente:string,fecha:string|null}>[],ultimoTrabajo:UltimoTrabajoVigilante|null}>} VigilantePanel */
/** @typedef {Readonly<{version:1,revision:number,decisiones:readonly FilaVigilantePanel[],siguiente:number|null}>} HistorialVigilantePanel */
export const LIMITE_PAGINA_VIGILANTE = 50;
const MAX_INCIDENCIAS = 256;
const MAX_FUENTES = 64;
const MOTIVOS = new Set([
  'sin_trabajo_reservado',
  'trabajo_terminado_sin_resultado_admitido',
  'trabajo_terminado',
  'inicio_no_confirmado',
  'inicio_confirmado_sin_cierre',
  'evento_esperado_sin_registro',
  'sin_evento_vencido',
  'sin_observacion_correlacionada',
  'lectura_local_no_disponible',
  'observacion_de_mantenimiento_antigua',
  'observacion_disponible',
  'lectura_local_disponible',
  'legado_sin_comprobaciones_por_conjunto',
  'contrato_con_comprobaciones',
  'comprobacion_sin-observacion',
  'comprobacion_vencida',
  'comprobacion_comprobada',
  'mantenimiento_incidencia',
  'mantenimiento_atencion',
  'mantenimiento_comprobada',
  'mantenimiento_local',
]);
/** @param {unknown} entrada @returns {FilaVigilantePanel} */
export function leerFilaVigilantePanel(entrada) {
  const o = objetoTrabajo(entrada, 'clave,estado,evaluadoEn,id,motivo,observadoEn,origen');
  exigirTrabajo(
    esEnteroTrabajo(o.id) && o.id > 0 && typeof o.clave === 'string' && /^[a-z][a-z0-9:_-]{0,127}$/.test(o.clave),
  );
  exigirTrabajo(
    (o.estado === 'incidencia' || o.estado === 'conforme') && typeof o.motivo === 'string' && MOTIVOS.has(o.motivo),
  );
  exigirTrabajo(esEnteroTrabajo(o.observadoEn) && esEnteroTrabajo(o.evaluadoEn) && o.observadoEn <= o.evaluadoEn);
  exigirTrabajo(o.origen === 'recibo' || o.origen === 'lectura-local' || o.origen === 'no-registrado');
  return Object.freeze({
    id: o.id,
    clave: o.clave,
    estado: o.estado,
    motivo: o.motivo,
    observadoEn: o.observadoEn,
    evaluadoEn: o.evaluadoEn,
    origen: o.origen,
  });
}
/** @param {unknown[]} entrada @param {number} evaluadoEn @returns {AreaVigilantePanel[]} */
function leerAreas(entrada, evaluadoEn) {
  return entrada.map((entrada) => {
    const a = objetoTrabajo(entrada, 'clave,estado,motivo,observadoEn');
    exigirTrabajo(typeof a.clave === 'string' && /^[a-z][a-z0-9:_-]{0,127}$/.test(a.clave));
    exigirTrabajo(
      (a.estado === 'incidencia' || a.estado === 'conforme') && typeof a.motivo === 'string' && MOTIVOS.has(a.motivo),
    );
    exigirTrabajo(esEnteroTrabajo(a.observadoEn) && a.observadoEn <= evaluadoEn);
    return Object.freeze({ clave: a.clave, estado: a.estado, motivo: a.motivo, observadoEn: a.observadoEn });
  });
}
/** @param {unknown[]} entrada */
function leerFechas(entrada) {
  return entrada.map((entrada) => {
    const f = objetoTrabajo(entrada, 'fecha,fuente');
    exigirTrabajo(typeof f.fuente === 'string' && /^[a-z][a-z0-9_-]{0,127}$/.test(f.fuente));
    exigirTrabajo(
      f.fecha === null ||
        (typeof f.fecha === 'string' &&
          /^\d{4}-\d\d-\d\d$/.test(f.fecha) &&
          Number.isFinite(Date.parse(f.fecha)) &&
          new Date(f.fecha).toISOString().slice(0, 10) === f.fecha),
    );
    return Object.freeze({ fuente: f.fuente, fecha: f.fecha });
  });
}
/** @param {unknown} entrada @returns {UltimoTrabajoVigilante|null} */
function leerUltimoTrabajo(entrada) {
  if (entrada === null) {
    return null;
  }
  const o = objetoTrabajo(entrada, 'accion,actualizadoEn,creadoEn,estado,resultado');
  exigirTrabajo(o.estado === 'despacho-incierto' || o.estado === 'despachado' || o.estado === 'terminado');
  exigirTrabajo(
    accion(o.accion) &&
      esEnteroTrabajo(o.creadoEn) &&
      esEnteroTrabajo(o.actualizadoEn) &&
      o.actualizadoEn >= o.creadoEn,
  );
  exigirTrabajo(
    o.resultado === null ||
      o.resultado === 'validado' ||
      o.resultado === 'sin-pendientes' ||
      o.resultado === 'rechazado' ||
      o.resultado === 'despacho-rechazado' ||
      o.resultado === 'retirado' ||
      o.resultado === 'ejecucion-sin-recibo',
  );
  return Object.freeze({
    estado: o.estado,
    accion: o.accion,
    creadoEn: o.creadoEn,
    actualizadoEn: o.actualizadoEn,
    resultado: o.resultado,
  });
}
/** @param {unknown} entrada @returns {VigilantePanel} */
export function leerVigilantePanel(entrada) {
  const o = objetoTrabajo(
    entrada,
    'areas,entregaActiva,evaluadoEn,fechaDatos,incidencias,origenDatos,pulsoContinuo,revision,ultimoTrabajo,version',
  );
  exigirTrabajo(
    o.version === 1 &&
      (o.origenDatos === 'recibo' || o.origenDatos === 'lectura-local') &&
      esEnteroTrabajo(o.evaluadoEn) &&
      esEnteroTrabajo(o.revision),
  );
  exigirTrabajo(o.pulsoContinuo === 'no-instrumentado' && o.entregaActiva === 'sin-observacion-actual');
  exigirTrabajo(
    Array.isArray(o.incidencias) &&
      o.incidencias.length <= MAX_INCIDENCIAS &&
      Array.isArray(o.fechaDatos) &&
      o.fechaDatos.length <= MAX_FUENTES,
  );
  exigirTrabajo(Array.isArray(o.areas) && o.areas.length <= MAX_INCIDENCIAS);
  const areas = leerAreas(o.areas, o.evaluadoEn);
  const incidencias = o.incidencias.map(leerFilaVigilantePanel);
  const evaluadoEn = o.evaluadoEn;
  exigirTrabajo(incidencias.every((i) => i.estado === 'incidencia' && i.evaluadoEn <= evaluadoEn));
  const fechaDatos = leerFechas(o.fechaDatos);
  return Object.freeze({
    version: 1,
    origenDatos: o.origenDatos,
    evaluadoEn: o.evaluadoEn,
    pulsoContinuo: o.pulsoContinuo,
    entregaActiva: o.entregaActiva,
    revision: o.revision,
    incidencias,
    areas,
    fechaDatos,
    ultimoTrabajo: leerUltimoTrabajo(o.ultimoTrabajo),
  });
}
/** @param {unknown} entrada @returns {HistorialVigilantePanel} */
export function leerHistorialVigilantePanel(entrada) {
  const o = objetoTrabajo(entrada, 'decisiones,revision,siguiente,version');
  exigirTrabajo(
    o.version === 1 &&
      esEnteroTrabajo(o.revision) &&
      Array.isArray(o.decisiones) &&
      o.decisiones.length <= LIMITE_PAGINA_VIGILANTE,
  );
  exigirTrabajo(o.siguiente === null || (esEnteroTrabajo(o.siguiente) && o.siguiente > 0));
  const decisiones = o.decisiones.map(leerFilaVigilantePanel);
  exigirTrabajo(decisiones.every((d, i) => i === 0 || d.id > (decisiones[i - 1]?.id ?? 0)));
  exigirTrabajo(
    o.siguiente === null || (decisiones.length > 0 && o.siguiente === decisiones[decisiones.length - 1]?.id),
  );
  return Object.freeze({ version: 1, revision: o.revision, decisiones, siguiente: o.siguiente });
}
