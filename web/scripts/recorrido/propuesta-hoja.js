/** Propuesta acreditada: aporta contenido justificable y muestra los huecos sin completarlos por apariencia. */
import { crear } from '../dom.js';
import { escribir } from '../idioma.js';
import { conVersiones, traducible } from '../textos.js';
import { condicionesDeOpcion } from './formacion/condiciones.js';
import { detalleDeFicha } from './formacion/ficha-curso.js';
import { paginarCursos } from './formacion/lista-paginada.js';

let siguientePropuesta = 0;

/** @import { SeleccionFormacion, RecursoSeleccionado } from '../../../src/seleccion-formacion/contrato.ts' */
/** @param {string} clave */
const t = (clave) => traducible(`formacion.${clave}`);
/** @template {keyof HTMLElementTagNameMap} E @param {E} etiqueta @param {string} clave @param {string} [clase] */
function con(etiqueta, clave, clase = '') {
  const elemento = crear(etiqueta);
  elemento.className = clase;
  return escribir(elemento, t(clave));
}
/** Solo los objetivos que respaldan la cobertura; conserva lengua y palabras de la ficha observada.
 * @param {RecursoSeleccionado} recurso */
export function objetivosDelRecurso(recurso) {
  const ids = new Set(recurso.cobertura.flatMap((c) => c.afirmaciones));
  return recurso.ficha.aprendizaje.afirmaciones.filter((a) => ids.has(a.id) && a.descripcion !== null);
}
/** @param {import('../../../src/seleccion-formacion/contrato.ts').OpcionPlan} opcion
 * @param {{bloque:'ia'|'digital',numero:number}} contexto @param {number} indice @param {(programa:string)=>void} alExcluir */
function filaCurso(opcion, { bloque, numero }, indice, alExcluir) {
  const id = `curso-${numero}-${bloque}-${indice}`;
  const elegir = crear('input', {
    type: 'radio',
    name: `curso-${numero}-${bloque}`,
    id,
    value: opcion.oferta.unidad.id,
  });
  const titulo = crear('label', { htmlFor: id, textContent: opcion.oferta.titulo_programa });
  const enlace = crear('a', {
    href: opcion.oferta.url,
    target: '_blank',
    rel: 'noopener noreferrer',
    textContent: opcion.proveedor,
  });
  const motivo = escribir(crear('p'), conVersiones(opcion.motivo));
  const detalle = detalleDeFicha(opcion.aprendizaje);
  const excluir = con('button', 'quitar-programa', 'rc-boton-secundario');
  excluir.type = 'button';
  excluir.addEventListener('click', () => alExcluir(opcion.oferta.unidad.programa_id));
  const fila = crear(
    'li',
    { className: 'rc-hoja-curso rc-formacion-curso' },
    elegir,
    titulo,
    enlace,
    motivo,
    ...condicionesDeOpcion(opcion),
    ...(detalle ? [detalle] : []),
    excluir,
  );
  return fila;
}
/** @param {SeleccionFormacion} seleccion @param {'ia'|'digital'} bloque @param {number} numero @param {(programa:string) => void} alExcluir */
function grupo(seleccion, bloque, numero, alExcluir) {
  const opciones = seleccion.opciones[bloque];
  const campo = crear('fieldset', { className: 'rc-hoja-grupo' }, con('legend', `dos.${bloque}`));
  if (opciones.length === 0) {
    campo.append(con('p', 'dos.sin-oferta'));
    return campo;
  }
  const lista = crear('ul', { className: 'rc-hoja-cursos' });
  /** @type {HTMLElement[]} */
  const filas = [];
  opciones.forEach((opcion, indice) => {
    const fila = filaCurso(opcion, { bloque, numero }, indice, alExcluir);
    filas.push(fila);
    lista.append(fila);
  });
  campo.append(lista);
  const paginas = paginarCursos(filas);
  if (paginas) {
    campo.append(paginas);
  }
  return campo;
}
/** @param {()=>{ia:string|undefined,digital:string|undefined}} elegidas
 * @param {((ia:string,digital:string)=>HTMLElement)|undefined} avisoHorarios */
function avisosDeHorario(elegidas, avisoHorarios) {
  const zonaHorarios = crear('div', { className: 'rc-hoja-horarios' });
  let horarioAnterior = /** @type {HTMLElement | null} */ (null);
  const actualizarHorarios = () => {
    horarioAnterior?.remove();
    horarioAnterior = null;
    const { ia, digital } = elegidas();
    if (ia && digital && ia !== digital && avisoHorarios) {
      horarioAnterior = avisoHorarios(ia, digital);
      zonaHorarios.append(horarioAnterior);
    }
  };
  return { zonaHorarios, actualizarHorarios };
}
/** Dos elecciones explícitas, basadas en las ofertas revisadas; ninguna se marca por defecto.
 * @param {SeleccionFormacion} seleccion
 * @param {{ alConfirmar: (ia:string, digital:string) => void, alRevisar: () => void, alExcluir: (programa:string) => void, avisoHorarios?: (ia:string, digital:string) => HTMLElement }} acciones */
export function crearPropuesta(seleccion, acciones) {
  const propuesta = crear(
    'section',
    { className: 'rc-hoja' },
    con('h3', 'dos.titulo', 'rc-hoja-titulo'),
    con('p', 'dos.ayuda'),
  );
  const numero = ++siguientePropuesta;
  const aviso = crear('p', { role: 'status' });
  const confirmar = con('button', 'confirmar', 'rc-boton-principal');
  confirmar.type = 'button';
  const elegidas = () => {
    const entradas = [...propuesta.querySelectorAll('input')].filter((x) => x.checked);
    const ia = entradas.find((x) => x.name === `curso-${numero}-ia`)?.value;
    const digital = entradas.find((x) => x.name === `curso-${numero}-digital`)?.value;
    return { ia, digital };
  };
  confirmar.addEventListener('click', () => {
    const { ia, digital } = elegidas();
    if (!ia || !digital || ia === digital) {
      escribir(aviso, t('dos.falta'));
      return;
    }
    acciones.alConfirmar(ia, digital);
  });
  const revisar = con('button', 'revisar', 'rc-boton-secundario');
  revisar.type = 'button';
  revisar.addEventListener('click', acciones.alRevisar);
  const { zonaHorarios, actualizarHorarios } = avisosDeHorario(elegidas, acciones.avisoHorarios);
  propuesta.append(
    grupo(seleccion, 'ia', numero, acciones.alExcluir),
    grupo(seleccion, 'digital', numero, acciones.alExcluir),
    con('p', 'dos.condiciones'),
    zonaHorarios,
    aviso,
    crear('div', { className: 'rc-hoja-pie' }, confirmar, revisar),
  );
  for (const entrada of propuesta.querySelectorAll('input')) {
    entrada.addEventListener('change', actualizarHorarios);
  }
  return propuesta;
}
/** @param {HTMLElement} propuesta */
export function cerrarPropuesta(propuesta) {
  for (const boton of propuesta.querySelectorAll('button')) {
    boton.disabled = true;
  }
  for (const entrada of propuesta.querySelectorAll('input')) {
    entrada.disabled = true;
  }
  propuesta.classList.add('rc-hoja-cerrada');
}
