// Campos del informe publicados por REST. Es una descripción parcial de salida, no una guarda de entrada.

import { VERSION_INFORME } from '../dominio/tipos-informe.ts';
import { VERSION_INFORME_BREVE } from '../dominio/tipos-informe-breve.ts';
import { ESQUEMA_FORMACION_RELACIONADA, type EsquemaDeSalida } from './esquemas-formacion.ts';

/** Una tarea sin nota puede identificar el descarte de una estimación interna inválida. */
export const ESQUEMA_TAREA_INFORME: EsquemaDeSalida = {
  type: 'object',
  required: ['valor'],
  properties: {
    valor: { type: ['number', 'null'] },
    motivoSinNota: {
      type: 'string',
      enum: ['estimacion-no-disponible'],
      description:
        'Solo con valor null tras descartar una estimación interna inválida. La tarea se conserva sin nota; en las demás tareas sin nota se omite.',
    },
  },
  oneOf: [
    { required: ['motivoSinNota'], properties: { valor: { type: 'null' } } },
    { not: { required: ['motivoSinNota'] } },
  ],
};

/** Versión, tareas y formación: los campos que describe OpenAPI; admite los demás campos del informe. */
export const ESQUEMA_INFORME_SERIALIZADO: EsquemaDeSalida = {
  type: 'object',
  required: ['version', 'tareas', 'formacion'],
  properties: {
    version: { type: 'integer', enum: [VERSION_INFORME] },
    tareas: { type: 'array', items: ESQUEMA_TAREA_INFORME },
    formacion: ESQUEMA_FORMACION_RELACIONADA,
  },
};

/** Procedencia de las sumas: no afirma deduplicación de personas entre grupos. */
const GRUPOS_CNO: EsquemaDeSalida = {
  type: 'array',
  minItems: 1,
  items: { type: 'string', pattern: '^\\d{4}$' },
};

/** Recuentos de poblaciones distintas, con periodo común; su cociente puede superar uno. */
const COMPARACION_CONTRATACION_DEMANDA: EsquemaDeSalida = {
  type: ['object', 'null'],
  description:
    'Suma de recuentos por los grupos CNO indicados; no acredita personas únicas ni una tasa de colocación. Null si faltan recuentos comparables del mismo periodo.',
  additionalProperties: false,
  required: [
    'gruposCno',
    'personasContratadas',
    'personasDemandantes',
    'contratadasPorDemandante',
    'anteriorContratadasPorDemandante',
    'variacion',
    'direccion',
    'periodo',
  ],
  properties: {
    gruposCno: GRUPOS_CNO,
    personasContratadas: { type: 'integer', minimum: 0 },
    personasDemandantes: { type: 'integer', minimum: 1 },
    contratadasPorDemandante: {
      type: 'number',
      minimum: 0,
      description: 'Cociente de recuentos, sin redondear ni limitar a uno; no es probabilidad individual.',
    },
    anteriorContratadasPorDemandante: { type: ['number', 'null'], minimum: 0 },
    variacion: {
      type: ['number', 'null'],
      description: 'Variación anual del cociente, en porcentaje; null si no se reconstruye el periodo anterior.',
    },
    direccion: { type: 'string', enum: ['sube', 'baja', 'estable', 'sin-dato'] },
    periodo: { type: 'string', minLength: 1 },
  },
};

/** Descripción parcial del breve: versión propia y campos de mercado cuya semántica requiere preservar. */
export const ESQUEMA_INFORME_BREVE: EsquemaDeSalida = {
  type: 'object',
  required: ['version', 'mercado'],
  properties: {
    version: { type: 'integer', enum: [VERSION_INFORME_BREVE] },
    mercado: {
      type: 'object',
      required: ['comparacionContratacionDemanda'],
      properties: {
        comparacionContratacionDemanda: COMPARACION_CONTRATACION_DEMANDA,
        contratacion: {
          type: ['object', 'null'],
          required: ['gruposCno', 'personas'],
          description:
            'Suma de los recuentos de personas contratadas por grupo; no acredita personas únicas entre grupos.',
          properties: { gruposCno: GRUPOS_CNO, personas: { type: 'integer', minimum: 0 } },
        },
      },
    },
  },
};
