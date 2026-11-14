/** Documento de formación: objetivo, fundamento y práctica, en dos hojas que en papel ocupan las páginas A4 que
 * necesiten, sin recortar contenido. */
import { TEXTOS_FORMACION as CA } from '../../idiomas/ca/formacion.js';
import { TEXTOS_FORMACION as EN } from '../../idiomas/en/formacion.js';
import { TEXTOS_FORMACION as ES } from '../../idiomas/es/formacion.js';
import { antesDelLimitePublicado } from '../../recursos/catalogo-cursos/lector.js';
import { crear, porId } from '../dom.js';
import { escribir } from '../idioma.js';
import { estado } from './estado.js';
import { irA, PASO_INFORME } from './navegacion.js';
import { crearDocumentoDelPlan } from './plan-formacion/documento.js';
import { objetivosDelRecurso } from './propuesta-hoja.js';

/** Cursos del camino a partir de los cuales la primera hoja se compone con menos espacio entre bloques. */
const CURSOS_PARA_AJUSTAR = 3;
/** @import { Parte, Idioma } from '../textos.js' */
/** @import { HojaConfirmada } from './estado.js' */
/** @import { PlanElegido } from './plan-formacion/contrato.js' */
/** @typedef {HojaConfirmada & {plan?: PlanElegido}} HojaConPlan */
/** @import { Criterio, RecursoSeleccionado } from '../../../src/seleccion-formacion/contrato.ts' */
const CRITERIOS = {
  inicial: ['tarea_sencilla', 'privacidad', 'contraste'],
  intermedio: ['tarea_real', 'mejorar_instrucciones', 'criterios_explicitos'],
  avanzado: ['procedimiento_verificable', 'fuentes_y_limites', 'caso_complejo'],
};
const CONTENEDOR = 'hoja-de-ruta';
/** Texto propio fijado al idioma de la hoja; los datos originales conservan su lengua.
 * @param {Idioma} idioma @param {string} clave */
function literal(idioma, clave) {
  const diccionario = /** @type {Readonly<Record<string, string>>} */ ({ es: ES, ca: CA, en: EN }[idioma]);
  const valor = diccionario[`formacion.${clave}`];
  if (valor === undefined) {
    throw new Error(`Texto de formación ausente: ${clave}`);
  }
  return valor;
}
/** @template {keyof HTMLElementTagNameMap} E @param {E} etiqueta @param {string} texto @param {string} [clase] */
function con(etiqueta, texto, clase = '') {
  const elemento = crear(etiqueta);
  elemento.className = clase;
  elemento.textContent = texto;
  return elemento;
}
/** @param {string} fecha @param {Idioma} idioma */
function fechaLegible(fecha, idioma) {
  return `${new Intl.DateTimeFormat(idioma, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
  }).format(new Date(fecha))} UTC`;
}
/** @param {HojaConfirmada} confirmada */
export function recursosDeLaHoja({ seleccion }) {
  return [...(seleccion.camino?.recursos ?? []), ...seleccion.complementarios];
}
/**
 * @param {number} numero @param {HojaConfirmada} c @param {HTMLElement} cuerpo
 * @param {string} [composicion] Clase de composición: `hd-ajustada` o `hd-densa` cuando el contenido lo pide.
 */
function hoja(numero, c, cuerpo, composicion = '') {
  const id = numero === 1 ? 'hd-titulo' : 'hd-titulo-2';
  const banda = crear(
    'div',
    { className: 'hd-banda' },
    con('span', 'LIGHTKEEPER'),
    con('span', literal(c.idioma, 'doc.folio').replace('{numero}', String(numero)), 'hd-folio-hoja'),
  );
  const pie = crear(
    'footer',
    { className: 'hd-pie' },
    con('p', literal(c.idioma, 'doc.pie')),
    con('span', `${numero} / 2`, 'hd-pie-folio'),
  );
  const pagina = crear(
    'section',
    { className: composicion ? `hd-hoja ${composicion}` : 'hd-hoja' },
    banda,
    cuerpo,
    pie,
  );
  pagina.setAttribute('aria-labelledby', id);
  pagina.dataset.hoja = String(numero);
  return pagina;
}
/** @param {HojaConfirmada} c @param {boolean} primera */
function cabecera(c, primera) {
  const etapa = literal(c.idioma, c.seleccion.etapa);
  const titulo = con('h2', literal(c.idioma, primera ? 'titulo' : 'doc.practica'));
  titulo.id = primera ? 'hd-titulo' : 'hd-titulo-2';
  return crear(
    'header',
    { className: 'hd-cabecera' },
    con('p', `${literal(c.idioma, 'doc.etapa')} · ${etapa}`, 'hd-antetitulo'),
    titulo,
    ...(primera
      ? [
          con('p', literal(c.idioma, 'subtitulo'), 'hd-subtitulo'),
          con('p', `${literal(c.idioma, 'doc.fecha')} ${fechaLegible(c.seleccion.calculado_el, c.idioma)}`, 'hd-meta'),
        ]
      : []),
  );
}
/** @param {Idioma} idioma @param {string} clave @param {...Node} contenido */
function seccion(idioma, clave, ...contenido) {
  return crear('section', { className: 'hd-seccion' }, con('h3', literal(idioma, clave)), ...contenido);
}
/** @param {HojaConfirmada} c */
function cobertura(c) {
  const cubiertos = new Set(c.seleccion.camino?.recursos.flatMap((r) => r.cobertura.map((x) => x.criterio)) ?? []);
  return crear(
    'ul',
    { className: 'hd-cobertura' },
    ...CRITERIOS[c.seleccion.etapa].map((criterio) => {
      const tiene = cubiertos.has(/** @type {Criterio} */ (criterio));
      const fila = crear(
        'li',
        {},
        con('strong', literal(c.idioma, `criterio.${criterio}`)),
        con('span', literal(c.idioma, tiene ? 'doc.cubierto' : 'doc.pendiente')),
      );
      fila.dataset.cubierto = String(tiene);
      return fila;
    }),
  );
}
/**
 * Ficha de un curso. La compacta (opciones complementarias) dice lo mismo en párrafos seguidos en lugar de listas:
 * ocupa menos sitio sin quitar ninguna razón ni ningún aporte.
 * @param {RecursoSeleccionado} recurso @param {Idioma} idioma @param {number} numero @param {boolean} [compacta]
 */
function curso(recurso, idioma, numero, compacta = false) {
  const { oferta, ficha } = recurso;
  const nombre = con('h4', oferta.titulo_programa, 'hd-nombre');
  if (ficha.idioma_ficha) {
    nombre.lang = ficha.idioma_ficha;
  }
  // La justificación de cada criterio se escribe en castellano y en catalán; en otro idioma, la castellana, marcada.
  const porIdioma = recurso.cobertura.map((c) => /** @type {Partial<Record<Idioma, string>>} */ (c.justificacion));
  const enSuIdioma = porIdioma.every((textos) => typeof textos[idioma] === 'string');
  const justificaciones = porIdioma.map((textos) => (enSuIdioma ? textos[idioma] : textos.es) ?? '');
  const aportes = objetivosDelRecurso(recurso).map((a) => a.descripcion ?? '');
  const razones = compacta
    ? con('p', justificaciones.join(' '), 'hd-lista')
    : crear('ul', { className: 'hd-lista' }, ...justificaciones.map((texto) => con('li', texto)));
  if (!enSuIdioma) {
    razones.lang = 'es';
  }
  const citas = compacta
    ? con('p', aportes.join(' · '), 'hd-citas')
    : crear('ul', { className: 'hd-citas' }, ...aportes.map((texto) => con('li', texto)));
  if (ficha.idioma_ficha) {
    citas.lang = ficha.idioma_ficha;
  }
  const contenido = crear(
    'div',
    {},
    nombre,
    con('p', literal(idioma, 'por_que'), 'hd-rotulo'),
    razones,
    con('p', literal(idioma, 'aportes'), 'hd-rotulo'),
    citas,
  );
  const elemento = crear(
    'li',
    { className: 'hd-curso' },
    con('span', String(numero).padStart(2, '0'), 'hd-numero'),
    contenido,
  );
  elemento.dataset.programa = ficha.programa_id;
  return elemento;
}
/** @param {HojaConfirmada} c @param {Parte | null} ocupacion */
function hojaDelCamino(c, ocupacion) {
  const { seleccion, idioma } = c;
  const cuerpo = crear('div', { className: 'hd-cuerpo' }, cabecera(c, true));
  if (ocupacion) {
    cuerpo.append(escribir(crear('p', { className: 'hd-contexto' }), ocupacion));
  }
  const objetivoEtapa = literal(idioma, `objetivo.${seleccion.etapa}`);
  cuerpo.append(
    seccion(
      idioma,
      'doc.objetivo',
      con('p', c.objetivo, 'hd-objetivo'),
      ...(c.objetivo === objetivoEtapa ? [] : [con('p', objetivoEtapa, 'hd-texto')]),
    ),
    seccion(idioma, 'doc.cobertura', cobertura(c)),
    con('p', literal(idioma, seleccion.estado), 'hd-aviso'),
  );
  const recursos = seleccion.camino?.recursos ?? [];
  cuerpo.append(
    seccion(
      idioma,
      'doc.camino',
      ...(recursos.length > 0
        ? [crear('ol', { className: 'hd-cursos' }, ...recursos.map((r, i) => curso(r, idioma, i + 1)))]
        : [con('p', literal(idioma, 'doc.sin_programa'), 'hd-texto')]),
    ),
  );
  cuerpo.append(con('p', literal(idioma, 'doc.inferencia'), 'hd-nota'));
  // Tres cursos del camino con un objetivo largo llenan la primera hoja: se aprietan los espacios, no el texto.
  return hoja(1, c, cuerpo, recursos.length >= CURSOS_PARA_AJUSTAR ? 'hd-ajustada' : '');
}
/** Condiciones comunes una sola vez; los requisitos de cada recurso conservan su identidad.
 * @param {HojaConfirmada} c */
function condiciones(c) {
  const recursos = recursosDeLaHoja(c);
  const lista = [con('li', literal(c.idioma, 'doc.gratis')), con('li', literal(c.idioma, 'doc.sin_fechas'))];
  const registrados = recursos.filter((r) => r.oferta.hechos.requiere_registro_previo.valor === true);
  if (registrados.length > 0) {
    lista.push(con('li', literal(c.idioma, 'doc.registro')));
  }
  if (recursos.some((r) => r.ficha.requisitos === 'no_publicados')) {
    lista.push(con('li', literal(c.idioma, 'doc.requisitos')));
  }
  for (const r of recursos) {
    const requisitos = r.ficha.aprendizaje.afirmaciones.filter((a) => a.dimension === 'requisito_entrada');
    if (requisitos.length > 0) {
      lista.push(
        crear(
          'li',
          {},
          con('strong', r.oferta.titulo_programa),
          con('span', literal(c.idioma, 'doc.entrada')),
          crear('ul', {}, ...requisitos.map((a) => con('li', a.descripcion ?? ''))),
        ),
      );
    }
  }
  return crear('ul', { className: 'hd-lista hd-condiciones' }, ...lista);
}
/** @param {HojaConfirmada} c */
function fuentes(c) {
  return crear(
    'ol',
    { className: 'hd-fuentes' },
    ...recursosDeLaHoja(c).map((r) => {
      const evidencia = objetivosDelRecurso(r)[0]?.evidencias[0];
      const enlace = crear('a', {
        href: r.oferta.url,
        textContent: r.oferta.url,
        target: '_blank',
        rel: 'noopener noreferrer',
      });
      const fila = crear('li', {}, con('strong', r.oferta.titulo_programa), enlace);
      if (r.oferta.incidencia_enlace_el !== null) {
        fila.append(con('span', literal(c.idioma, 'doc.aviso-enlace')));
      }
      if (evidencia) {
        fila.append(
          con('span', `${literal(c.idioma, 'doc.ficha')} ${fechaLegible(evidencia.capturado_utc, c.idioma)}`),
        );
      }
      fila.append(con('span', `${literal(c.idioma, 'doc.oferta')} ${fechaLegible(r.oferta.comprobado_el, c.idioma)}`));
      return fila;
    }),
  );
}
/** @param {HojaConfirmada} c */
function hojaDeLaPractica(c) {
  const { seleccion, idioma } = c;
  const practica = crear(
    'div',
    { className: 'hd-panel' },
    seccion(
      idioma,
      'doc.comprobar',
      con('p', literal(idioma, `comprobacion.${seleccion.etapa}`), 'hd-texto'),
      con('p', literal(idioma, 'doc.worksheet'), 'hd-nota'),
      crear('div', { className: 'hd-anotaciones', ariaHidden: 'true' }),
    ),
    seccion(idioma, 'doc.siguiente', con('p', literal(idioma, `paso.${seleccion.etapa}`), 'hd-paso')),
  );
  const referencias = crear('div', { className: 'hd-panel' });
  if (seleccion.complementarios.length > 0) {
    referencias.append(
      seccion(
        idioma,
        'doc.opciones',
        crear(
          'ol',
          { className: 'hd-cursos hd-complementarios' },
          ...seleccion.complementarios.map((r, i) => curso(r, idioma, i + 1, true)),
        ),
      ),
    );
  }
  if (recursosDeLaHoja(c).length > 0) {
    practica.append(seccion(idioma, 'doc.condiciones', condiciones(c)));
  }
  referencias.append(seccion(idioma, 'doc.fuentes', fuentes(c), con('p', literal(idioma, 'doc.alcance'), 'hd-nota')));
  const cuerpo = crear(
    'div',
    { className: 'hd-cuerpo' },
    cabecera(c, false),
    crear('div', { className: 'hd-paneles' }, practica, referencias),
    con('p', literal(idioma, 'doc.vigencia'), 'hd-aviso'),
  );
  // Con opciones complementarias la segunda hoja reúne seis cursos, sus condiciones y sus fuentes: se compone más densa.
  return hoja(2, c, cuerpo, seleccion.complementarios.length > 0 ? 'hd-densa' : '');
}
/** @param {HojaConPlan} confirmada @param {Parte | null} ocupacion @returns {HTMLElement} */
export function crearDocumentoDeLaHoja(confirmada, ocupacion) {
  if (confirmada.plan) {
    return crearDocumentoDelPlan(confirmada.plan);
  }
  const documento = crear(
    'div',
    { className: 'hd-documento' },
    hojaDelCamino(confirmada, ocupacion),
    hojaDeLaPractica(confirmada),
  );
  const raiz = crear('div', { className: 'hd', lang: confirmada.idioma }, documento);
  raiz.dataset.formacion = '1';
  return raiz;
}
/** @param {Parte | null} ocupacion */
export function pintarDocumentoDeLaHoja(ocupacion) {
  if (!estado.hojaDeRuta) {
    throw new Error('No hay hoja de formación confirmada');
  }
  porId(CONTENEDOR).replaceChildren(crearDocumentoDeLaHoja(estado.hojaDeRuta, ocupacion));
}
/** El reloj de impresión vuelve a comprobar todos los recursos, incluidos los complementarios, también sin
 * conexión. Solo bloquea un límite publicado alcanzado: la antigüedad de la comprobación no invalida la hoja.
 * @param {HojaConfirmada} confirmada @param {number} ahora */
export function seleccionVigenteAlImprimir(confirmada, ahora) {
  return (
    Number.isSafeInteger(ahora) &&
    ahora >= Date.parse(confirmada.seleccion.calculado_el) &&
    recursosDeLaHoja(confirmada).every((r) => antesDelLimitePublicado(r.oferta, ahora))
  );
}
/** Comprueba la fecha de confirmación y ambas ofertas elegidas.
 * @param {PlanElegido} plan @param {number} ahora */
export function planVigenteAlImprimir(plan, ahora) {
  return (
    Number.isSafeInteger(ahora) &&
    ahora >= Date.parse(plan.confirmadoEl) &&
    plan.elecciones.every((opcion) => antesDelLimitePublicado(opcion.oferta, ahora))
  );
}
/** Impide imprimir ofertas que alcanzaron su límite publicado. Lo demás se imprime entero, en las páginas que necesite.
 * Empieza retirando el bloqueo y el aviso de un intento anterior, también si no hay documento que imprimir.
 * @returns {boolean} */
export function prepararHojaParaImprimir() {
  const c = /** @type {HojaConPlan | null} */ (estado.hojaDeRuta);
  const host = document.getElementById(CONTENEDOR);
  document.documentElement.classList.remove('formacion-no-imprimible');
  document.getElementById('hd-error-impresion')?.remove();
  if (!c || !host?.querySelector('.hd')) {
    return false;
  }
  const ahora = Date.now();
  const vigente = c.plan ? planVigenteAlImprimir(c.plan, ahora) : seleccionVigenteAlImprimir(c, ahora);
  if (vigente) {
    return true;
  }
  document.documentElement.classList.add('formacion-no-imprimible');
  const aviso = con('p', literal(c.idioma, 'doc.expirada'), 'hd-error-impresion');
  aviso.id = 'hd-error-impresion';
  aviso.setAttribute('role', 'alert');
  host.prepend(aviso);
  aviso.tabIndex = -1;
  aviso.focus();
  return false;
}
export function irALaHoja() {
  irA(PASO_INFORME);
  const vista = porId('paso-4');
  vista.dataset.vista = 'hoja';
  const titulo = vista.querySelector('#hd-titulo');
  vista.scrollIntoView({ block: 'start' });
  if (titulo instanceof HTMLElement) {
    titulo.tabIndex = -1;
    titulo.focus({ preventScroll: true });
  }
}
