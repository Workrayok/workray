/** Capacidad privada del reloj de mantenimiento; nunca recibe una sesión ni una acción del navegador. */
import { MS_POR_MINUTO } from '../comun/tiempo.ts';
import { leerCronDiario } from './configuracion-programada.ts';
import type { ConfianzaOidcGitHub } from './oidc-github.ts';
import { type EstadoTrabajos, esEnteroTrabajo, exigirTrabajo, leerEstadoTrabajos, objetoTrabajo } from './trabajos.ts';

export interface SolicitudTrabajoProgramado {
  readonly eventoEn: number;
  readonly cron: string;
}
export interface ResultadoReservaTrabajoProgramado {
  readonly estado: 'nueva' | 'repetida' | 'omitida-ocupado' | 'omitida-candidato' | 'omitida-tardia';
  readonly trabajos: EstadoTrabajos;
}
/** Requiere prepararTrabajos y prepararActivacion de la misma autoridad antes de reservar. */
export interface AlmacenTrabajosProgramados {
  reservarTrabajoProgramado(
    solicitud: SolicitudTrabajoProgramado,
    confianza: ConfianzaOidcGitHub,
  ): Promise<ResultadoReservaTrabajoProgramado>;
}
const MINUTOS_VENTANA = 360;
export const VENTANA_TRABAJO_PROGRAMADO_MS = MINUTOS_VENTANA * MS_POR_MINUTO;
export function leerSolicitudTrabajoProgramado(entrada: unknown): SolicitudTrabajoProgramado {
  const o = objetoTrabajo(entrada, 'cron,eventoEn');
  exigirTrabajo(esEnteroTrabajo(o.eventoEn) && o.eventoEn > 0);
  const cron = leerCronDiario(o.cron);
  const [minuto, hora] = cron.split(' ').map(Number);
  const fecha = new Date(o.eventoEn);
  exigirTrabajo(
    Number.isFinite(fecha.getTime()) &&
      fecha.getUTCMinutes() === minuto &&
      fecha.getUTCHours() === hora &&
      fecha.getUTCSeconds() === 0 &&
      fecha.getUTCMilliseconds() === 0,
  );
  return Object.freeze({ eventoEn: o.eventoEn, cron });
}
export function leerResultadoReservaTrabajoProgramado(entrada: unknown): ResultadoReservaTrabajoProgramado {
  const o = objetoTrabajo(entrada, 'estado,trabajos');
  exigirTrabajo(
    o.estado === 'nueva' ||
      o.estado === 'repetida' ||
      o.estado === 'omitida-ocupado' ||
      o.estado === 'omitida-candidato' ||
      o.estado === 'omitida-tardia',
  );
  const trabajos = leerEstadoTrabajos(o.trabajos);
  if (o.estado === 'nueva') {
    exigirTrabajo(
      trabajos.ultimoTrabajo?.accion === 'comprobar-programada' &&
        trabajos.ultimoTrabajo.estado === 'despacho-incierto' &&
        trabajos.ultimoTrabajo.revisionReserva === trabajos.revision,
    );
  }
  return Object.freeze({ estado: o.estado, trabajos });
}
