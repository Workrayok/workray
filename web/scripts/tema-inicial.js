// Pone el tema en <html> antes del primer pintado, para que la página no parpadee al cargar.
// Es uno de los dos scripts clásicos, junto con idioma-inicial.js: va en <head> sin defer, antes de los módulos.
// Si la persona no ha elegido tema, sigue al del sistema también cuando este cambia.
// El bloque evita que sus nombres queden en el ámbito global, que comparten todos los scripts clásicos.
{
  /** La misma clave y los mismos temas que tema.js: un script clásico no puede importar. La prueba
   * pruebas/web-controles/controles.test.js exige que las copias coincidan. */
  const CLAVE_TEMA = 'faro-tema';
  const TEMAS = ['claro', 'oscuro'];
  const sistemaOscuro = matchMedia('(prefers-color-scheme: dark)');

  const temaElegido = () => {
    try {
      const guardado = localStorage.getItem(CLAVE_TEMA);
      return guardado !== null && TEMAS.includes(guardado) ? guardado : null;
    } catch {
      // Almacenamiento bloqueado (navegación privada estricta): se sigue al sistema.
      return null;
    }
  };
  const temaDelSistema = () => (sistemaOscuro.matches ? 'oscuro' : 'claro');

  document.documentElement.dataset.tema = temaElegido() ?? temaDelSistema();
  sistemaOscuro.addEventListener('change', () => {
    if (!temaElegido()) {
      document.documentElement.dataset.tema = temaDelSistema();
    }
  });
}
