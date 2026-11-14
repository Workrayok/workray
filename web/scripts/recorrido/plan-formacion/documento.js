/** Dos hojas: calendario orientativo y fuentes para organizar la formación. */
import { TEXTOS_FORMACION as CA } from '../../../idiomas/ca/formacion.js';
import { TEXTOS_FORMACION as EN } from '../../../idiomas/en/formacion.js';
import { TEXTOS_FORMACION as ES } from '../../../idiomas/es/formacion.js';
import { crear } from '../../dom.js';
import { bloqueDeAcreditacion } from './acreditacion-documento.js';
import { crearAgenda } from './agenda.js';
import { contactoDeOpcion } from './contactos-proveedores.js';
import { objetivosDeOpcion } from './metadatos.js';
import {
  elector,
  fechaDelPlan,
  NOTA_ORIGINAL_EN,
  regionDelPlan,
  segunIdioma,
  textoDocumento,
} from './textos-documento.js';
import { vistaAgendaInicial, vistaCronograma } from './vista-cronograma.js';

/** @import { PlanElegido, OpcionPlan, IdiomaPlan } from './contrato.js' */
/** @import { HechoCatalogo } from '../../../../src/catalogo-cursos/contrato.ts' */
/** @template {keyof HTMLElementTagNameMap} E @param {E} etiqueta @param {string} texto @param {string} [clase] */
function con(etiqueta, texto, clase = '') {
  const elemento = crear(etiqueta);
  elemento.className = clase;
  elemento.textContent = texto;
  return elemento;
}
/** @param {string} fecha @param {IdiomaPlan} idioma */
function fechaUtc(fecha, idioma) {
  const valor = new Intl.DateTimeFormat(regionDelPlan(idioma), {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
  }).format(new Date(fecha));
  return `${valor} UTC`;
}
/** @param {HechoCatalogo} hecho */
function conocido(hecho) {
  return hecho.motivo === 'conocido' ? hecho.valor : null;
}
/** @param {PlanElegido} plan */
export function datosDePreferencias(plan) {
  const p = plan.preferencias;
  const t = (/** @type {Parameters<typeof textoDocumento>[1]} */ clave) => textoDocumento(plan.idioma, clave);
  const perfil =
    plan.perfil !== null && ['4110', '5223', '7411'].includes(plan.perfil)
      ? t(/** @type {'perfil4110'|'perfil5223'|'perfil7411'} */ (`perfil${plan.perfil}`))
      : plan.perfil || segunIdioma(plan.idioma, 'No indicado', 'No indicat', 'Not stated');
  return [
    [t('perfil'), perfil],
    [t('nivel'), t(p.nivel)],
    [t('nivelDigital'), t(p.nivelDigital)],
    [
      t('idiomas'),
      p.idiomas
        .map((idioma) => new Intl.DisplayNames([regionDelPlan(plan.idioma)], { type: 'language' }).of(idioma))
        .join(', '),
    ],
    [t('modalidad'), t(p.modalidad)],
    [t('inicio'), fechaDelPlan(p.inicio, plan.idioma)],
  ];
}
/** @param {OpcionPlan} opcion */
export function objetivoObservado(opcion) {
  return opcion.aprendizaje?.aprendizaje?.contenido_observado ? (objetivosDeOpcion(opcion)[0] ?? null) : null;
}
/** @param {HechoCatalogo} hecho @param {IdiomaPlan} idioma */
function importe(hecho, idioma) {
  const valor = conocido(hecho);
  if (typeof valor !== 'number') {
    return textoDocumento(idioma, 'noConsta');
  }
  return `${new Intl.NumberFormat(regionDelPlan(idioma)).format(valor)}${hecho.moneda ? ` ${hecho.moneda}` : ''}`;
}
/** La cifra específica prevalece; una condición general no se transforma en un precio individual de cero.
 * @param {OpcionPlan} opcion @param {IdiomaPlan} idioma */
export function costeCertificado(opcion, idioma) {
  const { coste_certificado: coste, certificado_gratuito: gratuito } = opcion.oferta.hechos;
  if (typeof conocido(coste) === 'number') {
    const cifra = importe(coste, idioma);
    if (coste.alcance === 'declaracion_general') {
      return `${cifra} (${textoDocumento(idioma, 'condicionesGenerales')})`;
    }
    if (coste.alcance === 'material_observado') {
      return `${cifra} (${textoDocumento(idioma, 'materialObservado')})`;
    }
    return cifra;
  }
  if (conocido(gratuito) !== true) {
    return textoDocumento(idioma, 'noConsta');
  }
  if (gratuito.alcance === 'declaracion_general') {
    return textoDocumento(idioma, 'certificadoGeneral');
  }
  return textoDocumento(idioma, gratuito.alcance === 'material_observado' ? 'certificadoMaterial' : 'certificadoFicha');
}
/** @param {PlanElegido} plan @param {number} numero @param {HTMLElement} cuerpo */
function hoja(plan, numero, cuerpo) {
  const t = (/** @type {Parameters<typeof textoDocumento>[1]} */ clave) => textoDocumento(plan.idioma, clave);
  const pagina = crear(
    'section',
    { className: 'hd-hoja' },
    crear(
      'div',
      { className: 'hd-banda' },
      con('span', 'LIGHTKEEPER'),
      con('span', `${t('hoja')} ${numero} ${t('de')} 2`),
    ),
    cuerpo,
    crear('footer', { className: 'hd-pie' }, con('span', `${numero} / 2`)),
  );
  pagina.dataset.hoja = String(numero);
  pagina.setAttribute('aria-labelledby', numero === 1 ? 'hd-titulo' : 'hd-titulo-2');
  return pagina;
}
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
        ? l(
            'Dos cursos, un plan adaptado a tu tiempo.',
            'Dos cursos, un pla adaptat al teu temps.',
            'Two courses, one plan that fits your time.',
          )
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
          'Find the contact details on the course page',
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
    con('p', `${textoDocumento(idioma, 'comprobado')}: ${fechaDelPlan(contacto.comprobadoEl, idioma)}`, 'pe-nota'),
  );
  return nodos;
}
const ROTULOS_OFERTA = {
  es: {
    modalidad: 'Modalidad',
    sinModalidad: 'Modalidad no indicada',
    sinLimite: 'Límite no indicado',
    sinComprobacion: 'Comprobación de la oferta no indicada',
    modalidades: { 'en-linea': 'En línea', presencial: 'Presencial', mixta: 'Mixta' },
  },
  ca: {
    modalidad: 'Modalitat',
    sinModalidad: 'Modalitat no indicada',
    sinLimite: 'Límit no indicat',
    sinComprobacion: 'Comprovació de l’oferta no indicada',
    modalidades: { 'en-linea': 'En línia', presencial: 'Presencial', mixta: 'Mixta' },
  },
  en: {
    modalidad: 'Format',
    sinModalidad: 'Format not stated',
    sinLimite: 'Deadline not stated',
    sinComprobacion: 'Offering check not stated',
    modalidades: { 'en-linea': 'Online', presencial: 'In person', mixta: 'Blended' },
  },
};
const DICCIONARIOS = { es: ES, ca: CA, en: EN };
/** Datos de la oferta y su comprobación, sin convertir un límite en fecha de matrícula.
 * @param {OpcionPlan} opcion @param {IdiomaPlan} idioma @returns {HTMLElement[]} */
function datosDeOferta(opcion, idioma) {
  const r = ROTULOS_OFERTA[idioma];
  const diccionario = DICCIONARIOS[idioma];
  const { oferta } = opcion;
  const hecho = oferta.hechos.modalidad;
  let modo = r.sinModalidad;
  if (hecho.motivo === 'conocido' && typeof hecho.valor === 'string' && Object.hasOwn(r.modalidades, hecho.valor)) {
    modo = `${r.modalidad}: ${r.modalidades[/** @type {keyof typeof r.modalidades} */ (hecho.valor)]}`;
  }
  const limite = oferta.cierra_el
    ? `${diccionario['formacion.dos.limite']}: ${fechaUtc(oferta.cierra_el, idioma)}`
    : r.sinLimite;
  const comprobada = oferta.comprobado_el
    ? `${diccionario['formacion.doc.oferta']}: ${fechaUtc(oferta.comprobado_el, idioma)}`
    : r.sinComprobacion;
  return [con('p', modo, 'pe-nota'), con('p', limite, 'pe-nota'), con('p', comprobada, 'pe-nota')];
}
/** @param {OpcionPlan} opcion @param {IdiomaPlan} idioma @param {number} indice */
function fichaCompacta(opcion, idioma, indice) {
  const l = elector(idioma);
  const contacto = contactoDeOpcion(opcion);
  const nodos = [
    con('h4', `${indice + 1} · ${opcion.oferta.titulo_programa}`),
    con('p', opcion.proveedor),
    con('p', `${l('Clasificación', 'Classificació', 'Classification')}: ${opcion.motivo[idioma]}`, 'pe-motivo'),
    ...datosDeOferta(opcion, idioma),
    enlace(opcion.oferta.url, l('Ficha oficial del curso', 'Fitxa oficial del curs', 'Official course page')),
    ...(opcion.oferta.incidencia_enlace_el
      ? [
          con('p', DICCIONARIOS[idioma]['formacion.doc.aviso-enlace'], 'pe-nota'),
          con(
            'p',
            `${l('Incidencia observada', 'Incidència observada', 'Problem found')}: ${fechaUtc(opcion.oferta.incidencia_enlace_el, idioma)}`,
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
  return crear(
    'div',
    { className: 'hd-cuerpo' },
    cabecera(plan, 2),
    ...(cronograma ? [vistaAgendaInicial(plan, cronograma)] : []),
    crear(
      'section',
      { className: 'pe-contactos' },
      con('h3', segunIdioma(plan.idioma, 'Cursos y contacto', 'Cursos i contacte', 'Courses and contacts')),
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
export function crearDocumentoDelPlan(plan) {
  const agenda = crearAgenda(plan);
  const cronograma = agenda.cronograma;
  const primera = crear(
    'div',
    { className: 'hd-cuerpo' },
    cabecera(plan, 1),
    crear(
      'section',
      { className: 'pe-seccion' },
      con('h3', textoDocumento(plan.idioma, 'objetivo')),
      con('p', plan.objetivo, 'pe-objetivo'),
    ),
  );
  if (cronograma) {
    primera.append(vistaCronograma(plan, cronograma));
  } else {
    primera.append(
      con(
        'p',
        segunIdioma(
          plan.idioma,
          'Elige tu disponibilidad para preparar el calendario.',
          'Tria la disponibilitat per preparar el calendari.',
          'Choose when you are available to prepare the calendar.',
        ),
      ),
    );
  }
  primera.append(...bloqueDeAcreditacion(plan));
  const segunda = segundaHoja(plan, cronograma);
  const documento = crear(
    'div',
    { className: 'hd', lang: plan.idioma },
    crear('div', { className: 'hd-documento' }, hoja(plan, 1, primera), hoja(plan, 2, segunda)),
  );
  documento.dataset.planElegido = '';
  return documento;
}
