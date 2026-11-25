import './sitio.js';
import { crear, porId } from './dom.js';
import { alCambiarIdioma, escribir } from './idioma.js';
import { abrirGrupo, filtrarNavegacion } from './panel-muestra/busqueda.js';
import { mostrarApartado } from './panel-muestra/vistas.js';
import { traducible } from './textos.js';

const cuerpo = porId('pm-cuerpo');
const lateral = porId('pm-lateral');
const plegar = porId('pm-plegar', HTMLButtonElement);
const buscar = porId('pm-buscar', HTMLInputElement);
const aviso = porId('pm-aviso');
const correo = porId('pm-alta-correo', HTMLInputElement);

const selector = porId('pm-apartado', HTMLSelectElement);
for (const boton of lateral.querySelectorAll('button[data-ir]')) {
  if (!(boton instanceof HTMLButtonElement) || !boton.dataset.ir) {
    continue;
  }
  const opcion = crear('option', { value: boton.dataset.ir });
  escribir(opcion, traducible(`muestra.nav.${boton.dataset.ir}`));
  selector.append(opcion);
}
selector.addEventListener('change', () => {
  ultimaAccion = null;
  mostrarApartado(selector.value);
});

/**
 * La última acción pulsada: al cambiar de idioma, su aviso se vuelve a escribir con su nombre en el idioma nuevo.
 * @type {HTMLElement | null}
 */
let ultimaAccion = null;

/**
 * Dice que una acción no guarda ni cambia nada. El aviso se vacía antes, para que el lector de pantalla lo anuncie
 * también si se pulsa dos veces la misma acción.
 * @param {HTMLElement} accion El botón pulsado.
 * @returns {void}
 */
function avisarSinCambios(accion) {
  ultimaAccion = accion;
  aviso.textContent = '';
  requestAnimationFrame(() => {
    if (ultimaAccion !== accion) {
      return;
    }
    escribir(aviso, traducible('muestra.sin-cambios', { accion: (accion.textContent ?? '').trim() }));
  });
}

document.addEventListener('click', (evento) => {
  const objetivo = evento.target instanceof Element ? evento.target : null;
  const destino = objetivo?.closest('[data-ir]');
  if (destino instanceof HTMLElement && destino.dataset.ir) {
    evento.preventDefault();
    ultimaAccion = null;
    mostrarApartado(destino.dataset.ir);
    if (destino.hasAttribute('data-actualizar')) {
      const actualizar = document.querySelector(
        '#pm-vista-actualizaciones button[data-texto="muestra.demo.actualizaciones.actualizar"]',
      );
      if (actualizar instanceof HTMLButtonElement) {
        actualizar.click();
      }
    }
    return;
  }
  const grupo = objetivo?.closest('[data-grupo]');
  if (grupo instanceof HTMLElement) {
    abrirGrupo(grupo, grupo.getAttribute('aria-expanded') !== 'true');
    return;
  }
  const accion = objetivo?.closest('[data-sin-cambios]');
  if (accion instanceof HTMLElement) {
    avisarSinCambios(accion);
  }
});

alCambiarIdioma(() => {
  if (ultimaAccion) {
    avisarSinCambios(ultimaAccion);
  }
});

plegar.addEventListener('click', () => {
  const plegado = cuerpo.classList.toggle('pm-plegado');
  plegar.setAttribute('aria-expanded', String(!plegado));
});

buscar.addEventListener('input', () => {
  filtrarNavegacion(lateral, buscar.value);
});
buscar.addEventListener('keydown', (evento) => {
  if (evento.key !== 'Enter') {
    return;
  }
  const primero = filtrarNavegacion(lateral, buscar.value);
  if (primero?.dataset.ir) {
    ultimaAccion = null;
    mostrarApartado(primero.dataset.ir);
  }
});
// ⌘K o Ctrl+K lleva a la búsqueda, como dice su rótulo.
document.addEventListener('keydown', (evento) => {
  if (evento.key.toLowerCase() === 'k' && (evento.metaKey || evento.ctrlKey)) {
    evento.preventDefault();
    buscar.focus();
  }
});

// «Añadir administrador» lleva al formulario de alta; «Cancelar» lo deja vacío. Ninguno de los dos cambia nada.
porId('pm-mostrar-alta', HTMLButtonElement).addEventListener('click', () => correo.focus());
porId('pm-alta-cancelar', HTMLButtonElement).addEventListener('click', () => {
  correo.value = '';
  correo.focus();
});

mostrarApartado('inicio', { enfocar: false });
