// Contrato del enlace de servicio (binding) privado CURSOS: una petición JSON por consulta factual. Cada petición se
// basta sola; los filtros pertenecen al contrato compartido y el principal no carga el motor de Cursos.

import type { MotivoSinMotor } from '../motor-de-cursos.ts';
import { esOperacion, type NombreDeOperacion } from '../operaciones-de-cursos.ts';

/** La dirección de las peticiones al Worker de Cursos: un enlace de servicio no sale a la red, el nombre no se resuelve. */
export const DIRECCION_DE_CURSOS = 'https://cursos.faro.interno/operar';

/** Lo que el Worker principal pide al de Cursos. */
export interface PeticionACursos {
  readonly tipo: 'operacion';
  readonly nombre: NombreDeOperacion;
  readonly argumentos: readonly unknown[];
}

/** Lo que responde el Worker de Cursos: el valor, o por qué no hay motor (sin datos de la persona). */
export type RespuestaDeCursos =
  | { readonly ok: true; readonly valor: unknown }
  | { readonly ok: false; readonly motivo: MotivoSinMotor; readonly detalle: string };

/**
 * Lee una petición al Worker de Cursos.
 *
 * @param valor - El cuerpo, ya leído como JSON.
 * @returns La petición, o null si no tiene la forma esperada.
 */
export function leerPeticionACursos(valor: unknown): PeticionACursos | null {
  if (typeof valor !== 'object' || valor === null) {
    return null;
  }
  const { tipo, nombre, argumentos } = valor as Record<string, unknown>;
  if (tipo === 'operacion' && esOperacion(nombre) && Array.isArray(argumentos)) {
    return { tipo, nombre, argumentos };
  }
  return null;
}

/**
 * Lee una respuesta del Worker de Cursos.
 *
 * @param valor - El cuerpo, ya leído como JSON.
 * @returns La respuesta, o null si no tiene la forma esperada.
 */
export function leerRespuestaDeCursos(valor: unknown): RespuestaDeCursos | null {
  if (typeof valor !== 'object' || valor === null) {
    return null;
  }
  const { ok, valor: dado, motivo, detalle } = valor as Record<string, unknown>;
  if (ok === true && Object.hasOwn(valor, 'valor')) {
    return { ok, valor: dado };
  }
  if (
    ok === false &&
    (motivo === 'ausente' || motivo === 'averiado' || motivo === 'bloqueado') &&
    typeof detalle === 'string'
  ) {
    return { ok, motivo, detalle };
  }
  return null;
}
