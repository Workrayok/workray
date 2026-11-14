/** Dos hojas: calendario orientativo y fuentes para organizar la formación. */
import { TEXTOS_FORMACION as CA } from '../../../idiomas/ca/formacion.js';
import { TEXTOS_FORMACION as ES } from '../../../idiomas/es/formacion.js';
import { crear } from '../../dom.js';
import { bloqueDeAcreditacion } from './acreditacion-documento.js';
import { crearAgenda } from './agenda.js';
import { contactoDeOpcion } from './contactos-proveedores.js';
import { objetivosDeOpcion } from './metadatos.js';
import { fechaDelPlan, textoDocumento } from './textos-documento.js';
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
  const valor = new Intl.DateTimeFormat(idioma, {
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
      : plan.perfil || (plan.idioma === 'ca' ? 'No indicat' : 'No indicado');
  return [
    [t('perfil'), perfil],
    [t('nivel'), t(p.nivel)],
    [t('nivelDigital'), t(p.nivelDigital)],
    [
      t('idiomas'),
      p.idiomas.map((idioma) => new Intl.DisplayNames([plan.idioma], { type: 'language' }).of(idioma)).join(', '),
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
  return `${new Intl.NumberFormat(idioma).format(valor)}${hecho.moneda ? ` ${hecho.moneda}` : ''}`;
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
    crear('div', { className: 'hd-banda' }, con('span', 'FARO'), con('span', `${t('hoja')} ${numero} ${t('de')} 2`)),
    cuerpo,
    crear('footer', { className: 'hd-pie' }, con('span', `${numero} / 2`)),
  );
  pagina.dataset.hoja = String(numero);
  pagina.setAttribute('aria-labelledby', numero === 1 ? 'hd-titulo' : 'hd-titulo-2');
  return pagina;
}
/** @param {PlanElegido} plan @param {number} numero */
function cabecera(plan, numero) {
  const ca = plan.idioma === 'ca';
  const titulos =
    numero === 1
      ? ['Tu plan de formación', 'El teu pla de formació']
      : ['Tu agenda de estudio', 'La teva agenda d’estudi'];
  const titulo = con('h2', titulos[ca ? 1 : 0] ?? '');
  titulo.id = numero === 1 ? 'hd-titulo' : 'hd-titulo-2';
  return crear(
    'header',
    { className: 'pe-cabecera' },
    con('p', `FARO / ${ca ? 'PLA PERSONAL' : 'PLAN PERSONAL'}`, 'pe-antetitulo'),
    titulo,
    con(
      'p',
      (numero === 1
        ? ['Dos cursos, un plan adaptado a tu tiempo.', 'Dos cursos, un pla adaptat al teu temps.']
        : [
            'Tus primeras sesiones y los datos de cada curso.',
            'Les teves primeres sessions i les dades de cada curs.',
          ])[ca ? 1 : 0] ?? '',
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
  const ca = idioma === 'ca';
  if (!contacto) {
    return [
      enlace(
        opcion.oferta.url,
        ca ? 'Consulta el contacte a la fitxa del curs' : 'Consulta el contacto en la ficha del curso',
      ),
    ];
  }
  const nodos = [];
  const datos = [contacto.telefono, contacto.correo].filter(Boolean).join(' · ');
  if (datos) {
    nodos.push(con('p', datos));
  }
  nodos.push(enlace(contacto.url, ca ? 'Ajuda del proveïdor' : 'Ayuda del proveedor'));
  if (contacto.fuente !== contacto.url) {
    nodos.push(enlace(contacto.fuente, ca ? 'Font del contacte' : 'Fuente del contacto'));
  }
  nodos.push(con('p', `${ca ? 'Comprovat' : 'Comprobado'}: ${fechaDelPlan(contacto.comprobadoEl, idioma)}`, 'pe-nota'));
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
};
/** Datos de la oferta y su comprobación, sin convertir un límite en fecha de matrícula.
 * @param {OpcionPlan} opcion @param {IdiomaPlan} idioma @returns {HTMLElement[]} */
function datosDeOferta(opcion, idioma) {
  const r = ROTULOS_OFERTA[idioma];
  const diccionario = idioma === 'ca' ? CA : ES;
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
  const ca = idioma === 'ca';
  const contacto = contactoDeOpcion(opcion);
  const nodos = [
    con('h4', `${indice + 1} · ${opcion.oferta.titulo_programa}`),
    con('p', opcion.proveedor),
    con('p', `${ca ? 'Classificació' : 'Clasificación'}: ${opcion.motivo[idioma]}`, 'pe-motivo'),
    ...datosDeOferta(opcion, idioma),
    enlace(opcion.oferta.url, ca ? 'Fitxa oficial del curs' : 'Ficha oficial del curso'),
    ...(opcion.oferta.incidencia_enlace_el
      ? [
          con('p', (ca ? CA : ES)['formacion.doc.aviso-enlace'], 'pe-nota'),
          con(
            'p',
            `${ca ? 'Incidència observada' : 'Incidencia observada'}: ${fechaUtc(opcion.oferta.incidencia_enlace_el, idioma)}`,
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
  const ca = plan.idioma === 'ca';
  return crear(
    'div',
    { className: 'hd-cuerpo' },
    cabecera(plan, 2),
    ...(cronograma ? [vistaAgendaInicial(plan, cronograma)] : []),
    crear(
      'section',
      { className: 'pe-contactos' },
      con('h3', ca ? 'Cursos i contacte' : 'Cursos y contacto'),
      crear(
        'div',
        { className: 'pe-fichas-compactas' },
        ...plan.elecciones.map((opcion, indice) => fichaCompacta(opcion, plan.idioma, indice)),
      ),
    ),
    con('p', textoDocumento(plan.idioma, 'alcance'), 'pe-aviso'),
  );
}
/** @param {PlanElegido} plan */
export function crearDocumentoDelPlan(plan) {
  const agenda = crearAgenda(plan);
  const ca = plan.idioma === 'ca';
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
        ca
          ? 'Tria la disponibilitat per preparar el calendari.'
          : 'Elige tu disponibilidad para preparar el calendario.',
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
