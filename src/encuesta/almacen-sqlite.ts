/**
 * El almacén de la encuesta en el SQLite del objeto durable (y del servidor local), dentro de las mismas transacciones
 * síncronas que el resto del registro. Cuatro tablas y ninguna fila por respuesta:
 * - encuesta_codigos: solo la huella de cada código sin usar, su lote y su tipo. Es WITHOUT ROWID con la huella como
 *   clave, así que tampoco hay un número de fila que delate el orden en que se crearon; no hay columna de hora.
 * - encuesta_lotes: cuántos códigos se emitieron y cuántos se han consumido en cada lote, y el nombre de su entidad.
 * - encuesta_estado: si la encuesta está abierta, la versión de su esquema y el cuestionario de sus celdas
 *   (esquema-sqlite.ts los prepara y los migra).
 * - encuesta_recuentos: una celda por tipo, pregunta y valor del cuestionario, creadas todas a cero al prepararla.
 * Responder comprueba la huella, la borra y suma las celdas en una sola transacción: lo que queda es un contador más y
 * un código menos, nunca una relación entre los dos. pruebas/encuesta/anonimato.test.ts lo demuestra.
 */
import type { AccesoSesionPanel, SesionPanelActiva, SesionPanelInactiva } from '../administracion/sesion.ts';
import { AlmacenSesionRecorridoSqlite } from '../plataforma/acceso-publico/sesion-recorrido-sqlite.ts';
import { AlmacenSesionPanelSqlite } from '../plataforma/acceso-publico/sesion-sqlite.ts';
import type { SqlAccesoPublico } from '../plataforma/acceso-publico/sqlite.ts';
import {
  type AlmacenEncuesta,
  entero,
  type LoteEncuesta,
  type LoteNuevo,
  leerLoteNuevo,
  leerNombreLote,
  leerRespuestaRecibida,
  leerResultadosEncuesta,
  leerTipo,
  MAX_LOTES,
  type RecuentoPregunta,
  type RecuentosTipo,
  type RespuestaRecibida,
  type ResultadoCrearLote,
  type ResultadoEncuestaSesion,
  type ResultadosEncuesta,
} from './contrato.ts';
import {
  CUESTIONARIO,
  FILTRO,
  PREGUNTAS,
  resumenDe,
  SIN_VER,
  TIPOS_DE_CODIGO,
  type TipoDeCodigo,
} from './cuestionario.ts';
import { CuestionarioConRespuestas, ESQUEMA, exigir, prepararEncuestaSqlite } from './esquema-sqlite.ts';

/** Si la encuesta está abierta; antes comprueba que su esquema y su cuestionario son los vigentes. */
function abierta(sql: SqlAccesoPublico): boolean {
  const filas = sql.filas('SELECT version,abierta,cuestionario FROM encuesta_estado WHERE id=1');
  const fila = filas[0];
  exigir(filas.length === 1 && fila !== undefined && fila.version === ESQUEMA && fila.cuestionario === CUESTIONARIO);
  exigir(fila.abierta === 0 || fila.abierta === 1);
  return fila.abierta === 1;
}
function lotes(sql: SqlAccesoPublico): LoteEncuesta[] {
  const filas = sql.filas('SELECT id,numero,tipo,nombre,emitidos,consumidos FROM encuesta_lotes ORDER BY numero');
  exigir(filas.length <= MAX_LOTES);
  return filas.map((fila) => {
    exigir(typeof fila.id === 'string' && entero(fila.numero) && entero(fila.emitidos) && entero(fila.consumidos));
    exigir(fila.consumidos <= fila.emitidos);
    return {
      id: fila.id,
      numero: fila.numero,
      tipo: leerTipo(fila.tipo),
      nombre: leerNombreLote(fila.nombre),
      emitidos: fila.emitidos,
      consumidos: fila.consumidos,
      sinUsar: fila.emitidos - fila.consumidos,
    };
  });
}
/** Los recuentos de una pregunta, con su escala y su meta calculadas sobre esas mismas celdas. */
function recuentoDe(
  sql: SqlAccesoPublico,
  tipo: TipoDeCodigo,
  pregunta: string,
  admitidos: readonly string[],
): RecuentoPregunta {
  const valores: Record<string, number> = {};
  let denominador = 0;
  for (const valor of admitidos) {
    const filas = sql.filas(
      'SELECT recuento FROM encuesta_recuentos WHERE tipo=? AND pregunta=? AND valor=?',
      tipo,
      pregunta,
      valor,
    );
    const recuento = filas[0]?.recuento;
    exigir(filas.length === 1 && entero(recuento));
    valores[valor] = recuento;
    denominador += recuento;
  }
  return { denominador, valores, ...resumenDe(tipo, pregunta, valores) };
}
function recuentosDe(sql: SqlAccesoPublico, tipo: TipoDeCodigo, respuestas: number): RecuentosTipo {
  const preguntas: Record<string, RecuentoPregunta> = {};
  for (const [pregunta, admitidos] of Object.entries(PREGUNTAS[tipo])) {
    preguntas[pregunta] = recuentoDe(sql, tipo, pregunta, admitidos);
  }
  // Cada respuesta consume un código en la misma transacción: los recuentos tienen que cuadrar con los consumidos.
  if (tipo === 'participante') {
    const filtro = preguntas[FILTRO];
    exigir(filtro !== undefined && filtro.denominador === respuestas);
    // La base de las metas: quienes vieron su informe y por eso contestaron todas las demás preguntas.
    const vistos = respuestas - (filtro.valores[SIN_VER] ?? 0);
    exigir(Object.entries(preguntas).every(([p, r]) => p === FILTRO || r.denominador === vistos));
  } else {
    exigir(Object.values(preguntas).every((r) => r.denominador === respuestas));
  }
  return { respuestas, preguntas };
}
export function leerResultadosSqlite(sql: SqlAccesoPublico): ResultadosEncuesta {
  const estaAbierta = abierta(sql);
  const todos = lotes(sql);
  const totales = Object.fromEntries(
    TIPOS_DE_CODIGO.map((tipo) => {
      const suyos = todos.filter((l) => l.tipo === tipo);
      const emitidos = suyos.reduce((s, l) => s + l.emitidos, 0);
      const consumidos = suyos.reduce((s, l) => s + l.consumidos, 0);
      return [tipo, { emitidos, consumidos, sinUsar: emitidos - consumidos }];
    }),
  ) as ResultadosEncuesta['totales'];
  const recuentos = estaAbierta
    ? null
    : {
        participante: recuentosDe(sql, 'participante', totales.participante.consumidos),
        profesional: recuentosDe(sql, 'profesional', totales.profesional.consumidos),
      };
  return leerResultadosEncuesta({
    version: 2,
    cuestionario: CUESTIONARIO,
    abierta: estaAbierta,
    lotes: todos,
    totales,
    recuentos,
  });
}
export function crearLoteSqlite(
  sql: SqlAccesoPublico,
  lote: LoteNuevo,
): { estado: 'creado'; lote: LoteEncuesta } | { estado: 'encuesta_cerrada' | 'lleno' } {
  prepararEncuestaSqlite(sql);
  if (!abierta(sql)) {
    return { estado: 'encuesta_cerrada' };
  }
  const cuenta = sql.filas('SELECT count(*) AS n, coalesce(max(numero),0) AS ultimo FROM encuesta_lotes')[0];
  exigir(cuenta !== undefined && entero(cuenta.n) && entero(cuenta.ultimo));
  if (cuenta.n >= MAX_LOTES) {
    return { estado: 'lleno' };
  }
  const numero = cuenta.ultimo + 1;
  sql.ejecutar(
    'INSERT INTO encuesta_lotes (id,numero,tipo,emitidos,consumidos,nombre) VALUES(?,?,?,?,0,?)',
    lote.id,
    numero,
    lote.tipo,
    lote.huellas.length,
    lote.nombre,
  );
  for (const huella of lote.huellas) {
    sql.ejecutar('INSERT INTO encuesta_codigos VALUES(?,?,?)', huella, lote.id, lote.tipo);
  }
  const creado = lotes(sql).find((l) => l.id === lote.id);
  exigir(creado !== undefined);
  return { estado: 'creado', lote: creado };
}
/**
 * Comprueba la huella, la borra, cuenta el consumo del lote y suma 1 a cada celda de la respuesta. Un código que no
 * existe y uno ya usado son lo mismo para el almacén: su huella no está, porque al usarse se borró.
 */
export function responderSqlite(sql: SqlAccesoPublico, respuesta: RespuestaRecibida): boolean {
  prepararEncuestaSqlite(sql);
  if (!abierta(sql)) {
    return false;
  }
  const filas = sql.filas('SELECT lote,tipo FROM encuesta_codigos WHERE huella=?', respuesta.huella);
  const fila = filas[0];
  if (fila === undefined || fila.tipo !== respuesta.tipo) {
    return false;
  }
  exigir(typeof fila.lote === 'string');
  sql.ejecutar('DELETE FROM encuesta_codigos WHERE huella=?', respuesta.huella);
  const lote = sql.filas('SELECT consumidos,emitidos FROM encuesta_lotes WHERE id=?', fila.lote)[0];
  exigir(lote !== undefined && entero(lote.consumidos) && entero(lote.emitidos) && lote.consumidos < lote.emitidos);
  sql.ejecutar('UPDATE encuesta_lotes SET consumidos=consumidos+1 WHERE id=?', fila.lote);
  for (const celda of respuesta.celdas) {
    const existe = sql.filas(
      'SELECT 1 FROM encuesta_recuentos WHERE tipo=? AND pregunta=? AND valor=?',
      respuesta.tipo,
      celda.pregunta,
      celda.valor,
    );
    exigir(existe.length === 1);
    sql.ejecutar(
      'UPDATE encuesta_recuentos SET recuento=recuento+1 WHERE tipo=? AND pregunta=? AND valor=?',
      respuesta.tipo,
      celda.pregunta,
      celda.valor,
    );
  }
  return true;
}
/** Cerrar borra las huellas que quedan: ningún código sin usar vuelve a servir. Cerrar dos veces no cambia nada. */
export function cerrarEncuestaSqlite(sql: SqlAccesoPublico): ResultadosEncuesta {
  prepararEncuestaSqlite(sql);
  sql.ejecutar('UPDATE encuesta_estado SET abierta=0 WHERE id=1');
  sql.ejecutar('DELETE FROM encuesta_codigos');
  return leerResultadosSqlite(sql);
}

/** Ejecuta una acción con la sesión del panel comprobada en la misma transacción (AlmacenSesionPanelSqlite.conSesion). */
type EnSesion = <T>(acceso: AccesoSesionPanel, accion: (sesion: SesionPanelActiva) => T) => T | SesionPanelInactiva;

/**
 * Una operación del panel sobre la encuesta, o «cuestionario_anterior» si la encuesta guardada tiene respuestas de otro
 * cuestionario. La preparación lo comprueba antes de escribir nada, así que esa respuesta no deja ningún cambio.
 */
function conCuestionarioVigente<T>(
  sesion: SesionPanelActiva,
  operacion: () => T,
): T | { estado: 'cuestionario_anterior'; sesion: SesionPanelActiva } {
  try {
    return operacion();
  } catch (error) {
    if (error instanceof CuestionarioConRespuestas) {
      return { estado: 'cuestionario_anterior', sesion };
    }
    throw error;
  }
}
/** Las operaciones de la encuesta sobre un SQLite y su comprobación de sesión: las mismas en el objeto durable y en Node. */
function operacionesDeEncuesta(sql: SqlAccesoPublico, enSesion: EnSesion): AlmacenEncuesta {
  return {
    crearLoteDeSesion: async (acceso, entrada) => {
      const lote = leerLoteNuevo(entrada);
      return enSesion(acceso, (sesion) =>
        conCuestionarioVigente(sesion, () => ({ ...crearLoteSqlite(sql, lote), sesion })),
      );
    },
    cerrarEncuestaDeSesion: async (acceso) =>
      enSesion(acceso, (sesion) =>
        conCuestionarioVigente(sesion, () => ({
          estado: 'activa' as const,
          sesion,
          encuesta: cerrarEncuestaSqlite(sql),
        })),
      ),
    leerResultadosDeSesion: async (acceso) =>
      enSesion(acceso, (sesion) =>
        conCuestionarioVigente(sesion, () => {
          prepararEncuestaSqlite(sql);
          return { estado: 'activa' as const, sesion, encuesta: leerResultadosSqlite(sql) };
        }),
      ),
    responder: async (entrada) => {
      const respuesta = leerRespuestaRecibida(entrada);
      return sql.transaccion(() => responderSqlite(sql, respuesta));
    },
  };
}

/** El almacén de sesión del objeto durable, con la encuesta: el panel comprueba la sesión en su misma transacción. */
export class AlmacenSesionEncuestaSqlite extends AlmacenSesionRecorridoSqlite implements AlmacenEncuesta {
  private readonly encuesta = operacionesDeEncuesta(this.sql, (acceso, accion) => this.conSesion(acceso, accion));
  crearLoteDeSesion(acceso: AccesoSesionPanel, lote: LoteNuevo): Promise<ResultadoCrearLote> {
    return this.encuesta.crearLoteDeSesion(acceso, lote);
  }
  cerrarEncuestaDeSesion(acceso: AccesoSesionPanel): Promise<ResultadoEncuestaSesion> {
    return this.encuesta.cerrarEncuestaDeSesion(acceso);
  }
  leerResultadosDeSesion(acceso: AccesoSesionPanel): Promise<ResultadoEncuestaSesion> {
    return this.encuesta.leerResultadosDeSesion(acceso);
  }
  responder(respuesta: RespuestaRecibida): Promise<boolean> {
    return this.encuesta.responder(respuesta);
  }
}

/**
 * El mismo almacén para el servidor local de Node, sobre el almacén de sesión del panel de Node (que no lleva el
 * recorrido administrado del Worker). La sesión vive en la base: se comprueba igual, en la transacción de cada operación.
 */
export class AlmacenSesionEncuestaPanelSqlite extends AlmacenSesionPanelSqlite implements AlmacenEncuesta {
  private readonly encuesta = operacionesDeEncuesta(this.sql, (acceso, accion) => this.conSesion(acceso, accion));
  crearLoteDeSesion(acceso: AccesoSesionPanel, lote: LoteNuevo): Promise<ResultadoCrearLote> {
    return this.encuesta.crearLoteDeSesion(acceso, lote);
  }
  cerrarEncuestaDeSesion(acceso: AccesoSesionPanel): Promise<ResultadoEncuestaSesion> {
    return this.encuesta.cerrarEncuestaDeSesion(acceso);
  }
  leerResultadosDeSesion(acceso: AccesoSesionPanel): Promise<ResultadoEncuestaSesion> {
    return this.encuesta.leerResultadosDeSesion(acceso);
  }
  responder(respuesta: RespuestaRecibida): Promise<boolean> {
    return this.encuesta.responder(respuesta);
  }
}
