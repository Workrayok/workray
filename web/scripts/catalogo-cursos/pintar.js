/** Fichas de hechos acreditados: hechos publicados y orientación de Faro, identificados por separado. */
import {
  esCalendario,
  fechaConBarras,
  metadatosClasificados,
  rangosEncontrados,
} from '../../recursos/catalogo-cursos/lector.js';
import { idiomaActual, texto } from '../textos.js';
import { iconoTema } from './iconos.js';
import { presentarIdiomas } from './idiomas.js';

/** @import { EntregaCatalogo, OfertaCatalogo, HechoCatalogo } from '../../recursos/catalogo-cursos/lector.js' */
const MAX_CIFRAS_SIGNIFICATIVAS = 21;
const NUMERO_BARRAS = 3;
const SESIONES_EN_FICHA = 2;
/** Las cifras siguen la convención del idioma; el inglés, la de Estados Unidos, como su ortografía. */
const region = () => (idiomaActual() === 'en' ? 'en-US' : idiomaActual());
/** @param {string} etiqueta @param {string} clase @param {string} [contenido] */
function elemento(etiqueta, clase, contenido = '') {
  const nodo = document.createElement(etiqueta);
  nodo.className = clase;
  nodo.textContent = contenido;
  return nodo;
}
/** @param {HTMLElement} nodo @param {string} titulo @param {string} consulta */
function resaltar(nodo, titulo, consulta) {
  let anterior = 0;
  for (const [desde, hasta] of rangosEncontrados(titulo, consulta)) {
    nodo.append(
      document.createTextNode(titulo.slice(anterior, desde)),
      elemento('mark', '', titulo.slice(desde, hasta)),
    );
    anterior = hasta;
  }
  nodo.append(document.createTextNode(titulo.slice(anterior)));
}
/** @param {HechoCatalogo} hecho */
function conocido(hecho) {
  return hecho.motivo === 'conocido' && hecho.valor !== null;
}
/** @param {string} clave @param {string | null} valor @param {string | (string | Node)[]} [nota] */
function dato(clave, valor, nota) {
  const bloque = document.createElement('div');
  const contenido = elemento('dd', valor === null ? 'cursos-no-indicado' : '', valor ?? texto('catalogo.desconocido'));
  if (clave === 'nivel') {
    const nivel = elemento('span', 'lecturas-nivel');
    const barras = elemento('span', 'lecturas-barras');
    barras.setAttribute('aria-hidden', 'true');
    barras.append(...Array.from({ length: NUMERO_BARRAS }, () => elemento('span', 'lecturas-barra')));
    nivel.append(barras, document.createTextNode(valor ?? texto('catalogo.desconocido')));
    contenido.replaceChildren(nivel);
  }
  if (nota?.length) {
    const pie = elemento('small', '');
    pie.append(...(typeof nota === 'string' ? [nota] : nota));
    contenido.append(pie);
  }
  bloque.append(elemento('dt', '', texto(`catalogo.dato.${clave}`)), contenido);
  return bloque;
}
/** @param {string} fecha */
function fechaPublicada(fecha) {
  const [dia, hora] = fecha.split('T');
  return `${fechaConBarras(dia ?? '')}${hora ? ` ${hora.replace(/^(\d{2}:\d{2}):00(?=Z|[+-]|$)/u, '$1').replace('Z', ' UTC')}` : ''}`;
}
/** @param {{readonly inicio:string|null, readonly fin:string|null}} periodo */
function periodoPublicado(periodo) {
  if (periodo.inicio && periodo.fin) {
    return `${fechaPublicada(periodo.inicio)} – ${fechaPublicada(periodo.fin)}`;
  }
  if (periodo.inicio) {
    return texto('catalogo.fechas.desde', { fecha: fechaPublicada(periodo.inicio) });
  }
  if (periodo.fin) {
    return texto('catalogo.fechas.hasta', { fecha: fechaPublicada(periodo.fin) });
  }
  return texto('catalogo.desconocido');
}
/** @param {OfertaCatalogo} oferta */
function fechasDeOferta(oferta) {
  const partes = [];
  for (const { hecho, etiqueta } of [
    { hecho: oferta.hechos.calendario_formacion, etiqueta: 'formacion' },
    { hecho: oferta.hechos.calendario_aula, etiqueta: 'aula' },
    { hecho: oferta.hechos.calendario_matricula, etiqueta: 'matricula' },
  ]) {
    if (!conocido(hecho) || !esCalendario(hecho.valor)) {
      continue;
    }
    const calendario = hecho.valor;
    let fechas;
    if (calendario.tipo === 'sesiones') {
      fechas = calendario.sesiones.slice(0, SESIONES_EN_FICHA).map(periodoPublicado).join('; ');
      if (calendario.sesiones.length > SESIONES_EN_FICHA) {
        fechas += `; ${texto('catalogo.fechas.mas-sesiones', { n: calendario.sesiones.length - SESIONES_EN_FICHA })}`;
      }
    } else {
      fechas = periodoPublicado(calendario);
    }
    partes.push(`${texto(`catalogo.fechas.${etiqueta}`)}: ${fechas}`);
  }
  return partes.length ? partes.join(' · ') : null;
}
/** @param {OfertaCatalogo} oferta */
function vistazo(oferta) {
  const { hechos } = oferta;
  const horas = hechos.horas_publicadas;
  const duracion =
    conocido(horas) && typeof horas.valor === 'number'
      ? texto(horas.valor === 1 ? 'catalogo.hora' : 'catalogo.horas', {
          n: new Intl.NumberFormat(region(), { maximumSignificantDigits: MAX_CIFRAS_SIGNIFICATIVAS }).format(
            horas.valor,
          ),
        })
      : null;
  const modalidad = conocido(hechos.modalidad) ? texto(`catalogo.modalidad.${hechos.modalidad.valor}`) : null;
  const directo =
    hechos.modalidad.valor === 'en-linea' && hechos.sincronia.valor === 'sincrona' && conocido(hechos.sincronia)
      ? texto('catalogo.directo')
      : undefined;
  const idioma = presentarIdiomas(oferta, idiomaActual());
  const nivel = metadatosClasificados(oferta).nivel;
  const etiquetaNivel = nivel.valor ? (nivel.literal ?? texto(`catalogo.nivel.${nivel.valor}`)) : null;
  // La revisión editorial del nivel solo existe en castellano y catalán: en inglés se da la castellana, marcada.
  const actual = idiomaActual();
  const lengua = actual === 'en' ? 'es' : actual;
  const motivo = elemento('span', '', nivel.motivo[lengua]);
  if (lengua !== actual) {
    motivo.lang = lengua;
  }
  const notaNivel = [`${texto(`catalogo.nivel.origen.${nivel.origen}`)}. `, motivo];
  const lista = elemento('dl', 'lecturas-vistazo cursos-vistazo');
  lista.append(
    dato('nivel', etiquetaNivel, notaNivel),
    dato('duracion', duracion),
    dato('modalidad', modalidad, directo),
    dato('fechas', fechasDeOferta(oferta)),
    dato('idioma', idioma.valor, idioma.nota),
    dato(
      'abre',
      texto('catalogo.ficha'),
      texto('catalogo.comprobado', { fecha: fechaConBarras(oferta.comprobado_el.split('T')[0] ?? '') }),
    ),
  );
  return lista;
}
/** @param {OfertaCatalogo} oferta */
function etiquetas(oferta) {
  const lista = elemento('ul', 'cursos-etiquetas');
  lista.append(elemento('li', 'cursos-etiqueta cursos-etiqueta--gratis', texto('catalogo.gratuito')));
  const certificado = oferta.hechos.certificado_gratuito;
  if (conocido(certificado) && certificado.valor === true) {
    const clave =
      certificado.alcance === 'declaracion_general' ? 'catalogo.certificado-general' : 'catalogo.certificado';
    lista.append(elemento('li', 'cursos-etiqueta', texto(clave)));
  }
  const precio = oferta.hechos.coste_certificado;
  if (conocido(precio) && typeof precio.valor === 'number' && precio.valor > 0 && precio.moneda) {
    const importe = new Intl.NumberFormat(region(), { style: 'currency', currency: precio.moneda }).format(
      precio.valor,
    );
    lista.append(elemento('li', 'cursos-etiqueta', texto('catalogo.certificado-pago', { importe })));
  }
  return lista;
}
/** @param {OfertaCatalogo} oferta @param {string} proveedor @param {string} consulta */
function tarjeta(oferta, proveedor, consulta) {
  const temas = metadatosClasificados(oferta).temas;
  const tema = temas[0] ?? 'no-indicado';
  const articulo = elemento('li', 'lecturas-ficha cursos-ficha');
  const tipo = elemento('div', 'lecturas-ficha-tipo');
  tipo.append(
    iconoTema(tema),
    elemento('span', 'lecturas-ficha-rotulo', temas.map((materia) => texto(`catalogo.icono.${materia}`)).join(' · ')),
  );
  const cuerpo = elemento('div', 'lecturas-ficha-cuerpo');
  const titulo = elemento('h3', 'lecturas-ficha-titulo');
  const enlace = document.createElement('a');
  enlace.href = oferta.url;
  enlace.target = '_blank';
  enlace.rel = 'noopener noreferrer';
  resaltar(enlace, oferta.titulo_programa, consulta);
  enlace.append(elemento('span', 'solo-lectores', ` · ${texto('catalogo.nueva-pestana')}`));
  titulo.append(enlace);
  cuerpo.append(elemento('p', 'lecturas-ficha-fuente', proveedor), titulo);
  // Una incidencia del enlace no retira el curso ni su enlace: solo se avisa junto a él.
  if (oferta.incidencia_enlace_el !== null) {
    cuerpo.append(elemento('p', 'lecturas-aviso', texto('catalogo.aviso-enlace')));
  }
  cuerpo.append(etiquetas(oferta), vistazo(oferta));
  articulo.append(tipo, cuerpo);
  return articulo;
}
/** @param {HTMLElement} lista @param {EntregaCatalogo} catalogo @param {readonly OfertaCatalogo[]} ofertas @param {string} [consulta] */
export function pintarOfertas(lista, catalogo, ofertas, consulta = '') {
  const proveedores = new Map(catalogo.proveedores.map((p) => [p.id, p.nombre]));
  lista.replaceChildren(
    ...ofertas.map((oferta) => tarjeta(oferta, proveedores.get(oferta.proveedor_id) ?? '', consulta)),
  );
}
