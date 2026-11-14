/** Protocolo del enlace privado del entorno. La frontera autentica Access/OIDC antes; aquí no hay credenciales del navegador. */
import {
  leerCatalogoDeRecibo,
  leerDatosDeRecibo,
  MAX_OBSERVACION_DATOS_BYTES,
} from '../../administracion/datos-trabajo.ts';
import type { ResultadoDespacho } from '../../administracion/ejecutor-github.ts';
import { type IdentidadEjecucionGitHub, leerConfianzaOidcGitHub } from '../../administracion/oidc-github.ts';
import {
  type AlmacenTrabajosProgramados,
  leerSolicitudTrabajoProgramado,
} from '../../administracion/programacion-trabajos.ts';
import { leerAccesoSesionPanel } from '../../administracion/sesion.ts';
import {
  type AlmacenTrabajosActualizacion,
  type EvidenciaEjecucionCompletada,
  esEnteroTrabajo,
  esIdEjecucion,
  exigirTrabajo,
  type InicioTrabajo,
  leerEvidenciaEjecucionCompletada,
  leerInicioTrabajo,
  leerReciboTrabajo,
  leerReferenciaTrabajo,
  leerResultadoReservaTrabajo,
  leerResultadoRetiradaTrabajo,
  leerResultadoTransicionTrabajo,
  leerRetiradaTrabajo,
  leerSolicitudTrabajo,
  objetoTrabajo,
  type ReciboTrabajo,
  type ReferenciaTrabajo,
  type RetiradaTrabajo,
  type SolicitudTrabajo,
} from '../../administracion/trabajos.ts';

export const MAX_MENSAJE_TRABAJO_DURABLE = 8192;
export const MAX_RESPUESTA_TRABAJO_DURABLE = 8192;
export const MAX_MENSAJE_RECIBO_DURABLE = MAX_OBSERVACION_DATOS_BYTES + MAX_MENSAJE_TRABAJO_DURABLE;
const MAX_CAMPO_IDENTIDAD = 512;
const MAX_JTI = 128;
const MS_SEGUNDO = 1000;
const RUTAS = new Set([
  '/trabajos/preparar',
  '/trabajos/programada',
  '/trabajos/leer',
  '/trabajos/reservar',
  '/trabajos/privado',
  '/trabajos/datos',
  '/trabajos/despacho',
  '/trabajos/recibo',
  '/trabajos/inicio',
  '/trabajos/retirar',
  '/trabajos/sin-recibo',
]);
export function esRutaTrabajosDurable(ruta: string): boolean {
  return RUTAS.has(ruta);
}
export function leerHuellaReciboDurable(entrada: unknown): string {
  exigirTrabajo(typeof entrada === 'string' && /^[0-9a-f]{64}$/.test(entrada));
  return entrada;
}
/** Solo estructura de una identidad ya verificada. Nunca interpreta un token, claims o nombres visibles. */
export function leerIdentidadTrabajoDurable(entrada: unknown): IdentidadEjecucionGitHub {
  const o = objetoTrabajo(
    entrada,
    'caducaEn,emitidoEn,jti,propietarioId,ref,repositorioId,runAttempt,runId,sha,workflowRef,workflowSha',
  );
  for (const clave of ['repositorioId', 'propietarioId', 'ref', 'workflowRef', 'workflowSha', 'sha', 'jti']) {
    const valor = o[clave];
    exigirTrabajo(
      typeof valor === 'string' &&
        valor.length > 0 &&
        valor.length <= MAX_CAMPO_IDENTIDAD &&
        !/[\s\p{Cc}]/u.test(valor),
    );
  }
  exigirTrabajo(esIdEjecucion(o.runId) && esIdEjecucion(o.runAttempt));
  exigirTrabajo(typeof o.jti === 'string' && new TextEncoder().encode(o.jti).byteLength <= MAX_JTI);
  exigirTrabajo(esEnteroTrabajo(o.emitidoEn) && esEnteroTrabajo(o.caducaEn));
  exigirTrabajo(Number.isSafeInteger(o.emitidoEn * MS_SEGUNDO) && Number.isSafeInteger(o.caducaEn * MS_SEGUNDO));
  // Los campos textuales se comprobaron en el bucle; la copia no expone el objeto del llamador.
  return Object.freeze({
    repositorioId: o.repositorioId as string,
    propietarioId: o.propietarioId as string,
    ref: o.ref as string,
    workflowRef: o.workflowRef as string,
    workflowSha: o.workflowSha as string,
    sha: o.sha as string,
    runId: o.runId,
    runAttempt: o.runAttempt,
    jti: o.jti,
    emitidoEn: o.emitidoEn,
    caducaEn: o.caducaEn,
  });
}
export function leerDespachoTrabajoDurable(entrada: unknown): ResultadoDespacho {
  exigirTrabajo(entrada !== null && typeof entrada === 'object');
  const descriptor = Object.getOwnPropertyDescriptor(entrada, 'estado');
  const o = objetoTrabajo(entrada, descriptor?.value === 'despachada' ? 'estado,runId' : 'estado');
  if (o.estado === 'despachada') {
    exigirTrabajo(esIdEjecucion(o.runId));
    return { estado: 'despachada', runId: o.runId };
  }
  exigirTrabajo(o.estado === 'rechazada' || o.estado === 'incierta');
  return { estado: o.estado };
}
function sesion(almacen: AlmacenTrabajosActualizacion, ruta: string, cuerpo: unknown) {
  if (ruta === '/trabajos/retirar') {
    const o = objetoTrabajo(cuerpo, 'acceso,retirada');
    const acceso = leerAccesoSesionPanel(o.acceso);
    const retirada = leerRetiradaTrabajo(o.retirada);
    return () => almacen.retirarTrabajoDeSesion(acceso, retirada);
  }
  if (ruta === '/trabajos/leer') {
    const o = objetoTrabajo(cuerpo, 'acceso');
    const acceso = leerAccesoSesionPanel(o.acceso);
    return () => almacen.leerTrabajoDeSesion(acceso);
  }
  const o = objetoTrabajo(cuerpo, 'acceso,confianza,solicitud');
  const acceso = leerAccesoSesionPanel(o.acceso);
  const solicitud = leerSolicitudTrabajo(o.solicitud);
  const confianza = leerConfianzaOidcGitHub(o.confianza);
  return () => almacen.reservarTrabajoDeSesion(acceso, solicitud, confianza);
}
function privada(almacen: AlmacenTrabajosActualizacion, ruta: string, cuerpo: unknown): () => Promise<unknown> {
  if (ruta === '/trabajos/inicio') {
    const o = objetoTrabajo(cuerpo, 'identidad,inicio');
    const inicio = leerInicioTrabajo(o.inicio);
    const identidad = leerIdentidadTrabajoDurable(o.identidad);
    return () => almacen.confirmarInicio(inicio, identidad);
  }
  if (ruta === '/trabajos/sin-recibo') {
    const o = objetoTrabajo(cuerpo, 'evidencia,referencia');
    const referencia = leerReferenciaTrabajo(o.referencia);
    const evidencia = leerEvidenciaEjecucionCompletada(o.evidencia);
    return () => almacen.finalizarEjecucionSinRecibo(referencia, evidencia);
  }
  if (ruta === '/trabajos/despacho') {
    const o = objetoTrabajo(cuerpo, 'referencia,resultado');
    const referencia = leerReferenciaTrabajo(o.referencia);
    const resultado = leerDespachoTrabajoDurable(o.resultado);
    return () => almacen.anotarDespacho(referencia, resultado);
  }
  const tieneEstado = cuerpo !== null && typeof cuerpo === 'object' && Object.hasOwn(cuerpo, 'estado');
  const tieneCatalogo = cuerpo !== null && typeof cuerpo === 'object' && Object.hasOwn(cuerpo, 'catalogo');
  exigirTrabajo(!tieneCatalogo || tieneEstado);
  const anteriores = tieneEstado ? 'estado,huellaRecibo,identidad,recibo' : 'huellaRecibo,identidad,recibo';
  const campos = tieneCatalogo ? 'catalogo,estado,huellaRecibo,identidad,recibo' : anteriores;
  const o = objetoTrabajo(cuerpo, campos);
  const recibo = leerReciboTrabajo(o.recibo);
  const huella = leerHuellaReciboDurable(o.huellaRecibo);
  const identidad = leerIdentidadTrabajoDurable(o.identidad);
  const estado = tieneEstado ? leerDatosDeRecibo(recibo, o.estado) : undefined;
  const catalogo = tieneCatalogo ? leerCatalogoDeRecibo(recibo, o.catalogo) : undefined;
  exigirTrabajo(catalogo == null || estado != null);
  return () => almacen.registrarRecibo(recibo, huella, identidad, estado, catalogo);
}
function accionValida(
  almacen: AlmacenTrabajosActualizacion & Partial<AlmacenTrabajosProgramados>,
  ruta: string,
  cuerpo: unknown,
): (() => Promise<unknown>) | undefined {
  if (!esRutaTrabajosDurable(ruta)) {
    return undefined;
  }
  try {
    if (ruta === '/trabajos/datos') {
      objetoTrabajo(cuerpo, '');
      return () => almacen.leerDatosDelUltimoTrabajo();
    }
    if (ruta === '/trabajos/programada') {
      const o = objetoTrabajo(cuerpo, 'confianza,solicitud');
      const solicitud = leerSolicitudTrabajoProgramado(o.solicitud);
      const confianza = leerConfianzaOidcGitHub(o.confianza);
      const reservar = almacen.reservarTrabajoProgramado?.bind(almacen);
      return reservar ? () => reservar(solicitud, confianza) : undefined;
    }
    if (ruta === '/trabajos/preparar' || ruta === '/trabajos/privado') {
      objetoTrabajo(cuerpo, '');
      return ruta === '/trabajos/privado'
        ? () => almacen.leerTrabajoPrivado()
        : async () => {
            await almacen.prepararTrabajos();
            return { correcto: true };
          };
    }
    return ruta === '/trabajos/leer' || ruta === '/trabajos/reservar' || ruta === '/trabajos/retirar'
      ? sesion(almacen, ruta, cuerpo)
      : privada(almacen, ruta, cuerpo);
  } catch {
    return undefined;
  }
}
/** La captura solo cubre la forma de entrada; los fallos SQL se propagan al adaptador y conservan su clasificación. */
export async function operarTrabajosDurable(
  almacen: AlmacenTrabajosActualizacion & Partial<AlmacenTrabajosProgramados>,
  ruta: string,
  cuerpo: unknown,
): Promise<unknown> {
  const accion = accionValida(almacen, ruta, cuerpo);
  return accion ? accion() : undefined;
}
export function leerReservaDurable(entrada: unknown, solicitud: SolicitudTrabajo) {
  const resultado = leerResultadoReservaTrabajo(entrada);
  if (resultado.estado === 'nueva' || resultado.estado === 'repetida') {
    const t = resultado.trabajos.ultimoTrabajo;
    exigirTrabajo(
      t !== null &&
        t.solicitudId === solicitud.solicitudId &&
        t.accion === solicitud.accion &&
        t.revisionBase === solicitud.revisionEsperada &&
        t.revisionReserva === solicitud.revisionEsperada + 1,
    );
  }
  return resultado;
}
function leerTransicionDurable(entrada: unknown, referencia: ReferenciaTrabajo) {
  const resultado = leerResultadoTransicionTrabajo(entrada);
  if (resultado.estado !== 'conflicto') {
    const t = resultado.trabajos.ultimoTrabajo;
    exigirTrabajo(
      t !== null && t.solicitudId === referencia.solicitudId && t.revisionReserva === referencia.revisionReserva,
    );
  }
  return resultado;
}
export function leerTransicionDespachoDurable(
  entrada: unknown,
  referencia: ReferenciaTrabajo,
  despacho: ResultadoDespacho,
) {
  const resultado = leerTransicionDurable(entrada, referencia);
  if (resultado.estado !== 'conflicto') {
    const t = resultado.trabajos.ultimoTrabajo;
    if (despacho.estado === 'despachada') {
      exigirTrabajo(t?.runId === despacho.runId);
    }
    if (despacho.estado === 'rechazada') {
      exigirTrabajo(t?.resultado?.resultado === 'despacho-rechazado');
    }
  }
  return resultado;
}
export function leerTransicionReciboDurable(
  entrada: unknown,
  recibo: ReciboTrabajo,
  identidad: IdentidadEjecucionGitHub,
) {
  const resultado = leerTransicionDurable(entrada, recibo);
  if (resultado.estado !== 'conflicto') {
    const t = resultado.trabajos.ultimoTrabajo;
    const { solicitudId: _id, accion: _accion, revisionReserva: _revision, ...resumen } = recibo;
    exigirTrabajo(t?.runId === identidad.runId && t.accion === recibo.accion && t.estado === 'terminado');
    exigirTrabajo(JSON.stringify(t.resultado) === JSON.stringify(resumen));
  }
  return resultado;
}

export function leerTransicionInicioDurable(
  entrada: unknown,
  inicio: InicioTrabajo,
  identidad: IdentidadEjecucionGitHub,
) {
  const resultado = leerTransicionDurable(entrada, inicio);
  if (resultado.estado !== 'conflicto') {
    const t = resultado.trabajos.ultimoTrabajo;
    exigirTrabajo(t?.runId === identidad.runId && t.accion === inicio.accion && t.estado === 'despachado');
  }
  return resultado;
}
export function leerRetiradaDurable(entrada: unknown, retirada: RetiradaTrabajo) {
  const resultado = leerResultadoRetiradaTrabajo(entrada);
  if (resultado.estado === 'retirado') {
    const t = resultado.trabajos.ultimoTrabajo;
    exigirTrabajo(t?.solicitudId === retirada.solicitudId && t.revisionReserva === retirada.revisionReserva);
    exigirTrabajo(resultado.trabajos.revision === retirada.revisionEsperada + 1);
  }
  return resultado;
}
export function leerTransicionSinReciboDurable(
  entrada: unknown,
  referencia: ReferenciaTrabajo,
  evidencia: EvidenciaEjecucionCompletada,
) {
  const resultado = leerTransicionDurable(entrada, referencia);
  if (resultado.estado !== 'conflicto') {
    const t = resultado.trabajos.ultimoTrabajo;
    exigirTrabajo(t?.runId === evidencia.runId && t.resultado?.resultado === 'ejecucion-sin-recibo');
  }
  return resultado;
}
