// Resumen de lecturas ya recibidas por el cliente; no consulta ni cambia la sesión.
import { texto } from '../scripts/textos.js';
import { ACCIONES_DEL_PANEL } from './acciones-del-panel.js';
import { fechaPanel } from './fechas-panel.js';
import { resumirSaludDatos } from './salud-datos.js';
import { mostrarServicio } from './servicio-panel.js';

/** @typedef {import('./cliente.js').EstadoClientePanel} EstadoClientePanel */
/** @typedef {{nombre:string,estado:string,tono:'verde'|'ambar'|'rojo'|'pendiente',enlace:string|null}} Tarjeta */
/** @param {string} clave */
const t = (clave) => texto(`panel.tablero.${clave}`);
/** @param {string} nombre @param {string} enlace @returns {Tarjeta} */
function sinComprobar(nombre, enlace) {
  return { nombre: t(nombre), estado: t('sin-comprobar'), tono: 'pendiente', enlace };
}
/** @param {Extract<EstadoClientePanel,{estado:'activa'}>} estado @returns {Tarjeta} */
function conexiones(estado) {
  const tarjeta = sinComprobar('conexiones', '#panel-conectividad');
  if (estado.controlesPendientes) {
    return { ...tarjeta, estado: t('pendiente-confirmar'), tono: 'ambar' };
  }
  const activas =
    Number(estado.controles.api === 'habilitada') + Number(estado.controles.mcp) + Number(estado.controles.a2a);
  return {
    ...tarjeta,
    estado: texto('panel.tablero.conexiones-activas', { cantidad: activas }),
    tono: activas ? 'verde' : 'pendiente',
  };
}
/** @param {Extract<EstadoClientePanel,{estado:'activa'}>} estado @returns {Tarjeta} */
function fuentes(estado) {
  const tarjeta = sinComprobar('fuentes', '#panel-fuentes');
  if (!estado.datos) {
    return tarjeta;
  }
  const salud = resumirSaludDatos(estado.datos);
  /** @type {Tarjeta['tono']} */
  let tono = 'ambar';
  if (salud.global === 'comprobada') {
    tono = 'verde';
  }
  if (salud.global === 'atencion') {
    tono = 'rojo';
  }
  return {
    ...tarjeta,
    tono,
    estado: texto('panel.tablero.fuentes-observadas', {
      cantidad: salud.operativas.length,
      estado: t(`salud.${salud.global}`),
    }),
  };
}
/** @param {Extract<EstadoClientePanel,{estado:'activa'}>} estado @returns {Tarjeta} */
function actualizacion(estado) {
  const tarjeta = sinComprobar('actualizacion', '#panel-historial');
  if (!estado.activacion) {
    return tarjeta;
  }
  const registro = estado.activacion.ultimaActivacion;
  if (!registro) {
    return { ...tarjeta, estado: t('sin-registro') };
  }
  /** @type {Tarjeta['tono']} */
  let tono = 'ambar';
  if (registro.fase === 'confirmada') {
    tono = 'verde';
  }
  if (registro.fase === 'rechazada') {
    tono = 'rojo';
  }
  return { ...tarjeta, estado: `${t(`activacion.${registro.fase}`)} · ${fechaPanel(registro.actualizadoEn)}`, tono };
}
/** La tarjeta de la publicación solo existe si el panel muestra esa acción: lleva a ella y de ella sale su estado.
 * @param {EstadoClientePanel} estado @param {boolean} [sinConexion]
 * @param {Readonly<import('./acciones-del-panel.js').AccionesDelPanel>} [acciones] @returns {Tarjeta[]} */
export function resumirTablero(estado, sinConexion = false, acciones = ACCIONES_DEL_PANEL) {
  const activa = estado.estado === 'activa' && !sinConexion;
  const sesion = sinConexion ? t('sin-conexion') : t(`sesion.${estado.estado}`);
  /** @type {Tarjeta} */
  const aplicacion = { nombre: t('aplicacion'), estado: sesion, tono: activa ? 'verde' : 'pendiente', enlace: null };
  if (estado.estado === 'activa' && !sinConexion) {
    const tarjetas = [aplicacion, conexiones(estado), fuentes(estado)];
    return acciones.activacion ? [...tarjetas, actualizacion(estado)] : tarjetas;
  }
  const tarjetas = [
    aplicacion,
    sinComprobar('conexiones', '#panel-conectividad'),
    sinComprobar('fuentes', '#panel-fuentes'),
  ];
  return acciones.activacion ? [...tarjetas, sinComprobar('actualizacion', '#panel-historial')] : tarjetas;
}
/** @param {Tarjeta} tarjeta */
function crearTarjeta(tarjeta) {
  const nodo = document.createElement(tarjeta.enlace ? 'a' : 'div');
  nodo.className = `panel-tablero-tarjeta panel-tablero--${tarjeta.tono}`;
  if (tarjeta.enlace) {
    nodo.setAttribute('href', tarjeta.enlace);
  }
  const luz = document.createElement('span');
  luz.className = 'panel-tablero-luz';
  luz.setAttribute('aria-hidden', 'true');
  const nombre = document.createElement('h3');
  nombre.className = 'panel-tablero-nombre';
  nombre.textContent = tarjeta.nombre;
  const valor = document.createElement('p');
  valor.className = 'panel-tablero-estado';
  valor.textContent = tarjeta.estado;
  nodo.append(luz, nombre, valor);
  return nodo;
}
/** El resumen en tarjetas y, debajo, el estado de los datos por tema y las revisiones que tocan.
 * @param {EstadoClientePanel} estado @param {boolean} sinConexion
 * @param {Readonly<import('./acciones-del-panel.js').AccionesDelPanel>} [acciones] */
export function mostrarTablero(estado, sinConexion, acciones = ACCIONES_DEL_PANEL) {
  mostrarServicio(estado, sinConexion);
  const tablero = document.getElementById('tablero-salud');
  if (!tablero) {
    return;
  }
  const tarjetas = resumirTablero(estado, sinConexion, acciones);
  const firma = JSON.stringify(tarjetas);
  if (tablero.dataset.tablero === firma) {
    return;
  }
  tablero.dataset.tablero = firma;
  tablero.replaceChildren(...tarjetas.map(crearTarjeta));
}
