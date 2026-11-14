/** Autoridad privada para activar el candidato exacto; ningún recibo ni JWT por sí solo concede un efecto. */
import type { IdentidadEjecucionGitHub } from './oidc-github.ts';
import {
  type EvidenciaEjecucionCompletada,
  esEnteroTrabajo,
  esIdEjecucion,
  exigirTrabajo,
  leerEstadoTrabajosPrivado,
  leerReferenciaTrabajo,
  objetoTrabajo,
  type ReferenciaTrabajo,
  type TrabajoPrivado,
} from './trabajos.ts';

export interface ReferenciaActivacion extends ReferenciaTrabajo {
  readonly runId: string;
}
export interface SolicitudActivacion extends ReferenciaActivacion {
  readonly revisionEsperada: number;
}
export interface EvidenciaActivacion {
  readonly sha256Indice: string;
  readonly sha256ManifiestoWeb: string;
  readonly generacion: { readonly revisionCodigo: string; readonly sha256Manifiesto: string };
  readonly artefacto: {
    readonly revisionCodigo: string;
    readonly huellaPaquete: string;
    readonly sha256Artefacto: string;
  };
  readonly anterior: { readonly versionId: string; readonly deploymentId: string };
}
export type ErrorActivacion = 'candidato_no_verificable' | 'despliegue_no_admitido';
export type PasoActivacion =
  | { readonly tipo: 'preparar'; readonly evidencia: EvidenciaActivacion }
  | { readonly tipo: 'subiendo' | 'promoviendo' }
  | { readonly tipo: 'subida'; readonly versionId: string }
  | {
      readonly tipo: 'confirmada';
      readonly versionId: string;
      readonly deploymentId: string;
      readonly sha256ManifiestoWeb: string;
    }
  | { readonly tipo: 'rechazar'; readonly error: ErrorActivacion };
export interface RegistroPasoActivacion extends SolicitudActivacion {
  readonly paso: PasoActivacion;
}
export interface EvidenciaIntentoActivacionCompletado extends Omit<EvidenciaEjecucionCompletada, 'runAttempt'> {
  readonly runAttempt: string;
}
export interface RecuperacionActivacion {
  readonly version: 1;
  readonly intento: string;
  readonly revisionBase: number;
  readonly anterior: EvidenciaIntentoActivacionCompletado;
}
export interface ActivacionPrivada {
  readonly recuperacion?: RecuperacionActivacion;
  readonly revisionBase: number;
  readonly trabajo: TrabajoPrivado;
  readonly fase: 'reservada' | 'preparada' | 'subiendo' | 'subida' | 'promoviendo' | 'confirmada' | 'rechazada';
  readonly creadoEn: number;
  readonly actualizadoEn: number;
  readonly evidencia: EvidenciaActivacion | null;
  readonly versionId: string | null;
  readonly deploymentId: string | null;
  readonly error: ErrorActivacion | null;
}
export interface EstadoActivacionPrivado {
  readonly version: 1;
  readonly revision: number;
  readonly ultimaActivacion: ActivacionPrivada | null;
}
export interface ResultadoTransicionActivacion {
  readonly estado: 'aplicado' | 'repetido' | 'conflicto' | 'ocupado';
  readonly activacion: EstadoActivacionPrivado;
}
/**
 * La frontera verifica la identidad federada (OIDC). El almacén vuelve a cotejar identidad, reloj, referencia y
 * revisión esperada (comparar y sustituir) dentro de la transacción.
 */
export interface AlmacenActivacion {
  prepararActivacion(): Promise<void>;
  leerActivacionPrivada(): Promise<EstadoActivacionPrivado>;
  reservarActivacion(
    solicitud: SolicitudActivacion,
    identidad: IdentidadEjecucionGitHub,
  ): Promise<ResultadoTransicionActivacion>;
  registrarPasoActivacion(
    registro: RegistroPasoActivacion,
    identidad: IdentidadEjecucionGitHub,
  ): Promise<ResultadoTransicionActivacion>;
}
export interface AlmacenRecuperacionActivacion extends AlmacenActivacion {
  recuperarActivacion(
    solicitud: SolicitudActivacion,
    identidad: IdentidadEjecucionGitHub,
    anterior: EvidenciaIntentoActivacionCompletado,
  ): Promise<ResultadoTransicionActivacion>;
  registrarPasoRecuperacionActivacion(
    registro: RegistroPasoActivacion,
    identidad: IdentidadEjecucionGitHub,
  ): Promise<ResultadoTransicionActivacion>;
}
export function admiteRecuperacionActivacion(almacen: AlmacenActivacion): almacen is AlmacenRecuperacionActivacion {
  return (
    'recuperarActivacion' in almacen &&
    typeof almacen.recuperarActivacion === 'function' &&
    'registrarPasoRecuperacionActivacion' in almacen &&
    typeof almacen.registrarPasoRecuperacionActivacion === 'function'
  );
}
export function leerEvidenciaIntentoActivacion(entrada: unknown): EvidenciaIntentoActivacionCompletado {
  const o = objetoTrabajo(
    entrada,
    'conclusion,estado,evento,propietarioId,repositorioId,runAttempt,runId,sha,workflowPath',
  );
  exigirTrabajo(o.estado === 'completed' && o.evento === 'workflow_dispatch');
  exigirTrabajo(
    esIdEjecucion(o.runId) &&
      esIdEjecucion(o.runAttempt) &&
      esIdEjecucion(o.repositorioId) &&
      esIdEjecucion(o.propietarioId),
  );
  exigirTrabajo(typeof o.sha === 'string' && /^[0-9a-f]{40}$/.test(o.sha));
  exigirTrabajo(
    typeof o.workflowPath === 'string' && /^\.github\/workflows\/[A-Za-z0-9_.-]+\.ya?ml$/.test(o.workflowPath),
  );
  const conclusion = (
    ['success', 'failure', 'neutral', 'cancelled', 'skipped', 'timed_out', 'action_required', 'stale'] as const
  ).find((c) => c === o.conclusion);
  exigirTrabajo(conclusion !== undefined);
  return Object.freeze({
    estado: 'completed',
    evento: 'workflow_dispatch',
    runId: o.runId,
    runAttempt: o.runAttempt,
    repositorioId: o.repositorioId,
    propietarioId: o.propietarioId,
    sha: o.sha,
    workflowPath: o.workflowPath,
    conclusion,
  });
}
export function evidenciaIntentoCoincide(e: EvidenciaIntentoActivacionCompletado, trabajo: TrabajoPrivado): boolean {
  return (
    e.runId === trabajo.runId &&
    e.repositorioId === trabajo.confianza.repositorioId &&
    e.propietarioId === trabajo.confianza.propietarioId &&
    e.sha === trabajo.confianza.sha &&
    trabajo.confianza.workflowRef.endsWith(`/${e.workflowPath}@${trabajo.confianza.ref}`)
  );
}
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const TAM_SHA = 40;
const TAM_HASH = 64;
const TAM_PAQUETE = 16;
function objeto(entrada: unknown, campos: string) {
  return objetoTrabajo(entrada, campos.split(',').sort().join(','));
}
function hash(valor: unknown, longitud: number): string {
  exigirTrabajo(typeof valor === 'string' && valor.length === longitud && /^[0-9a-f]+$/.test(valor));
  return valor;
}
export function leerIdVersionActivacion(entrada: unknown): string {
  exigirTrabajo(typeof entrada === 'string' && UUID.test(entrada));
  return entrada;
}
function leerError(entrada: unknown): ErrorActivacion {
  exigirTrabajo(entrada === 'candidato_no_verificable' || entrada === 'despliegue_no_admitido');
  return entrada;
}
export function leerReferenciaActivacion(entrada: unknown): ReferenciaActivacion {
  const o = objeto(entrada, 'solicitudId,revisionReserva,runId');
  const referencia = leerReferenciaTrabajo({ solicitudId: o.solicitudId, revisionReserva: o.revisionReserva });
  exigirTrabajo(esIdEjecucion(o.runId));
  return Object.freeze({ ...referencia, runId: o.runId });
}
export function leerSolicitudActivacion(entrada: unknown): SolicitudActivacion {
  const o = objeto(entrada, 'solicitudId,revisionReserva,runId,revisionEsperada');
  const referencia = leerReferenciaActivacion({
    solicitudId: o.solicitudId,
    revisionReserva: o.revisionReserva,
    runId: o.runId,
  });
  exigirTrabajo(esEnteroTrabajo(o.revisionEsperada) && o.revisionEsperada < Number.MAX_SAFE_INTEGER);
  return Object.freeze({ ...referencia, revisionEsperada: o.revisionEsperada });
}
export function leerEvidenciaActivacion(entrada: unknown): EvidenciaActivacion {
  const o = objeto(entrada, 'sha256Indice,sha256ManifiestoWeb,generacion,artefacto,anterior');
  const g = objeto(o.generacion, 'revisionCodigo,sha256Manifiesto');
  const a = objeto(o.artefacto, 'revisionCodigo,huellaPaquete,sha256Artefacto');
  const anterior = objeto(o.anterior, 'versionId,deploymentId');
  const revisionCodigo = hash(g.revisionCodigo, TAM_SHA);
  exigirTrabajo(a.revisionCodigo === revisionCodigo);
  return Object.freeze({
    sha256Indice: hash(o.sha256Indice, TAM_HASH),
    sha256ManifiestoWeb: hash(o.sha256ManifiestoWeb, TAM_HASH),
    generacion: Object.freeze({ revisionCodigo, sha256Manifiesto: hash(g.sha256Manifiesto, TAM_HASH) }),
    artefacto: Object.freeze({
      revisionCodigo,
      huellaPaquete: hash(a.huellaPaquete, TAM_PAQUETE),
      sha256Artefacto: hash(a.sha256Artefacto, TAM_HASH),
    }),
    anterior: Object.freeze({
      versionId: leerIdVersionActivacion(anterior.versionId),
      deploymentId: leerIdVersionActivacion(anterior.deploymentId),
    }),
  });
}
export function leerPasoActivacion(entrada: unknown): PasoActivacion {
  exigirTrabajo(entrada !== null && typeof entrada === 'object');
  const tipo = Object.getOwnPropertyDescriptor(entrada, 'tipo')?.value;
  if (tipo === 'preparar') {
    const o = objeto(entrada, 'tipo,evidencia');
    return Object.freeze({ tipo, evidencia: leerEvidenciaActivacion(o.evidencia) });
  }
  if (tipo === 'subida') {
    const o = objeto(entrada, 'tipo,versionId');
    return Object.freeze({ tipo, versionId: leerIdVersionActivacion(o.versionId) });
  }
  if (tipo === 'confirmada') {
    const o = objeto(entrada, 'tipo,versionId,deploymentId,sha256ManifiestoWeb');
    return Object.freeze({
      tipo,
      versionId: leerIdVersionActivacion(o.versionId),
      deploymentId: leerIdVersionActivacion(o.deploymentId),
      sha256ManifiestoWeb: hash(o.sha256ManifiestoWeb, TAM_HASH),
    });
  }
  if (tipo === 'rechazar') {
    const o = objeto(entrada, 'tipo,error');
    return Object.freeze({ tipo, error: leerError(o.error) });
  }
  objeto(entrada, 'tipo');
  exigirTrabajo(tipo === 'subiendo' || tipo === 'promoviendo');
  return Object.freeze({ tipo });
}
export function leerRegistroPasoActivacion(entrada: unknown): RegistroPasoActivacion {
  const o = objeto(entrada, 'solicitudId,revisionReserva,runId,revisionEsperada,paso');
  const solicitud = leerSolicitudActivacion({
    solicitudId: o.solicitudId,
    revisionReserva: o.revisionReserva,
    runId: o.runId,
    revisionEsperada: o.revisionEsperada,
  });
  return Object.freeze({ ...solicitud, paso: leerPasoActivacion(o.paso) });
}
/** Solo admite instantáneas modernas terminadas y validadas; un documento legado nunca gana autoridad de activación. */
export function leerTrabajoActivable(entrada: unknown): TrabajoPrivado {
  exigirTrabajo(entrada !== null && typeof entrada === 'object');
  const revision = Object.getOwnPropertyDescriptor(entrada, 'revisionReserva')?.value;
  const trabajo = leerEstadoTrabajosPrivado({ version: 2, revision, ultimoTrabajo: entrada }).ultimoTrabajo;
  exigirTrabajo(
    trabajo !== null &&
      trabajo.estado === 'terminado' &&
      trabajo.resultado?.resultado === 'validado' &&
      trabajo.runId !== null &&
      trabajo.huellaRecibo !== null &&
      trabajo.protocoloInicio === 'obligatorio' &&
      trabajo.inicioConfirmado,
  );
  return trabajo;
}
function leerFase(
  fase: unknown,
  campos: Pick<ActivacionPrivada, 'evidencia' | 'versionId' | 'deploymentId' | 'error'>,
): ActivacionPrivada['fase'] {
  exigirTrabajo(
    fase === 'reservada' ||
      fase === 'preparada' ||
      fase === 'subiendo' ||
      fase === 'subida' ||
      fase === 'promoviendo' ||
      fase === 'confirmada' ||
      fase === 'rechazada',
  );
  const { evidencia, versionId, deploymentId, error } = campos;
  if (fase === 'reservada') {
    exigirTrabajo(evidencia === null);
  } else if (fase !== 'rechazada') {
    exigirTrabajo(evidencia !== null);
  }
  const conVersion = fase === 'subida' || fase === 'promoviendo' || fase === 'confirmada';
  exigirTrabajo((versionId !== null) === conVersion);
  exigirTrabajo((deploymentId !== null) === (fase === 'confirmada'));
  exigirTrabajo((error !== null) === (fase === 'rechazada'));
  return fase;
}
function leerRecuperacion(
  entrada: unknown,
  trabajo: TrabajoPrivado,
  revision: { readonly base: number; readonly actual: number },
): RecuperacionActivacion {
  const r = objeto(entrada, 'version,intento,revisionBase,anterior');
  const anterior = leerEvidenciaIntentoActivacion(r.anterior);
  exigirTrabajo(r.version === 1 && esIdEjecucion(r.intento) && Number(r.intento) > 1);
  exigirTrabajo(esEnteroTrabajo(r.revisionBase) && r.revisionBase > revision.base && r.revisionBase < revision.actual);
  exigirTrabajo(Number(anterior.runAttempt) === Number(r.intento) - 1 && evidenciaIntentoCoincide(anterior, trabajo));
  return Object.freeze({ version: 1, intento: r.intento, revisionBase: r.revisionBase, anterior });
}
function leerActivacion(entrada: unknown, revision: number): ActivacionPrivada {
  const conRecuperacion = entrada !== null && typeof entrada === 'object' && Object.hasOwn(entrada, 'recuperacion');
  const o = objeto(
    entrada,
    `revisionBase,trabajo,fase,creadoEn,actualizadoEn,evidencia,versionId,deploymentId,error${conRecuperacion ? ',recuperacion' : ''}`,
  );
  exigirTrabajo(esEnteroTrabajo(o.revisionBase) && o.revisionBase < revision);
  exigirTrabajo(esEnteroTrabajo(o.creadoEn) && esEnteroTrabajo(o.actualizadoEn) && o.actualizadoEn >= o.creadoEn);
  const trabajo = leerTrabajoActivable(o.trabajo);
  exigirTrabajo(o.creadoEn >= trabajo.actualizadoEn);
  const evidencia = o.evidencia === null ? null : leerEvidenciaActivacion(o.evidencia);
  if (evidencia) {
    exigirTrabajo(
      evidencia.artefacto.revisionCodigo === trabajo.confianza.sha &&
        evidencia.artefacto.huellaPaquete === trabajo.resultado?.huellaPaquete,
    );
  }
  const versionId = o.versionId === null ? null : leerIdVersionActivacion(o.versionId);
  const deploymentId = o.deploymentId === null ? null : leerIdVersionActivacion(o.deploymentId);
  const error = o.error === null ? null : leerError(o.error);
  const fase = leerFase(o.fase, { evidencia, versionId, deploymentId, error });
  const recuperacion = conRecuperacion
    ? leerRecuperacion(o.recuperacion, trabajo, { base: o.revisionBase, actual: revision })
    : undefined;
  return Object.freeze({
    ...(recuperacion ? { recuperacion } : {}),
    revisionBase: o.revisionBase,
    trabajo,
    fase,
    creadoEn: o.creadoEn,
    actualizadoEn: o.actualizadoEn,
    evidencia,
    versionId,
    deploymentId,
    error,
  });
}
export function leerEstadoActivacionPrivado(entrada: unknown): EstadoActivacionPrivado {
  const o = objeto(entrada, 'version,revision,ultimaActivacion');
  exigirTrabajo(o.version === 1 && esEnteroTrabajo(o.revision));
  exigirTrabajo(o.ultimaActivacion !== null || o.revision === 0);
  return Object.freeze({
    version: 1,
    revision: o.revision,
    ultimaActivacion: o.ultimaActivacion === null ? null : leerActivacion(o.ultimaActivacion, o.revision),
  });
}
export function leerResultadoTransicionActivacion(entrada: unknown): ResultadoTransicionActivacion {
  const o = objeto(entrada, 'estado,activacion');
  exigirTrabajo(
    o.estado === 'aplicado' || o.estado === 'repetido' || o.estado === 'conflicto' || o.estado === 'ocupado',
  );
  const activacion = leerEstadoActivacionPrivado(o.activacion);
  exigirTrabajo(o.estado === 'conflicto' || activacion.ultimaActivacion !== null);
  return Object.freeze({ estado: o.estado, activacion });
}
