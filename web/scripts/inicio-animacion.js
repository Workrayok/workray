// Sin este módulo, imagen y textos son visibles; la animación de la apertura arranca, una sola vez, cuando carga la
// foto (o cuando falla, para no dejar el texto escondido).
if (document.documentElement.classList.contains('inicio-permitido')) {
  const imagen = /** @type {HTMLImageElement | null} */ (document.querySelector('.apertura-imagen img'));
  const abrir = () => {
    if (!document.documentElement.classList.contains('inicio-esperar')) {
      return;
    }
    document.documentElement.classList.remove('inicio-esperar');
    document.documentElement.classList.add('inicio-abrir');
  };
  if (!imagen || imagen.complete) {
    abrir();
  } else {
    imagen.addEventListener('load', abrir, { once: true });
    imagen.addEventListener('error', abrir, { once: true });
  }
}
