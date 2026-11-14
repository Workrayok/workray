// Aísla la interfaz del Keeper (web/scripts/keeper/ui/) como las pruebas de los pasos aíslan el recorrido: el mismo
// DOM de contratos y los mismos dobles de la conversación y la barra (pruebas/web-recorrido-pasos/). El núcleo del
// Keeper no se carga: cada prueba pone el suyo con useKeeper (ui-keeper-double.ts).
import '../web-recorrido-pasos/aislar.ts';
import { registerHooks } from 'node:module';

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
