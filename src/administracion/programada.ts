/** Disparador interno sin identidad humana; solo una reserva nueva concede un intento de despacho. */
import type { ConfiguracionProgramada } from './configuracion-programada.ts';
import type { ResultadoDespacho, SolicitudActualizacion } from './ejecutor-github.ts';
import { type ConfianzaOidcGitHub, leerConfianzaOidcGitHub } from './oidc-github.ts';
import {
  type AlmacenTrabajosProgramados,
  leerResultadoReservaTrabajoProgramado,
  leerSolicitudTrabajoProgramado,
  type ResultadoReservaTrabajoProgramado,
  type SolicitudTrabajoProgramado,
} from './programacion-trabajos.ts';
import type { AlmacenTrabajosActualizacion } from './trabajos.ts';

export interface OpcionesComprobacionProgramada {
  readonly almacen: AlmacenTrabajosProgramados & Pick<AlmacenTrabajosActualizacion, 'anotarDespacho'>;
  readonly confianza: ConfianzaOidcGitHub;
  readonly despachar: (solicitud: SolicitudActualizacion, senal: AbortSignal) => Promise<ResultadoDespacho>;
}
export function comprobarEventoProgramado(
  entrada: SolicitudTrabajoProgramado,
  configuracion: ConfiguracionProgramada,
): SolicitudTrabajoProgramado {
  const evento = leerSolicitudTrabajoProgramado(entrada);
  if (!configuracion.habilitada || evento.cron !== configuracion.cron) {
    throw new Error('El evento programado no corresponde a la configuración');
  }
  return evento;
}
export function crearComprobadorProgramado({ almacen, confianza, despachar }: OpcionesComprobacionProgramada) {
  const fijada = leerConfianzaOidcGitHub(confianza);
  return async (
    entrada: SolicitudTrabajoProgramado,
    senal: AbortSignal,
  ): Promise<ResultadoReservaTrabajoProgramado['estado']> => {
    senal.throwIfAborted();
    const solicitud = leerSolicitudTrabajoProgramado(entrada);
    const reserva = leerResultadoReservaTrabajoProgramado(await almacen.reservarTrabajoProgramado(solicitud, fijada));
    senal.throwIfAborted();
    if (reserva.estado === 'nueva') {
      const trabajo = reserva.trabajos.ultimoTrabajo;
      if (trabajo?.accion !== 'comprobar-programada') {
        throw new Error('La reserva programada no corresponde a la operación');
      }
      const referencia = { solicitudId: trabajo.solicitudId, revisionReserva: trabajo.revisionReserva };
      const resultado = await despachar({ ...referencia, accion: 'comprobar-programada' }, senal);
      senal.throwIfAborted();
      await almacen.anotarDespacho(referencia, resultado);
    }
    return reserva.estado;
  };
}
