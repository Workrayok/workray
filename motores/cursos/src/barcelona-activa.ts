// Enlaces de Barcelona Activa: ficha del Catàleg d'ocupacions por código ESCO exacto y formaciones de IA del Cibernàrium.
// Se conservan títulos, fechas y modalidad del paquete. Las próximas preceden a las en línea ya iniciadas; estas
// últimas se incluyen desde el inicio hasta el día anterior al fin. La selección por fechas no comprueba plazas
// ni el estado actual de la inscripción en la fuente.

import type {
  ActividadCibernarium,
  CibernariumDelInforme,
  DatosBarcelonaActiva,
  EdicionCibernarium,
} from '../../../compartido/contratos/tipos-barcelona-activa.ts';
import { compararPorCodigo } from '../../../src/comun/orden.js';
import { compararTexto } from '../../../src/comun/orden-alfabetico.ts';

export type {
  CibernariumDelInforme,
  DatosBarcelonaActiva,
  EdicionCibernarium,
  FormacionCibernarium,
} from '../../../compartido/contratos/tipos-barcelona-activa.ts';

// La ficha de Barcelona Activa es un dato de la ocupación: vive en compartido/ y se reexporta aquí.
export { fichaDeBarcelonaActiva } from '../../../compartido/utilidades/ficha-de-barcelona-activa.ts';

/** Regla temporal de inclusión de una actividad en línea ya iniciada; el día de fin queda excluido. */
function conInscripcionAbierta(actividad: ActividadCibernarium, hoy: string): boolean {
  return actividad.modalidad === 'en-linea' && actividad.inicio <= hoy && actividad.fin > hoy;
}

/** Intervalo de la edición revisada; sin vinculación conserva el registro original, sin atribuirle otra edición. */
function conEdicion(actividad: ActividadCibernarium): ActividadCibernarium {
  const edicion = actividad.edicion;
  if (!edicion || edicion.vinculacion === 'pendiente') {
    return actividad;
  }
  const dias = edicion.sesiones.map((s) => s.fecha).sort();
  const modalidad =
    edicion.modalidad === 'en-linea' || edicion.modalidad === 'presencial' ? edicion.modalidad : actividad.modalidad;
  return {
    ...actividad,
    modalidad,
    inicio: edicion.disponibilidad?.desde ?? dias[0] ?? actividad.inicio,
    fin: edicion.disponibilidad?.hasta ?? dias.at(-1) ?? actividad.fin,
  };
}

/**
 * La vigencia de una revisión no afirma inscripción abierta ni plazas. Una edición vinculada con «sin-plazas»
 * acreditado no se ofrece: es un hecho de esa edición, no un desconocido. El registro lo conserva y una revisión
 * posterior con plazas la vuelve a ofrecer según su evidencia.
 */
function vigente(actividad: ActividadCibernarium, hoy: string): boolean {
  const edicion = actividad.edicion;
  if (edicion && edicion.vinculacion !== 'pendiente' && edicion.plazas === 'sin-plazas') {
    return false;
  }
  if (edicion?.vinculacion !== 'pendiente' && edicion?.sincronia === 'a-tu-ritmo') {
    return actividad.fin >= hoy;
  }
  if (edicion?.vinculacion !== 'pendiente' && edicion?.sincronia === 'horario-fijo') {
    // Llegar el inicio no degrada una inscripción confirmada: se conserva mientras la continuidad declarada siga
    // abierta; sale por su ventana o fin publicados, no por haber empezado.
    return actividad.inicio > hoy || (continuidad(edicion, hoy) && actividad.fin >= hoy);
  }
  return actividad.inicio > hoy || conInscripcionAbierta(actividad, hoy);
}

/** Continuidad acreditada en una ventana abierta; no comprueba plaza ni elegibilidad personal. */
function continuidad(edicion: EdicionCibernarium | undefined, hoy: string): boolean {
  const ventana = edicion?.disponibilidad;
  return Boolean(edicion?.inscripcion.continuaDeclarada && ventana && ventana.desde <= hoy && hoy <= ventana.hasta);
}

/**
 * Las formaciones de IA del Cibernàrium del informe: primero las que empiezan después de `hoy`, de la más próxima a la
 * más lejana; detrás, las en línea ya iniciadas con hoy < fin, de la que termina antes a la que termina después. Null si
 * no queda ninguna o el paquete no las trae.
 *
 * @param datos - Los datos de Barcelona Activa, si el paquete los trae.
 * @param hoy - El día de hoy (AAAA-MM-DD).
 * @returns Las formaciones con su cita, o null.
 */
export function cibernariumDelInforme(
  datos: DatosBarcelonaActiva | undefined,
  hoy: string,
): CibernariumDelInforme | null {
  if (!datos) {
    return null;
  }
  const actividades = datos.cibernarium.map(conEdicion).filter((a) => vigente(a, hoy));
  const porTitulo = (a: ActividadCibernarium, b: ActividadCibernarium) => compararTexto(a.titulo, b.titulo, 'ca');
  const proximas = actividades
    .filter((actividad) => actividad.inicio > hoy)
    .sort((a, b) => compararPorCodigo(a.inicio, b.inicio) || porTitulo(a, b));
  const abiertas = actividades
    .filter((actividad) => actividad.inicio <= hoy)
    .sort((a, b) => compararPorCodigo(a.fin, b.fin) || porTitulo(a, b));
  const formaciones = [...proximas, ...abiertas].map(({ id, titulo, inicio, fin, modalidad, edicion }) => ({
    titulo,
    enlace: `${datos.url_actividad}${id}`,
    inicio,
    fin,
    modalidad,
    inscripcionAbierta: continuidad(edicion, hoy),
    ...(edicion ? { edicion } : {}),
  }));
  return formaciones.length ? { formaciones, fuente: datos.cita, consulta: datos.consulta } : null;
}
