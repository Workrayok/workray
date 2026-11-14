// Aísla la interfaz del Keeper (web/scripts/keeper/ui/) como las pruebas de los pasos aíslan el recorrido: el mismo
// DOM de contratos y los mismos dobles de la conversación y la barra (pruebas/web-recorrido-pasos/). El núcleo del
// Keeper no se carga: cada prueba pone el suyo con useKeeper (ui-keeper-double.ts).
import '../web-recorrido-pasos/aislar.ts';
import { registerHooks } from 'node:module';
import { after } from 'node:test';

/** Las fronteras del recorrido que la interfaz del Keeper usa y aquí son dobles. */
const DOBLES = new Set(['conversacion.js', 'compositor.js', 'navegacion.js']);
const DEL_RECORRIDO = '../../recorrido/';

registerHooks({
  resolve(spec, contexto, siguiente) {
    const deLaInterfaz = contexto.parentURL?.includes('/web/scripts/keeper/ui/');
    if (deLaInterfaz && spec.startsWith(DEL_RECORRIDO) && DOBLES.has(spec.slice(DEL_RECORRIDO.length))) {
      return { url: new URL('../web-recorrido-pasos/interfaz-doble.ts', import.meta.url).href, shortCircuit: true };
    }
    return siguiente(spec, contexto);
  },
});

const HEXADECIMAL = 16;

/** Si un carácter va escapado en hexadecimal: los de control y la cifra con que empieza el identificador. */
function vaEnHexadecimal(caracter: string, posicion: number, caracteres: readonly string[]): boolean {
  const control = caracter <= '\u001f' || caracter === '\u007f';
  return control || (/\d/u.test(caracter) && (posicion === 0 || (posicion === 1 && caracteres[0] === '-')));
}

/** Un carácter de un identificador, como lo serializa el CSSOM. */
function escaparCaracter(caracter: string, posicion: number, caracteres: readonly string[]): string {
  if (caracter === '\0') {
    return '�';
  }
  if (vaEnHexadecimal(caracter, posicion, caracteres)) {
    return `\\${(caracter.codePointAt(0) ?? 0).toString(HEXADECIMAL)} `;
  }
  if (caracter === '-' && caracteres.length === 1) {
    return '\\-';
  }
  return caracter >= '\u0080' || /[\w-]/u.test(caracter) ? caracter : `\\${caracter}`;
}

/**
 * `CSS.escape` del CSSOM, que paso-tareas.js usa para buscar una tarea por su id (enfocarTiempoDe). El DOM de contratos
 * no lo trae; esta es la regla de la especificación (https://drafts.csswg.org/cssom/#serialize-an-identifier).
 */
function escaparIdentificador(valor: string): string {
  return [...String(valor)].map(escaparCaracter).join('');
}

const cssAnterior = Object.getOwnPropertyDescriptor(globalThis, 'CSS');
if (!cssAnterior) {
  Object.defineProperty(globalThis, 'CSS', { configurable: true, value: { escape: escaparIdentificador } });
  after(() => {
    Reflect.deleteProperty(globalThis, 'CSS');
  });
}
