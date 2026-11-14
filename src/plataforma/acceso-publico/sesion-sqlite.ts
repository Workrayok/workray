/** Una autoridad de sesión global, sobre la misma transacción SQL que los controles administrativos. */
import {
  type AlmacenAccesos,
  leerPaginaAccesos,
  leerUsoConectividad,
  type ResultadoAccesosSesion,
  type UsoConectividad,
} from '../../administracion/accesos.ts';
import {
  type AlmacenRecuperacionActivacion,
  type EstadoActivacionPrivado,
  type EvidenciaIntentoActivacionCompletado,
  leerEvidenciaIntentoActivacion,
  leerRegistroPasoActivacion,
  leerSolicitudActivacion,
  type RegistroPasoActivacion,
  type ResultadoTransicionActivacion,
  type SolicitudActivacion,
} from '../../administracion/activacion.ts';
import type { CatalogoPrivado } from '../../administracion/catalogo-privado.js';
import {
  type DocumentoControles,
  leerPoliticaControles,
  type PoliticaControles,
} from '../../administracion/controles.ts';
import type { ObservacionDatosTrabajo } from '../../administracion/datos-trabajo.ts';
import type { ResultadoDespacho } from '../../administracion/ejecutor-github.ts';
import type { EstadoDatosPanel } from '../../administracion/estado-datos.js';
import {
  type AlmacenInstituciones,
  type IdentidadInvitacion,
  type InvitacionLeida,
  leerSolicitudInstitucion,
  leerSolicitudInvitar,
  leerSolicitudRetirarClave,
  type ResultadoActivarInvitacion,
  type ResultadoCambioInstitucionesSesion,
  type ResultadoRegistroSesion,
  type SolicitudInstitucion,
  type SolicitudInvitar,
  type SolicitudRetirarClave,
} from '../../administracion/instituciones.ts';
import {
  type ConfianzaOidcGitHub,
  type IdentidadEjecucionGitHub,
  leerConfianzaOidcGitHub,
} from '../../administracion/oidc-github.ts';
import {
  type AlmacenTrabajosProgramados,
  leerSolicitudTrabajoProgramado,
  type ResultadoReservaTrabajoProgramado,
  type SolicitudTrabajoProgramado,
} from '../../administracion/programacion-trabajos.ts';
import type {
  AlmacenSeccionesPanel,
  ResultadoCambioSeccionesSesion,
  ResultadoLecturaSeccionesSesion,
} from '../../administracion/secciones-almacen.ts';
import type { DocumentoSecciones, PoliticaSecciones } from '../../administracion/secciones-web.js';
import {
  type AccesoSesionPanel,
  type AlmacenPreparacionPanel,
  DURACION_MAXIMA_SESION_PANEL_MS,
  type EstadoSesionPanel,
  INACTIVIDAD_SESION_PANEL_MS,
  leerAccesoSesionPanel,
  leerEstadoSesionPanel,
  type ResultadoCambioControlesSesion,
  type ResultadoLecturaControlesSesion,
  type SesionPanelActiva,
  type SesionPanelInactiva,
} from '../../administracion/sesion.ts';
import {
  type AlmacenTrabajosActualizacion,
  type EstadoTrabajosPrivado,
  type EvidenciaEjecucionCompletada,
  estadoPublicoTrabajos,
  type InicioTrabajo,
  leerEvidenciaEjecucionCompletada,
  leerInicioTrabajo,
  leerReciboTrabajo,
  leerReferenciaTrabajo,
  leerRetiradaTrabajo,
  leerSolicitudTrabajo,
  type ReciboTrabajo,
  type ReferenciaTrabajo,
  type ResultadoLecturaTrabajo,
  type ResultadoReservaTrabajo,
  type ResultadoRetiradaTrabajo,
  type ResultadoTransicionTrabajo,
  type RetiradaTrabajo,
  type SolicitudTrabajo,
} from '../../administracion/trabajos.ts';
import type { Socio } from '../../api/socios/registro.ts';
import {
  depurarAccesosSqlite,
  leerAccesosSqlite,
  prepararAccesosSqlite,
  registrarAccesoSqlite,
  siguienteVencimientoAccesosSqlite,
} from './accesos-sqlite.ts';
import {
  leerActivacionSqlite,
  prepararActivacionSqlite,
  recuperarActivacionSqlite,
  registrarPasoActivacionSqlite,
  registrarPasoRecuperacionActivacionSqlite,
  reservarActivacionSqlite,
} from './activacion-sqlite.ts';
import {
  activarControlesSqlite,
  cambiarControlesSqlite,
  cambiarSeccionesSqlite,
  leerControlesSqlite,
  leerSeccionesSqlite,
} from './controles-sqlite.ts';
import {
  activarInvitacionSqlite,
  buscarInstitucionAutorizadaSqlite,
  consultarInvitacionSqlite,
  invitarInstitucionSqlite,
  leerRegistroInstitucionesSqlite,
  prepararInstitucionesSqlite,
  renovarInvitacionSqlite,
  retirarClaveInstitucionSqlite,
  retirarInstitucionSqlite,
} from './instituciones-sqlite.ts';
import { prepararProgramacionSqlite, reservarProgramacionSqlite } from './programacion-sqlite.ts';
import type { FilaSql, SqlAccesoPublico } from './sqlite.ts';
import {
  anotarDespachoSqlite,
  confirmarInicioSqlite,
  finalizarSinReciboSqlite,
  leerDatosDelUltimoTrabajoSqlite,
  leerTrabajosSqlite,
  prepararTrabajosSqlite,
  registrarReciboSqlite,
  reservarTrabajoSqlite,
  retirarTrabajoSqlite,
} from './trabajos-sqlite.ts';

interface FilaSesion {
  readonly huellaSesion: string | null;
  readonly huellaPrincipal: string | null;
  readonly iniciada: number | null;
  readonly actividad: number | null;
  readonly cerrada: boolean;
  readonly reloj: number;
}
export interface OpcionesSesionPanelSqlite {
  readonly ahora?: () => number;
}
function exigir(condicion: boolean): asserts condicion {
  if (!condicion) {
    throw new Error('Estado de sesión administrativa no válido');
  }
}
function instante(entrada: unknown): entrada is number {
  return typeof entrada === 'number' && Number.isSafeInteger(entrada) && entrada >= 0;
}
function existeTabla(sql: SqlAccesoPublico): boolean {
  return sql.filas("SELECT name FROM sqlite_master WHERE type='table' AND name='administracion_sesion'").length === 1;
}
function validarFila(fila: FilaSql): FilaSesion {
  exigir(
    Object.keys(fila).sort().join(',') === 'actividad,cerrada,huella_principal,huella_sesion,id,iniciada,reloj,version',
  );
  exigir(fila.id === 1 && fila.version === 1 && (fila.cerrada === 0 || fila.cerrada === 1) && instante(fila.reloj));
  if (fila.huella_sesion === null) {
    exigir(fila.huella_principal === null && fila.iniciada === null && fila.actividad === null && fila.cerrada === 1);
    return {
      huellaSesion: null,
      huellaPrincipal: null,
      iniciada: null,
      actividad: null,
      cerrada: true,
      reloj: fila.reloj,
    };
  }
  const acceso = leerAccesoSesionPanel({ huellaSesion: fila.huella_sesion, huellaPrincipal: fila.huella_principal });
  exigir(instante(fila.iniciada) && instante(fila.actividad) && fila.reloj >= fila.actividad);
  crearActiva(fila.iniciada, fila.actividad);
  return {
    ...acceso,
    iniciada: fila.iniciada,
    actividad: fila.actividad,
    cerrada: fila.cerrada === 1,
    reloj: fila.reloj,
  };
}
function crearActiva(iniciada: number, actividad: number): SesionPanelActiva {
  const estado = leerEstadoSesionPanel({
    estado: 'activa',
    iniciadaEn: iniciada,
    ultimaActividadEn: actividad,
    caducaPorInactividadEn: actividad + INACTIVIDAD_SESION_PANEL_MS,
    caducaAbsolutaEn: iniciada + DURACION_MAXIMA_SESION_PANEL_MS,
  });
  exigir(estado.estado === 'activa');
  return estado;
}
function comprobarAcceso(fila: FilaSesion, acceso: AccesoSesionPanel, ahora: number): EstadoSesionPanel {
  if (fila.huellaSesion === null) {
    return { estado: 'cerrada' };
  }
  if (fila.huellaSesion !== acceso.huellaSesion || fila.huellaPrincipal !== acceso.huellaPrincipal) {
    return { estado: 'sustituida' };
  }
  if (fila.cerrada) {
    return { estado: 'cerrada' };
  }
  exigir(fila.iniciada !== null && fila.actividad !== null);
  const estado = crearActiva(fila.iniciada, fila.actividad);
  return ahora >= Math.min(estado.caducaAbsolutaEn, estado.caducaPorInactividadEn) ? { estado: 'caducada' } : estado;
}

export class AlmacenSesionPanelSqlite
  implements
    AlmacenPreparacionPanel,
    AlmacenAccesos,
    AlmacenInstituciones,
    AlmacenSeccionesPanel,
    AlmacenTrabajosActualizacion,
    AlmacenRecuperacionActivacion,
    AlmacenTrabajosProgramados
{
  protected readonly sql: SqlAccesoPublico;
  private readonly ahora: () => number;

  /** Constructor pasivo: la composición decide cuándo adoptar, sin modificar instalaciones heredadas. */
  constructor(sql: SqlAccesoPublico, opciones: OpcionesSesionPanelSqlite = {}) {
    this.sql = sql;
    this.ahora = opciones.ahora ?? Date.now;
  }
  private instante(): number {
    const ahora = this.ahora();
    exigir(instante(ahora) && ahora <= Number.MAX_SAFE_INTEGER - DURACION_MAXIMA_SESION_PANEL_MS);
    return ahora;
  }
  private leerFila(): FilaSesion {
    const metadata = this.sql.filas('SELECT * FROM publico_estado WHERE id=1')[0];
    exigir(
      metadata !== undefined && metadata.version === 1 && metadata.sesion_panel_version === 1 && existeTabla(this.sql),
    );
    const filas = this.sql.filas('SELECT * FROM administracion_sesion');
    exigir(filas.length === 1 && filas[0] !== undefined);
    return validarFila(filas[0]);
  }
  /** El llamador mantiene la transacción: no se adopta ningún estado parcial por separado. */
  private crearSesion(): void {
    const metadata = this.sql.filas('SELECT * FROM publico_estado WHERE id=1')[0];
    exigir(metadata !== undefined && !Object.hasOwn(metadata, 'sesion_panel_version') && !existeTabla(this.sql));
    const ahora = this.instante();
    this.sql.ejecutar(
      'ALTER TABLE publico_estado ADD COLUMN sesion_panel_version INTEGER NOT NULL DEFAULT 0 CHECK(sesion_panel_version IN (0,1))',
    );
    this.sql.ejecutar(`CREATE TABLE administracion_sesion (
      id INTEGER PRIMARY KEY CHECK(id=1), version INTEGER NOT NULL CHECK(version=1),
      huella_sesion TEXT, huella_principal TEXT, iniciada INTEGER, actividad INTEGER,
      cerrada INTEGER NOT NULL CHECK(cerrada IN (0,1)), reloj INTEGER NOT NULL) STRICT`);
    this.sql.ejecutar('INSERT INTO administracion_sesion VALUES (1,1,NULL,NULL,NULL,NULL,1,?)', ahora);
    this.sql.ejecutar('UPDATE publico_estado SET sesion_panel_version=1 WHERE id=1');
  }
  async activarSesionPanel(): Promise<void> {
    this.sql.transaccion(() => {
      exigir(leerControlesSqlite(this.sql) !== null);
      this.crearSesion();
    });
  }
  async prepararPanel(inicial: PoliticaControles): Promise<DocumentoControles> {
    const politica = leerPoliticaControles(inicial);
    return this.sql.transaccion(() => {
      const controles = leerControlesSqlite(this.sql);
      const metadata = this.sql.filas('SELECT * FROM publico_estado WHERE id=1')[0];
      exigir(metadata !== undefined);
      if (Object.hasOwn(metadata, 'sesion_panel_version')) {
        exigir(controles !== null);
        const fila = this.leerFila();
        exigir(this.instante() >= fila.reloj);
        return controles;
      }
      exigir(!existeTabla(this.sql));
      const documento = controles ?? activarControlesSqlite(this.sql, politica);
      this.crearSesion();
      return documento;
    });
  }
  async abrirSesion(entrada: AccesoSesionPanel): Promise<EstadoSesionPanel> {
    const acceso = leerAccesoSesionPanel(entrada);
    return this.sql.transaccion(() => {
      exigir(leerControlesSqlite(this.sql) !== null);
      const fila = this.leerFila();
      const ahora = this.instante();
      exigir(ahora >= fila.reloj && acceso.huellaSesion !== fila.huellaSesion);
      this.sql.ejecutar(
        `UPDATE administracion_sesion SET
        huella_sesion=?,huella_principal=?,iniciada=?,actividad=?,cerrada=0,reloj=? WHERE id=1`,
        acceso.huellaSesion,
        acceso.huellaPrincipal,
        ahora,
        ahora,
        ahora,
      );
      return crearActiva(ahora, ahora);
    });
  }
  protected conSesion<T>(
    entrada: AccesoSesionPanel,
    accion: (sesion: SesionPanelActiva, ahora: number) => T,
  ): T | SesionPanelInactiva {
    const acceso = leerAccesoSesionPanel(entrada);
    return this.sql.transaccion(() => {
      const fila = this.leerFila();
      const ahora = this.instante();
      exigir(ahora >= fila.reloj);
      const estado = comprobarAcceso(fila, acceso, ahora);
      if (fila.huellaSesion === acceso.huellaSesion && fila.huellaPrincipal === acceso.huellaPrincipal) {
        // Registrar el reloj impide resucitar una sesión caducada si el reloj del sistema retrocede.
        this.sql.ejecutar('UPDATE administracion_sesion SET reloj=? WHERE id=1', ahora);
      }
      return estado.estado === 'activa' ? accion(estado, ahora) : estado;
    });
  }
  async comprobarSesion(acceso: AccesoSesionPanel): Promise<EstadoSesionPanel> {
    return this.conSesion(acceso, (sesion) => sesion);
  }
  async mantenerSesion(acceso: AccesoSesionPanel): Promise<EstadoSesionPanel> {
    return this.conSesion(acceso, (sesion, ahora) => {
      this.sql.ejecutar('UPDATE administracion_sesion SET actividad=? WHERE id=1', ahora);
      return crearActiva(sesion.iniciadaEn, ahora);
    });
  }
  async cerrarSesion(acceso: AccesoSesionPanel): Promise<EstadoSesionPanel> {
    return this.conSesion(acceso, () => {
      this.sql.ejecutar('UPDATE administracion_sesion SET cerrada=1 WHERE id=1');
      return { estado: 'cerrada' } as const;
    });
  }
  async leerControlesDeSesion(acceso: AccesoSesionPanel): Promise<ResultadoLecturaControlesSesion> {
    return this.conSesion(acceso, (sesion) => {
      const controles = leerControlesSqlite(this.sql);
      exigir(controles !== null);
      return { estado: 'activa', sesion, controles } as const;
    });
  }
  async cambiarControlesDeSesion(
    acceso: AccesoSesionPanel,
    revisionEsperada: number,
    politica: PoliticaControles,
  ): Promise<ResultadoCambioControlesSesion> {
    return this.conSesion(acceso, (sesion) => ({
      ...cambiarControlesSqlite(this.sql, revisionEsperada, politica),
      sesion,
    }));
  }
  /** Sesión, revisión y cambio institucional se comprueban bajo el mismo BEGIN IMMEDIATE/transactionSync. */
  async leerInstitucionesDeSesion(acceso: AccesoSesionPanel): Promise<ResultadoRegistroSesion> {
    return this.conSesion(acceso, (sesion, ahora) => ({
      estado: 'activa',
      sesion,
      registro: leerRegistroInstitucionesSqlite(this.sql, ahora),
    }));
  }
  async invitarInstitucionDeSesion(
    acceso: AccesoSesionPanel,
    entrada: SolicitudInvitar,
    nueva: IdentidadInvitacion & { readonly institucionId: string },
  ): Promise<ResultadoCambioInstitucionesSesion> {
    const solicitud = leerSolicitudInvitar(entrada);
    return this.conSesion(acceso, (sesion, ahora) => ({
      ...invitarInstitucionSqlite(this.sql, solicitud, nueva, ahora),
      sesion,
    }));
  }
  async renovarInvitacionDeSesion(
    acceso: AccesoSesionPanel,
    entrada: SolicitudInstitucion,
    nueva: IdentidadInvitacion,
  ): Promise<ResultadoCambioInstitucionesSesion> {
    const solicitud = leerSolicitudInstitucion(entrada);
    return this.conSesion(acceso, (sesion, ahora) => ({
      ...renovarInvitacionSqlite(this.sql, solicitud, nueva, ahora),
      sesion,
    }));
  }
  async retirarInstitucionDeSesion(
    acceso: AccesoSesionPanel,
    entrada: SolicitudInstitucion,
  ): Promise<ResultadoCambioInstitucionesSesion> {
    const solicitud = leerSolicitudInstitucion(entrada);
    return this.conSesion(acceso, (sesion, ahora) => ({
      ...retirarInstitucionSqlite(this.sql, solicitud, ahora),
      sesion,
    }));
  }
  async retirarClaveDeSesion(
    acceso: AccesoSesionPanel,
    entrada: SolicitudRetirarClave,
  ): Promise<ResultadoCambioInstitucionesSesion> {
    const solicitud = leerSolicitudRetirarClave(entrada);
    return this.conSesion(acceso, (sesion, ahora) => ({
      ...retirarClaveInstitucionSqlite(this.sql, solicitud, ahora),
      sesion,
    }));
  }
  /** Las operaciones públicas tienen autoridad operativa, nunca adoptan ni renuevan una sesión humana. */
  private conAutoridadOperativa<T>(accion: (ahora: number) => T): T {
    return this.sql.transaccion(() => {
      exigir(leerControlesSqlite(this.sql) !== null);
      const fila = this.leerFila(),
        ahora = this.instante();
      exigir(ahora >= fila.reloj);
      return accion(ahora);
    });
  }
  async prepararAccesos(): Promise<void> {
    this.conAutoridadOperativa((ahora) => prepararAccesosSqlite(this.sql, ahora));
  }
  async registrarAcceso(entrada: UsoConectividad): Promise<void> {
    const uso = leerUsoConectividad(entrada);
    this.conAutoridadOperativa((ahora) => registrarAccesoSqlite(this.sql, uso, ahora));
  }
  async depurarAccesos(): Promise<void> {
    this.conAutoridadOperativa((ahora) => depurarAccesosSqlite(this.sql, ahora));
  }
  async siguienteVencimientoAccesos(): Promise<number | null> {
    return this.conAutoridadOperativa(() => siguienteVencimientoAccesosSqlite(this.sql));
  }
  async leerAccesosDeSesion(acceso: AccesoSesionPanel, entradaPagina: number): Promise<ResultadoAccesosSesion> {
    const pagina = leerPaginaAccesos({ pagina: entradaPagina });
    return this.conSesion(acceso, (sesion, ahora) => ({
      estado: 'activa',
      sesion,
      accesos: leerAccesosSqlite(this.sql, pagina, ahora),
    }));
  }
  async prepararInstituciones(): Promise<void> {
    this.conAutoridadOperativa((ahora) => prepararInstitucionesSqlite(this.sql, ahora));
  }
  async consultarInvitacion(recibida: IdentidadInvitacion): Promise<InvitacionLeida | null | 'apagada'> {
    return this.conAutoridadOperativa((ahora) => consultarInvitacionSqlite(this.sql, recibida, ahora));
  }
  async activarInvitacion(
    recibida: IdentidadInvitacion,
    clave: IdentidadInvitacion,
  ): Promise<ResultadoActivarInvitacion> {
    return this.conAutoridadOperativa((ahora) => activarInvitacionSqlite(this.sql, recibida, clave, ahora));
  }
  async buscarInstitucion(id: string): Promise<Socio | null> {
    return this.conAutoridadOperativa(() => buscarInstitucionAutorizadaSqlite(this.sql, id));
  }
  async leerSecciones(): Promise<DocumentoSecciones | null> {
    return this.sql.transaccion(() => leerSeccionesSqlite(this.sql));
  }
  async leerSeccionesDeSesion(acceso: AccesoSesionPanel): Promise<ResultadoLecturaSeccionesSesion> {
    return this.conSesion(acceso, (sesion) => {
      const secciones = leerSeccionesSqlite(this.sql);
      exigir(secciones !== null);
      return { estado: 'activa', sesion, secciones } as const;
    });
  }
  async cambiarSeccionesDeSesion(
    acceso: AccesoSesionPanel,
    revisionEsperada: number,
    secciones: PoliticaSecciones,
  ): Promise<ResultadoCambioSeccionesSesion> {
    return this.conSesion(acceso, (sesion) => ({
      ...cambiarSeccionesSqlite(this.sql, revisionEsperada, secciones),
      sesion,
    }));
  }
  /** La preparación y las llamadas de retorno privadas validan también la autoridad, sin exigir una sesión humana viva. */
  private conTrabajos<T>(accion: (ahora: number) => T): T {
    return this.sql.transaccion(() => {
      exigir(leerControlesSqlite(this.sql) !== null);
      const fila = this.leerFila();
      const ahora = this.instante();
      exigir(ahora >= fila.reloj);
      return accion(ahora);
    });
  }
  async prepararTrabajos(): Promise<void> {
    this.conTrabajos((ahora) => {
      prepararTrabajosSqlite(this.sql, ahora);
      prepararProgramacionSqlite(this.sql, ahora);
    });
  }
  async reservarTrabajoProgramado(
    entrada: SolicitudTrabajoProgramado,
    entradaConfianza: ConfianzaOidcGitHub,
  ): Promise<ResultadoReservaTrabajoProgramado> {
    const solicitud = leerSolicitudTrabajoProgramado(entrada);
    const confianza = leerConfianzaOidcGitHub(entradaConfianza);
    return this.conTrabajos((ahora) => reservarProgramacionSqlite(this.sql, solicitud, confianza, ahora));
  }
  async prepararActivacion(): Promise<void> {
    this.conTrabajos((ahora) => prepararActivacionSqlite(this.sql, ahora));
  }
  async leerActivacionPrivada(): Promise<EstadoActivacionPrivado> {
    return this.conTrabajos((ahora) => leerActivacionSqlite(this.sql, ahora));
  }
  async reservarActivacion(
    entrada: SolicitudActivacion,
    identidad: IdentidadEjecucionGitHub,
  ): Promise<ResultadoTransicionActivacion> {
    const solicitud = leerSolicitudActivacion(entrada);
    return this.conTrabajos((ahora) => reservarActivacionSqlite(this.sql, solicitud, identidad, ahora));
  }
  async recuperarActivacion(
    entrada: SolicitudActivacion,
    identidad: IdentidadEjecucionGitHub,
    anterior: EvidenciaIntentoActivacionCompletado,
  ): Promise<ResultadoTransicionActivacion> {
    const solicitud = leerSolicitudActivacion(entrada);
    const evidencia = leerEvidenciaIntentoActivacion(anterior);
    return this.conTrabajos((ahora) =>
      recuperarActivacionSqlite(this.sql, solicitud, { identidad, anterior: evidencia }, ahora),
    );
  }
  async registrarPasoRecuperacionActivacion(
    entrada: RegistroPasoActivacion,
    identidad: IdentidadEjecucionGitHub,
  ): Promise<ResultadoTransicionActivacion> {
    const registro = leerRegistroPasoActivacion(entrada);
    return this.conTrabajos((ahora) => registrarPasoRecuperacionActivacionSqlite(this.sql, registro, identidad, ahora));
  }
  async registrarPasoActivacion(
    entrada: RegistroPasoActivacion,
    identidad: IdentidadEjecucionGitHub,
  ): Promise<ResultadoTransicionActivacion> {
    const registro = leerRegistroPasoActivacion(entrada);
    return this.conTrabajos((ahora) => registrarPasoActivacionSqlite(this.sql, registro, identidad, ahora));
  }
  async leerTrabajoPrivado(): Promise<EstadoTrabajosPrivado> {
    return this.conTrabajos((ahora) => leerTrabajosSqlite(this.sql, ahora));
  }
  async leerDatosDelUltimoTrabajo(): Promise<ObservacionDatosTrabajo | null> {
    return this.conTrabajos((ahora) => leerDatosDelUltimoTrabajoSqlite(this.sql, ahora));
  }
  async leerTrabajoDeSesion(acceso: AccesoSesionPanel): Promise<ResultadoLecturaTrabajo> {
    return this.conSesion(acceso, (sesion, ahora) => {
      exigir(leerControlesSqlite(this.sql) !== null);
      return {
        estado: 'activa',
        sesion,
        trabajos: estadoPublicoTrabajos(leerTrabajosSqlite(this.sql, ahora)),
      } as const;
    });
  }
  async reservarTrabajoDeSesion(
    acceso: AccesoSesionPanel,
    entrada: SolicitudTrabajo,
    entradaConfianza: ConfianzaOidcGitHub,
  ): Promise<ResultadoReservaTrabajo> {
    const solicitud = leerSolicitudTrabajo(entrada);
    const confianza = leerConfianzaOidcGitHub(entradaConfianza);
    return this.conSesion(acceso, (sesion, ahora) => {
      exigir(leerControlesSqlite(this.sql) !== null);
      return { ...reservarTrabajoSqlite(this.sql, solicitud, confianza, ahora), sesion };
    });
  }
  async anotarDespacho(
    referencia: ReferenciaTrabajo,
    resultado: ResultadoDespacho,
  ): Promise<ResultadoTransicionTrabajo> {
    const comprobada = leerReferenciaTrabajo(referencia);
    return this.conTrabajos((ahora) => anotarDespachoSqlite(this.sql, comprobada, resultado, ahora));
  }
  // biome-ignore lint/complexity/useMaxParams: Extensión opcional del contrato existente, conserva sus llamadores.
  async registrarRecibo(
    entrada: ReciboTrabajo,
    huellaRecibo: string,
    identidad: IdentidadEjecucionGitHub,
    datos?: EstadoDatosPanel | null,
    catalogo?: CatalogoPrivado | null,
  ): Promise<ResultadoTransicionTrabajo> {
    const recibo = leerReciboTrabajo(entrada);
    return this.conTrabajos((ahora) =>
      registrarReciboSqlite(
        this.sql,
        {
          recibo,
          huellaRecibo,
          identidad,
          ...(datos === undefined ? {} : { datos }),
          ...(catalogo === undefined ? {} : { catalogo }),
        },
        ahora,
      ),
    );
  }
  async confirmarInicio(
    entrada: InicioTrabajo,
    identidad: IdentidadEjecucionGitHub,
  ): Promise<ResultadoTransicionTrabajo> {
    const inicio = leerInicioTrabajo(entrada);
    return this.conTrabajos((ahora) => confirmarInicioSqlite(this.sql, inicio, identidad, ahora));
  }
  async retirarTrabajoDeSesion(acceso: AccesoSesionPanel, entrada: RetiradaTrabajo): Promise<ResultadoRetiradaTrabajo> {
    const retirada = leerRetiradaTrabajo(entrada);
    return this.conSesion(acceso, (sesion, ahora) => {
      exigir(leerControlesSqlite(this.sql) !== null);
      return { ...retirarTrabajoSqlite(this.sql, retirada, ahora), sesion };
    });
  }
  async finalizarEjecucionSinRecibo(
    referencia: ReferenciaTrabajo,
    entrada: EvidenciaEjecucionCompletada,
  ): Promise<ResultadoTransicionTrabajo> {
    const comprobada = leerReferenciaTrabajo(referencia);
    const evidencia = leerEvidenciaEjecucionCompletada(entrada);
    return this.conTrabajos((ahora) => finalizarSinReciboSqlite(this.sql, comprobada, evidencia, ahora));
  }
}
