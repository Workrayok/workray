import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { AlmacenLimiteContinuoSqlite } from '../../src/plataforma/acceso-publico/limite-continuo-sqlite.ts';
import type { SqlAccesoPublico, ValorSql } from '../../src/plataforma/acceso-publico/sqlite.ts';
import { escribirSinAlarma } from '../ayudas/alarma-durable.ts';

const HUELLA = 64;
const VENTANA = 900_000;
const MAXIMO = 10;
const CUATRO_VENTANAS = 4;
const SEGUNDO = 1000;
function preparar() {
  const db = new DatabaseSync(':memory:');
  db.exec('CREATE TABLE publico_estado (id INTEGER PRIMARY KEY) STRICT');
  db.exec('INSERT INTO publico_estado VALUES (1)');
  db.exec(
    'CREATE TABLE administracion_recorrido_intentos (clave TEXT PRIMARY KEY, caduca INTEGER NOT NULL, usados INTEGER NOT NULL) STRICT',
  );
  const sql: SqlAccesoPublico = {
    filas: (s, ...v) => db.prepare(s).all(...(v as ValorSql[])),
    ejecutar: (s, ...v) => {
      db.prepare(s).run(...(v as ValorSql[]));
    },
    transaccion: (f) => {
      db.exec('BEGIN IMMEDIATE');
      try {
        const r = f();
        db.exec('COMMIT');
        return r;
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
  };
  return { db, sql };
}
test('la ventana es continua incluso cerca del cambio de época', () => {
  const { db, sql } = preparar();
  try {
    const almacen = new AlmacenLimiteContinuoSqlite(sql);
    const clave = 'a'.repeat(HUELLA);
    const inicio = VENTANA * CUATRO_VENTANAS;
    for (let i = 0; i < MAXIMO; i++) {
      assert.equal(almacen.consumir({ clave, recientes: [], anteriores: [] }, inicio + i), true);
    }
    assert.equal(almacen.consumir({ clave, recientes: [], anteriores: [] }, inicio + VENTANA - 1), false);
    assert.equal(almacen.consumir({ clave, recientes: [], anteriores: [] }, inicio + VENTANA), true);
    assert.equal(almacen.consumir({ clave, recientes: [], anteriores: [] }, inicio + VENTANA), false);
  } finally {
    db.close();
  }
});
test('los intentos previos activos se conservan durante la migración', () => {
  const { db, sql } = preparar();
  try {
    const anterior = 'b'.repeat(HUELLA),
      clave = 'c'.repeat(HUELLA),
      ahora = VENTANA * CUATRO_VENTANAS;
    db.prepare('INSERT INTO administracion_recorrido_intentos VALUES (?,?,?)').run(anterior, ahora + SEGUNDO, MAXIMO);
    const almacen = new AlmacenLimiteContinuoSqlite(sql);
    assert.equal(almacen.consumir({ clave, recientes: [], anteriores: [anterior] }, ahora), false);
    assert.equal(almacen.consumir({ clave, recientes: [], anteriores: [anterior] }, ahora + SEGUNDO), true);
  } finally {
    db.close();
  }
});

test('saturación rechaza solo nuevas redes y conserva las ya registradas', () => {
  const { db, sql } = preparar();
  try {
    const almacen = new AlmacenLimiteContinuoSqlite(sql);
    const ahora = VENTANA * CUATRO_VENTANAS;
    const clave = 'a'.repeat(HUELLA);
    assert.equal(almacen.consumir({ clave, recientes: [], anteriores: [] }, ahora), true);
    db.exec(
      "WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i+1 FROM n WHERE i<9999) INSERT INTO portal_limite_continuo SELECT lower(hex(randomblob(32))), '[1]', 999999999 FROM n",
    );
    assert.equal(almacen.consumir({ clave, recientes: [], anteriores: [] }, ahora + 1), true);
    assert.throws(
      () => almacen.consumir({ clave: 'b'.repeat(HUELLA), recientes: [], anteriores: [] }, ahora + 1),
      /lleno/,
    );
  } finally {
    db.close();
  }
});

test('migra cuotas reales del esquema anterior y las conserva al reiniciar', async () => {
  const { db, sql } = preparar();
  try {
    const { huellaLimiteRecorrido, identificadoresLimiteRecorrido } = await import(
      '../../src/plataforma/cloudflare/limite-recorrido.ts'
    );
    const secreto = 'clave-sintetica-de-al-menos-32-bytes-para-test';
    const request = new Request('https://ejemplo.invalid/', { headers: { 'cf-connecting-ip': '2001:db8:12:34::1' } });
    const inicio = VENTANA * CUATRO_VENTANAS - 1;
    const legado = await huellaLimiteRecorrido(request, secreto, inicio);
    db.prepare('INSERT INTO administracion_recorrido_intentos VALUES (?,?,?)').run(
      legado,
      inicio + VENTANA,
      MAXIMO - 1,
    );
    const actual = inicio + 1;
    const ids = await identificadoresLimiteRecorrido(request, secreto, actual);
    assert.ok(ids.anteriores.includes(legado));
    assert.equal(new AlmacenLimiteContinuoSqlite(sql).consumir(ids, actual), true);
    assert.equal(new AlmacenLimiteContinuoSqlite(sql).consumir(ids, actual + 1), false);
    assert.equal(new AlmacenLimiteContinuoSqlite(sql).consumir(ids, inicio + VENTANA), true);
  } finally {
    db.close();
  }
});

test('esquema incompleto o registros corruptos fallan cerrados y no se reparan', () => {
  const { db, sql } = preparar();
  try {
    const almacen = new AlmacenLimiteContinuoSqlite(sql);
    const clave = 'c'.repeat(HUELLA);
    const ahora = VENTANA * CUATRO_VENTANAS;
    assert.equal(almacen.consumir({ clave, recientes: [], anteriores: [] }, ahora), true);
    db.prepare('UPDATE portal_limite_continuo SET marcas=? WHERE clave=?').run('["incorrecto"]', clave);
    assert.throws(() => almacen.consumir({ clave, recientes: [], anteriores: [] }, ahora + 1), /no disponible/);
    db.exec('DROP TABLE portal_limite_continuo');
    assert.throws(() => new AlmacenLimiteContinuoSqlite(sql), /incompleto/);
    assert.equal(
      db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE type='table' AND name='portal_limite_continuo'").get()
        ?.n,
      0,
    );
  } finally {
    db.close();
  }
});

test('el constructor sobre una autoridad S1 previa conserva modo, revisión y cuota antigua', async () => {
  const { AlmacenSesionPanelSqlite } = await import('../../src/plataforma/acceso-publico/sesion-sqlite.ts');
  const { AlmacenSesionRecorridoSqlite } = await import(
    '../../src/plataforma/acceso-publico/sesion-recorrido-sqlite.ts'
  );
  const { prepararEsquemaRecorrido, cambiarModoSqlite } = await import(
    '../../src/plataforma/acceso-publico/recorrido-sqlite.ts'
  );
  const { consumirIntentoAntiguo } = await import('../ayudas/limite-antiguo.ts');
  const { motorPanel } = await import('../ayudas/persistencia-panel.ts');
  const { AlmacenPublicoSqlite } = await import('../../src/plataforma/acceso-publico/sqlite.ts');
  const db = new DatabaseSync(':memory:');
  try {
    const sql = motorPanel(db);
    new AlmacenPublicoSqlite(sql, { maxClientes: 2 });
    new AlmacenSesionPanelSqlite(sql);
    prepararEsquemaRecorrido(sql);
    cambiarModoSqlite(sql, 0, 'real');
    const legado = 'd'.repeat(HUELLA);
    const clave = 'e'.repeat(HUELLA);
    const ahora = Date.now();
    for (let i = 0; i < MAXIMO; i++) {
      assert.equal(consumirIntentoAntiguo(sql, legado, ahora), true);
    }
    const nueva = new AlmacenSesionRecorridoSqlite(sql, { cubrir: escribirSinAlarma });
    assert.deepEqual(await nueva.leerRecorrido(), { version: 1, revision: 1, modo: 'real' });
    assert.equal(await nueva.consumirIntentoRecorrido({ clave, recientes: [], anteriores: [legado] }), false);
    assert.equal(
      db.prepare('SELECT usados FROM administracion_recorrido_intentos WHERE clave=?').get(legado)?.usados,
      MAXIMO,
    );
    assert.equal(
      await new AlmacenSesionRecorridoSqlite(sql, { cubrir: escribirSinAlarma }).consumirIntentoRecorrido({
        clave,
        recientes: [],
        anteriores: [legado],
      }),
      false,
    );
  } finally {
    db.close();
  }
});

test('la cuota antigua del portal se respeta al cruzar ventana y reconstruir la autoridad', async () => {
  const { db, sql } = preparar();
  try {
    const { identificadoresLimitePortal } = await import('../../src/plataforma/cloudflare/limite-portal.ts');
    const { huellaLimitePortalV1 } = await import('../ayudas/limite-antiguo.ts');
    const secreto = 'clave-sintetica-independiente-de-32-bytes';
    const request = new Request('https://ejemplo.invalid/', { headers: { 'cf-connecting-ip': '192.0.2.1' } });
    const inicio = VENTANA * CUATRO_VENTANAS - 1;
    const legado = await huellaLimitePortalV1(request, secreto, inicio);
    db.prepare('INSERT INTO administracion_recorrido_intentos VALUES (?,?,?)').run(legado, inicio + VENTANA, MAXIMO);
    const ids = await identificadoresLimitePortal(request, secreto, inicio + 1);
    assert.ok(ids.anteriores.includes(legado));
    assert.equal(new AlmacenLimiteContinuoSqlite(sql).consumir(ids, inicio + 1), false);
    assert.equal(new AlmacenLimiteContinuoSqlite(sql).consumir(ids, inicio + VENTANA), true);
  } finally {
    db.close();
  }
});
