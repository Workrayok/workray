/** Hoja de ruta del plan: con cursos, dos hojas (calendario orientativo y datos de cada curso); sin cursos, una hoja con
 * recursos abiertos para seguir aprendiendo mientras tanto. */
import { TEXTOS_FORMACION as CA } from '../../../idiomas/ca/formacion.js';
import { TEXTOS_FORMACION as EN } from '../../../idiomas/en/formacion.js';
import { TEXTOS_FORMACION as ES } from '../../../idiomas/es/formacion.js';
import { crear } from '../../dom.js';
import { bloqueDeAcreditacion } from './acreditacion-documento.js';
import { crearAgenda } from './agenda.js';
import { botonDelCalendario } from './calendario-ics.js';
import { contactoDeOpcion } from './contactos-proveedores.js';
import {
  avisosPorConfirmar,
  etiquetaDeIdioma,
  lineasDeLaFicha,
  nombreDeIdioma,
  textoDeComprobacion,
  textoDelLimite,
  tituloDelCurso,
} from './ficha-oferta.js';
import { nivelDeOpcion } from './metadatos.js';
import { bloqueMientrasTanto } from './mientras-tanto.js';
import { elector, fechaDelPlan, fechaEnBarcelona, NOTA_ORIGINAL_EN, textoDocumento } from './textos-documento.js';
import { vistaAgendaInicial, vistaCronograma } from './vista-cronograma.js';

/** @import { PlanElegido, OpcionPlan, IdiomaPlan } from './contrato.js' */
/** @template {keyof HTMLElementTagNameMap} E @param {E} etiqueta @param {string} texto @param {string} [clase] */
function con(etiqueta, texto, clase = '') {
  const elemento = crear(etiqueta);
  elemento.className = clase;
  elemento.textContent = texto;
  return elemento;
}
/** Lo que la persona respondió al preparar la hoja, en una sola línea para no alargar el documento impreso.
 * @param {PlanElegido} plan */
function datosDePreferencias(plan) {
  const p = plan.preferencias;
  const t = (/** @type {Parameters<typeof textoDocumento>[1]} */ clave) => textoDocumento(plan.idioma, clave);
  return [
    [t('nivel'), t(p.nivel)],
    [t('nivelDigital'), t(p.nivelDigital)],
    [t('idiomas'), p.idiomas.map((codigo) => nombreDeIdioma(codigo, plan.idioma)).join(', ')],
    [t('modalidad'), t(p.modalidad)],
    [t('inicio'), fechaDelPlan(p.inicio, plan.idioma)],
  ];
}
/** @param {PlanElegido} plan */
function loQueNosDijiste(plan) {
  const d = DICCIONARIOS[plan.idioma];
  const datos = datosDePreferencias(plan)
    .map(([rotulo, valor]) => `${rotulo}: ${valor}`)
    .join(' · ');
  return crear(
    'p',
    { className: 'pe-dijiste' },
    con('strong', `${d['formacion.dijiste.titulo']}: `),
    document.createTextNode(datos),
  );
}
/** @param {PlanElegido} plan @param {number} numero @param {number} total @param {HTMLElement} cuerpo */
function hoja(plan, numero, total, cuerpo) {
  const t = (/** @type {Parameters<typeof textoDocumento>[1]} */ clave) => textoDocumento(plan.idioma, clave);
  const pagina = crear(
    'section',
    { className: 'hd-hoja' },
    crear(
      'div',
      { className: 'hd-banda' },
      con('span', 'LIGHTKEEPER'),
      con('span', `${t('hoja')} ${numero} ${t('de')} ${total}`),
    ),
    cuerpo,
    crear('footer', { className: 'hd-pie' }, con('span', `${numero} / ${total}`)),
  );
  pagina.dataset.hoja = String(numero);
  pagina.setAttribute('aria-labelledby', numero === 1 ? 'hd-titulo' : 'hd-titulo-2');
  return pagina;
}
const ENTRADILLAS = {
  es: [
    'Recursos para seguir aprendiendo mientras tanto.',
    'Un curso, un plan adaptado a tu tiempo.',
    'Dos cursos, un plan adaptado a tu tiempo.',
  ],
  ca: [
    'Recursos per continuar aprenent mentrestant.',
    'Un curs, un pla adaptat al teu temps.',
    'Dos cursos, un pla adaptat al teu temps.',
  ],
  en: [
    'Resources to keep learning in the meantime.',
    'One course, a plan that fits your time.',
    'Two courses, a plan that fits your time.',
  ],
};
/** El diccionario de formación de cada idioma del plan. */
const DICCIONARIOS = { es: ES, ca: CA, en: EN };
/** @param {PlanElegido} plan @param {number} numero */
function cabecera(plan, numero) {
  const l = elector(plan.idioma);
  const titulo = con(
    'h2',
    numero === 1
      ? l('Tu plan de formación', 'El teu pla de formació', 'Your training plan')
      : l('Tu agenda de estudio', 'La teva agenda d’estudi', 'Your study schedule'),
  );
  titulo.id = numero === 1 ? 'hd-titulo' : 'hd-titulo-2';
  return crear(
    'header',
    { className: 'pe-cabecera' },
    con('p', `LIGHTKEEPER / ${l('PLAN PERSONAL', 'PLA PERSONAL', 'PERSONAL PLAN')}`, 'pe-antetitulo'),
    titulo,
    con(
      'p',
      numero === 1
        ? (ENTRADILLAS[plan.idioma][plan.elecciones.length] ?? ENTRADILLAS[plan.idioma][2] ?? '')
        : l(
            'Tus primeras sesiones y los datos de cada curso.',
            'Les teves primeres sessions i les dades de cada curs.',
            'Your first sessions and the details of each course.',
          ),
      'pe-entradilla',
    ),
  );
}
/** @param {string} url @param {string} etiqueta */
function enlace(url, etiqueta) {
  const destino = new URL(url);
  if (!['http:', 'https:'].includes(destino.protocol)) {
    throw new TypeError('Enlace público no válido');
  }
  return crear('a', {
    href: destino.href,
    target: '_blank',
    rel: 'noopener noreferrer',
    className: 'pe-enlace',
    textContent: etiqueta,
  });
}
/** @param {ReturnType<typeof contactoDeOpcion>} contacto @param {OpcionPlan} opcion @param {IdiomaPlan} idioma */
function datosContacto(contacto, opcion, idioma) {
  const l = elector(idioma);
  if (!contacto) {
    return [
      enlace(
        opcion.oferta.url,
        l(
          'Consulta el contacto en la ficha del curso',
          'Consulta el contacte a la fitxa del curs',
          'Find the contact on the course page',
        ),
      ),
    ];
  }
  const nodos = [];
  const datos = [contacto.telefono, contacto.correo].filter(Boolean).join(' · ');
  if (datos) {
    nodos.push(con('p', datos));
  }
  nodos.push(enlace(contacto.url, l('Ayuda del proveedor', 'Ajuda del proveïdor', 'Provider help')));
  if (contacto.fuente !== contacto.url) {
    nodos.push(enlace(contacto.fuente, l('Fuente del contacto', 'Font del contacte', 'Contact source')));
  }
  nodos.push(
    con('p', `${l('Comprobado', 'Comprovat', 'Checked')}: ${fechaDelPlan(contacto.comprobadoEl, idioma)}`, 'pe-nota'),
  );
  return nodos;
}
/** @param {OpcionPlan} opcion @param {IdiomaPlan} idioma @param {number} indice */
function fichaCompacta(opcion, idioma, indice) {
  const l = elector(idioma);
  const contacto = contactoDeOpcion(opcion);
  const etiqueta = etiquetaDeIdioma(opcion, idioma);
  const limite = textoDelLimite(opcion, idioma);
  const nodos = [
    crear('h4', {}, `${indice + 1} · `, tituloDelCurso(opcion)),
    ...(etiqueta ? [con('p', etiqueta, 'pe-idioma-curso')] : []),
    con('p', `${l('Nivel', 'Nivell', 'Level')}: ${nivelDeOpcion(opcion, idioma)}`, 'pe-nivel-curso'),
    con('p', opcion.motivo[idioma], 'pe-motivo'),
    ...lineasDeLaFicha(opcion, idioma).map((linea) => con('p', linea, 'pe-nota')),
    ...avisosPorConfirmar(opcion, idioma).map((aviso) => con('p', aviso, 'pe-nota')),
    ...(limite ? [con('p', limite, 'pe-nota')] : []),
    con('p', textoDeComprobacion(opcion, idioma), 'pe-nota'),
    enlace(opcion.oferta.url, l('Ficha oficial del curso', 'Fitxa oficial del curs', 'Official course page')),
    ...(opcion.oferta.incidencia_enlace_el
      ? [
          con(
            'p',
            `${DICCIONARIOS[idioma]['formacion.doc.aviso-enlace']} (${fechaEnBarcelona(opcion.oferta.incidencia_enlace_el, idioma)})`,
            'pe-nota',
          ),
        ]
      : []),
    ...datosContacto(contacto, opcion, idioma),
  ];
  return crear('article', { className: 'pe-ficha-compacta' }, ...nodos);
}
/** @param {PlanElegido} plan @param {ReturnType<typeof crearAgenda>['cronograma']} cronograma */
function segundaHoja(plan, cronograma) {
  const l = elector(plan.idioma);
  return crear(
    'div',
    { className: 'hd-cuerpo' },
    cabecera(plan, 2),
    vistaAgendaInicial(plan, cronograma),
    botonDelCalendario(plan, cronograma),
    crear(
      'section',
      { className: 'pe-contactos' },
      con('h3', l('Cursos y contacto', 'Cursos i contacte', 'Courses and contact')),
      crear(
        'div',
        { className: 'pe-fichas-compactas' },
        ...plan.elecciones.map((opcion, indice) => fichaCompacta(opcion, plan.idioma, indice)),
      ),
    ),
    con('p', textoDocumento(plan.idioma, 'alcance'), 'pe-aviso'),
    ...(plan.idioma === 'en' ? [con('p', NOTA_ORIGINAL_EN, 'pe-nota')] : []),
  );
}
/** @param {PlanElegido} plan */
function mientrasTanto(plan) {
  const d = DICCIONARIOS[plan.idioma];
  return bloqueMientrasTanto(
    (elemento, clave) => {
      elemento.textContent = d[/** @type {keyof typeof d} */ (clave)];
      return elemento;
    },
    { conAcreditacion: Boolean(plan.acreditacion), clase: 'pe-mientras-tanto' },
  );
}
/** @param {PlanElegido} plan */
export function crearDocumentoDelPlan(plan) {
  const cursos = plan.elecciones.length > 0 ? crearAgenda(plan).cronograma : null;
  const primera = crear(
    'div',
    { className: 'hd-cuerpo' },
    cabecera(plan, 1),
    crear(
      'section',
      { className: 'pe-seccion' },
      con('h3', textoDocumento(plan.idioma, 'objetivo')),
      con('p', plan.objetivo, 'pe-objetivo'),
      loQueNosDijiste(plan),
    ),
  );
  primera.append(cursos ? vistaCronograma(plan, cursos) : mientrasTanto(plan), ...bloqueDeAcreditacion(plan));
  const total = cursos ? 2 : 1;
  const hojas = [hoja(plan, 1, total, primera)];
  if (cursos) {
    hojas.push(hoja(plan, 2, total, segundaHoja(plan, cursos)));
  }
  const documento = crear(
    'div',
    { className: 'hd', lang: plan.idioma },
    crear('div', { className: 'hd-documento' }, ...hojas),
  );
  documento.dataset.planElegido = '';
  return documento;
}
