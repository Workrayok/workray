// The Firebase configuration of this deployment, read from `keeper.config.json` on the site's own origin. The file
// is not versioned (web/keeper.config.example.json is): each deployment brings its own Firebase project. Without it
// the cloud is "not configured" and the Keeper works on the device only, which needs no Firebase project at all.
//
// App Check has two explicit modes, and the file says which one applies:
//   - local development: `appCheckDebugToken`, the debug token registered in the Firebase console. It stays on the
//     developer's machine: the publishable build replaces the file (herramientas/web/alojamiento-firebase.ts).
//   - the published site: `appCheckSiteKey`, the public reCAPTCHA Enterprise site key of the deployment.
// A debug token wins when both are present, so a local copy never needs reCAPTCHA (which refuses localhost).
//
// Reading the file is a same-origin request. Nothing here contacts Google.

/**
 * The Firebase web app configuration, as the Firebase console gives it. The SDK requires these three fields; the
 * rest (authDomain, storageBucket…) is passed through untouched.
 * @typedef {{ apiKey: string, projectId: string, appId: string } & Record<string, unknown>} FirebaseOptions
 */
/**
 * @typedef {Object} KeeperConfig
 * @property {FirebaseOptions} firebase
 * @property {string} [appCheckDebugToken] Local development: the App Check debug token registered in the console.
 * @property {string} [appCheckSiteKey] The published site: the reCAPTCHA Enterprise site key of App Check.
 */

const CONFIG_URL = new URL('../../keeper.config.json', import.meta.url);

/** The load in progress or done. A failed load is forgotten, so the next question about the state tries again. */
/** @type {Promise<KeeperConfig | null> | null} */
let loading = null;

/**
 * A real value: a non-empty string that is not one of the `<placeholders>` of the example file. The Hosting build
 * reads the same file with the same rule (herramientas/web/alojamiento-firebase.ts).
 * @param {unknown} value @returns {value is string}
 */
export function filled(value) {
  return typeof value === 'string' && value.trim() !== '' && !value.trim().startsWith('<');
}

/**
 * The configuration in a parsed file, or null if it cannot reach the cloud. Firebase AI Logic rejects every request
 * without a valid App Check token, so a project with neither a debug token nor a site key is not a usable
 * configuration either. Only the App Check field of the mode that applies is kept.
 * @param {unknown} value @returns {KeeperConfig | null}
 */
export function parseKeeperConfig(value) {
  if (typeof value !== 'object' || value === null) {
    return null;
  }
  const { firebase, appCheckDebugToken, appCheckSiteKey } = /** @type {Record<string, unknown>} */ (value);
  if (typeof firebase !== 'object' || firebase === null) {
    return null;
  }
  const options = /** @type {Record<string, unknown>} */ (firebase);
  const { apiKey, projectId, appId } = options;
  if (!filled(apiKey) || !filled(projectId) || !filled(appId)) {
    return null;
  }
  const project = { firebase: { ...options, apiKey, projectId, appId } };
  if (filled(appCheckDebugToken)) {
    return { ...project, appCheckDebugToken: appCheckDebugToken.trim() };
  }
  return filled(appCheckSiteKey) ? { ...project, appCheckSiteKey: appCheckSiteKey.trim() } : null;
}

/**
 * The configuration of this deployment, or null if there is none. A missing file is the normal case, not an error.
 * @param {(url: URL) => Promise<{ ok: boolean, json: () => Promise<unknown> }>} [request] how the file is fetched
 * @returns {Promise<KeeperConfig | null>}
 */
export function loadKeeperConfig(request = (url) => fetch(url, { credentials: 'same-origin' })) {
  loading ??= request(CONFIG_URL)
    .then(async (response) => (response.ok ? parseKeeperConfig(await response.json()) : null))
    .catch(() => {
      loading = null;
      return null;
    });
  return loading;
}
