// La búsqueda de la barra del panel: filtra los apartados de la navegación lateral por su nombre, en el idioma en
// curso, sin distinguir mayúsculas ni acentos. Un grupo se ve si su nombre o alguno de sus apartados coincide, y
// entonces se abre. Es todo lo que busca: no hay datos detrás que consultar.

/**
 * Un texto preparado para comparar: sin acentos, en minúsculas y sin espacios en los extremos.
 * @param {string} texto El texto.
 * @returns {string} El texto normalizado.
 */
export function normalizar(texto) {
  return texto.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase().trim();
}

/**
 * Si el nombre de un apartado contiene lo buscado. Una búsqueda vacía coincide con todo.
 * @param {string} nombre El nombre del apartado.
 * @param {string} consulta Lo que se busca.
 * @returns {boolean} true si coincide.
 */
export function coincide(nombre, consulta) {
  return normalizar(nombre).includes(normalizar(consulta));
}

/**
 * Los elementos de `raiz` que casan con `selector`, solo los HTMLElement.
 * @param {ParentNode | null | undefined} raiz Dónde buscar.
 * @param {string} selector El selector.
 * @returns {HTMLElement[]} Los elementos.
 */
function elementos(raiz, selector) {
  return [...(raiz?.querySelectorAll(selector) ?? [])].filter((nodo) => nodo instanceof HTMLElement);
}

/**
 * Los apartados de un grupo de la navegación lateral.
 * @param {HTMLElement} grupo El botón del grupo (data-grupo).
 * @returns {HTMLElement[]} Sus apartados (data-ir).
 */
function apartadosDe(grupo) {
  return elementos(document.querySelector(`.pm-sub[data-de="${grupo.dataset.grupo}"]`), '.pm-nav[data-ir]');
}

/**
 * Abre o cierra un grupo de la navegación lateral.
 * @param {HTMLElement} boton El botón del grupo (data-grupo).
 * @param {boolean} abierto Si se abre.
 * @returns {void}
 */
export function abrirGrupo(boton, abierto) {
  boton.setAttribute('aria-expanded', String(abierto));
  const sub = document.querySelector(`.pm-sub[data-de="${boton.dataset.grupo}"]`);
  if (sub instanceof HTMLElement) {
    sub.hidden = !abierto;
  }
}

/**
 * Enseña un grupo si coincide su nombre (y entonces todos sus apartados) o alguno de sus apartados, y lo abre.
 * @param {HTMLElement} grupo El botón del grupo.
 * @param {string} consulta Lo que se busca, no vacío.
 * @returns {void}
 */
function filtrarGrupo(grupo, consulta) {
  const apartados = apartadosDe(grupo);
  if (coincide(grupo.textContent ?? '', consulta)) {
    for (const apartado of apartados) {
      apartado.hidden = false;
    }
  }
  grupo.hidden = apartados.every((apartado) => apartado.hidden);
  if (!grupo.hidden) {
    abrirGrupo(grupo, true);
  }
}

/**
 * Filtra la navegación lateral. Sin búsqueda, todo vuelve a verse y los grupos se quedan como estén.
 * @param {HTMLElement} lateral La navegación lateral.
 * @param {string} consulta Lo que se busca.
 * @returns {HTMLElement | null} El primer apartado que se ve, para ir a él con Intro.
 */
export function filtrarNavegacion(lateral, consulta) {
  const buscando = normalizar(consulta) !== '';
  const apartados = elementos(lateral, '.pm-nav[data-ir]');
  for (const apartado of apartados) {
    apartado.hidden = !coincide(apartado.textContent ?? '', consulta);
  }
  for (const grupo of elementos(lateral, '.pm-nav[data-grupo]')) {
    if (buscando) {
      filtrarGrupo(grupo, consulta);
    } else {
      grupo.hidden = false;
    }
  }
  for (const separador of elementos(lateral, '.pm-sep')) {
    separador.hidden = buscando;
  }
  const visibles = apartados.filter((apartado) => !apartado.hidden);
  for (const vacio of elementos(lateral, '.pm-buscar-vacio')) {
    vacio.hidden = visibles.length > 0;
  }
  return visibles[0] ?? null;
}
