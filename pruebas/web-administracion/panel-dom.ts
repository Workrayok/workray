/** DOM de interacción compartido con el informe; el doble no interpreta HTML ni calcula estilos. */
import { registerHooks } from 'node:module';
import type { TestContext } from 'node:test';
import { SECCIONES_WEB } from '../../src/administracion/secciones-web.js';
import type { AccionesDelPanel } from '../../web/administracion/acciones-del-panel.js';
import type { EstadoClientePanel } from '../../web/administracion/cliente.js';
import { navegador } from '../web-controles/ayudas.js';
import { Elemento } from '../web-informe-lectura/dom-doble.ts';
import { activarIdiomaPanel } from './idiomas.ts';
import { anotarConsultaOcultas, assertCampo, Campo, ventanaDePanel } from './panel-dom-comun.ts';

const PANEL = new URL('../../web/administracion/panel.js', import.meta.url);
const ACCIONES = new URL('../../web/administracion/acciones-del-panel.js', import.meta.url);
/** Las acciones que el panel real lleva apagadas, encendidas: solo para probar esas piezas tal como funcionarían el día
 * que se enciendan. Sin este argumento, el panel se monta con los interruptores de verdad. */
export const ACCIONES_ENCENDIDAS: AccionesDelPanel = { actualizacion: true, activacion: true, avisos: true };
let instancia = 0;
const IDS = [
  'ofertas-ocultas',
  'ocultas-estado',
  'ocultas-lista',
  'ocultas-resumen',
  'consultar-ocultas',
  'ocultas-anterior',
  'ocultas-siguiente',
  'ocultas-tipo',
  'accesos',
  'accesos-estado',
  'accesos-lista',
  'consultar-accesos',
  'accesos-anterior',
  'accesos-siguiente',
  'accesos-resumen',
  'instituciones',
  'instituciones-estado',
  'instituciones-lista',
  'consultar-instituciones',
  'instituciones-formulario',
  'instituciones-campos',
  'institucion-nombre',
  'institucion-correo',
  'institucion-enlace',
  'institucion-entrega',
  'institucion-caduca',
  'institucion-copiar',
  'institucion-enviar',
  'institucion-descartar',
  'consultar-controles',
  'estado-revision-controles',
  'recorrido-publicado',
  'consultar-recorrido',
  'guardar-recorrido',
  'campos-recorrido',
  'modo-real',
  'modo-demo',
  'estado-recorrido',
  'secciones',
  'consultar-secciones',
  'estado-secciones',
  'campos-secciones',
  'guardar-secciones',
  // Como en web/administracion/index.html: interruptor solo para las secciones con páginas.
  ...SECCIONES_WEB.filter(({ rutas }) => rutas.length > 0).map(({ id }) => `seccion-${id}`),
  'tablero-salud',
  'servicio-temas',
  'revisiones-panel',
  'deshacer',
  'estado-deshacer',
  'encuesta',
  'consultar-encuesta',
  'encuesta-estado',
  'encuesta-formulario',
  'encuesta-campos',
  'encuesta-nombre',
  'encuesta-tipo-participante',
  'encuesta-cantidad',
  'encuesta-enlaces',
  'encuesta-enlaces-titulo',
  'encuesta-enlaces-para',
  'encuesta-lista',
  'encuesta-copiar',
  'encuesta-descargar',
  'encuesta-olvidar',
  'encuesta-correo',
  'encuesta-copiar-correo',
  'encuesta-lotes',
  'encuesta-resultados',
  'encuesta-cerrar',
  'encuesta-csv',
  'estado',
  'aviso-apertura',
  'abrir',
  'reconectar',
  'cerrar',
  'controles',
  'campos',
  'revision',
  'api',
  'guardar',
  'datos',
  'consultar-datos',
  'estado-datos',
  'retenidos-datos',
  'retenidos-lista',
  'consultar-clasificacion',
  'clasificacion-estado',
  'clasificacion-resumen',
  'clasificacion-lista',
  'clasificacion-anterior',
  'clasificacion-siguiente',
  'vigilante',
  'estado-vigilante',
  'comprobar-vigilante',
  'historial-vigilante',
  'siguiente-vigilante',
  'avisos',
  'avisos-resumen',
  'avisos-estado',
  'avisos-correo',
  'avisos-guardar',
  'avisos-probar',
  'avisos-quitar',
  'avisos-reintentar',
  'trabajos',
  'consultar-trabajo',
  'actualizar-datos',
  'reintentar-pendientes',
  'retirar-trabajo',
  'reconciliar-trabajo',
  'activacion',
  'consultar-activacion',
  'estado-activacion',
  'estado-trabajos',
  'seguimiento-trabajo',
  'mcp',
  'a2a',
];
export async function prepararPanel(
  t: TestContext,
  capacidades: { controles: boolean; actualizacion: boolean; vigilante?: boolean } = {
    controles: true,
    actualizacion: true,
  },
  acciones: AccionesDelPanel | null = null,
) {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ version: 1, ...capacidades }));
  activarIdiomaPanel();
  const cambiosIdioma: (() => void)[] = [];
  const ids = new Map(IDS.map((id) => [id, Object.assign(new Campo('div'), { id })]));
  const campo = (id: string) => {
    const encontrado = ids.get(id);
    assertCampo(encontrado);
    return encontrado;
  };
  const documento = Object.assign(new EventTarget(), {
    hidden: false,
    getElementById: (id: string) => campo(id),
    createElement: (tag: string) => new Elemento(tag),
  });
  const { reloj, confirmaciones, ventana, alConfirmar, vencerPlazos } = ventanaDePanel();
  const { llamadas, registros, publicar, crear } = dobleCliente();
  instalarDom(t, { documento, ventana, crear, escuchar: (accion: () => void) => cambiosIdioma.push(accion) });
  interceptarCliente(t, reloj, acciones);
  await import(`${PANEL.href}?vista=${++instancia}`);
  await new Promise((resolver) => setImmediate(resolver));
  return {
    campo,
    cambiarIdioma: (idioma: 'es' | 'ca') => {
      activarIdiomaPanel(idioma);
      for (const accion of cambiosIdioma) {
        accion();
      }
    },
    confirmaciones,
    alConfirmar,
    vencerPlazos,
    documento,
    ventana,
    llamadas,
    registros,
    publicar,
    tick: () => {
      for (const accion of reloj.values()) {
        accion();
      }
    },
    reloj,
  };
}
/** El módulo de las acciones del panel, con los interruptores que fija la prueba y el mismo montaje. */
function accionesSustituidas(acciones: AccionesDelPanel) {
  const codigo = `export { retirarAccionesApagadas } from '${ACCIONES.href}';
export const ACCIONES_DEL_PANEL = Object.freeze(${JSON.stringify(acciones)});`;
  return `data:text/javascript,${encodeURIComponent(codigo)}`;
}
function interceptarCliente(t: TestContext, reloj: Map<number, () => void>, acciones: AccionesDelPanel | null) {
  const cliente = 'export const crearClientePanel = (opciones) => globalThis.__pruebaPanel.crear(opciones);';
  // Lo que el panel importa y la prueba sustituye; las acciones, solo si la prueba fija sus interruptores.
  const sustitutos = new Map<string, string>([
    ['../scripts/etapas.js', 'data:text/javascript,'],
    ['./sitio.js', 'data:text/javascript,'],
    [
      '../scripts/idioma.js',
      'data:text/javascript,export const alCambiarIdioma = (accion) => globalThis.__pruebaPanel.escuchar(accion);',
    ],
    ['./cliente.js', `data:text/javascript,${encodeURIComponent(cliente)}`],
    ...(acciones ? ([['./acciones-del-panel.js', accionesSustituidas(acciones)]] as const) : []),
  ]);
  const hooks = registerHooks({
    resolve(especificador, contexto, siguiente) {
      const url = contexto.parentURL?.startsWith(PANEL.href) ? sustitutos.get(especificador) : undefined;
      return url === undefined ? siguiente(especificador, contexto) : { url, shortCircuit: true };
    },
  });
  t.after(() => {
    reloj.clear();
    hooks.deregister();
  });
}
function encuestaDePrueba(registros: unknown[], llamadas: string[]) {
  return {
    consultarEncuesta: async () => {
      llamadas.push('encuesta');
      return respuestasEncuesta.consultar;
    },
    cerrarEncuesta: async () => {
      llamadas.push('cerrar-encuesta');
      return respuestasEncuesta.cerrar;
    },
    crearLoteEncuesta: async (pedido: unknown) => {
      registros.push(pedido);
      llamadas.push('crear-lote');
      return respuestasEncuesta.crearLote;
    },
  };
}
function vigilanteDePrueba(llamadas: string[]) {
  const registrar = (nombre: string) => async () => {
    llamadas.push(nombre);
    return null;
  };
  // La tarjeta «Avisos» lee al abrir la sesión; aquí no responde y no cuenta entre las llamadas que se comprueban.
  const sinRespuesta = async () => null;
  return {
    comprobarVigilante: registrar('vigilante'),
    historialVigilante: registrar('historial-vigilante'),
    leerAvisos: sinRespuesta,
    cambiarAvisos: sinRespuesta,
    quitarAvisos: sinRespuesta,
    probarAvisos: sinRespuesta,
  };
}
function accesosDePrueba(registros: unknown[], llamadas: string[]) {
  return (pagina = 1) => {
    registros.push({ pagina });
    llamadas.push('accesos');
  };
}
/** Respuestas que la prueba fija para las tres operaciones de la encuesta, con el contrato del servidor. */
export const respuestasEncuesta: { consultar: unknown; cerrar: unknown; crearLote: unknown } = {
  consultar: null,
  cerrar: null,
  crearLote: null,
};
/** Si los envíos simulados «salen» (el panel queda ocupado) o no salen, como cuando el cliente real no envía nada. */
export const enviosDePrueba = { salen: true };
/** Como el cliente real: un envío que sale deja el panel ocupado en el mismo turno. */
function enviosQueOcupan(destino: () => (estado: EstadoClientePanel) => void) {
  let ultimo: EstadoClientePanel | null = null;
  const publicar = (estado: EstadoClientePanel) => {
    ultimo = estado;
    destino()(estado);
  };
  return {
    publicar,
    enviar: () => {
      if (enviosDePrueba.salen && ultimo?.estado === 'activa') {
        publicar({ ...ultimo, ocupado: true });
      }
    },
  };
}
/** Guardar controles o secciones: anota la política y simula el envío. */
function configuracionDePrueba(registros: unknown[], llamadas: string[], enviar: () => void) {
  const guardar = (nombre: string) => (entrada: unknown) => {
    registros.push(entrada);
    llamadas.push(nombre);
    enviar();
  };
  return { cambiar: guardar('cambiar'), cambiarSecciones: guardar('guardar-secciones') };
}
function dobleCliente() {
  const llamadas: string[] = [];
  const registros: unknown[] = [];
  let cambiar = (_estado: EstadoClientePanel) => {};
  const envios = enviosQueOcupan(() => cambiar);
  const crear = ({ alCambiar }: { alCambiar: typeof cambiar }) => {
    cambiar = alCambiar;
    cambiar({ estado: 'inicial', aviso: null });
    const anotar = (nombre: string) => () => llamadas.push(nombre);
    return {
      abrir: anotar('abrir'),
      comprobar: anotar('comprobar'),
      consultarControles: anotar('consultar-controles'),
      consultarOcultas: (tipo = 'todos', pagina = 0) => anotarConsultaOcultas({ tipo, pagina }, registros, llamadas),
      consultarAccesos: accesosDePrueba(registros, llamadas),
      consultarInstituciones: anotar('instituciones'),
      invitarInstitucion: (entrada: unknown) => {
        registros.push(entrada);
        llamadas.push('invitar-institucion');
      },
      renovarInvitacion: anotar('renovar-invitacion'),
      retirarInstitucion: anotar('retirar-institucion'),
      retirarClaveInstitucion: anotar('retirar-clave'),
      descartarInvitacion: anotar('descartar-invitacion'),
      ...encuestaDePrueba(registros, llamadas),
      consultarSecciones: anotar('secciones'),
      ...configuracionDePrueba(registros, llamadas, envios.enviar),
      mantener: anotar('mantener'),
      consultarDatos: anotar('datos'),
      consultarTrabajo: anotar('trabajo'),
      ...vigilanteDePrueba(llamadas),
      retirarTrabajo: anotar('retirar'),
      reconciliarTrabajo: anotar('reconciliar'),
      consultarActivacion: anotar('activacion'),
      cerrar: anotar('cerrar'),
      destruir: anotar('destruir'),
      actualizarDatos: (accion: string) => llamadas.push(accion),
    };
  };
  return { llamadas, registros, crear, publicar: envios.publicar };
}
function instalarDom(
  t: TestContext,
  piezas: {
    documento: EventTarget;
    ventana: EventTarget;
    crear: unknown;
    escuchar: (accion: () => void) => void;
  },
) {
  navegador(t, {
    document: piezas.documento,
    window: piezas.ventana,
    navigator: { onLine: true },
    location: { origin: 'https://faro.prueba', hash: '' },
    __pruebaPanel: { crear: piezas.crear, escuchar: piezas.escuchar },
    HTMLElement: Campo,
    HTMLParagraphElement: Campo,
    HTMLButtonElement: Campo,
    HTMLFieldSetElement: Campo,
    HTMLFormElement: Campo,
    HTMLSelectElement: Campo,
    HTMLInputElement: Campo,
    HTMLTextAreaElement: Campo,
  });
}
