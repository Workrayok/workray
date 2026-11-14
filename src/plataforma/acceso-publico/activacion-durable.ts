/** Mensajes cerrados del enlace del entorno (binding) privado; la autenticación OIDC pertenece al receptor HTTP. */
import {
  type ActivacionPrivada,
  type AlmacenActivacion,
  admiteRecuperacionActivacion,
  type EvidenciaIntentoActivacionCompletado,
  leerEvidenciaIntentoActivacion,
  leerRegistroPasoActivacion,
  leerResultadoTransicionActivacion,
  leerSolicitudActivacion,
  type PasoActivacion,
  type RegistroPasoActivacion,
  type SolicitudActivacion,
} from '../../administracion/activacion.ts';
import type { IdentidadEjecucionGitHub } from '../../administracion/oidc-github.ts';
import { exigirTrabajo, objetoTrabajo } from '../../administracion/trabajos.ts';
import { leerIdentidadTrabajoDurable } from './trabajos-durable.ts';

export const MAX_MENSAJE_ACTIVACION_DURABLE = 16_384;
export const MAX_RESPUESTA_ACTIVACION_DURABLE = 16_384;
const RUTAS = new Set([
  '/activacion/preparar',
  '/activacion/leer',
  '/activacion/reservar',
  '/activacion/paso',
  '/activacion/recuperar',
  '/activacion/paso-recuperacion',
]);
export function esRutaActivacionDurable(ruta: string): boolean {
  return RUTAS.has(ruta);
}
function accionRecuperacion(almacen: AlmacenActivacion, ruta: string, cuerpo: unknown) {
  if (!admiteRecuperacionActivacion(almacen)) {
    return undefined;
  }
  if (ruta === '/activacion/recuperar') {
    const o = objetoTrabajo(cuerpo, 'anterior,identidad,solicitud');
    const solicitud = leerSolicitudActivacion(o.solicitud);
    const identidad = leerIdentidadTrabajoDurable(o.identidad);
    const anterior = leerEvidenciaIntentoActivacion(o.anterior);
    return () => almacen.recuperarActivacion(solicitud, identidad, anterior);
  }
  const o = objetoTrabajo(cuerpo, 'identidad,registro');
  const registro = leerRegistroPasoActivacion(o.registro);
  const identidad = leerIdentidadTrabajoDurable(o.identidad);
  return () => almacen.registrarPasoRecuperacionActivacion(registro, identidad);
}
function accionValida(almacen: AlmacenActivacion, ruta: string, cuerpo: unknown): (() => Promise<unknown>) | undefined {
  if (!esRutaActivacionDurable(ruta)) {
    return undefined;
  }
  try {
    if (ruta === '/activacion/preparar' || ruta === '/activacion/leer') {
      objetoTrabajo(cuerpo, '');
      return ruta === '/activacion/leer'
        ? () => almacen.leerActivacionPrivada()
        : async () => {
            await almacen.prepararActivacion();
            return { correcto: true };
          };
    }
    if (ruta === '/activacion/recuperar' || ruta === '/activacion/paso-recuperacion') {
      return accionRecuperacion(almacen, ruta, cuerpo);
    }
    if (ruta === '/activacion/reservar') {
      const o = objetoTrabajo(cuerpo, 'identidad,solicitud');
      const solicitud = leerSolicitudActivacion(o.solicitud);
      const identidad = leerIdentidadTrabajoDurable(o.identidad);
      return () => almacen.reservarActivacion(solicitud, identidad);
    }
    const o = objetoTrabajo(cuerpo, 'identidad,registro');
    const registro = leerRegistroPasoActivacion(o.registro);
    const identidad = leerIdentidadTrabajoDurable(o.identidad);
    return () => almacen.registrarPasoActivacion(registro, identidad);
  } catch {
    return undefined;
  }
}
export async function operarActivacionDurable(
  almacen: AlmacenActivacion,
  ruta: string,
  cuerpo: unknown,
): Promise<unknown> {
  const accion = accionValida(almacen, ruta, cuerpo);
  return accion ? accion() : undefined;
}
function leerTransicion(entrada: unknown, solicitud: SolicitudActivacion) {
  const resultado = leerResultadoTransicionActivacion(entrada);
  if (resultado.estado === 'aplicado' || resultado.estado === 'repetido') {
    const a = resultado.activacion.ultimaActivacion;
    exigirTrabajo(
      a !== null &&
        a.trabajo.solicitudId === solicitud.solicitudId &&
        a.trabajo.revisionReserva === solicitud.revisionReserva &&
        a.trabajo.runId === solicitud.runId,
    );
    exigirTrabajo(
      resultado.estado === 'aplicado'
        ? resultado.activacion.revision === solicitud.revisionEsperada + 1
        : resultado.activacion.revision >= solicitud.revisionEsperada + 1,
    );
  }
  return resultado;
}
export function leerReservaActivacionDurable(entrada: unknown, solicitud: SolicitudActivacion) {
  const resultado = leerTransicion(entrada, solicitud);
  if (resultado.estado === 'aplicado' || resultado.estado === 'repetido') {
    const a = resultado.activacion.ultimaActivacion;
    exigirTrabajo(a?.revisionBase === solicitud.revisionEsperada);
    exigirTrabajo(resultado.estado !== 'aplicado' || a.fase === 'reservada');
  }
  return resultado;
}
function validarPaso(a: ActivacionPrivada, paso: PasoActivacion): void {
  switch (paso.tipo) {
    case 'preparar':
      exigirTrabajo(a.fase === 'preparada');
      exigirTrabajo(JSON.stringify(a.evidencia) === JSON.stringify(paso.evidencia));
      break;
    case 'subida':
      exigirTrabajo(a.fase === 'subida');
      exigirTrabajo(a.versionId === paso.versionId);
      break;
    case 'confirmada':
      exigirTrabajo(a.fase === 'confirmada');
      exigirTrabajo(
        a.versionId === paso.versionId &&
          a.deploymentId === paso.deploymentId &&
          a.evidencia?.sha256ManifiestoWeb === paso.sha256ManifiestoWeb,
      );
      break;
    case 'rechazar':
      exigirTrabajo(a.fase === 'rechazada');
      exigirTrabajo(a.error === paso.error);
      break;
    default:
      exigirTrabajo(a.fase === paso.tipo);
  }
}
export function leerPasoRegistradoActivacionDurable(entrada: unknown, registro: RegistroPasoActivacion) {
  const resultado = leerTransicion(entrada, registro);
  if (resultado.estado === 'aplicado' || resultado.estado === 'repetido') {
    exigirTrabajo(resultado.activacion.revision === registro.revisionEsperada + 1);
    const a = resultado.activacion.ultimaActivacion;
    exigirTrabajo(a !== null);
    validarPaso(a, registro.paso);
  }
  return resultado;
}

export function leerRecuperacionActivacionDurable(
  entrada: unknown,
  solicitud: SolicitudActivacion,
  identidad: IdentidadEjecucionGitHub,
  anterior: EvidenciaIntentoActivacionCompletado,
) {
  const resultado = leerTransicion(entrada, solicitud);
  if (resultado.estado === 'aplicado' || resultado.estado === 'repetido') {
    const r = resultado.activacion.ultimaActivacion?.recuperacion;
    exigirTrabajo(
      r?.intento === identidad.runAttempt &&
        r.revisionBase === solicitud.revisionEsperada &&
        JSON.stringify(r.anterior) === JSON.stringify(anterior),
    );
  }
  return resultado;
}
export function leerPasoRecuperacionActivacionDurable(
  entrada: unknown,
  registro: RegistroPasoActivacion,
  identidad: IdentidadEjecucionGitHub,
) {
  const resultado = leerPasoRegistradoActivacionDurable(entrada, registro);
  if (resultado.estado === 'aplicado' || resultado.estado === 'repetido') {
    exigirTrabajo(resultado.activacion.ultimaActivacion?.recuperacion?.intento === identidad.runAttempt);
  }
  return resultado;
}
