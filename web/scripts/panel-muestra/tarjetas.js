// Cada apartado conserva sus ejemplos mientras la página está abierta.
import { crear, porId } from '../dom.js';
import { escribir } from '../idioma.js';
import { traducible } from '../textos.js';
import { DATOS } from './datos.js';
import { SERVICIOS } from './servicios.js';

/** @typedef {{label: string, result: string, change?: [number, string]}} Accion */
/** @typedef {{title: string, rows: [string, string][], actions: Accion[]}} Tarjeta */
/** @typedef {{intro: string, cards: Tarjeta[]}} Apartado */
/** @type {Record<string, Apartado>} */
export const APARTADOS = { ...DATOS, ...SERVICIOS };

/** @param {HTMLElement} nodo @param {string} clave */
function rotular(nodo, clave) {
  escribir(nodo, traducible(clave));
}

function estadoActualizado() {
  return porId('pm-resumen-actualizacion').dataset.texto === 'muestra.demo.actualizaciones.terminada';
}

/** @param {string} resultado */
function reflejarActualizacion(resultado) {
  rotular(porId('pm-resumen-actualizacion'), 'muestra.demo.actualizaciones.terminada');
  rotular(porId('pm-estado-actualizacion'), 'muestra.demo.actualizaciones.terminada');
  rotular(porId('pm-detalle-actualizacion'), resultado);
  const salud = document.getElementById('pm-salud-actualizacion');
  if (salud) {
    rotular(salud, 'muestra.demo.actualizaciones.terminada');
    const informe = salud.closest('article')?.querySelector('[role="status"]');
    if (informe instanceof HTMLElement && informe.textContent) {
      rotular(informe, resultado);
    }
  }
  porId('pm-indicador-actualizacion').className = 'pm-est pm-est-atencion';
  porId('pm-icono-actualizacion').querySelector('use')?.setAttribute('href', '#pm-atencion');
}

/** @param {Accion} accion @param {HTMLElement[]} valores @param {HTMLElement} resultado */
function ejecutarAccion(accion, valores, resultado) {
  if (accion.change) {
    const [fila, clave] = accion.change;
    const valor = valores[fila];
    if (valor) {
      rotular(valor, clave);
    }
  }
  const informeTerminado = accion.label === 'muestra.demo.salud.actualizacion.leer' && estadoActualizado();
  rotular(resultado, informeTerminado ? 'muestra.demo.actualizaciones.resultado' : accion.result);
  if (accion.label === 'muestra.demo.actualizaciones.actualizar') {
    reflejarActualizacion(accion.result);
  }
}

/**
 * El botón conserva el foco mientras se prepara el paquete de muestra.
 * @param {Accion} accion @param {HTMLElement[]} valores @param {HTMLElement} resultado
 */
function crearBoton(accion, valores, resultado) {
  const boton = crear('button', { type: 'button', className: 'pm-boton' });
  rotular(boton, accion.label);
  if (accion.label !== 'muestra.demo.actualizaciones.actualizar') {
    boton.addEventListener('click', () => ejecutarAccion(accion, valores, resultado));
    return boton;
  }
  boton.classList.add('pm-boton-pri', 'pm-actualizar');
  boton.addEventListener('click', () => {
    if (boton.hasAttribute('aria-disabled')) {
      return;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      ejecutarAccion(accion, valores, resultado);
      return;
    }
    boton.setAttribute('aria-disabled', 'true');
    rotular(resultado, 'muestra.demo.actualizaciones.preparando');
    const DURACION_PREPARACION_MS = 650;
    window.setTimeout(() => {
      boton.removeAttribute('aria-disabled');
      ejecutarAccion(accion, valores, resultado);
    }, DURACION_PREPARACION_MS);
  });
  return boton;
}

/** @param {Tarjeta} tarjeta */
function crearTarjeta(tarjeta) {
  const titulo = crear('h2');
  rotular(titulo, tarjeta.title);
  const filas = crear('dl', { className: 'pm-filas-demo' });
  const valores = tarjeta.rows.map(([nombre, contenido]) => {
    const etiqueta = crear('dt');
    const valor = crear('dd');
    rotular(etiqueta, nombre);
    if (contenido === 'muestra.demo.salud.actualizacion.estado-value') {
      valor.id = 'pm-salud-actualizacion';
      rotular(valor, estadoActualizado() ? 'muestra.demo.actualizaciones.terminada' : contenido);
    } else {
      rotular(valor, contenido);
    }
    filas.append(crear('div', {}, etiqueta, valor));
    return valor;
  });
  const pie = crear('footer');
  const resultado = crear('p', { className: 'pm-resultado', role: 'status' });
  for (const accion of tarjeta.actions) {
    pie.append(crearBoton(accion, valores, resultado));
  }
  pie.append(resultado);
  return crear('article', { className: 'pm-panel' }, crear('header', {}, titulo), filas, pie);
}

/** @param {string} nombre @param {Apartado} apartado */
export function prepararVista(nombre, apartado) {
  const id = `pm-vista-${nombre}`;
  if (document.getElementById(id)) {
    return;
  }
  const rejilla = crear('div', { className: 'pm-tarjetas-demo' }, ...apartado.cards.map(crearTarjeta));
  const seccion = crear('section', { id, hidden: true }, rejilla);
  seccion.dataset.vista = nombre;
  seccion.setAttribute('aria-labelledby', 'pm-titulo');
  porId('pm-vistas-demo').append(seccion);
}
