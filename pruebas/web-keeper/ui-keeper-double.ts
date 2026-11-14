// Doble del núcleo del Keeper (web/scripts/keeper/keeper.js) con su contrato público: responde lo preparado y guarda
// lo que la interfaz le pide. Ninguna prueba de la interfaz carga un modelo ni toca la red.
import type { Answer, KeeperApi, KeeperState, Off, Story, TaskMatch } from '../../web/scripts/keeper/ui/core.js';

/** Lo que la interfaz ha pedido al Keeper, en orden. */
export interface Llamada {
  tarea: string;
  texto?: string;
  hechos?: string;
  opciones?: unknown;
  mencionadas?: string[];
  oficiales?: { id: string; text: string }[];
}

/** Lo que responde el doble; cada campo es lo preparado para esa tarea, o un error que lanza. */
export interface Preparado {
  estado: KeeperState;
  permitida: boolean;
  relato: Story | Off | Error;
  tareas: TaskMatch | Off | Error;
  respuesta: Answer | Off | Error;
  /** Los trozos que la respuesta va escribiendo antes de terminar. */
  trozos: string[];
}

export const EN_EL_DISPOSITIVO: KeeperState = { device: 'available', cloud: 'needs-consent' };
export const SOLO_NUBE_SIN_PERMISO: KeeperState = { device: 'unavailable', cloud: 'needs-consent' };
export const SIN_NADA: KeeperState = { device: 'unavailable', cloud: 'not-configured' };

/** Entrega lo preparado o lanza el error preparado. */
function entregar<Valor>(preparado: Valor | Error): Valor {
  if (preparado instanceof Error) {
    throw preparado;
  }
  return preparado;
}

/** Un Keeper de prueba, con lo que ha recibido (`llamadas`) y lo que responderá (`preparado`, que se puede cambiar). */
export function keeperDoble(inicial: Partial<Preparado> = {}) {
  const preparado: Preparado = {
    estado: EN_EL_DISPOSITIVO,
    permitida: false,
    relato: { off: 'failed' },
    tareas: { off: 'failed' },
    respuesta: { off: 'failed' },
    trozos: [],
    ...inicial,
  };
  const llamadas: Llamada[] = [];
  const oyentes = new Set<() => void>();
  const avisar = () => {
    for (const oyente of oyentes) {
      oyente();
    }
  };
  const responder = async (tarea: string, hechos: string, opciones: { onChunk?: (trozo: string) => void }) => {
    llamadas.push({ tarea, hechos, opciones });
    for (const trozo of preparado.trozos) {
      opciones.onChunk?.(trozo);
    }
    return entregar(preparado.respuesta);
  };
  const keeper: KeeperApi = {
    keeperState: async () => preparado.estado,
    onKeeperChange: (oyente) => {
      oyentes.add(oyente);
      return () => oyentes.delete(oyente);
    },
    downloadDeviceModel: async (progreso) => {
      llamadas.push({ tarea: 'descargar' });
      progreso(1);
      preparado.estado = { ...preparado.estado, device: 'available' };
    },
    allowCloud: () => {
      llamadas.push({ tarea: 'permitir' });
      preparado.permitida = true;
      preparado.estado = { ...preparado.estado, cloud: 'ready' };
      avisar();
    },
    forbidCloud: () => {
      llamadas.push({ tarea: 'retirar' });
      preparado.permitida = false;
      preparado.estado = { ...preparado.estado, cloud: 'needs-consent' };
      avisar();
    },
    cloudAllowed: () => preparado.permitida,
    interpretStory: async (texto, opciones) => {
      llamadas.push({ tarea: 'relato', texto, opciones });
      return entregar(preparado.relato);
    },
    matchTasks: async (mencionadas, oficiales) => {
      llamadas.push({ tarea: 'tareas', mencionadas, oficiales });
      return entregar(preparado.tareas);
    },
    explainReport: (hechos, opciones) => responder('explicar', hechos, opciones),
    askAboutReport: async (pregunta, hechos, opciones) => {
      llamadas.push({ tarea: 'preguntar', texto: pregunta, hechos, opciones });
      for (const trozo of preparado.trozos) {
        opciones.onChunk?.(trozo);
      }
      return entregar(preparado.respuesta);
    },
    briefReport: (hechos, opciones) => responder('resumen', hechos, opciones),
    factsFromReport: (breve) => `HECHOS:${JSON.stringify(breve)}`,
  };
  return { keeper, preparado, llamadas };
}

/** Deja pasar las promesas pendientes, como las pruebas de los pasos. */
export const avanzar = () => new Promise<void>((resolve) => setImmediate(resolve));
