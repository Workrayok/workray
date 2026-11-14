// Presentación de las tarjetas finales; las acciones conservan sus controles y comportamientos.
import { crear } from '../dom.js';
import { escribir } from '../idioma.js';
import { conVersiones } from '../textos.js';

/** La sigla de la inteligencia artificial en la portada del informe: cambia con el idioma. */
const SIGLA_IA = conVersiones({ es: 'IA', ca: 'IA', en: 'AI' });
const EDICION = {
  informe: conVersiones({ es: 'Trabajo e IA', ca: 'Feina i IA', en: 'Work and AI' }),
  plan: conVersiones({ es: 'Aprendizaje', ca: 'Aprenentatge', en: 'Learning' }),
};

/** Añade una portada decorativa a una tarjeta del documento real.
 * @param {HTMLElement} tarjeta @param {'informe'|'plan'} tipo */
export function presentarDocumento(tarjeta, tipo) {
  tarjeta.classList.add('rc-documento-entrega');
  tarjeta.querySelector('.rc-doc-vista')?.remove();
  tarjeta.querySelector('.rc-doc-icono')?.remove();
  tarjeta
    .querySelector('.rc-doc-cabeza')
    ?.prepend(
      crear('span', { className: 'rc-doc-numero', textContent: tipo === 'informe' ? '01' : '02', ariaHidden: 'true' }),
    );
  tarjeta.prepend(
    crear(
      'div',
      { className: `rc-doc-portada rc-doc-portada-${tipo}`, ariaHidden: 'true' },
      crear('span', { className: 'rc-doc-marca', textContent: 'LIGHT\u200bKEEPER' }),
      tipo === 'informe'
        ? escribir(crear('span', { className: 'rc-doc-signo' }), SIGLA_IA)
        : crear('span', { className: 'rc-doc-signo', textContent: '+' }),
      escribir(crear('span', { className: 'rc-doc-edicion' }), EDICION[tipo]),
    ),
  );
  return tarjeta;
}
