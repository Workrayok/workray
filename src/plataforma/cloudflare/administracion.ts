import { capturarConfiguracionVigilante } from '../../administracion/configuracion-vigilante.ts';
import { vigilanteConConfiguracionInvalida } from '../../administracion/http-vigilante.ts';
import { AlmacenVigilanteDurable } from '../acceso-publico/vigilante-cliente-durable.ts';
/** Montaje privado independiente de la IA. Configuración e identidad se validan antes del primer acceso SQL. */

import { configuracionAdministrativaDelEntorno } from '../../administracion/configuracion.ts';
import { configuracionActivacionDiferida } from '../../administracion/configuracion-activacion.ts';
import { configuracionActualizacionDiferida } from '../../administracion/configuracion-actualizacion.ts';
import { configuracionProgramadaDiferida } from '../../administracion/configuracion-programada.ts';
import type { LectorEstadoDatosPanel } from '../../administracion/estado-datos.js';
import type { OpcionesDeSocios } from '../../api/socios/servidor-socios.ts';
import type { VariablesDelEntorno } from '../../comun/entorno.ts';
import { guardiaAdministrativaDelEntorno } from '../acceso-administrativo.ts';
import type { AlmacenPublicoDurable, EspacioAccesoPublicoDurable } from '../acceso-publico/durable.ts';
import {
  type AdministracionMontada,
  montarAdministracion,
  type OpcionesMontajeAdministrativo,
  politicaInicialAdministrativa,
} from '../administracion.ts';
import { crearServidorWebAdministrativo, type ResponderRecursoAdministrativo } from '../administracion-web.ts';
import { opcionesDelEntorno } from '../configuracion.ts';
import { variablesDelServicio } from '../variables-del-servicio.ts';

export interface AdministracionCloudflare {
  readonly responderRecurso: ResponderRecursoAdministrativo;
  readonly obtenerPanel: () => Promise<AdministracionMontada>;
  readonly socios: OpcionesDeSocios;
}
/** Un fallo SQL no invalida la composición de datos; se reintenta sin cambiar la instancia pública. */
function panelDiferido(opciones: OpcionesMontajeAdministrativo): () => Promise<AdministracionMontada> {
  let actual: Promise<AdministracionMontada> | undefined;
  return () => {
    if (!actual) {
      const candidata = montarAdministracion(opciones);
      actual = candidata;
      void candidata.catch(() => {
        if (actual === candidata) {
          actual = undefined;
        }
      });
    }
    return actual;
  };
}
/** El enrutador exige sesión antes y después; esta lectura no adopta trabajos ni renueva sus fechas. */
function lectorDatosRecibidos(almacen: AlmacenPublicoDurable): LectorEstadoDatosPanel {
  return async (senal) => {
    senal.throwIfAborted();
    const observacion = await almacen.leerDatosDelUltimoTrabajo();
    senal.throwIfAborted();
    if (observacion === null) {
      throw new Error('El último trabajo no dispone de un estado de datos admitido');
    }
    return observacion.datos;
  };
}
function vigilanteCloudflare(almacen: AlmacenVigilanteDurable) {
  return {
    preparar: (acceso: import('../../administracion/sesion.ts').AccesoSesionPanel) =>
      almacen.prepararVigilanteDeSesion(acceso),
    comprobar: (acceso: import('../../administracion/sesion.ts').AccesoSesionPanel, senal: AbortSignal) => {
      senal.throwIfAborted();
      return almacen.comprobarVigilanteDeSesion(acceso);
    },
    historial: (
      acceso: import('../../administracion/sesion.ts').AccesoSesionPanel,
      pagina: import('../../administracion/http-vigilante.ts').PaginaVigilante,
    ) => almacen.historialVigilanteDeSesion(acceso, pagina),
  };
}
function capacidadVigilanteCloudflare(
  almacen: AlmacenVigilanteDurable,
  estado: ReturnType<typeof capturarConfiguracionVigilante>,
) {
  if (estado.invalida) {
    return { vigilante: vigilanteConConfiguracionInvalida() };
  }
  if (estado.configuracion?.habilitado) {
    return { vigilante: vigilanteCloudflare(almacen) };
  }
  return {};
}
export async function prepararAdministracionCloudflare(
  variables: VariablesDelEntorno,
  espacio: EspacioAccesoPublicoDurable | undefined,
): Promise<AdministracionCloudflare> {
  const configuracion = configuracionAdministrativaDelEntorno(variables);
  if (!configuracion) {
    throw new Error('La administración no está habilitada');
  }
  const guardiaAdministrativa = guardiaAdministrativaDelEntorno(variables);
  const activacionHabilitada = configuracionActivacionDiferida(variables);
  const actualizacion = configuracionActualizacionDiferida(variables, configuracion.origen);
  const programada = configuracionProgramadaDiferida(variables);
  opcionesDelEntorno(variablesDelServicio(variables));
  if (!espacio) {
    throw new Error('La administración requiere REGISTRO_SOCIOS');
  }
  const almacen = new AlmacenVigilanteDurable(espacio);
  const estadoVigilante = capturarConfiguracionVigilante(variables);
  const inicial = politicaInicialAdministrativa(variables);
  const obtenerPanel = panelDiferido({
    configuracion,
    guardiaAdministrativa,
    ...capacidadVigilanteCloudflare(almacen, estadoVigilante),
    almacen,
    sesion: almacen,
    secciones: almacen,
    recorrido: almacen,
    instituciones: almacen,
    accesos: almacen,
    trabajos: almacen,
    leerEstadoDatos: lectorDatosRecibidos(almacen),
    almacenActivacion: almacen,
    ...(activacionHabilitada ? { activacionHabilitada } : {}),
    ...(actualizacion ? { actualizacion: { configuracion: actualizacion } } : {}),
    ...(programada ? { programada: { configuracion: programada, almacen } } : {}),
    inicial,
  });
  return {
    obtenerPanel,
    socios: { almacen, instituciones: almacen, accesos: almacen },
    responderRecurso: crearServidorWebAdministrativo({ configuracion, guardiaAdministrativa }),
  };
}
