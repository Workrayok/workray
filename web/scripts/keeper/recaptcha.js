// The Trusted Types door for reCAPTCHA Enterprise, the App Check provider of the published site.
//
// The site enforces Trusted Types (require-trusted-types-for 'script'): a script address must come from a named
// policy. Two pieces of Google code assign one as a plain string, and neither can be changed:
//   - the App Check SDK loads https://www.google.com/recaptcha/enterprise.js?render=explicit
//     (loadReCAPTCHAEnterpriseScript in web/terceros/firebase/firebase-app-check.js);
//   - that loader then loads the versioned script, https://www.gstatic.com/recaptcha/releases/<version>/recaptcha__<language>.js.
// A browser routes such strings through the policy named "default", if there is one. This module creates it with a
// single rule: those two addresses, and nothing else. It converts no HTML and no script text, so every other string
// assignment to a sink still fails. The versioned script brings its own policy ("goog#html") for its frames.
// Both names are declared in the site's CSP (POLITICAS_DE_RECAPTCHA in src/plataforma/politica-de-contenidos.ts).
//
// It runs only on the cloud route, with the person's permission, right before App Check is initialized.

/** The address the App Check SDK gives the reCAPTCHA Enterprise loader. */
export const RECAPTCHA_LOADER = 'https://www.google.com/recaptcha/enterprise.js?render=explicit';
/** The versioned script the loader inserts: its release folder and its language change, nothing else. */
const RECAPTCHA_RELEASE =
  /^https:\/\/www\.gstatic\.com\/recaptcha\/releases\/[A-Za-z0-9_-]+\/recaptcha__[A-Za-z0-9_-]+\.js$/;

/**
 * Whether an address is one of the two reCAPTCHA scripts.
 * @param {string} address @returns {boolean}
 */
export function isRecaptchaScript(address) {
  return address === RECAPTCHA_LOADER || RECAPTCHA_RELEASE.test(address);
}

/**
 * The browser's Trusted Types factory, as far as this module uses it.
 * @typedef {{ createPolicy(name: string, rules: { createScriptURL(address: string): string | null }): unknown, defaultPolicy?: unknown }} PolicyFactory
 */

/**
 * Creates the default policy once. Without Trusted Types (Firefox, Safari) there is nothing to create: the CSP still
 * limits scripts to the reCAPTCHA paths. A default policy that already exists is this one, from an earlier call.
 * @param {typeof globalThis} [scope] the global object (tests)
 */
export function allowRecaptchaScripts(scope = globalThis) {
  const factory = /** @type {PolicyFactory | undefined} */ (
    /** @type {Record<string, unknown>} */ (scope).trustedTypes
  );
  if (typeof factory?.createPolicy !== 'function' || factory.defaultPolicy) {
    return;
  }
  // Returning null rejects the address: the browser blocks the assignment and reports it to the CSP.
  factory.createPolicy('default', { createScriptURL: (address) => (isRecaptchaScript(address) ? address : null) });
}
