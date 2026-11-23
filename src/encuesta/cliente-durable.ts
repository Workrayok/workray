/** El lado del Worker del protocolo privado de la encuesta: valida cada respuesta del objeto durable antes de usarla. */
import { type AccesoSesionPanel, leerAccesoSesionPanel } from '../administracion/sesion.ts';
import { AlmacenPublicoDurable } from '../plataforma/acceso-publico/durable.ts';
import {
  type AlmacenEncuesta,
  type LoteNuevo,
  leerLoteNuevo,
  leerRespuestaRecibida,
  leerResultadoCrearLote,
  leerResultadoEncuestaSesion,
  type RespuestaRecibida,
  type ResultadoCrearLote,
  type ResultadoEncuestaSesion,
} from './contrato.ts';

export class AlmacenEncuestaDurable extends AlmacenPublicoDurable implements AlmacenEncuesta {
  async crearLoteDeSesion(acceso: AccesoSesionPanel, entrada: LoteNuevo): Promise<ResultadoCrearLote> {
    const lote = leerLoteNuevo(entrada);
    return this.enviar('/encuesta/crear-lote', { acceso: leerAccesoSesionPanel(acceso), lote }, (valor) => {
      const resultado = leerResultadoCrearLote(valor);
      // El lote confirmado tiene que ser este mismo, con todos sus códigos y ninguno usado.
      if (
        resultado.estado === 'creado' &&
        (resultado.lote.id !== lote.id ||
          resultado.lote.tipo !== lote.tipo ||
          resultado.lote.nombre !== lote.nombre ||
          resultado.lote.emitidos !== lote.huellas.length ||
          resultado.lote.consumidos !== 0)
      ) {
        return undefined;
      }
      return resultado;
    });
  }
  async cerrarEncuestaDeSesion(acceso: AccesoSesionPanel): Promise<ResultadoEncuestaSesion> {
    return this.enviar('/encuesta/cerrar', { acceso: leerAccesoSesionPanel(acceso) }, (valor) => {
      const resultado = leerResultadoEncuestaSesion(valor);
      return resultado.estado === 'activa' && resultado.encuesta.abierta ? undefined : resultado;
    });
  }
  async leerResultadosDeSesion(acceso: AccesoSesionPanel): Promise<ResultadoEncuestaSesion> {
    return this.enviar('/encuesta/resultados', { acceso: leerAccesoSesionPanel(acceso) }, leerResultadoEncuestaSesion);
  }
  async responder(entrada: RespuestaRecibida): Promise<boolean> {
    const respuesta = leerRespuestaRecibida(entrada);
    return this.enviar('/encuesta/responder', { respuesta }, (valor) => {
      if (valor === null || typeof valor !== 'object' || Array.isArray(valor)) {
        return undefined;
      }
      const o = valor as Record<string, unknown>;
      return Object.keys(o).join(',') === 'aceptada' && typeof o.aceptada === 'boolean' ? o.aceptada : undefined;
    });
  }
}
