// The last step before any text may leave the device: removing the personal data Lightkeeper recognizes (emails,
// phone numbers, identity documents, bank accounts, addresses, names where there is no doubt). It is the same
// function the engine applies to every story (src/seguridad/privacidad.ts), loaded here from the engine's compiled
// build exactly as web/scripts/recorrido/minimizar.js loads it.
//
// It fails closed: if the cleaner cannot be loaded, `scrubForCloud` rejects and the caller must not send the text.
// The Keeper then answers on the device alone, or not at all.

/**
 * The address of the compiled cleaner. It is held in a constant, not written inside import(), because the file is
 * produced by the build: a literal specifier would make the type check look for a file that does not exist yet.
 * The build declares it in its closed list of computed imports.
 */
const PRIVACY_MODULE = new URL('../../motor/src/seguridad/privacidad.js', import.meta.url).href;

/**
 * A text without the personal data that was recognized, and how many items were removed.
 * @typedef {{ text: string, removed: number }} Scrubbed
 */
/**
 * The engine's cleaner: `limpiarDatosPersonales` of src/seguridad/privacidad.ts.
 * @typedef {(text: string) => { texto: string, eliminados: number }} Cleaner
 */

/** The cleaner could not be loaded, or is not what the Keeper expects: nothing may be sent. */
export class ScrubberUnavailable extends Error {
  /** @param {unknown} [cause] */
  constructor(cause) {
    super('The personal-data cleaner is not available, so no text can be sent to the cloud.', { cause });
    this.name = 'ScrubberUnavailable';
  }
}

/**
 * The cleaner exported by the engine build. What is imported arrives untyped and is checked before use.
 * @param {Record<string, unknown>} module @returns {Cleaner}
 */
function cleanerOf(module) {
  const { limpiarDatosPersonales } = module;
  if (typeof limpiarDatosPersonales !== 'function') {
    throw new ScrubberUnavailable();
  }
  return /** @type {Cleaner} */ (limpiarDatosPersonales);
}

/**
 * Builds the scrubber around a way of loading the cleaner. The cleaner is loaded once, on first use; a failed load
 * is not remembered, so the next cloud task tries again.
 * @param {() => Promise<Record<string, unknown>>} [load]
 * @returns {(text: string) => Promise<Scrubbed>} rejects with ScrubberUnavailable
 */
export function createScrubber(load = () => import(PRIVACY_MODULE)) {
  /** @type {Promise<Cleaner> | null} */
  let cleaner = null;
  return async (text) => {
    cleaner ??= load().then(cleanerOf);
    try {
      const { texto, eliminados } = (await cleaner)(text);
      if (typeof texto !== 'string') {
        throw new ScrubberUnavailable();
      }
      return { text: texto, removed: Number(eliminados) || 0 };
    } catch (error) {
      cleaner = null;
      throw error instanceof ScrubberUnavailable ? error : new ScrubberUnavailable(error);
    }
  };
}

/** Removes the recognized personal data from a text that is about to be sent to the cloud. */
export const scrubForCloud = createScrubber();
