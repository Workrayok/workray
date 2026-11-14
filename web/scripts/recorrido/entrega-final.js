// La carpeta de dos documentos es la última pantalla, cuando el pensamiento de entrega ha terminado.
import { crear, porId } from '../dom.js';
import { escribir } from '../idioma.js';
import { conVersiones } from '../textos.js';
import { EVENTO_PENSANDO, faroEstaPensando } from './conversacion.js';

const TITULO = conVersiones({ es: 'Tus documentos', ca: 'Els teus documents', en: 'Your documents' });
const VOLVER = conVersiones({
  es: 'Volver a mis documentos',
  ca: 'Tornar als meus documents',
  en: 'Back to my documents',
});
const TAREAS = conVersiones({ es: 'Volver a las tareas', ca: 'Tornar a les tasques', en: 'Back to the tasks' });
const REPETIR = conVersiones({
  es: 'Volver a realizar el recorrido',
  ca: 'Tornar a fer el recorregut',
  en: 'Start the journey again',
});

/** Restablece el recorrido al volver a editar o al comenzar de nuevo. */
export function limpiarEntregaFinal() {
  delete document.body.dataset.entrega;
  document.querySelector('.rc-entrega-final')?.classList.remove('rc-entrega-final');
  document.querySelector('.rc-entrega-titulo')?.remove();
  document.querySelector('.rc-entrega-acciones')?.remove();
  document.getElementById('volver-documentos')?.remove();
}

/** @param {HTMLElement} mensaje @param {HTMLElement} carpeta */
function mostrar(mensaje, carpeta) {
  limpiarEntregaFinal();
  mensaje.classList.add('rc-entrega-final');
  const titulo = escribir(crear('h2', { className: 'rc-entrega-titulo', tabIndex: -1 }), TITULO);
  carpeta.prepend(titulo);
  const tareas = escribir(crear('button', { type: 'button', className: 'rc-boton-secundario' }), TAREAS);
  tareas.dataset.volver = '3';
  const repetir = escribir(crear('button', { type: 'button', className: 'rc-boton-secundario' }), REPETIR);
  repetir.setAttribute('data-nueva-conversacion', '');
  carpeta.append(crear('div', { className: 'rc-entrega-acciones' }, tareas, repetir));
  const volver = escribir(
    crear('button', { type: 'button', id: 'volver-documentos', className: 'rc-boton-secundario' }),
    VOLVER,
  );
  volver.addEventListener('click', () => {
    document.body.dataset.informe = 'oculto';
    porId('paso-4').hidden = true;
    titulo.focus({ preventScroll: true });
  });
  porId('paso-4').prepend(volver);
  document.body.dataset.entrega = 'final';
  porId('rc-conversacion').scrollTo(0, 0);
  titulo.focus({ preventScroll: true });
}

/** Espera el final de todos los pensamientos y cancela la entrega si la persona abandona el recorrido.
 * @param {{ mensaje: HTMLElement, carpeta: HTMLElement, signal: AbortSignal, cursos: number | null, hojaLista: boolean, sinEstimar: unknown[] }} opciones */
export function prepararEntregaFinal({ mensaje, carpeta, signal, cursos, hojaLista, sinEstimar }) {
  if (cursos !== 2 || !hojaLista || sinEstimar.length !== 0) {
    return;
  }
  const quitar = () => {
    document.removeEventListener(EVENTO_PENSANDO, comprobar);
    signal.removeEventListener('abort', quitar);
  };
  const comprobar = () => {
    if (signal.aborted) {
      quitar();
    } else if (!faroEstaPensando()) {
      quitar();
      if (mensaje.isConnected && document.body.dataset.paso === '4') {
        mostrar(mensaje, carpeta);
      }
    }
  };
  document.addEventListener(EVENTO_PENSANDO, comprobar);
  signal.addEventListener('abort', quitar, { once: true });
  comprobar();
}
