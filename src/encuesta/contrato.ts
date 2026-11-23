/**
 * Contrato de la encuesta del piloto: lotes, respuestas y resultados agregados del cuestionario (cuestionario.ts).
 * Nada de este contrato identifica a una persona: no hay texto libre, ni hora, ni código, ni datos del informe. Los
 * lectores son estrictos y cerrados para que un mensaje defectuoso no pueda introducir campos en el almacén ni en una
 * respuesta del panel. docs/encuesta-del-piloto.md explica la garantía completa.
 */
import {
  type AccesoSesionPanel,
  leerEstadoSesionPanel,
  type SesionPanelActiva,
  type SesionPanelInactiva,
} from '../administracion/sesion.ts';
import {
  CUESTIONARIO,
  type EscalaPregunta,
  esPuntoDeEscala,
  FILTRO,
  type MetaPregunta,
  PREGUNTAS,
  resumenDe,
  SIN_VER,
  TIPOS_DE_CODIGO,
  type TipoDeCodigo,
} from './cuestionario.ts';

/** Un lote tiene como mucho tantos códigos como caben sus huellas en un mensaje privado del objeto durable (16 KiB). */
export const MAX_CODIGOS_POR_LOTE = 200;
/** Un lote de uno o dos códigos dejaría ver, por su consumo, si esa persona concreta ha respondido. */
export const MIN_CODIGOS_POR_LOTE = 3;
/** Lotes de una encuesta: acota la respuesta de resultados y el almacén. */
export const MAX_LOTES = 50;
export const ID_LOTE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
export const HUELLA = /^[0-9a-f]{64}$/;
/** El nombre de la entidad a la que va un lote: texto llano, sin saltos de línea ni caracteres invisibles. */
export const MAX_NOMBRE_LOTE = 60;
/**
 * Lo que no es texto llano a la vista: controles (saltos de línea incluidos), formato invisible, sustitutos sueltos, uso
 * privado, puntos sin asignar, separadores de línea o de párrafo y los rellenos que se ven en blanco aunque sean letras
 * o símbolos (los de hangul y el braille vacío).
 */
const NO_LLANO = /[\p{Cc}\p{Cf}\p{Cs}\p{Co}\p{Cn}\p{Zl}\p{Zp}\u115F\u1160\u3164\uFFA0\u2800]/u;
/** Al menos un carácter que se ve: una letra, una cifra, un signo de puntuación o un símbolo. */
const VISIBLE = /[\p{L}\p{N}\p{P}\p{S}]/u;

/** Una celda del agregado: una pregunta de un tipo y uno de sus valores. */
export interface Celda {
  readonly pregunta: string;
  readonly valor: string;
}
export interface SolicitudCrearLote {
  readonly tipo: TipoDeCodigo;
  readonly cantidad: number;
  /** La entidad a la que va el lote, para quien administra; null si no se dio. No es un dato personal. */
  readonly nombre: string | null;
}
/** Lo que recibe el almacén al crear un lote: su identificador, su tipo y solo las huellas, ordenadas por su valor. */
export interface LoteNuevo {
  readonly id: string;
  readonly tipo: TipoDeCodigo;
  readonly nombre: string | null;
  readonly huellas: readonly string[];
}
/** Lo que recibe el almacén de una respuesta: la huella del código, su tipo y las celdas que suma. */
export interface RespuestaRecibida {
  readonly huella: string;
  readonly tipo: TipoDeCodigo;
  readonly celdas: readonly Celda[];
}
export interface LoteEncuesta {
  readonly id: string;
  readonly numero: number;
  readonly tipo: TipoDeCodigo;
  readonly nombre: string | null;
  readonly emitidos: number;
  readonly consumidos: number;
  readonly sinUsar: number;
}
export interface TotalesTipo {
  readonly emitidos: number;
  readonly consumidos: number;
  readonly sinUsar: number;
}
/**
 * Los recuentos de una pregunta: denominador es cuántas personas la contestaron y valores, cuántas eligieron cada valor.
 * escala y meta salen de esos mismos recuentos (cuestionario.ts) para que el panel no tenga que deducir ninguna regla.
 */
export interface RecuentoPregunta {
  readonly denominador: number;
  readonly valores: Readonly<Record<string, number>>;
  readonly escala: EscalaPregunta | null;
  readonly meta: MetaPregunta | null;
}
export interface RecuentosTipo {
  readonly respuestas: number;
  readonly preguntas: Readonly<Record<string, RecuentoPregunta>>;
}
export interface ResultadosEncuesta {
  readonly version: 2;
  /** El cuestionario al que pertenecen todos los recuentos. */
  readonly cuestionario: typeof CUESTIONARIO;
  readonly abierta: boolean;
  readonly lotes: readonly LoteEncuesta[];
  readonly totales: Readonly<Record<TipoDeCodigo, TotalesTipo>>;
  /** Solo con la encuesta cerrada: mientras está abierta, ver cambiar un recuento delataría una respuesta concreta. */
  readonly recuentos: Readonly<Record<TipoDeCodigo, RecuentosTipo>> | null;
}
/**
 * La encuesta guardada tiene respuestas de un cuestionario anterior y no se abre para no mezclarlas
 * (esquema-sqlite.ts): el panel lo dice con este estado y no recibe nada de esas respuestas.
 */
export type CuestionarioAnterior = { readonly estado: 'cuestionario_anterior'; readonly sesion: SesionPanelActiva };
export type ResultadoEncuestaSesion =
  | { readonly estado: 'activa'; readonly sesion: SesionPanelActiva; readonly encuesta: ResultadosEncuesta }
  | CuestionarioAnterior
  | SesionPanelInactiva;
export type ResultadoCrearLote =
  | { readonly estado: 'creado'; readonly sesion: SesionPanelActiva; readonly lote: LoteEncuesta }
  | { readonly estado: 'encuesta_cerrada' | 'lleno'; readonly sesion: SesionPanelActiva }
  | CuestionarioAnterior
  | SesionPanelInactiva;

export interface AlmacenEncuestaPanel {
  crearLoteDeSesion(acceso: AccesoSesionPanel, lote: LoteNuevo): Promise<ResultadoCrearLote>;
  cerrarEncuestaDeSesion(acceso: AccesoSesionPanel): Promise<ResultadoEncuestaSesion>;
  leerResultadosDeSesion(acceso: AccesoSesionPanel): Promise<ResultadoEncuestaSesion>;
}
export interface AlmacenEncuesta extends AlmacenEncuestaPanel {
  /** Comprueba la huella, la borra y suma las celdas en una sola transacción; false si el código no sirve. */
  responder(respuesta: RespuestaRecibida): Promise<boolean>;
}

/** Error de entrada sin valores de la petición: no copia códigos ni respuestas. */
export class EncuestaInvalida extends Error {
  override readonly name = 'EncuestaInvalida';
  constructor() {
    super('Mensaje de encuesta no válido');
  }
}
/** Una petición de lote correcta salvo porque pide menos códigos que el mínimo: quien opera recibe un error que lo dice. */
export class LoteDemasiadoPequeno extends Error {
  override readonly name = 'LoteDemasiadoPequeno';
  constructor() {
    super('El lote pide menos códigos que el mínimo');
  }
}
function exigir(condicion: boolean): asserts condicion {
  if (!condicion) {
    throw new EncuestaInvalida();
  }
}
/** Un objeto plano con exactamente estas claves propias, enumerables y de datos; devuelve una copia. */
export function objetoCerrado(entrada: unknown, claves: readonly string[]): Record<string, unknown> {
  exigir(entrada !== null && typeof entrada === 'object' && !Array.isArray(entrada));
  const prototipo: unknown = Object.getPrototypeOf(entrada);
  exigir((prototipo === Object.prototype || prototipo === null) && Object.getOwnPropertySymbols(entrada).length === 0);
  const propias = Object.getOwnPropertyNames(entrada);
  exigir(propias.length === claves.length && claves.every((clave) => propias.includes(clave)));
  const copia: Record<string, unknown> = {};
  for (const clave of claves) {
    const descriptor = Object.getOwnPropertyDescriptor(entrada, clave);
    exigir(descriptor !== undefined && 'value' in descriptor && descriptor.enumerable === true);
    copia[clave] = descriptor.value;
  }
  return copia;
}
export function entero(valor: unknown): valor is number {
  return typeof valor === 'number' && Number.isSafeInteger(valor) && valor >= 0;
}
export function leerTipo(valor: unknown): TipoDeCodigo {
  exigir(valor === 'participante' || valor === 'profesional');
  return valor;
}
/** El nombre de un lote: null, o texto llano de 1 a 60 caracteres, sin espacios al principio ni al final. */
export function leerNombreLote(valor: unknown): string | null {
  if (valor === null) {
    return null;
  }
  exigir(typeof valor === 'string' && valor.isWellFormed() && valor === valor.trim());
  exigir(!NO_LLANO.test(valor) && VISIBLE.test(valor));
  const caracteres = [...valor].length;
  exigir(caracteres >= 1 && caracteres <= MAX_NOMBRE_LOTE);
  return valor;
}
export function leerSolicitudCrearLote(entrada: unknown): SolicitudCrearLote {
  const conNombre = entrada !== null && typeof entrada === 'object' && Object.hasOwn(entrada, 'nombre');
  const o = objetoCerrado(entrada, conNombre ? ['tipo', 'cantidad', 'nombre'] : ['tipo', 'cantidad']);
  // Sin nombre, o con null, el lote no lleva ninguno.
  const nombre = conNombre ? leerNombreLote(o.nombre) : null;
  exigir(entero(o.cantidad) && o.cantidad <= MAX_CODIGOS_POR_LOTE);
  const tipo = leerTipo(o.tipo);
  if (o.cantidad < MIN_CODIGOS_POR_LOTE) {
    throw new LoteDemasiadoPequeno();
  }
  return { tipo, cantidad: o.cantidad, nombre };
}
export function leerLoteNuevo(entrada: unknown): LoteNuevo {
  const o = objetoCerrado(entrada, ['id', 'tipo', 'nombre', 'huellas']);
  exigir(typeof o.id === 'string' && ID_LOTE.test(o.id));
  const nombre = leerNombreLote(o.nombre);
  exigir(
    Array.isArray(o.huellas) && o.huellas.length >= MIN_CODIGOS_POR_LOTE && o.huellas.length <= MAX_CODIGOS_POR_LOTE,
  );
  const huellas = o.huellas.map((h: unknown) => {
    exigir(typeof h === 'string' && HUELLA.test(h));
    return h;
  });
  // Ordenadas por su valor y sin repetir: el orden del mensaje no puede llevar el orden en que se generaron.
  exigir(huellas.every((h, i) => i === 0 || (huellas[i - 1] as string) < h));
  return { id: o.id, tipo: leerTipo(o.tipo), nombre, huellas };
}

/**
 * Un punto de la escala llega como número entero y se guarda como su texto; cualquier otro valor llega como texto. Así
 * «4» como texto o 4 en una pregunta sin escala no pasan por una respuesta válida.
 */
function valorDe(valores: readonly string[], recibido: unknown): string {
  const comoNumero = typeof recibido === 'number' && Number.isSafeInteger(recibido);
  const texto = comoNumero ? String(recibido) : recibido;
  exigir(typeof texto === 'string' && valores.includes(texto) && esPuntoDeEscala(texto) === comoNumero);
  return texto;
}
/**
 * Las celdas que suma una respuesta, validadas contra las preguntas de su tipo. Quien no pudo ver su informe solo
 * contesta el filtro; el resto contesta todas las preguntas de su tipo, sin campos de más ni de menos.
 */
export function leerRespuestas(tipo: TipoDeCodigo, entrada: unknown): readonly Celda[] {
  const preguntas: Readonly<Record<string, readonly string[]>> = PREGUNTAS[tipo];
  if (tipo === 'participante') {
    exigir(entrada !== null && typeof entrada === 'object' && !Array.isArray(entrada));
    const filtro = Object.getOwnPropertyDescriptor(entrada, FILTRO);
    if (filtro !== undefined && 'value' in filtro && filtro.value === SIN_VER) {
      objetoCerrado(entrada, [FILTRO]);
      return [{ pregunta: FILTRO, valor: SIN_VER }];
    }
  }
  const nombres = Object.keys(preguntas);
  const o = objetoCerrado(entrada, nombres);
  return nombres.map((pregunta) => ({ pregunta, valor: valorDe(preguntas[pregunta] ?? [], o[pregunta]) }));
}
/** Las celdas ya leídas, otra vez comprobadas al cruzar el enlace privado del objeto durable. */
export function leerRespuestaRecibida(entrada: unknown): RespuestaRecibida {
  const o = objetoCerrado(entrada, ['huella', 'tipo', 'celdas']);
  exigir(typeof o.huella === 'string' && HUELLA.test(o.huella) && Array.isArray(o.celdas));
  const tipo = leerTipo(o.tipo);
  const celdas = o.celdas.map((c: unknown) => objetoCerrado(c, ['pregunta', 'valor']));
  // Sin prototipo: una pregunta llamada «__proto__» o «toString» no puede tocar el objeto ni pasar por heredada.
  const respuestas: Record<string, unknown> = Object.create(null);
  const definidas: Readonly<Record<string, readonly string[]>> = PREGUNTAS[tipo];
  for (const celda of celdas) {
    exigir(typeof celda.pregunta === 'string' && typeof celda.valor === 'string');
    exigir(Object.hasOwn(definidas, celda.pregunta) && !Object.hasOwn(respuestas, celda.pregunta));
    respuestas[celda.pregunta] = esPuntoDeEscala(celda.valor) ? Number(celda.valor) : celda.valor;
  }
  return { huella: o.huella, tipo, celdas: leerRespuestas(tipo, respuestas) };
}

function leerLote(entrada: unknown): LoteEncuesta {
  const o = objetoCerrado(entrada, ['id', 'numero', 'tipo', 'nombre', 'emitidos', 'consumidos', 'sinUsar']);
  exigir(typeof o.id === 'string' && ID_LOTE.test(o.id) && entero(o.numero) && o.numero >= 1);
  exigir(entero(o.emitidos) && entero(o.consumidos) && entero(o.sinUsar));
  exigir(o.consumidos + o.sinUsar === o.emitidos);
  return {
    id: o.id,
    numero: o.numero,
    tipo: leerTipo(o.tipo),
    nombre: leerNombreLote(o.nombre),
    emitidos: o.emitidos,
    consumidos: o.consumidos,
    sinUsar: o.sinUsar,
  };
}
function leerTotales(entrada: unknown): TotalesTipo {
  const o = objetoCerrado(entrada, ['emitidos', 'consumidos', 'sinUsar']);
  exigir(entero(o.emitidos) && entero(o.consumidos) && entero(o.sinUsar) && o.consumidos + o.sinUsar === o.emitidos);
  return { emitidos: o.emitidos, consumidos: o.consumidos, sinUsar: o.sinUsar };
}
/** Un resumen recibido tiene que ser exactamente el que sale de los recuentos: null, o las mismas claves y cifras. */
function exigirIgual(recibido: unknown, esperado: EscalaPregunta | MetaPregunta | null): void {
  if (esperado === null) {
    exigir(recibido === null);
    return;
  }
  const campos = Object.entries(esperado);
  const o = objetoCerrado(
    recibido,
    campos.map(([clave]) => clave),
  );
  exigir(campos.every(([clave, valor]) => o[clave] === valor));
}
function leerRecuentoPregunta(tipo: TipoDeCodigo, pregunta: string, entrada: unknown): RecuentoPregunta {
  const admitidos: readonly string[] = (PREGUNTAS[tipo] as Readonly<Record<string, readonly string[]>>)[pregunta] ?? [];
  const r = objetoCerrado(entrada, ['denominador', 'valores', 'escala', 'meta']);
  const v = objetoCerrado(r.valores, admitidos);
  exigir(entero(r.denominador));
  const valores: Record<string, number> = {};
  let suma = 0;
  for (const valor of admitidos) {
    const n = v[valor];
    exigir(entero(n));
    valores[valor] = n;
    suma += n;
  }
  exigir(suma === r.denominador);
  const resumen = resumenDe(tipo, pregunta, valores);
  exigirIgual(r.escala, resumen.escala);
  exigirIgual(r.meta, resumen.meta);
  return { denominador: r.denominador, valores, ...resumen };
}
function leerRecuentosTipo(tipo: TipoDeCodigo, entrada: unknown): RecuentosTipo {
  const o = objetoCerrado(entrada, ['respuestas', 'preguntas']);
  exigir(entero(o.respuestas));
  const nombres = Object.keys(PREGUNTAS[tipo]);
  const p = objetoCerrado(o.preguntas, nombres);
  const preguntas: Record<string, RecuentoPregunta> = {};
  for (const pregunta of nombres) {
    preguntas[pregunta] = leerRecuentoPregunta(tipo, pregunta, p[pregunta]);
  }
  return { respuestas: o.respuestas, preguntas };
}
export function leerResultadosEncuesta(entrada: unknown): ResultadosEncuesta {
  const o = objetoCerrado(entrada, ['version', 'cuestionario', 'abierta', 'lotes', 'totales', 'recuentos']);
  exigir(o.version === 2 && o.cuestionario === CUESTIONARIO && typeof o.abierta === 'boolean');
  exigir(Array.isArray(o.lotes) && o.lotes.length <= MAX_LOTES);
  const lotes = o.lotes.map(leerLote);
  exigir(new Set(lotes.map((l) => l.id)).size === lotes.length);
  const t = objetoCerrado(o.totales, TIPOS_DE_CODIGO);
  const totales = { participante: leerTotales(t.participante), profesional: leerTotales(t.profesional) };
  let recuentos: ResultadosEncuesta['recuentos'] = null;
  if (o.recuentos !== null) {
    exigir(!o.abierta);
    const r = objetoCerrado(o.recuentos, TIPOS_DE_CODIGO);
    recuentos = {
      participante: leerRecuentosTipo('participante', r.participante),
      profesional: leerRecuentosTipo('profesional', r.profesional),
    };
  } else {
    exigir(o.abierta);
  }
  return { version: 2, cuestionario: CUESTIONARIO, abierta: o.abierta, lotes, totales, recuentos };
}
function conSesion(entrada: unknown): { o: Record<string, unknown>; sesion: SesionPanelActiva } | SesionPanelInactiva {
  exigir(entrada !== null && typeof entrada === 'object' && !Array.isArray(entrada));
  const estado = Object.getOwnPropertyDescriptor(entrada, 'estado');
  exigir(estado !== undefined && 'value' in estado);
  if (estado.value === 'sustituida' || estado.value === 'caducada' || estado.value === 'cerrada') {
    const inactiva = leerEstadoSesionPanel(entrada);
    exigir(inactiva.estado !== 'activa');
    return inactiva;
  }
  const claves = Object.keys(entrada);
  const o = objetoCerrado(entrada, claves);
  const sesion = leerEstadoSesionPanel(o.sesion);
  exigir(sesion.estado === 'activa');
  return { o, sesion };
}
export function leerResultadoEncuestaSesion(entrada: unknown): ResultadoEncuestaSesion {
  const leido = conSesion(entrada);
  if (!('o' in leido)) {
    return leido;
  }
  if (leido.o.estado === 'cuestionario_anterior') {
    objetoCerrado(leido.o, ['estado', 'sesion']);
    return { estado: 'cuestionario_anterior', sesion: leido.sesion };
  }
  const o = objetoCerrado(leido.o, ['estado', 'sesion', 'encuesta']);
  exigir(o.estado === 'activa');
  return { estado: 'activa', sesion: leido.sesion, encuesta: leerResultadosEncuesta(o.encuesta) };
}
export function leerResultadoCrearLote(entrada: unknown): ResultadoCrearLote {
  const leido = conSesion(entrada);
  if (!('o' in leido)) {
    return leido;
  }
  if (leido.o.estado === 'creado') {
    const o = objetoCerrado(leido.o, ['estado', 'sesion', 'lote']);
    return { estado: 'creado', sesion: leido.sesion, lote: leerLote(o.lote) };
  }
  const o = objetoCerrado(leido.o, ['estado', 'sesion']);
  exigir(o.estado === 'encuesta_cerrada' || o.estado === 'lleno' || o.estado === 'cuestionario_anterior');
  return { estado: o.estado, sesion: leido.sesion };
}
