// Doble del núcleo del Keeper (web/scripts/keeper/keeper.js) con su contrato público: responde lo preparado y guarda
// lo que la interfaz le pide. Ninguna prueba de la interfaz carga un modelo ni toca la red.

// La comprobación de formato y tamaño es pura: el doble usa la del núcleo, para no repetir sus reglas.
import { checkPhoto, MAX_PHOTO_MB, PHOTO_FORMATS } from '../../web/scripts/keeper/photo.js';
import type {
  Answer,
  AnswerChoice,
  BriefingRoute,
  CourseAdvice,
  CourseSearch,
  KeeperApi,
  KeeperState,
  Off,
  PhotoReading,
  PhotoRoute,
  Phrased,
  Story,
  TaskMatch,
} from '../../web/scripts/keeper/ui/core.js';

/** Lo que la interfaz ha pedido al Keeper, en orden. */
export interface Llamada {
  tarea: string;
  texto?: string;
  hechos?: string;
  opciones?: unknown;
  mencionadas?: string[];
  oficiales?: { id: string; text: string }[];
  preguntada?: unknown;
}

/** Una tarea que no termina nunca: la interfaz tiene que dejar de esperarla. */
export const SIN_FIN = 'sin-fin';

/** Lo que responde el doble; cada campo es lo preparado para esa tarea, o un error que lanza. */
export interface Preparado {
  estado: KeeperState;
  permitida: boolean;
  relato: Story | Off | Error;
  tareas: TaskMatch | Off | Error;
  respuesta: Answer | Off | Error;
  /** La pregunta del motor dicha por el Keeper. */
  pregunta: Phrased | Off | Error | typeof SIN_FIN;
  /** La opción que el Keeper lee en una respuesta libre. */
  lectura: AnswerChoice | Off | Error | typeof SIN_FIN;
  /** Los parámetros de búsqueda que el Keeper lee en lo que la persona quiere aprender. */
  busqueda: CourseSearch | Off | Error | typeof SIN_FIN;
  /** Los cursos que el Keeper elige, con por qué encaja cada uno. */
  consejo: CourseAdvice | Off | Error | typeof SIN_FIN;
  /** Los trozos que la respuesta va escribiendo antes de terminar. */
  trozos: string[];
  /** Dónde diría el núcleo que se escribe ahora el resumen completo. */
  rutaDelResumen: BriefingRoute;
  /** Dónde se leería ahora una foto. */
  rutaDeLaFoto: PhotoRoute;
  /** Lo que el núcleo lee en la foto; con SIN_FIN, la lectura solo termina cuando se cancela, como la real. */
  foto: PhotoReading | Off | typeof SIN_FIN;
}

export const EN_EL_DISPOSITIVO: KeeperState = { device: 'available', cloud: 'needs-consent' };
export const SOLO_NUBE_SIN_PERMISO: KeeperState = { device: 'unavailable', cloud: 'needs-consent' };
export const SIN_NADA: KeeperState = { device: 'unavailable', cloud: 'not-configured' };

/** Lo preparado, o una promesa que no se resuelve nunca. */
function entregarOEsperar<Valor>(preparado: Valor | Error | typeof SIN_FIN): Promise<Valor> {
  return preparado === SIN_FIN ? new Promise<Valor>(() => {}) : Promise.resolve().then(() => entregar(preparado));
}

/** Entrega lo preparado o lanza el error preparado. */
function entregar<Valor>(preparado: Valor | Error): Valor {
  if (preparado instanceof Error) {
    throw preparado;
  }
  return preparado;
}

/** El permiso de nube y la descarga del modelo del doble: cambian lo preparado y avisan como el núcleo. */
function permisoYDescarga(preparado: Preparado, llamadas: Llamada[]) {
  const oyentes = new Set<() => void>();
  const avisar = () => {
    for (const oyente of oyentes) {
      oyente();
    }
  };
  const cambiarNube = (tarea: string, permitida: boolean) => {
    llamadas.push({ tarea });
    preparado.permitida = permitida;
    preparado.estado = { ...preparado.estado, cloud: permitida ? 'ready' : 'needs-consent' };
    avisar();
  };
  return {
    keeperState: async () => preparado.estado,
    onKeeperChange: (oyente: () => void) => {
      oyentes.add(oyente);
      return () => oyentes.delete(oyente);
    },
    downloadDeviceModel: async (progreso: (avance: number) => void) => {
      llamadas.push({ tarea: 'descargar' });
      progreso(1);
      preparado.estado = { ...preparado.estado, device: 'available' };
    },
    allowCloud: () => cambiarNube('permitir', true),
    forbidCloud: () => cambiarNube('retirar', false),
    cloudAllowed: () => preparado.permitida,
  } satisfies Partial<KeeperApi>;
}

/** La conversación con el motor del doble: la pregunta en palabras de la IA y la lectura de la respuesta libre. */
function conversacion(preparado: Preparado, llamadas: Llamada[]) {
  return {
    phraseQuestion: (preguntada, opciones) => {
      llamadas.push({ tarea: 'decir-pregunta', preguntada, opciones });
      return entregarOEsperar(preparado.pregunta);
    },
    readAnswer: (texto, preguntada, opciones) => {
      llamadas.push({ tarea: 'leer-respuesta', texto, preguntada, opciones });
      return entregarOEsperar(preparado.lectura);
    },
  } satisfies Pick<KeeperApi, 'phraseQuestion' | 'readAnswer'>;
}

/** La caja de cursos del doble: los parámetros de búsqueda y los cursos elegidos que se han preparado. */
function consejero(preparado: Preparado, llamadas: Llamada[]) {
  return {
    searchCourses: (texto, opciones) => {
      llamadas.push({ tarea: 'buscar-cursos', texto, opciones });
      return entregarOEsperar(preparado.busqueda);
    },
    adviseCourses: (texto, encontrados, opciones) => {
      llamadas.push({ tarea: 'elegir-cursos', texto, preguntada: encontrados, opciones });
      return entregarOEsperar(preparado.consejo);
    },
  } satisfies Pick<KeeperApi, 'searchCourses' | 'adviseCourses'>;
}

/** Lo que el doble responde de la foto si la prueba no prepara otra cosa: se leería aquí, pero la lectura falla. */
const FOTO_DE_PARTIDA: Pick<Preparado, 'rutaDeLaFoto' | 'foto'> = {
  rutaDeLaFoto: { route: 'device', language: 'en' },
  foto: { off: 'failed' },
};

/** La foto del doble: su ruta, su lectura (que con SIN_FIN solo acaba al cancelarse) y las reglas del núcleo. */
function fotoDelDoble(preparado: Preparado, llamadas: Llamada[]) {
  return {
    // Como briefingRoute, preguntar la ruta de la foto no se anota.
    photoRoute: async () => preparado.rutaDeLaFoto,
    readPhoto: (foto: Blob, opciones: { signal?: AbortSignal }) => {
      llamadas.push({ tarea: 'leer-foto', texto: foto.type, opciones });
      if (preparado.foto !== SIN_FIN) {
        return Promise.resolve(preparado.foto);
      }
      return new Promise<Off & { aborted: true }>((resolve) => {
        opciones.signal?.addEventListener('abort', () => resolve({ off: 'failed', aborted: true }));
      });
    },
    checkPhoto,
    MAX_PHOTO_MB,
    PHOTO_FORMATS,
  } satisfies Partial<KeeperApi>;
}

/** Un Keeper de prueba, con lo que ha recibido (`llamadas`) y lo que responderá (`preparado`, que se puede cambiar). */
export function keeperDoble(inicial: Partial<Preparado> = {}) {
  const preparado: Preparado = {
    estado: EN_EL_DISPOSITIVO,
    permitida: false,
    relato: { off: 'failed' },
    tareas: { off: 'failed' },
    respuesta: { off: 'failed' },
    pregunta: { off: 'failed' },
    lectura: { off: 'failed' },
    busqueda: { off: 'failed' },
    consejo: { off: 'failed' },
    trozos: [],
    rutaDelResumen: { route: 'cloud' },
    ...FOTO_DE_PARTIDA,
    ...inicial,
  };
  const llamadas: Llamada[] = [];
  const responder = async (llamada: Llamada, opciones: { onChunk?: (trozo: string) => void }) => {
    llamadas.push({ ...llamada, opciones });
    for (const trozo of preparado.trozos) {
      opciones.onChunk?.(trozo);
    }
    return entregar(preparado.respuesta);
  };
  const keeper: KeeperApi = {
    ...permisoYDescarga(preparado, llamadas),
    interpretStory: async (texto, opciones) => {
      llamadas.push({ tarea: 'relato', texto, opciones });
      return entregar(preparado.relato);
    },
    matchTasks: async (mencionadas, oficiales) => {
      llamadas.push({ tarea: 'tareas', mencionadas, oficiales });
      return entregar(preparado.tareas);
    },
    ...conversacion(preparado, llamadas),
    ...consejero(preparado, llamadas),
    explainReport: (hechos, opciones) => responder({ tarea: 'explicar', hechos }, opciones),
    askAboutReport: (pregunta, hechos, opciones) =>
      responder({ tarea: 'preguntar', texto: pregunta, hechos }, opciones),
    briefReport: (hechos, opciones) => responder({ tarea: 'resumen', hechos }, opciones),
    // Preguntar la ruta no es una tarea de la IA: no se anota entre las llamadas.
    briefingRoute: async () => preparado.rutaDelResumen,
    factsFromReport: (breve, idioma) => `HECHOS(${idioma}):${JSON.stringify(breve)}`,
    ...fotoDelDoble(preparado, llamadas),
  };
  return { keeper, preparado, llamadas };
}

/** Deja pasar las promesas pendientes, como las pruebas de los pasos. */
export const avanzar = () => new Promise<void>((resolve) => setImmediate(resolve));
