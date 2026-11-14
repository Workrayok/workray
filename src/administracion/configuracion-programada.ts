/** Activación expresa privada: solo el disparador interno lee esta configuración, nunca las peticiones web. */
import type { VariablesDelEntorno } from '../comun/entorno.ts';

export interface ConfiguracionProgramada {
  readonly version: 1;
  readonly habilitada: boolean;
  /** UTC, un único minuto diario, sin abreviaturas ni normalización. */
  readonly cron: string;
}
const MAX_CONFIGURACION_BYTES = 1_024;
const CRON_DIARIO = /^(?:0|[1-9]|[1-5][0-9]) (?:0|[1-9]|1[0-9]|2[0-3]) \* \* \*$/;
const ERROR = 'Configuración de actualización programada no válida';

export function leerCronDiario(entrada: unknown): string {
  if (typeof entrada !== 'string' || !CRON_DIARIO.test(entrada)) {
    throw new Error(ERROR);
  }
  return entrada;
}
export function configuracionProgramadaDelEntorno(variables: VariablesDelEntorno): ConfiguracionProgramada | undefined {
  const texto = variables.FARO_ACTUALIZACION_PROGRAMADA;
  if (texto === undefined) {
    return undefined;
  }
  if (new TextEncoder().encode(texto).byteLength > MAX_CONFIGURACION_BYTES) {
    throw new Error(ERROR);
  }
  let entrada: unknown;
  try {
    entrada = JSON.parse(texto);
  } catch {
    throw new Error(ERROR);
  }
  if (
    entrada === null ||
    typeof entrada !== 'object' ||
    Array.isArray(entrada) ||
    Object.keys(entrada).sort().join(',') !== 'cron,habilitada,version'
  ) {
    throw new Error(ERROR);
  }
  const o = entrada as Record<string, unknown>;
  if (o.version !== 1 || typeof o.habilitada !== 'boolean') {
    throw new Error(ERROR);
  }
  return Object.freeze({ version: 1, habilitada: o.habilitada, cron: leerCronDiario(o.cron) });
}
/** Captura inmutable sin validar ni preparar otra capacidad durante fetch. */
export function configuracionProgramadaDiferida(
  variables: VariablesDelEntorno,
): (() => ConfiguracionProgramada | undefined) | undefined {
  if (variables.FARO_ACTUALIZACION_PROGRAMADA === undefined) {
    return undefined;
  }
  const capturadas = Object.freeze({ FARO_ACTUALIZACION_PROGRAMADA: variables.FARO_ACTUALIZACION_PROGRAMADA });
  return () => configuracionProgramadaDelEntorno(capturadas);
}
