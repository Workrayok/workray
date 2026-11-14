/** Watermark único, en la misma transacción que construcción y activación. Nunca recupera permiso de despacho. */
import type { ConfianzaOidcGitHub } from '../../administracion/oidc-github.ts';
import {
  type ResultadoReservaTrabajoProgramado,
  type SolicitudTrabajoProgramado,
  VENTANA_TRABAJO_PROGRAMADO_MS,
} from '../../administracion/programacion-trabajos.ts';
import { esEnteroTrabajo, estadoPublicoTrabajos, exigirTrabajo, objetoTrabajo } from '../../administracion/trabajos.ts';
import { leerActivacionSqlite } from './activacion-sqlite.ts';
import type { SqlAccesoPublico } from './sqlite.ts';
import { leerTrabajosSqlite, reservarTrabajoSqlite } from './trabajos-sqlite.ts';

function existeTabla(sql: SqlAccesoPublico): boolean {
  return (
    sql.filas("SELECT name FROM sqlite_master WHERE type='table' AND name='administracion_programacion'").length === 1
  );
}
function leerFila(sql: SqlAccesoPublico, ahora: number) {
  const metadata = sql.filas('SELECT * FROM publico_estado WHERE id=1')[0];
  exigirTrabajo(metadata?.version === 1 && metadata.programacion_panel_version === 1 && existeTabla(sql));
  const filas = sql.filas('SELECT * FROM administracion_programacion');
  exigirTrabajo(filas.length === 1);
  const fila = objetoTrabajo(filas[0], 'evento_en,id,reloj,version');
  exigirTrabajo(fila.id === 1 && fila.version === 1 && esEnteroTrabajo(fila.reloj) && ahora >= fila.reloj);
  exigirTrabajo(esEnteroTrabajo(fila.evento_en) && fila.evento_en <= fila.reloj);
  return { eventoEn: fila.evento_en, reloj: fila.reloj };
}
/** Observa el watermark existente; leer no consume eventos ni acredita un ejecutor vivo. */
export function leerProgramacionSqlite(sql: SqlAccesoPublico, ahora: number) {
  const fila = leerFila(sql, ahora);
  return Object.freeze({
    version: 1 as const,
    ultimoEventoEn: fila.eventoEn === 0 ? null : fila.eventoEn,
    registradoEn: fila.reloj,
  });
}
export function prepararProgramacionSqlite(sql: SqlAccesoPublico, ahora: number): void {
  leerTrabajosSqlite(sql, ahora);
  const metadata = sql.filas('SELECT * FROM publico_estado WHERE id=1')[0];
  exigirTrabajo(metadata?.version === 1);
  if (Object.hasOwn(metadata, 'programacion_panel_version')) {
    leerFila(sql, ahora);
    return;
  }
  exigirTrabajo(!existeTabla(sql));
  sql.ejecutar(
    'ALTER TABLE publico_estado ADD COLUMN programacion_panel_version INTEGER NOT NULL DEFAULT 0 CHECK(programacion_panel_version IN (0,1))',
  );
  sql.ejecutar(`CREATE TABLE administracion_programacion (
    id INTEGER PRIMARY KEY CHECK(id=1), version INTEGER NOT NULL CHECK(version=1),
    evento_en INTEGER NOT NULL, reloj INTEGER NOT NULL) STRICT`);
  sql.ejecutar('INSERT INTO administracion_programacion VALUES (1,1,0,?)', ahora);
  sql.ejecutar('UPDATE publico_estado SET programacion_panel_version=1 WHERE id=1');
}
export function reservarProgramacionSqlite(
  sql: SqlAccesoPublico,
  solicitud: SolicitudTrabajoProgramado,
  confianza: ConfianzaOidcGitHub,
  ahora: number,
): ResultadoReservaTrabajoProgramado {
  const fila = leerFila(sql, ahora);
  exigirTrabajo(solicitud.eventoEn <= ahora);
  const trabajos = leerTrabajosSqlite(sql, ahora);
  const responder = (estado: ResultadoReservaTrabajoProgramado['estado']): ResultadoReservaTrabajoProgramado => ({
    estado,
    trabajos: estadoPublicoTrabajos(trabajos),
  });
  if (solicitud.eventoEn <= fila.eventoEn) {
    return responder('repetida');
  }
  // Los ticks omitidos se consumen también. Un error posterior revierte watermark y reserva juntos.
  sql.ejecutar('UPDATE administracion_programacion SET evento_en=?,reloj=? WHERE id=1', solicitud.eventoEn, ahora);
  if (ahora - solicitud.eventoEn > VENTANA_TRABAJO_PROGRAMADO_MS) {
    return responder('omitida-tardia');
  }
  const activacion = leerActivacionSqlite(sql, ahora).ultimaActivacion;
  if (activacion && activacion.fase !== 'confirmada' && activacion.fase !== 'rechazada') {
    return responder('omitida-candidato');
  }
  const ultimo = trabajos.ultimoTrabajo;
  if (ultimo && ultimo.estado !== 'terminado') {
    return responder('omitida-ocupado');
  }
  if (
    ultimo?.resultado?.resultado === 'validado' &&
    (!activacion || JSON.stringify(activacion.trabajo) !== JSON.stringify(ultimo))
  ) {
    return responder('omitida-candidato');
  }
  const reserva = reservarTrabajoSqlite(
    sql,
    {
      solicitudId: crypto.randomUUID(),
      accion: 'comprobar-programada',
      revisionEsperada: trabajos.revision,
    },
    confianza,
    ahora,
  );
  exigirTrabajo(reserva.estado === 'nueva');
  return { estado: 'nueva', trabajos: reserva.trabajos };
}
