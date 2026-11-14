/** Datos publicados de la oferta: no convierte una ausencia en garantía de disponibilidad. */
import { crear } from '../../dom.js';
import { escribir } from '../../idioma.js';
import { traducible } from '../../textos.js';

/** @import { OpcionPlan } from '../../../../src/seleccion-formacion/contrato.ts' */
/** @param {string} clave */
const t = (clave) => traducible(`formacion.dos.${clave}`);
/** @param {string} clave */
const parrafo = (clave) => escribir(crear('p'), t(clave));
/** @param {string} clave @param {string} valor */
const linea = (clave, valor) =>
  crear('p', {}, escribir(crear('span'), t(clave)), document.createTextNode(`: ${valor}`));
/** @param {unknown} hecho @param {string} tipo */
function periodo(hecho, tipo) {
  if (!hecho || typeof hecho !== 'object') {
    return null;
  }
  const h = /** @type {{motivo?:string,valor?:unknown}} */ (hecho);
  if (h.motivo !== 'conocido' || !h.valor || typeof h.valor !== 'object') {
    return null;
  }
  const valor = /** @type {{tipo?:string,inicio?:string|null,fin?:string|null}} */ (h.valor);
  if (valor.tipo !== tipo || (!valor.inicio && !valor.fin)) {
    return null;
  }
  return [valor.inicio, valor.fin].filter(Boolean).join(' – ');
}
/** @param {OpcionPlan['aprendizaje']} aprendizaje */
function requisitosDeOpcion(aprendizaje) {
  if (!aprendizaje) {
    return parrafo('sin-ficha');
  }
  const requisitos = aprendizaje.aprendizaje.afirmaciones.filter(
    (a) => a.dimension === 'requisito_entrada' && a.descripcion,
  );
  if (!requisitos.length) {
    return parrafo('sin-requisitos');
  }
  const elementos = requisitos.map((r) => crear('li', { textContent: r.descripcion ?? '' }));
  const detalle = crear('div', {}, parrafo('requisitos'), crear('ul', {}, ...elementos));
  if (aprendizaje.idioma_ficha) {
    detalle.lang = aprendizaje.idioma_ficha;
  }
  return detalle;
}
/** @param {OpcionPlan} opcion */
export function condicionesDeOpcion(opcion) {
  const { oferta, aprendizaje } = opcion;
  const hechos = oferta.hechos;
  if (!hechos) {
    return [];
  }
  const lista = [parrafo('gratis')];
  const registro = hechos.requiere_registro_previo;
  if (registro.motivo === 'conocido' && typeof registro.valor === 'boolean') {
    lista.push(parrafo(registro.valor ? 'registro-si' : 'registro-no'));
  }
  if (oferta.cierra_el) {
    lista.push(linea('limite', oferta.cierra_el));
  }
  const aula = periodo(hechos.calendario_aula, 'ventana-acceso');
  lista.push(aula ? linea('aula', aula) : parrafo('sin-aula'));
  const matricula = periodo(hechos.calendario_matricula, 'matricula');
  lista.push(matricula ? linea('matricula', matricula) : parrafo('sin-matricula'));
  if (oferta.incidencia_enlace_el) {
    lista.push(parrafo('incidencia'));
  }
  lista.push(requisitosDeOpcion(aprendizaje));

  return lista;
}
