/**
 * Vista del modo confirmado: el borrador solo se envía al pulsar Guardar. El real está en la página; la opción de cada
 * variante instalada la crea esta vista desde el registro (variantes-disponibles.js), así que sin extensiones solo
 * queda el real. Un modo confirmado que ya no está instalado se explica y se recupera eligiendo el real.
 */
import { conVersiones, resolver } from '../scripts/textos.js';
import { VARIANTES_INSTALADAS } from '../scripts/variantes-disponibles.js';

/** @typedef {import('./cliente-recorrido.js').Documento} Documento */
/** @typedef {import('./cliente-recorrido.js').Resultado} Resultado */
/** @typedef {{raiz:HTMLElement,consultar:HTMLButtonElement,guardar:HTMLButtonElement,campos:HTMLFieldSetElement,
 * real:HTMLInputElement,opciones:Readonly<Record<string,HTMLInputElement>>,estado:HTMLElement}} Elementos */
/** @typedef {Documento['modo']} Modo */
/** @typedef {{vista:Elementos, operar:(cambio:{revisionEsperada:number,modo:Modo}|null)=>Promise<Resultado|null>,
 * texto:(clave:string)=>string, instaladas:readonly string[], confirmado:Documento|null, aviso:string|null,
 * activa:boolean, disponible:boolean, ocupado:boolean, ocupadoGeneral:boolean, generacion:number}} Contexto */
/** @param {Contexto} c @param {string} modo */
function instalado(c, modo) {
  return modo === 'real' || c.instaladas.includes(modo);
}
/**
 * El nombre de la opción de un modo en el idioma en curso; el de una variante sale del registro.
 * @param {Contexto} c @param {string} modo @returns {string}
 */
function nombreDelModo(c, modo) {
  const variante = Object.hasOwn(VARIANTES_INSTALADAS, modo)
    ? VARIANTES_INSTALADAS[/** @type {keyof typeof VARIANTES_INSTALADAS} */ (modo)]
    : undefined;
  if (variante) {
    return resolver(conVersiones(variante.opcion));
  }
  return instalado(c, modo) ? c.texto(`panel.recorrido.${modo}`) : '';
}
/** @param {Contexto} c */
function dibujarAviso(c) {
  const v = c.vista;
  v.estado.textContent = c.aviso ? c.texto(c.aviso) : '';
  if (!c.disponible) {
    v.estado.textContent = c.texto('panel.recorrido.capacidad-no-disponible');
  }
  const nombre = c.confirmado ? nombreDelModo(c, c.confirmado.modo) : '';
  if (c.aviso && nombre) {
    v.estado.textContent += ` ${nombre}`;
  }
  if (c.confirmado && !instalado(c, c.confirmado.modo)) {
    v.estado.textContent += ` ${c.texto('panel.recorrido.demo-retirada')}`;
  }
  if (c.instaladas.length === 0 && c.confirmado?.modo === 'real') {
    v.estado.textContent += ` ${c.texto('panel.recorrido.solo-real')}`;
  }
}
/** @param {Elementos} v @returns {string|null} */
function modoElegido(v) {
  if (v.real.checked) {
    return 'real';
  }
  return Object.entries(v.opciones).find(([, opcion]) => opcion.checked)?.[0] ?? null;
}
/** @param {Contexto} c */
function dibujarOpciones(c) {
  for (const [modo, opcion] of Object.entries(c.vista.opciones)) {
    opcion.disabled = !instalado(c, modo);
    const etiqueta = opcion.closest('label');
    if (etiqueta) {
      etiqueta.hidden = !instalado(c, modo) && c.confirmado?.modo !== modo;
    }
    const rotulo = opcion.labels?.[0]?.querySelector('span');
    if (rotulo) {
      rotulo.textContent = nombreDelModo(c, modo);
    }
  }
}
/** @param {Contexto} c */
function dibujar(c) {
  const v = c.vista;
  dibujarAviso(c);
  v.raiz.hidden = !c.activa;
  v.consultar.hidden = !c.disponible;
  v.guardar.hidden = !c.disponible;
  v.campos.hidden = !c.disponible || !c.confirmado;
  v.consultar.disabled = !c.activa || !c.disponible || c.ocupado || c.ocupadoGeneral;
  v.campos.disabled = !c.activa || !c.disponible || c.ocupado || c.ocupadoGeneral || !c.confirmado;
  dibujarOpciones(c);
  const elegido = modoElegido(v);
  v.guardar.disabled =
    v.campos.disabled || elegido === null || !instalado(c, elegido) || elegido === c.confirmado?.modo;
}
/** @param {Contexto} c @param {Resultado|null} salida @param {boolean} cambio */
function recibir(c, salida, cambio) {
  if (!salida) {
    c.confirmado = null;
    c.aviso = cambio ? 'panel.recorrido.cambio-incierto' : 'panel.recorrido.no-disponible';
    return;
  }
  c.confirmado = salida.recorrido;
  c.vista.real.checked = salida.recorrido.modo === 'real';
  for (const [modo, opcion] of Object.entries(c.vista.opciones)) {
    opcion.checked = salida.recorrido.modo === modo;
  }
  let clave = cambio ? 'panel.recorrido.guardado' : 'panel.recorrido.confirmado';
  if (salida.estado === 'conflicto') {
    clave = 'panel.recorrido.conflicto';
  }
  c.aviso = clave;
}
/** @param {Contexto} c @param {boolean} cambiar */
async function operar(c, cambiar) {
  if (!c.activa || !c.disponible || c.ocupado || c.ocupadoGeneral || (cambiar && !c.confirmado)) {
    return;
  }
  const modo = modoElegido(c.vista);
  if (cambiar && (modo === null || modo === c.confirmado?.modo || !instalado(c, modo))) {
    return;
  }
  const cambio =
    cambiar && c.confirmado && modo
      ? { revisionEsperada: c.confirmado.revision, modo: /** @type {Modo} */ (modo) }
      : null;
  const propia = c.generacion;
  c.ocupado = true;
  dibujar(c);
  const salida = await c.operar(cambio);
  if (propia !== c.generacion || !c.activa) {
    return;
  }
  c.ocupado = false;
  recibir(c, salida, cambiar);
  dibujar(c);
}
/**
 * @param {Elementos} vista @param {Contexto['operar']} solicitar @param {Contexto['texto']} texto
 * @param {readonly string[]} [instaladas] las variantes instaladas además del real
 */
export function crearVistaRecorrido(vista, solicitar, texto, instaladas = Object.keys(VARIANTES_INSTALADAS)) {
  /** @type {Contexto} */
  const c = {
    vista,
    operar: solicitar,
    texto,
    instaladas,
    confirmado: null,
    aviso: null,
    activa: false,
    disponible: false,
    ocupado: false,
    ocupadoGeneral: false,
    generacion: 0,
  };
  vista.consultar.addEventListener('click', () => {
    void operar(c, false);
  });
  vista.guardar.addEventListener('click', () => {
    void operar(c, true);
  });
  for (const opcion of [vista.real, ...Object.values(vista.opciones)]) {
    opcion.addEventListener('change', () => dibujar(c));
  }
  return {
    consultar: () => operar(c, false),
    /** @param {boolean} habilitada @param {boolean} [ocupada] @param {boolean} [disponible] */
    mostrar(habilitada, ocupada = false, disponible = true) {
      if (c.activa && (!habilitada || (c.disponible && !disponible))) {
        c.generacion++;
        c.confirmado = null;
        c.aviso = null;
        c.ocupado = false;
        vista.estado.textContent = '';
        for (const opcion of [vista.real, ...Object.values(vista.opciones)]) {
          opcion.checked = false;
        }
      }
      c.activa = habilitada;
      c.disponible = disponible;
      c.ocupadoGeneral = ocupada;
      dibujar(c);
    },
  };
}

/** @template {HTMLElement} T @param {string} id @param {{new(...args: never[]):T}} tipo @returns {T} */
function elemento(id, tipo) {
  const nodo = document.getElementById(id);
  if (!(nodo instanceof tipo)) {
    throw new Error(`Falta un elemento del panel: ${id}`);
  }
  return nodo;
}
/**
 * Crea, a continuación del real, la opción de cada variante instalada, con el mismo marcado que el real.
 * @param {HTMLInputElement} real @param {HTMLElement} campos @returns {Record<string, HTMLInputElement>}
 */
function crearOpciones(real, campos) {
  /** @type {Record<string, HTMLInputElement>} */
  const opciones = {};
  let anterior = real.closest('label');
  for (const [modo, variante] of Object.entries(VARIANTES_INSTALADAS)) {
    const etiqueta = document.createElement('label');
    etiqueta.className = 'interruptor';
    etiqueta.htmlFor = `modo-${modo}`;
    const rotulo = document.createElement('span');
    rotulo.textContent = resolver(conVersiones(variante.opcion));
    const entrada = document.createElement('input');
    entrada.id = `modo-${modo}`;
    entrada.name = 'modo-recorrido';
    entrada.type = 'radio';
    entrada.value = modo;
    etiqueta.append(rotulo, ' ', entrada);
    if (anterior) {
      anterior.after(etiqueta);
    } else {
      campos.append(etiqueta);
    }
    anterior = etiqueta;
    opciones[modo] = entrada;
  }
  return opciones;
}
/** @returns {Elementos} */
export function elementosRecorrido() {
  const campos = elemento('campos-recorrido', HTMLFieldSetElement);
  const real = elemento('modo-real', HTMLInputElement);
  return {
    raiz: elemento('recorrido-publicado', HTMLElement),
    consultar: elemento('consultar-recorrido', HTMLButtonElement),
    guardar: elemento('guardar-recorrido', HTMLButtonElement),
    campos,
    real,
    opciones: crearOpciones(real, campos),
    estado: elemento('estado-recorrido', HTMLElement),
  };
}
