// Ventanas de peticiones en memoria, por cliente.
import { MS_POR_MINUTO } from '../comun/tiempo.ts';

/** Dice si un cliente puede hacer otra petición y la cuenta si puede. */
export type Limitador = (cliente: string) => boolean | Promise<boolean>;

/** Personas de un aula que salen a internet por la misma IP pública; también limita el servidor MCP. */
export const PERSONAS_POR_AULA = 30;
/** Ventana de las peticiones por red: diez minutos. */
export const VENTANA_LIMITADOR_MS = 10 * MS_POR_MINUTO;
/** Máximo por cliente cuando no se proporciona un límite específico. */
const PETICIONES_POR_DEFECTO = 60;
/**
 * Clientes distintos que recuerda cada limitador entre dos barridos. Un aula usa unas decenas; el tope solo frena a
 * quien estrena una clave por petición (rotando prefijos IPv6) para llenar la memoria de la instancia. Lleno incluso
 * tras barrer, el limitador rechaza a los clientes nuevos (falla cerrado) y sigue atendiendo a los que ya conoce.
 * Los barridos que fuerza un cliente nuevo están acotados por BARRIDOS_FORZADOS_POR_VENTANA.
 */
const MAX_CLIENTES_POR_LIMITADOR = 20_000;
/**
 * Con la memoria llena, cada barrido recorre todos los clientes recordados. Un cliente nuevo solo puede forzarlo diez
 * veces por ventana (una cada décima parte); entre tanto se le rechaza sin recorrer nada, para que rotar claves no
 * convierta cada petición en un recorrido completo.
 */
export const BARRIDOS_FORZADOS_POR_VENTANA = 10;

/**
 * Crea un limitador en memoria de ventana deslizante: como mucho `max` peticiones por cliente cada `ventanaMs`, y como
 * mucho `maxClientes` clientes recordados a la vez.
 *
 * @param max - Peticiones admitidas por cliente en cada ventana.
 * @param ventanaMs - La ventana, en milisegundos: finita y mayor que cero.
 * @param ahora - El reloj, en milisegundos de época.
 * @param maxClientes - Clientes distintos que caben en memoria; lleno tras barrer, se rechaza a los nuevos.
 * @returns El limitador: dice si la petición puede seguir y, si puede, la cuenta.
 * @throws {RangeError} Si la ventana no es finita y positiva: cero o NaN descartarían todas las marcas.
 */
export function crearLimitador(
  max: number = PETICIONES_POR_DEFECTO,
  ventanaMs: number = VENTANA_LIMITADOR_MS,
  ahora: () => number = () => Date.now(),
  maxClientes: number = MAX_CLIENTES_POR_LIMITADOR,
): Limitador {
  if (!Number.isFinite(ventanaMs) || ventanaMs <= 0) {
    throw new RangeError('La ventana del limitador debe ser finita y mayor que cero.');
  }
  // Para cada cliente, los instantes de sus peticiones admitidas dentro de la ventana.
  const marcasPorCliente = new Map<string, number[]>();
  let ultimoBarrido = ahora();
  let ultimoBarridoForzado = Number.NEGATIVE_INFINITY;
  // Olvida a los clientes sin peticiones recientes, para que no se queden en memoria.
  const barrer = (instante: number): void => {
    for (const [cliente, marcas] of marcasPorCliente) {
      if (!marcas.some((marca) => instante - marca < ventanaMs)) {
        marcasPorCliente.delete(cliente);
      }
    }
    ultimoBarrido = instante;
  };
  // Con la memoria llena, un cliente nuevo solo entra si un barrido libera hueco, y solo puede forzar uno por fracción
  // de ventana.
  const cabeOtroCliente = (instante: number): boolean => {
    if (marcasPorCliente.size < maxClientes) {
      return true;
    }
    if (instante - ultimoBarridoForzado < ventanaMs / BARRIDOS_FORZADOS_POR_VENTANA) {
      return false;
    }
    ultimoBarridoForzado = instante;
    barrer(instante);
    return marcasPorCliente.size < maxClientes;
  };
  return (cliente) => {
    const instante = ahora();
    if (instante - ultimoBarrido >= ventanaMs) {
      barrer(instante);
    }
    if (!(marcasPorCliente.has(cliente) || cabeOtroCliente(instante))) {
      return false;
    }
    const recientes = (marcasPorCliente.get(cliente) ?? []).filter((marca) => instante - marca < ventanaMs);
    const admitida = recientes.length < max;
    if (admitida) {
      recientes.push(instante);
    }
    marcasPorCliente.set(cliente, recientes);
    return admitida;
  };
}
