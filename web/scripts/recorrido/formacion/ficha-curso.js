// Detalle opcional de lo que la ficha oficial declara; no completa ausencias.
import { crear } from '../../dom.js';
import { escribir } from '../../idioma.js';
import { conVersiones } from '../../textos.js';

/** @import { OpcionPlan } from '../../../../src/seleccion-formacion/contrato.ts' */
/** @param {OpcionPlan['aprendizaje']} ficha @returns {HTMLElement|null} */
export function detalleDeFicha(ficha) {
  if (!ficha) {
    return null;
  }
  const objetivos = ficha.aprendizaje.afirmaciones.filter(
    (a) => a.dimension === 'resultado_previsto' && a.origen === 'extraccion_oficial' && a.descripcion,
  );
  if (!objetivos.length) {
    return null;
  }
  const detalle = crear('details', { className: 'rc-ficha-curso' });
  detalle.append(
    escribir(
      crear('summary'),
      conVersiones({
        es: 'Ver objetivos de la ficha',
        ca: 'Veure objectius de la fitxa',
        en: 'See the course objectives',
      }),
    ),
  );
  const lista = crear('ul', {}, ...objetivos.map((a) => crear('li', { textContent: a.descripcion ?? '' })));
  if (ficha.idioma_ficha) {
    lista.lang = ficha.idioma_ficha;
  }
  detalle.append(lista);
  return detalle;
}
