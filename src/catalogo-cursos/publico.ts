/** Entrada portátil del lector público, separada de motores, SQLite y registro privado. */

export { fechaConBarras } from '../comun/formato.ts';
export { rangosEncontrados } from './busqueda.ts';
export { esCalendario } from './calendarios.ts';
export { cargarCatalogo, type PublicacionCatalogo } from './carga.ts';
export {
  CLASIFICACION_CATALOGO_SHA256,
  type EvidenciaClasificacion,
  type IdiomaClasificado,
  idiomaClasificadoDelCurso,
  type MetadatosClasificados,
  metadatosClasificados,
  type NivelClasificado,
  type NivelCurso,
  type TextoClasificacion,
} from './clasificacion.ts';
export {
  CAMPOS_FILTRO,
  type ConsultaCatalogo,
  type ContextoConsulta,
  consultarCatalogo,
  type FiltrosCatalogo,
  idiomasDelCurso,
  proximaRevision,
} from './consulta.ts';
export type { CalendarioCatalogo, EntregaCatalogo, HechoCatalogo, OfertaCatalogo } from './contrato.ts';
export { CatalogoNoValido } from './contrato.ts';
export { leerCatalogo, ofertasVigentes } from './lectura.ts';
export { TEMAS_CURSOS, type TemaCurso, temasDelCurso } from './temas.ts';
export { antesDelLimitePublicado } from './vigencia.ts';
