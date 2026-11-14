/** DOM de interacción compartido con el informe; el doble no interpreta HTML ni calcula estilos. */
import { registerHooks } from 'node:module';
import type { TestContext } from 'node:test';
import { SECCIONES_WEB } from '../../src/administracion/secciones-web.js';
import type { EstadoClientePanel } from '../../web/administracion/cliente.js';
import { navegador } from '../web-controles/ayudas.js';
import { Elemento } from '../web-informe-lectura/dom-doble.ts';
import { activarIdiomaPanel } from './idiomas.ts';
import { anotarConsultaOcultas, assertCampo, Campo, ventanaDePanel } from './panel-dom-comun.ts';

const PANEL = new URL('../../web/administracion/panel.js', import.meta.url);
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
  'vigilante',
  'estado-vigilante',
  'comprobar-vigilante',
  'historial-vigilante',
  'siguiente-vigilante',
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
  const { reloj, confirmaciones, ventana, alConfirmar } = ventanaDePanel();
  const { llamadas, registros, publicar, crear } = dobleCliente();
  instalarDom(t, { documento, ventana, crear, escuchar: (accion: () => void) => cambiosIdioma.push(accion) });
  interceptarCliente(t, reloj);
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
function interceptarCliente(t: TestContext, reloj: Map<number, () => void>) {
  const hooks = registerHooks({
    resolve(especificador, contexto, siguiente) {
      if (contexto.parentURL?.startsWith(PANEL.href) && especificador === '../scripts/etapas.js') {
        return { url: 'data:text/javascript,', shortCircuit: true };
      }
      if (contexto.parentURL?.startsWith(PANEL.href) && especificador === './sitio.js') {
        return { url: 'data:text/javascript,', shortCircuit: true };
      }
      if (contexto.parentURL?.startsWith(PANEL.href) && especificador === '../scripts/idioma.js') {
        return {
          url: 'data:text/javascript,export const alCambiarIdioma = (accion) => globalThis.__pruebaPanel.escuchar(accion);',
          shortCircuit: true,
        };
      }
      if (contexto.parentURL?.startsWith(PANEL.href) && especificador === './cliente.js') {
        const codigo = 'export const crearClientePanel = (opciones) => globalThis.__pruebaPanel.crear(opciones);';
        return { url: `data:text/javascript,${encodeURIComponent(codigo)}`, shortCircuit: true };
      }
      return siguiente(especificador, contexto);
    },
  });
  t.after(() => {
    reloj.clear();
    hooks.deregister();
  });
}
function vigilanteDePrueba(llamadas: string[]) {
  const registrar = (nombre: string) => async () => {
    llamadas.push(nombre);
    return null;
  };
  return { comprobarVigilante: registrar('vigilante'), historialVigilante: registrar('historial-vigilante') };
}
function accesosDePrueba(registros: unknown[], llamadas: string[]) {
  return (pagina = 1) => {
    registros.push({ pagina });
    llamadas.push('accesos');
  };
}
function dobleCliente() {
  const llamadas: string[] = [];
  const registros: unknown[] = [];
  let cambiar = (_estado: EstadoClientePanel) => {};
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
      consultarSecciones: anotar('secciones'),
      cambiarSecciones: (entrada: unknown) => {
        registros.push(entrada);
        llamadas.push('guardar-secciones');
      },
      mantener: anotar('mantener'),
      consultarDatos: anotar('datos'),
      consultarTrabajo: anotar('trabajo'),
      ...vigilanteDePrueba(llamadas),
      retirarTrabajo: anotar('retirar'),
      reconciliarTrabajo: anotar('reconciliar'),
      consultarActivacion: anotar('activacion'),
      cambiar: (entrada: unknown) => {
        registros.push(entrada);
        llamadas.push('cambiar');
      },
      cerrar: anotar('cerrar'),
      destruir: anotar('destruir'),
      actualizarDatos: (accion: string) => llamadas.push(accion),
    };
  };
  return { llamadas, registros, crear, publicar: (estado: EstadoClientePanel) => cambiar(estado) };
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
