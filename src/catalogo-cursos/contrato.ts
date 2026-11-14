// Contrato del recurso estático público admitido. No contiene ocultas o decisiones internas.
export const VERSION_CATALOGO = 4;
export const MAX_BYTES_CATALOGO = 33_554_432;
export const MAX_FILAS_CATALOGO = 100_000;
export const MAX_TEXTO_CATALOGO = 2_048;
export const MAX_IDIOMAS_CATALOGO = 50;
export const CAMPOS_SIN_PROYECCION = ['acceso_fundae', 'marca_comercial', 'nivel_entrada', 'nivel_salida'] as const;
export const CAMPOS_CALENDARIO = ['calendario_matricula', 'calendario_formacion', 'calendario_aula'] as const;
export const CAMPOS_HECHOS = [
  'idiomas_declarados',
  'idiomas_material_observado',
  'modalidad',
  'sincronia',
  'horas_publicadas',
  'coste_formacion_tipo',
  'coste_formacion',
  'certificado_gratuito',
  'coste_certificado',
  'coste_practicas',
  'requiere_registro_previo',
  'requisitos_publicados',
  ...CAMPOS_SIN_PROYECCION,
  ...CAMPOS_CALENDARIO,
] as const;
export type CampoHecho = (typeof CAMPOS_HECHOS)[number];
export const MOTIVOS_HECHO = [
  'conocido',
  'no_consta_en_evidencia',
  'no_interpretable',
  'sin_soporte_de_campo',
  'texto_no_redistribuido',
  'declaraciones_contradictorias',
] as const;
export const ALCANCES_HECHO = ['unidad', 'edicion', 'declaracion_general', 'material_observado'] as const;
export const MODALIDADES = ['en-linea', 'presencial', 'mixta'] as const;
export const SINCRONIAS = ['asincrona', 'sincrona', 'mixta'] as const;
export const COSTES = [
  'gratis_formacion',
  'gratis_parcial',
  'gratis_parcial_temporal',
  'contenido_gratuito_practicas_por_confirmar',
  'de_pago',
] as const;

export interface PeriodoCalendario {
  readonly inicio: string | null;
  readonly fin: string | null;
}
export type CalendarioCatalogo =
  | (PeriodoCalendario & { readonly tipo: 'matricula' | 'periodo-formativo' | 'ventana-acceso' })
  | { readonly tipo: 'sesiones'; readonly sesiones: readonly PeriodoCalendario[] };

export interface HechoCatalogo {
  readonly valor: string | number | boolean | readonly string[] | CalendarioCatalogo | null;
  readonly motivo: (typeof MOTIVOS_HECHO)[number];
  readonly unidad: 'h' | null;
  readonly moneda: string | null;
  readonly alcance: (typeof ALCANCES_HECHO)[number];
  readonly vigencia?: { readonly comprobado_el: string };
}
export type HechosCatalogo = Readonly<Record<CampoHecho, HechoCatalogo>>;
export interface ReferenciaCatalogo {
  readonly url: string;
  readonly sha256: string;
  readonly fecha_referencia: string;
  readonly alcance: 'entidad';
  readonly naturaleza_fecha: 'no_acreditada' | 'declarada_historica' | 'recepcion_conservada';
  readonly naturaleza_documento: 'no_acreditada' | 'derivado_negocio';
}
export interface ProveedorCatalogo {
  readonly id: string;
  readonly nombre: string;
}
export interface OfertaCatalogo {
  readonly unidad: {
    readonly tipo: 'recurso' | 'edicion';
    readonly id: string;
    readonly programa_id: string;
  };
  readonly proveedor_id: string;
  readonly titulo_programa: string;
  readonly tipo_unidad: string;
  readonly url: string;
  readonly hechos: HechosCatalogo;
  readonly referencias: readonly ReferenciaCatalogo[];
  readonly comprobado_el: string;
  /** Límite publicado aplicable más próximo; null si la fuente no publica ninguno. */
  readonly cierra_el: string | null;
  /**
   * Última revisión en que el enlace no respondió como se esperaba (UTC); null si no hubo incidencia. Solo avisa:
   * la oferta se sigue mostrando con su enlace.
   */
  readonly incidencia_enlace_el: string | null;
  readonly corte_evaluacion_utc: string;
}
export interface EntregaCatalogo {
  readonly schema_version: typeof VERSION_CATALOGO;
  readonly corte_proyeccion_utc: string;
  readonly revision: string;
  readonly derechos: {
    readonly alcance: 'indices_y_hechos_estructurados';
    readonly licencia_contenidos: null;
    readonly redistribuye_contenidos: false;
  };
  readonly proveedores: readonly ProveedorCatalogo[];
  readonly ofertas: readonly OfertaCatalogo[];
  readonly cobertura: Readonly<Record<'recurso' | 'edicion', number>>;
}
/** Solo la composición de una entrega admitida suministra esta referencia de bytes. */
export interface ReferenciaEntregaCatalogo {
  readonly sha256: string;
  readonly bytes: number;
  readonly revision: string;
}
export class CatalogoNoValido extends Error {}
