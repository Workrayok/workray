/** Solo el calendario formativo y la apertura de acceso condicionan la agenda; nunca son fechas de matrícula. */
/** @import { OpcionPlan } from './contrato.js' */
/** @import { CalendarioCatalogo, HechoCatalogo } from '../../../../src/catalogo-cursos/contrato.ts' */
/** @typedef {{fecha:string|null,ultima:string|null,publicada:boolean,pendiente:boolean}} CitaCurso */

/** @param {HechoCatalogo} hecho @returns {CalendarioCatalogo|null} */
function calendario(hecho) {
  const valor = hecho.motivo === 'conocido' ? hecho.valor : null;
  return valor && typeof valor === 'object' && 'tipo' in valor ? valor : null;
}
/** @param {string} fecha */
const dia = (fecha) => fecha.slice(0, 'YYYY-MM-DD'.length);
/** @returns {CitaCurso} */
const pendiente = () => ({ fecha: null, ultima: null, publicada: false, pendiente: true });

/** Una sesión empezada no se cambia de fecha ni se presupone que admite incorporaciones.
 * @param {Extract<CalendarioCatalogo,{tipo:'sesiones'}>} valor @param {string} inicio @param {string} confirmado */
function sesiones(valor, inicio, confirmado) {
  if (
    !valor.sesiones.length ||
    valor.sesiones.some((s) => !s.inicio || !s.fin || s.inicio.endsWith('-00:00') || s.fin.endsWith('-00:00'))
  ) {
    return pendiente();
  }
  const comienzos = valor.sesiones
    .flatMap((s) => (s.inicio ? [s.inicio] : []))
    .sort((a, b) => Date.parse(a) - Date.parse(b));
  const finales = valor.sesiones.flatMap((s) => (s.fin ? [s.fin] : [])).sort((a, b) => Date.parse(a) - Date.parse(b));
  const primera = comienzos[0];
  const ultima = finales.at(-1);
  if (!primera || !ultima || dia(primera) < inicio || Date.parse(primera) < Date.parse(confirmado)) {
    return pendiente();
  }
  return { fecha: dia(primera), ultima: dia(ultima), publicada: true, pendiente: false };
}

/** @param {OpcionPlan} opcion @param {string} propuesta @param {string} inicio @param {string} confirmado @returns {CitaCurso} */
export function citaDelCurso(opcion, propuesta, inicio, confirmado) {
  const formacion = calendario(opcion.oferta.hechos.calendario_formacion);
  if (formacion?.tipo === 'sesiones') {
    return aplicarAcceso(sesiones(formacion, inicio, confirmado), calendario(opcion.oferta.hechos.calendario_aula));
  }
  let fecha = propuesta;
  let ultima = null;
  let publicada = false;
  if (formacion?.tipo === 'periodo-formativo') {
    if (
      !formacion.inicio ||
      !formacion.fin ||
      formacion.inicio.endsWith('-00:00') ||
      formacion.fin.endsWith('-00:00') ||
      dia(formacion.inicio) < inicio ||
      Date.parse(formacion.inicio) < Date.parse(confirmado)
    ) {
      return pendiente();
    }
    fecha = [fecha, dia(formacion.inicio)].sort().at(-1) ?? fecha;
    ultima = dia(formacion.fin);
    publicada = fecha === dia(formacion.inicio);
    if (fecha > ultima) {
      return pendiente();
    }
  }
  return aplicarAcceso(
    { fecha, ultima, publicada, pendiente: false },
    calendario(opcion.oferta.hechos.calendario_aula),
  );
}

/** @param {CitaCurso} cita @param {CalendarioCatalogo|null} acceso @returns {CitaCurso} */
function aplicarAcceso(cita, acceso) {
  if (acceso?.tipo !== 'ventana-acceso' || !cita.fecha) {
    return cita;
  }
  if (acceso.inicio?.endsWith('-00:00') || acceso.fin?.endsWith('-00:00')) {
    return pendiente();
  }
  const fecha = acceso.inicio && dia(acceso.inicio) > cita.fecha ? dia(acceso.inicio) : cita.fecha;
  if (cita.publicada && fecha !== cita.fecha) {
    return pendiente();
  }
  if (cita.ultima && fecha > cita.ultima) {
    return pendiente();
  }
  if (acceso.fin && fecha > dia(acceso.fin)) {
    return pendiente();
  }
  return { ...cita, fecha };
}
