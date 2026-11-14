// Decide el idioma de la página antes del primer pintado y lo deja en <html data-idioma>, y pide ya su diccionario (el
// elegido; idiomas/cargar.js espera su carga cuando se necesitan los textos). El idioma es el que eligió la persona o,
// en su primera visita, el del primer idioma de su navegador: el catalán si empieza por «ca», el castellano si empieza
// por «es» y el inglés en cualquier otro caso. El HTML está escrito en castellano, así que sin JavaScript se lee en
// castellano. Con otro idioma, la página no se enseña
// (data-traduciendo, en base.css) hasta que scripts/idioma.js escribe sus textos, o se retira la marca al ejecutarse el
// temporizador programado para ESPERA_MAXIMA_MS, aunque el diccionario siga pendiente. Es un script clásico en head,
// como tema-inicial.js: decide el idioma antes de procesar el cuerpo de la página. El bloque evita que sus nombres
// queden en el ámbito global, que comparten todos los scripts clásicos.
{
  /**
   * La misma clave que usa idioma.js y los mismos idiomas que textos.js: un script clásico no puede usar imports
   * estáticos. Las pruebas de idioma inicial comprueban sus decisiones sin ejecutar el resto de la página.
   */
  const CLAVE_IDIOMA = 'faro-idioma';
  /** @type {readonly ('es' | 'ca' | 'en')[]} */
  const IDIOMAS = ['es', 'ca', 'en'];
  const IDIOMA_DE_PARTIDA = 'es';
  /** «ca», «ca-ES», «ca-ES-valencia»…: la etiqueta de idioma BCP 47 del catalán y sus variantes. */
  const CATALAN = /^ca(-|$)/i;
  /** «es», «es-ES», «es-419»…: la etiqueta de idioma BCP 47 del castellano y sus variantes. */
  const CASTELLANO = /^es(-|$)/i;
  /** El idioma de quien no tiene el catalán ni el castellano como primer idioma del navegador. */
  const IDIOMA_DE_FUERA = 'en';
  /** Plazo programado para retirar la ocultación si el intento de cargar los textos sigue pendiente. */
  const ESPERA_MAXIMA_MS = 1500;
  const raiz = document.documentElement;
  const origenDelGuion = document.currentScript?.getAttribute('src');
  const baseWeb = origenDelGuion ? new URL('../', new URL(origenDelGuion, document.baseURI)) : null;

  const idiomaElegido = () => {
    try {
      const guardado = localStorage.getItem(CLAVE_IDIOMA);
      return IDIOMAS.find((idioma) => idioma === guardado) ?? null;
    } catch {
      // Almacenamiento bloqueado (navegación privada estricta): se sigue al navegador.
      return null;
    }
  };
  /** @returns {'es' | 'ca' | 'en'} */
  const idiomaDelNavegador = () => {
    const primero = navigator.languages?.[0] ?? navigator.language ?? '';
    if (CATALAN.test(primero)) {
      return 'ca';
    }
    return CASTELLANO.test(primero) ? 'es' : IDIOMA_DE_FUERA;
  };

  /**
   * El manifiesto de cada idioma: el nombre y la descripción con que se instala Faro están en él, no en el HTML, y un
   * manifiesto solo puede declarar un idioma (`lang`). Todos tienen el mismo `id` y el mismo `start_url`, así que
   * para el sistema son la misma aplicación. Se apunta aquí, antes del primer pintado, porque el navegador lee el
   * manifiesto una sola vez por página; al cambiar de idioma lo reapunta scripts/idioma.js.
   * @type {Record<'es' | 'ca' | 'en', string>}
   */
  const MANIFIESTOS = { es: 'manifest.webmanifest', ca: 'manifest-ca.webmanifest', en: 'manifest-en.webmanifest' };
  /** @param {'es' | 'ca' | 'en'} idioma */
  const apuntarManifiesto = (idioma) => {
    if (baseWeb) {
      document.querySelector('link[rel=manifest]')?.setAttribute('href', new URL(MANIFIESTOS[idioma], baseWeb).href);
    }
  };

  /** Pide el diccionario del idioma elegido mientras se pinta la página, para que ya esté cuando se escriban textos.
   * @param {string} idioma
   */
  const precargarDiccionario = (idioma) => {
    if (!baseWeb) {
      return;
    }
    const mapa = document.querySelector('script[type="importmap"]');
    try {
      const integridad = JSON.parse(mapa?.textContent || '{}').integrity;
      if (!integridad || typeof integridad !== 'object' || Array.isArray(integridad)) {
        return;
      }
      // El diccionario es una entrada estable del paquete, en idiomas/<idioma>.js desde la raíz de la web.
      const destino = new URL(`idiomas/${idioma}.js`, baseWeb).href;
      const candidatas = Object.entries(integridad).flatMap(([ruta, huella]) => {
        const url = new URL(ruta, document.baseURI).href;
        return url === destino && typeof huella === 'string' && huella ? [{ url, huella }] : [];
      });
      if (candidatas.length !== 1 || !candidatas[0]) {
        return;
      }
      const enlace = document.createElement('link');
      enlace.rel = 'modulepreload';
      enlace.href = candidatas[0].url;
      enlace.integrity = candidatas[0].huella;
      document.head.append(enlace);
    } catch {
      // Sin un mapa verificable se omite la precarga; la carga ordinaria del idioma conserva su propia comprobación.
    }
  };

  const idioma = idiomaElegido() ?? idiomaDelNavegador();
  raiz.dataset.idioma = idioma;
  apuntarManifiesto(idioma);
  precargarDiccionario(idioma);
  if (idioma !== IDIOMA_DE_PARTIDA) {
    raiz.dataset.traduciendo = '';
    setTimeout(() => {
      delete raiz.dataset.traduciendo;
    }, ESPERA_MAXIMA_MS);
  }
}
