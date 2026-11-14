// La persona elige, o deja para otro momento, un certificado relacionado que constaba en su informe.
import { crear } from '../../dom.js';
import { escribir, escribirAtributo } from '../../idioma.js';
import { conVersiones } from '../../textos.js';

/** @import { AcreditacionPlan, IdiomaPlan } from './contrato.js' */
const TEXTOS = {
  titulo: {
    es: '¿Quieres incluir una acreditación relacionada?',
    ca: 'Vols incloure una acreditació relacionada?',
    en: 'Do you want to include a related accreditation?',
  },
  ayuda: {
    es: 'Consulta los requisitos y solicita orientación. La agencia evalúa las competencias.',
    ca: 'Consulta els requisits i demana orientació. L’agència avalua les competències.',
    en: 'Check the requirements and ask for guidance. The agency assesses the skills.',
  },
  ocupacion: {
    es: 'Relacionada con tu ocupación',
    ca: 'Relacionada amb la teva ocupació',
    en: 'Related to your occupation',
  },
  grupo: { es: 'Relacionada con tu grupo', ca: 'Relacionada amb el teu grup', en: 'Related to your group' },
  codigo: { es: 'Código', ca: 'Codi', en: 'Code' },
  omitir: { es: 'Ahora no', ca: 'Ara no', en: 'Not now' },
  tramite: { es: 'Consultar el trámite oficial', ca: 'Consultar el tràmit oficial', en: 'See the official procedure' },
};
/** Los nombres de los certificados son oficiales y no tienen versión inglesa: en inglés llegan en castellano. */
const IDIOMA_DEL_NOMBRE = { es: 'es', ca: 'ca', en: 'es' };
/** @param {keyof typeof TEXTOS} clave */
const t = (clave) => conVersiones(TEXTOS[clave]);
/** @param {string} direccion */
function tramiteOficial(direccion) {
  try {
    const url = new URL(direccion);
    return (
      url.protocol === 'https:' &&
      url.hostname === 'tramits.gencat.cat' &&
      !url.username &&
      !url.password &&
      url.pathname.endsWith('/21900_Acreditat')
    );
  } catch {
    return false;
  }
}
/** @param {AcreditacionPlan} opcion @param {(valor:AcreditacionPlan|null)=>void} terminar */
function tarjeta(opcion, terminar) {
  const codigo = escribir(
    crear('span', { className: 'rc-acreditacion-codigo' }),
    conVersiones({
      es: `${TEXTOS.codigo.es}: ${opcion.codigo}`,
      ca: `${TEXTOS.codigo.ca}: ${opcion.codigo}`,
      en: `${TEXTOS.codigo.en}: ${opcion.codigo}`,
    }),
  );
  const contenido = crear(
    'span',
    { className: 'rc-acreditacion-contenido' },
    crear('span', {
      className: 'rc-acreditacion-nombre',
      lang: IDIOMA_DEL_NOMBRE[opcion.idioma],
      textContent: opcion.nombre,
    }),
    codigo,
    escribir(crear('span', { className: 'rc-acreditacion-relacion' }), t(opcion.relacion)),
  );
  const boton = crear(
    'button',
    { type: 'button', className: 'rc-acreditacion-opcion' },
    contenido,
    crear('span', { className: 'rc-acreditacion-flecha', ariaHidden: 'true', textContent: '→' }),
  );
  boton.addEventListener('click', () => terminar(opcion));
  return boton;
}
/** @param {AcreditacionPlan[]} opciones @param {IdiomaPlan} _idioma @param {AbortSignal} signal */
export function crearEleccionAcreditacion(opciones, _idioma, signal) {
  const nodo = crear('section', { className: 'rc-acreditaciones' });
  escribirAtributo(nodo, 'aria-label', t('titulo'));
  const titulo = escribir(crear('h3', { tabIndex: -1 }), t('titulo'));
  nodo.append(titulo, escribir(crear('p'), t('ayuda')));
  /** @type {(valor:AcreditacionPlan|null)=>void} */ let resolver = () => {};
  /** @type {Promise<AcreditacionPlan|null>} */
  const respuesta = new Promise((resolve) => {
    resolver = resolve;
  });
  let terminada = false;
  /** @param {AcreditacionPlan|null} valor */
  const terminar = (valor) => {
    if (terminada) {
      return;
    }
    terminada = true;
    signal.removeEventListener('abort', cancelar);
    nodo.remove();
    resolver(valor);
  };
  const cancelar = () => terminar(null);
  for (const opcion of opciones) {
    nodo.append(tarjeta(opcion, terminar));
  }
  const acciones = crear('div', { className: 'rc-acreditacion-acciones' });
  const omitir = escribir(crear('button', { type: 'button', className: 'rc-boton-secundario' }), t('omitir'));
  omitir.addEventListener('click', () => terminar(null));
  acciones.append(omitir);
  const tramite = opciones[0]?.tramite;
  if (tramite && tramiteOficial(tramite)) {
    acciones.append(
      escribir(crear('a', { href: tramite, target: '_blank', rel: 'noopener noreferrer' }), t('tramite')),
    );
  }
  nodo.append(acciones);
  if (signal.aborted) {
    cancelar();
  } else {
    signal.addEventListener('abort', cancelar, { once: true });
  }
  return { nodo, titulo, respuesta };
}
