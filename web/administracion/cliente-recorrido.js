/** Selector del recorrido: usa el transporte de sesión del cliente y nunca reenvía una mutación incierta. */
import { objetoAdministrativo, respuestaAdministrativaInvalida } from './contrato-comun.js';
import { leerSesionActiva } from './contratos.js';

export const EXITO = 200;
export const CONFLICTO = 409;
export const NO_DISPONIBLE = 503;

/** @typedef {import('./cliente.js').Privado} Privado */
/** @typedef {import('./cliente.js').Trabajo} Trabajo */
/** @typedef {{version:1,revision:number,modo:'real'|'demo'}} Documento */
/** @typedef {{estado:'activa'|'cambiado'|'conflicto', recorrido:Documento}} Resultado */
/** @param {unknown} entrada @returns {{estado:'activa'|'cambiado'|'conflicto',recorrido:Documento,sesion:import('./cliente.js').SesionPanelActiva}} */
function leerResultado(entrada) {
  const dato = objetoAdministrativo(entrada, ['estado', 'recorrido', 'sesion']);
  const recorrido = objetoAdministrativo(dato.recorrido, ['version', 'revision', 'modo']);
  if (
    !['activa', 'cambiado', 'conflicto'].includes(String(dato.estado)) ||
    recorrido.version !== 1 ||
    typeof recorrido.revision !== 'number' ||
    !Number.isSafeInteger(recorrido.revision) ||
    recorrido.revision < 0 ||
    (recorrido.modo !== 'real' && recorrido.modo !== 'demo')
  ) {
    return respuestaAdministrativaInvalida();
  }
  return {
    estado: /** @type {'activa'|'cambiado'|'conflicto'} */ (dato.estado),
    recorrido: { version: 1, revision: recorrido.revision, modo: recorrido.modo },
    sesion: leerSesionActiva(dato.sesion),
  };
}
/** @typedef {{ ejecutar:(p:Privado,o:'recorrido',f:(t:Trabajo)=>Promise<void>)=>Promise<import('./cliente.js').EstadoClientePanel>,
 * enviar:(p:Privado,t:Trabajo,pedido:{ruta:string,cuerpo:object,token:string})=>Promise<{estado:number,cuerpo:unknown}>,
 * vigente:(p:Privado,t:Trabajo)=>boolean, rechazar:(r:{estado:number,cuerpo:unknown})=>never,
 * activar:(p:Privado,d:{controles:import('./cliente.js').DocumentoControles,sesion:import('./cliente.js').SesionPanelActiva},c:boolean)=>void }} Ayudas */
/** @param {Privado} privado @param {Ayudas} ayudas */
export function crearOperacionRecorrido(privado, ayudas) {
  /** @param {{revisionEsperada:number,modo:'real'|'demo'} | null} cambio @returns {Promise<Resultado|null>} */
  return async (cambio) => {
    const anterior = privado.estado;
    if (anterior.estado !== 'activa' || !privado.token || privado.trabajo) {
      return null;
    }
    /** @type {Resultado|null} */
    let resultado = null;
    await ayudas.ejecutar(privado, 'recorrido', async (trabajo) => {
      trabajo.mutacion = cambio !== null;
      const respuesta = await ayudas.enviar(privado, trabajo, {
        ruta: cambio ? 'recorrido/cambiar' : 'recorrido/leer',
        cuerpo: cambio ?? {},
        token: privado.token,
      });
      if (!ayudas.vigente(privado, trabajo)) {
        return;
      }
      if (debeRechazar(respuesta)) {
        ayudas.rechazar(respuesta);
      }
      const leido = validarRespuesta(respuesta, cambio);
      ayudas.activar(privado, { controles: anterior.controles, sesion: leido.sesion }, anterior.conflicto);
      resultado = { estado: leido.estado, recorrido: leido.recorrido };
    });
    return resultado;
  };
}

/** @param {{estado:number,cuerpo:unknown}} respuesta @param {{revisionEsperada:number,modo:'real'|'demo'}|null} cambio */
function validarRespuesta(respuesta, cambio) {
  const leido = leerResultado(respuesta.cuerpo);
  const conflicto = respuesta.estado === CONFLICTO;
  if (cambio === null) {
    if (conflicto || leido.estado !== 'activa') {
      return respuestaAdministrativaInvalida();
    }
    return leido;
  }
  if (leido.estado !== (conflicto ? 'conflicto' : 'cambiado')) {
    return respuestaAdministrativaInvalida();
  }
  if (conflicto && leido.recorrido.revision <= cambio.revisionEsperada) {
    return respuestaAdministrativaInvalida();
  }
  if (
    !conflicto &&
    (leido.recorrido.revision !== cambio.revisionEsperada + 1 || leido.recorrido.modo !== cambio.modo)
  ) {
    return respuestaAdministrativaInvalida();
  }
  return leido;
}

/** @param {{estado:number,cuerpo:unknown}} respuesta */
function debeRechazar(respuesta) {
  return (
    (respuesta.estado !== EXITO && respuesta.estado !== CONFLICTO) ||
    (respuesta.estado === CONFLICTO &&
      !!respuesta.cuerpo &&
      typeof respuesta.cuerpo === 'object' &&
      Object.hasOwn(respuesta.cuerpo, 'error'))
  );
}
