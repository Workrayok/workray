/**
 * El esquema de la encuesta en SQLite y su preparación (las tablas las describe almacen-sqlite.ts). Hay dos versiones
 * que se comprueban por separado:
 * - ESQUEMA, en encuesta_estado.version: las columnas de las tablas. Sube con cada cambio de columnas.
 * - El cuestionario, en encuesta_estado.cuestionario: a qué preguntas pertenecen las celdas de encuesta_recuentos.
 * Pasar a otro esquema o a otro cuestionario rehace las celdas, y eso solo se hace con la encuesta sin estrenar: ningún
 * código consumido y todos los recuentos a cero. Con una sola respuesta la preparación se niega y no toca nada, porque
 * sumar respuestas de dos cuestionarios daría resultados que no corresponden a ninguno.
 */
import type { SqlAccesoPublico } from '../plataforma/acceso-publico/sqlite.ts';
import { CUESTIONARIO, PREGUNTAS, TIPOS_DE_CODIGO } from './cuestionario.ts';

const TABLAS = ['encuesta_estado', 'encuesta_lotes', 'encuesta_codigos', 'encuesta_recuentos'] as const;

/** Error técnico sin datos del registro: una fila defectuosa nunca se convierte en un código válido ni en un cero. */
export class RegistroEncuestaNoValido extends Error {
  override readonly name = 'RegistroEncuestaNoValido';
  constructor() {
    super('Registro de la encuesta no válido');
  }
}
/**
 * La encuesta guardada pertenece a otro esquema o a otro cuestionario y ya tiene respuestas: sus celdas no se pueden
 * rehacer sin perderlas ni mezclarlas. Para usar el cuestionario vigente hace falta una base de la encuesta nueva.
 */
export class CuestionarioConRespuestas extends Error {
  override readonly name = 'CuestionarioConRespuestas';
  constructor() {
    super('La encuesta guardada es de otro cuestionario y ya tiene respuestas');
  }
}
export function exigir(condicion: boolean): asserts condicion {
  if (!condicion) {
    throw new RegistroEncuestaNoValido();
  }
}

/**
 * La versión del esquema de la encuesta. La 1 no tenía el nombre del lote; la 2 lo añade; la 3 guarda el cuestionario.
 * Va en la tabla de la encuesta y no en publico_estado.encuesta_version, que marca que la encuesta está preparada y
 * nació con CHECK(encuesta_version IN (0,1)): esa restricción no se puede cambiar sin rehacer la tabla común.
 */
export const ESQUEMA = 3;
/** Las versiones anteriores que se pueden llevar a la vigente, con las columnas de su tabla de estado. */
const ESQUEMAS_ANTERIORES: readonly unknown[] = [1, 2];
const ESTADO_ANTERIOR = ['id', 'version', 'abierta'];
/** Las columnas que la versión vigente espera en cada tabla, sin importar su orden. */
const COLUMNAS: Readonly<Record<(typeof TABLAS)[number], readonly string[]>> = {
  encuesta_estado: [...ESTADO_ANTERIOR, 'cuestionario'],
  encuesta_lotes: ['id', 'numero', 'tipo', 'emitidos', 'consumidos', 'nombre'],
  encuesta_codigos: ['huella', 'lote', 'tipo'],
  encuesta_recuentos: ['tipo', 'pregunta', 'valor', 'recuento'],
};
const TABLA_DE_ESTADO = (nombre: string) => `CREATE TABLE ${nombre} (
    id INTEGER PRIMARY KEY CHECK(id=1), version INTEGER NOT NULL CHECK(version=${ESQUEMA}),
    abierta INTEGER NOT NULL CHECK(abierta IN (0,1)),
    cuestionario TEXT NOT NULL CHECK(length(cuestionario) BETWEEN 1 AND 40)) STRICT`;
const COLUMNA_NOMBRE = 'nombre TEXT CHECK(nombre IS NULL OR length(nombre) BETWEEN 1 AND 60)';

/** Una celda a cero por cada tipo, pregunta y valor del cuestionario vigente. */
function crearCeldas(sql: SqlAccesoPublico): void {
  for (const tipo of TIPOS_DE_CODIGO) {
    for (const [pregunta, valores] of Object.entries(PREGUNTAS[tipo])) {
      for (const valor of valores) {
        sql.ejecutar('INSERT INTO encuesta_recuentos VALUES(?,?,?,0)', tipo, pregunta, valor);
      }
    }
  }
}
function crearTablas(sql: SqlAccesoPublico): void {
  sql.ejecutar(TABLA_DE_ESTADO('encuesta_estado'));
  sql.ejecutar(`CREATE TABLE encuesta_lotes (
    id TEXT PRIMARY KEY, numero INTEGER NOT NULL UNIQUE CHECK(numero>=1),
    tipo TEXT NOT NULL CHECK(tipo IN ('participante','profesional')), emitidos INTEGER NOT NULL CHECK(emitidos>=1),
    consumidos INTEGER NOT NULL CHECK(consumidos>=0 AND consumidos<=emitidos), ${COLUMNA_NOMBRE}) STRICT`);
  sql.ejecutar(`CREATE TABLE encuesta_codigos (
    huella TEXT PRIMARY KEY CHECK(length(huella)=64), lote TEXT NOT NULL,
    tipo TEXT NOT NULL CHECK(tipo IN ('participante','profesional'))) STRICT, WITHOUT ROWID`);
  sql.ejecutar(`CREATE TABLE encuesta_recuentos (
    tipo TEXT NOT NULL, pregunta TEXT NOT NULL, valor TEXT NOT NULL, recuento INTEGER NOT NULL CHECK(recuento>=0),
    PRIMARY KEY(tipo,pregunta,valor)) STRICT, WITHOUT ROWID`);
  sql.ejecutar('INSERT INTO encuesta_estado (id,version,abierta,cuestionario) VALUES(1,?,1,?)', ESQUEMA, CUESTIONARIO);
  crearCeldas(sql);
}
/**
 * Prepara la encuesta dentro de la transacción de la operación que la usa: una encuesta averiada solo bloquea la
 * encuesta. Un conjunto parcial de tablas no se completa ni se da por válido.
 */
export function prepararEncuestaSqlite(sql: SqlAccesoPublico): void {
  const metadata = sql.filas('SELECT * FROM publico_estado WHERE id=1')[0];
  exigir(metadata !== undefined && metadata.version === 1);
  const encontradas = sql.filas(
    `SELECT name FROM sqlite_master WHERE type='table' AND name IN (${TABLAS.map(() => '?').join(',')})`,
    ...TABLAS,
  );
  if (Object.hasOwn(metadata, 'encuesta_version')) {
    exigir(metadata.encuesta_version === 1 && encontradas.length === TABLAS.length);
    alinearConElCuestionario(sql);
    exigirColumnas(sql);
    return;
  }
  exigir(encontradas.length === 0);
  sql.ejecutar(
    'ALTER TABLE publico_estado ADD COLUMN encuesta_version INTEGER NOT NULL DEFAULT 0 CHECK(encuesta_version IN (0,1))',
  );
  crearTablas(sql);
  sql.ejecutar('UPDATE publico_estado SET encuesta_version=1 WHERE id=1');
}

/** Los nombres de las columnas de una de las tablas de la encuesta. */
function columnasDe(sql: SqlAccesoPublico, tabla: (typeof TABLAS)[number]): unknown[] {
  return sql.filas(`SELECT name FROM pragma_table_info('${tabla}')`).map((fila) => fila.name);
}
/** Si las columnas de una tabla son exactamente estas, sin importar su orden. */
function tieneColumnas(sql: SqlAccesoPublico, tabla: (typeof TABLAS)[number], esperadas: readonly string[]): boolean {
  const columnas = columnasDe(sql, tabla);
  return columnas.length === esperadas.length && esperadas.every((columna) => columnas.includes(columna));
}
/** Cada tabla tiene exactamente las columnas que espera esta versión: un esquema distinto bloquea la encuesta. */
function exigirColumnas(sql: SqlAccesoPublico): void {
  for (const tabla of TABLAS) {
    exigir(tieneColumnas(sql, tabla, COLUMNAS[tabla]));
  }
}
/**
 * La versión del esquema y el cuestionario guardados; null en el cuestionario de un esquema anterior, que no lo
 * guardaba. Comprueba las columnas antes de leer: una tabla de estado incompleta bloquea la encuesta con su error
 * propio, nunca con uno crudo de SQLite.
 */
function estadoGuardado(sql: SqlAccesoPublico): { version: unknown; cuestionario: string | null } {
  const vigente = tieneColumnas(sql, 'encuesta_estado', COLUMNAS.encuesta_estado);
  exigir(vigente || tieneColumnas(sql, 'encuesta_estado', ESTADO_ANTERIOR));
  const filas = sql.filas(`SELECT version,abierta${vigente ? ',cuestionario' : ''} FROM encuesta_estado WHERE id=1`);
  const fila = filas[0];
  exigir(filas.length === 1 && fila !== undefined && (fila.abierta === 0 || fila.abierta === 1));
  if (!vigente) {
    exigir(ESQUEMAS_ANTERIORES.includes(fila.version));
    return { version: fila.version, cuestionario: null };
  }
  exigir(fila.version === ESQUEMA && typeof fila.cuestionario === 'string');
  return { version: fila.version, cuestionario: fila.cuestionario };
}
/**
 * Lleva la encuesta guardada al esquema y al cuestionario vigentes. Si ya lo está, no cambia nada; si no, comprueba
 * primero que no tiene respuestas y solo entonces rehace la tabla de estado y las celdas, sin tocar lotes ni códigos.
 */
function alinearConElCuestionario(sql: SqlAccesoPublico): void {
  const estado = estadoGuardado(sql);
  if (estado.version === ESQUEMA && estado.cuestionario === CUESTIONARIO) {
    return;
  }
  exigirSinRespuestas(sql);
  if (estado.version !== ESQUEMA) {
    migrarEsquema(sql);
  }
  sql.ejecutar('DELETE FROM encuesta_recuentos');
  crearCeldas(sql);
  sql.ejecutar('UPDATE encuesta_estado SET cuestionario=? WHERE id=1', CUESTIONARIO);
}
/** Ningún código consumido y todas las celdas a cero; si no, CuestionarioConRespuestas antes de cambiar nada. */
function exigirSinRespuestas(sql: SqlAccesoPublico): void {
  exigir(columnasDe(sql, 'encuesta_lotes').includes('consumidos'));
  exigir(tieneColumnas(sql, 'encuesta_recuentos', COLUMNAS.encuesta_recuentos));
  const usados = sql.filas('SELECT count(*) AS n FROM encuesta_lotes WHERE consumidos<>0')[0]?.n;
  const sumados = sql.filas('SELECT count(*) AS n FROM encuesta_recuentos WHERE recuento<>0')[0]?.n;
  exigir(typeof usados === 'number' && typeof sumados === 'number');
  if (usados !== 0 || sumados !== 0) {
    throw new CuestionarioConRespuestas();
  }
}
/**
 * Lleva la tabla de estado de las versiones 1 y 2 a la vigente, con su misma apertura (su CHECK no admite otra
 * versión), y añade la columna del nombre, vacía en los lotes que ya había, si le falta.
 */
function migrarEsquema(sql: SqlAccesoPublico): void {
  // Un resto de una migración a medias no se pisa: bloquea la encuesta como cualquier otro esquema inesperado.
  exigir(sql.filas("SELECT 1 FROM sqlite_master WHERE name='encuesta_estado_nueva'").length === 0);
  sql.ejecutar(TABLA_DE_ESTADO('encuesta_estado_nueva'));
  sql.ejecutar(
    'INSERT INTO encuesta_estado_nueva (id,version,abierta,cuestionario) SELECT id,?,abierta,? FROM encuesta_estado',
    ESQUEMA,
    CUESTIONARIO,
  );
  sql.ejecutar('DROP TABLE encuesta_estado');
  sql.ejecutar('ALTER TABLE encuesta_estado_nueva RENAME TO encuesta_estado');
  // Un almacén de la versión 1 que ya tiene la columna del nombre solo sube la versión.
  if (!columnasDe(sql, 'encuesta_lotes').includes('nombre')) {
    sql.ejecutar(`ALTER TABLE encuesta_lotes ADD COLUMN ${COLUMNA_NOMBRE}`);
  }
}
