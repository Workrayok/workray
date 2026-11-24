// Las cabeceras con que el navegador avisa de lo que bloquea la CSP (Reporting API) y de lo que no consigue cargar
// (Network Error Logging), y el punto propio que las recibe (plataforma/punto-de-avisos.ts). Solo las lleva una web
// con quien las reciba: la del servidor de Node y la del Worker. Firebase Hosting no tiene ese punto y las sirve sin
// ellas (cabecerasDeLaWeb con conAvisos en falso, herramientas/web/web-sin-servidor.ts).

import { SEGUNDOS_POR_DIA } from '../comun/tiempo.ts';

/** Días de una semana. */
const DIAS_DE_UNA_SEMANA = 7;

/**
 * Dónde avisa el navegador: un punto del propio sitio, con un mismo nombre en las cuatro cabeceras que lo citan.
 * avisos-del-navegador.ts reduce los informes a campos técnicos y descarta sus rutas y textos.
 */
export const RUTA_DE_AVISOS = '/avisos-del-navegador';
/** El nombre del punto de avisos en Reporting-Endpoints, en la directiva report-to de la CSP, en Report-To y en NEL. */
export const PUNTO_DE_AVISOS = 'avisos';
/**
 * Segundos que el navegador recuerda a dónde avisar de un fallo de red: una semana, el tiempo entre dos sesiones de
 * quien vuelve, sin dejar la política guardada meses en su navegador.
 */
export const VIGENCIA_DE_LOS_AVISOS_S: number = DIAS_DE_UNA_SEMANA * SEGUNDOS_POR_DIA;

/**
 * Reporting-Endpoints (Reporting API, W3C, 3.2): el punto al que el navegador manda los avisos del documento, hoy los
 * de la CSP. Un diccionario de campos estructurados (RFC 9651) con una dirección relativa, que el navegador resuelve
 * contra la de la respuesta.
 */
const PUNTOS_DE_AVISO = `${PUNTO_DE_AVISOS}="${RUTA_DE_AVISOS}"`;

/**
 * Network Error Logging (W3C, 4.1): el navegador avisa cuando no consigue cargar algo de la web (DNS, conexión, TLS,
 * respuestas fallidas) y nunca de lo que carga bien (success_fraction 0), que contaría las visitas. Solo Chromium lo
 * tiene; Firefox y Safari ignoran la cabecera y no cambia nada.
 */
const REGISTRO_DE_ERRORES_DE_RED = JSON.stringify({
  report_to: PUNTO_DE_AVISOS,
  max_age: VIGENCIA_DE_LOS_AVISOS_S,
  success_fraction: 0,
  failure_fraction: 1,
});

/**
 * Report-To: el grupo de puntos de la primera versión de la Reporting API, el único que lee NEL (su report_to nombra un
 * grupo de esta cabecera, no de Reporting-Endpoints). Va solo para eso, con el mismo punto. Chromium admite la
 * dirección relativa a la raíz y la resuelve contra el origen de la respuesta.
 */
const GRUPO_DE_AVISOS = JSON.stringify({
  group: PUNTO_DE_AVISOS,
  max_age: VIGENCIA_DE_LOS_AVISOS_S,
  endpoints: [{ url: RUTA_DE_AVISOS }],
});

/** Las cabeceras de los avisos, las tres que nombran el punto propio. */
export const CABECERAS_DE_AVISOS: Readonly<Record<string, string>> = Object.freeze({
  'reporting-endpoints': PUNTOS_DE_AVISO,
  'report-to': GRUPO_DE_AVISOS,
  nel: REGISTRO_DE_ERRORES_DE_RED,
});
