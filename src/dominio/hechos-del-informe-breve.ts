// Valores del registro editorial versionado de la plataforma. Validar su forma no renueva su revisión ni consulta la red.
import registro from '../../plataforma_datos/ia_y_trabajo/fuentes/hechos_informe/registro.json' with { type: 'json' };
import { leerHechosDelInforme, type RegistroHechosDelInforme } from './registro-hechos-del-informe.ts';

export const HECHOS_DEL_INFORME: RegistroHechosDelInforme = leerHechosDelInforme(registro);
const { capacidad, ofertas_ia: ofertas, proxima_tich: calendario, normas } = HECHOS_DEL_INFORME.afirmaciones;

/** Resultado de ensayo; no estima el trabajo de una persona. */
export const CAPACIDAD_DE_LA_IA = Object.freeze({
  pct: capacidad.porcentaje,
  horasPersona: capacidad.horas_persona,
  anio: capacidad.anio,
  fuente: `${capacidad.fuente.nombre}, ${capacidad.fuente.version}: ${capacidad.poblacion}`,
});

/** Previsión editorial de publicación, sin confirmar que exista la edición. */
export const PROXIMA_TICH = calendario.fecha;

/** Proporción de anuncios de Indeed en España; no de todas las ofertas del país. */
export const OFERTAS_QUE_MENCIONAN_IA = Object.freeze({
  deCada100: ofertas.de_cada_100,
  anio: ofertas.anio,
  fuente: `${ofertas.fuente.nombre} (${ofertas.periodo})`,
});

/** Fecha de aplicación de la parte de alto riesgo declarada en el registro, no de todo el Reglamento. */
export const NORMAS_DE_ALTO_RIESGO = Object.freeze({
  aplicacion: normas.fecha,
  fuente: normas.fuente.cita_corta,
});

/** Citas breves de las dos hojas; el registro conserva alcance y referencias completas. */
export const FUENTES_GENERALES = Object.freeze({
  oit: 'OIT/NASK 2025',
  osworld: capacidad.fuente.cita_corta,
  indeed: ofertas.fuente.cita_corta,
  normas: normas.fuente.cita_corta,
});
