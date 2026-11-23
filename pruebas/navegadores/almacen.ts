/** Un SQLite en memoria para el panel de Node; no sustituye sus reglas de dominio. */

import { DatabaseSync } from 'node:sqlite';
import { LIMITES_CONECTIVIDAD } from '../../src/administracion/instituciones.ts';
import { AlmacenSesionPanelSqlite } from '../../src/plataforma/acceso-publico/sesion-sqlite.ts';
import { AlmacenPublicoSqlite, type SqlAccesoPublico } from '../../src/plataforma/acceso-publico/sqlite.ts';

export function crearAlmacen() {
  const db = new DatabaseSync(':memory:');
  const sql: SqlAccesoPublico = {
    filas: (sentencia, ...valores) => db.prepare(sentencia).all(...valores),
    ejecutar: (sentencia, ...valores) => {
      db.prepare(sentencia).run(...valores);
    },
    transaccion: (accion) => {
      db.exec('BEGIN IMMEDIATE');
      try {
        const resultado = accion();
        db.exec('COMMIT');
        return resultado;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
  };
  return {
    publico: new AlmacenPublicoSqlite(sql, { maxClientes: LIMITES_CONECTIVIDAD.instituciones }),
    sesion: new AlmacenSesionPanelSqlite(sql),
    cerrar: () => db.close(),
  };
}
