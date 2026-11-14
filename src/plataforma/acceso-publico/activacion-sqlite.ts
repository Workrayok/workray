/** Fases durables en la misma autoridad SQL. El llamador conserva la transacción durante cada CAS. */
import {
  type ActivacionPrivada,
  type EstadoActivacionPrivado,
  type EvidenciaIntentoActivacionCompletado,
  evidenciaIntentoCoincide,
  leerEstadoActivacionPrivado,
  leerEvidenciaIntentoActivacion,
  leerTrabajoActivable,
  type PasoActivacion,
  type ReferenciaActivacion,
  type RegistroPasoActivacion,
  type ResultadoTransicionActivacion,
  type SolicitudActivacion,
} from '../../administracion/activacion.ts';
import type { IdentidadEjecucionGitHub } from '../../administracion/oidc-github.ts';
import type { TrabajoPrivado } from '../../administracion/trabajos.ts';
import { esEnteroTrabajo, exigirTrabajo, objetoTrabajo } from '../../administracion/trabajos.ts';
import type { SqlAccesoPublico } from './sqlite.ts';
import { identidadCoincide, leerTrabajosSqlite } from './trabajos-sqlite.ts';

const MAX_DOCUMENTO = 16_384;
function existeTabla(sql: SqlAccesoPublico): boolean {
  return (
    sql.filas("SELECT name FROM sqlite_master WHERE type='table' AND name='administracion_activacion'").length === 1
  );
}
export function leerActivacionSqlite(sql: SqlAccesoPublico, ahora: number): EstadoActivacionPrivado {
  const metadata = sql.filas('SELECT * FROM publico_estado WHERE id=1')[0];
  exigirTrabajo(metadata?.version === 1 && metadata.activacion_panel_version === 1 && existeTabla(sql));
  const filas = sql.filas('SELECT * FROM administracion_activacion');
  exigirTrabajo(filas.length === 1);
  const fila = objetoTrabajo(filas[0], 'documento,id,reloj,version');
  exigirTrabajo(fila.id === 1 && fila.version === 1 && esEnteroTrabajo(fila.reloj) && ahora >= fila.reloj);
  exigirTrabajo(
    typeof fila.documento === 'string' && new TextEncoder().encode(fila.documento).byteLength <= MAX_DOCUMENTO,
  );
  const estado = leerEstadoActivacionPrivado(JSON.parse(fila.documento));
  exigirTrabajo(estado.ultimaActivacion === null || estado.ultimaActivacion.actualizadoEn <= fila.reloj);
  return estado;
}
export function prepararActivacionSqlite(sql: SqlAccesoPublico, ahora: number): void {
  const metadata = sql.filas('SELECT * FROM publico_estado WHERE id=1')[0];
  exigirTrabajo(metadata?.version === 1 && metadata.sesion_panel_version === 1 && metadata.controles_version === 1);
  // También comprueba que el almacén de construcción siga existiendo; nunca se reconstruye desde el candidato.
  leerTrabajosSqlite(sql, ahora);
  if (Object.hasOwn(metadata, 'activacion_panel_version')) {
    leerActivacionSqlite(sql, ahora);
    return;
  }
  exigirTrabajo(!existeTabla(sql));
  sql.ejecutar(
    'ALTER TABLE publico_estado ADD COLUMN activacion_panel_version INTEGER NOT NULL DEFAULT 0 CHECK(activacion_panel_version IN (0,1))',
  );
  sql.ejecutar(`CREATE TABLE administracion_activacion (
    id INTEGER PRIMARY KEY CHECK(id=1), version INTEGER NOT NULL CHECK(version=1),
    documento TEXT NOT NULL, reloj INTEGER NOT NULL) STRICT`);
  sql.ejecutar(
    'INSERT INTO administracion_activacion VALUES (1,1,?,?)',
    JSON.stringify({ version: 1, revision: 0, ultimaActivacion: null }),
    ahora,
  );
  sql.ejecutar('UPDATE publico_estado SET activacion_panel_version=1 WHERE id=1');
}
function resultado(
  estado: ResultadoTransicionActivacion['estado'],
  activacion: EstadoActivacionPrivado,
): ResultadoTransicionActivacion {
  return { estado, activacion };
}
function guardar(
  sql: SqlAccesoPublico,
  anterior: EstadoActivacionPrivado,
  activacion: ActivacionPrivada,
  ahora: number,
): ResultadoTransicionActivacion {
  exigirTrabajo(anterior.revision < Number.MAX_SAFE_INTEGER);
  const nuevo = leerEstadoActivacionPrivado({
    version: 1,
    revision: anterior.revision + 1,
    ultimaActivacion: activacion,
  });
  const documento = JSON.stringify(nuevo);
  exigirTrabajo(new TextEncoder().encode(documento).byteLength <= MAX_DOCUMENTO);
  sql.ejecutar('UPDATE administracion_activacion SET documento=?,reloj=? WHERE id=1', documento, ahora);
  return resultado('aplicado', nuevo);
}
function coincide(a: ActivacionPrivada, referencia: ReferenciaActivacion): boolean {
  return (
    a.trabajo.solicitudId === referencia.solicitudId &&
    a.trabajo.revisionReserva === referencia.revisionReserva &&
    a.trabajo.runId === referencia.runId
  );
}
function identidadValida(a: ActivacionPrivada, identidad: IdentidadEjecucionGitHub, ahora: number): boolean {
  return (
    !a.recuperacion && identidad.runId === a.trabajo.runId && identidadCoincide(identidad, a.trabajo.confianza, ahora)
  );
}
function nuevaActivacion(trabajo: TrabajoPrivado, revisionBase: number, ahora: number): ActivacionPrivada {
  return {
    revisionBase,
    trabajo: leerTrabajoActivable(trabajo),
    fase: 'reservada',
    creadoEn: ahora,
    actualizadoEn: ahora,
    evidencia: null,
    versionId: null,
    deploymentId: null,
    error: null,
  };
}
export function reservarActivacionSqlite(
  sql: SqlAccesoPublico,
  solicitud: SolicitudActivacion,
  identidad: IdentidadEjecucionGitHub,
  ahora: number,
): ResultadoTransicionActivacion {
  const estado = leerActivacionSqlite(sql, ahora);
  const anterior = estado.ultimaActivacion;
  if (anterior && coincide(anterior, solicitud)) {
    return resultado(
      solicitud.revisionEsperada === anterior.revisionBase && identidadValida(anterior, identidad, ahora)
        ? 'repetido'
        : 'conflicto',
      estado,
    );
  }
  if (solicitud.revisionEsperada !== estado.revision) {
    return resultado('conflicto', estado);
  }
  if (anterior && anterior.fase !== 'confirmada' && anterior.fase !== 'rechazada') {
    return resultado('ocupado', estado);
  }
  const trabajo = leerTrabajosSqlite(sql, ahora).ultimoTrabajo;
  if (
    !trabajo ||
    trabajo.solicitudId !== solicitud.solicitudId ||
    trabajo.revisionReserva !== solicitud.revisionReserva ||
    trabajo.runId !== solicitud.runId ||
    trabajo.estado !== 'terminado' ||
    trabajo.resultado?.resultado !== 'validado' ||
    trabajo.protocoloInicio !== 'obligatorio' ||
    !trabajo.inicioConfirmado ||
    (anterior && trabajo.revisionReserva <= anterior.trabajo.revisionReserva) ||
    identidad.runId !== trabajo.runId ||
    !identidadCoincide(identidad, trabajo.confianza, ahora)
  ) {
    return resultado('conflicto', estado);
  }
  return guardar(sql, estado, nuevaActivacion(trabajo, estado.revision, ahora), ahora);
}
function repetido(a: ActivacionPrivada, paso: PasoActivacion): boolean {
  switch (paso.tipo) {
    case 'preparar':
      return a.fase === 'preparada' && JSON.stringify(a.evidencia) === JSON.stringify(paso.evidencia);
    case 'subiendo':
    case 'promoviendo':
      return a.fase === paso.tipo;
    case 'subida':
      return a.fase === 'subida' && a.versionId === paso.versionId;
    case 'confirmada':
      return (
        a.fase === 'confirmada' &&
        a.versionId === paso.versionId &&
        a.deploymentId === paso.deploymentId &&
        a.evidencia?.sha256ManifiestoWeb === paso.sha256ManifiestoWeb
      );
    case 'rechazar':
      return a.fase === 'rechazada' && a.error === paso.error;
  }
}
function preparacionValida(a: ActivacionPrivada, paso: Extract<PasoActivacion, { tipo: 'preparar' }>): boolean {
  return (
    a.fase === 'reservada' &&
    paso.evidencia.artefacto.revisionCodigo === a.trabajo.confianza.sha &&
    paso.evidencia.artefacto.huellaPaquete === a.trabajo.resultado?.huellaPaquete
  );
}
function confirmacionValida(a: ActivacionPrivada, paso: Extract<PasoActivacion, { tipo: 'confirmada' }>): boolean {
  return (
    a.fase === 'promoviendo' &&
    a.versionId === paso.versionId &&
    a.evidencia?.sha256ManifiestoWeb === paso.sha256ManifiestoWeb
  );
}
function aplicar(a: ActivacionPrivada, paso: PasoActivacion, ahora: number): ActivacionPrivada | null {
  const base = { ...a, actualizadoEn: ahora };
  if (paso.tipo === 'rechazar') {
    // Una subida con respuesta perdida ya es incierta, aunque todavía no haya versionId.
    return a.fase === 'reservada' || a.fase === 'preparada' ? { ...base, fase: 'rechazada', error: paso.error } : null;
  }
  const previas = {
    preparar: 'reservada',
    subiendo: 'preparada',
    subida: 'subiendo',
    promoviendo: 'subida',
    confirmada: 'promoviendo',
  };
  if (a.fase !== previas[paso.tipo]) {
    return null;
  }
  switch (paso.tipo) {
    case 'preparar':
      return preparacionValida(a, paso) ? { ...base, fase: 'preparada', evidencia: paso.evidencia } : null;
    case 'subiendo':
      return { ...base, fase: 'subiendo' };
    case 'subida':
      return { ...base, fase: 'subida', versionId: paso.versionId };
    case 'promoviendo':
      return { ...base, fase: 'promoviendo' };
    case 'confirmada':
      return confirmacionValida(a, paso) ? { ...base, fase: 'confirmada', deploymentId: paso.deploymentId } : null;
  }
}
function registrarPasoSqlite(
  sql: SqlAccesoPublico,
  registro: RegistroPasoActivacion,
  { identidad, ahora, recuperacion }: { identidad: IdentidadEjecucionGitHub; ahora: number; recuperacion: boolean },
): ResultadoTransicionActivacion {
  const estado = leerActivacionSqlite(sql, ahora);
  const a = estado.ultimaActivacion;
  if (
    !a ||
    !coincide(a, registro) ||
    !(recuperacion ? identidadRecuperacionValida(a, identidad, ahora) : identidadValida(a, identidad, ahora))
  ) {
    return resultado('conflicto', estado);
  }
  if (registro.revisionEsperada === estado.revision - 1 && repetido(a, registro.paso)) {
    return resultado('repetido', estado);
  }
  if (registro.revisionEsperada !== estado.revision) {
    return resultado('conflicto', estado);
  }
  const nueva = aplicar(a, registro.paso, ahora);
  return nueva ? guardar(sql, estado, nueva, ahora) : resultado('conflicto', estado);
}

function identidadRecuperacionValida(
  a: ActivacionPrivada,
  identidad: IdentidadEjecucionGitHub,
  ahora: number,
): boolean {
  return (
    a.recuperacion !== undefined &&
    identidad.runId === a.trabajo.runId &&
    identidad.runAttempt === a.recuperacion.intento &&
    identidadCoincide(identidad, a.trabajo.confianza, ahora, a.recuperacion.intento)
  );
}
export function recuperarActivacionSqlite(
  sql: SqlAccesoPublico,
  solicitud: SolicitudActivacion,
  {
    identidad,
    anterior: entrada,
  }: { identidad: IdentidadEjecucionGitHub; anterior: EvidenciaIntentoActivacionCompletado },
  ahora: number,
): ResultadoTransicionActivacion {
  const estado = leerActivacionSqlite(sql, ahora);
  const a = estado.ultimaActivacion;
  const anterior = leerEvidenciaIntentoActivacion(entrada);
  if (
    !a ||
    !coincide(a, solicitud) ||
    Number(identidad.runAttempt) <= 1 ||
    identidad.runId !== a.trabajo.runId ||
    !identidadCoincide(identidad, a.trabajo.confianza, ahora, identidad.runAttempt) ||
    !evidenciaIntentoCoincide(anterior, a.trabajo) ||
    Number(anterior.runAttempt) !== Number(identidad.runAttempt) - 1
  ) {
    return resultado('conflicto', estado);
  }
  if (a.recuperacion?.intento === identidad.runAttempt) {
    return resultado(
      solicitud.revisionEsperada === a.recuperacion.revisionBase &&
        JSON.stringify(anterior) === JSON.stringify(a.recuperacion.anterior)
        ? 'repetido'
        : 'conflicto',
      estado,
    );
  }
  if (
    solicitud.revisionEsperada !== estado.revision ||
    Number(identidad.runAttempt) <= Number(a.recuperacion?.intento ?? '1')
  ) {
    return resultado('conflicto', estado);
  }
  return guardar(
    sql,
    estado,
    {
      ...a,
      actualizadoEn: ahora,
      recuperacion: { version: 1, intento: identidad.runAttempt, revisionBase: estado.revision, anterior },
    },
    ahora,
  );
}
export function registrarPasoRecuperacionActivacionSqlite(
  sql: SqlAccesoPublico,
  registro: RegistroPasoActivacion,
  identidad: IdentidadEjecucionGitHub,
  ahora: number,
): ResultadoTransicionActivacion {
  return registrarPasoSqlite(sql, registro, { identidad, ahora, recuperacion: true });
}

export function registrarPasoActivacionSqlite(
  sql: SqlAccesoPublico,
  registro: RegistroPasoActivacion,
  identidad: IdentidadEjecucionGitHub,
  ahora: number,
): ResultadoTransicionActivacion {
  return registrarPasoSqlite(sql, registro, { identidad, ahora, recuperacion: false });
}
