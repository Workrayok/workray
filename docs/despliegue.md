# Deployment

Workray is a static web site. What gets published is the `web/` folder of a build, and it is served from Firebase
Hosting. The repository's Node server (`npm run servir`) is the local environment: it serves the same site with the same
headers and, in addition, the API and the panel for working on a machine. Firebase Hosting does not run any code from
the repository.

## Build what gets published

```sh
npm run construir
```

The command builds the site from the sources, checks it (module maps, SRI, the scripts' CSP, the data package and the
engine) and leaves in `dist/`:

- `dist/web/`: the publishable site, without what `web/.assetsignore` excludes (documentation, declarations, server
  code and tests). It carries the Keeper configuration of the published site (`keeper.config.json`, with the Firebase
  project and the App Check site key, without the debug token), the journey mode (`modo-recorrido.json`) and the
  availability of the sections (`secciones-v3.json`, the initial policy with the fixed authority of the published
  site), which the Node server answers locally, and `404.html`, the page for an address that does not exist (see
  "Headers").
- `dist/firebase.json` and `dist/.firebaserc`: the Firebase Hosting configuration (the `workray` site of the
  `rewire-2` project), generated in the same build (`herramientas/web/alojamiento-firebase.ts`).
- `dist/artefacto.json`: the descriptor of the output, with the code revision, the fingerprint of the data package and
  the fingerprint and size of every file of `dist/web/` and of the two Firebase files. It is not published.

`rewire-2` is the fixed identifier of the Firebase project that hosts the `workray` site; Firebase does not let a
project identifier be renamed. To publish with another project, change `proyecto` (the project identifier), `sitio`
(the Hosting site, which must be unique in Firebase) and `claveDelSitio` (the site key of your reCAPTCHA Enterprise
key) in the `ALOJAMIENTO` object of `herramientas/web/alojamiento-firebase.ts`. The build stops if
`web/keeper.config.json` names a project other than `proyecto`, and
`pruebas/web-publicacion/alojamiento-firebase.test.ts` fixes the current values, so update it with them.

The build refuses to leave an output that contains the App Check debug token of the local configuration, in any file.

The command returns `sha256Artefacto`, the fingerprint of the descriptor. With it, a copy that has been moved is checked
before publishing:

```sh
node herramientas/web/salida-construida.ts dist --sha256 "$SHA256_ARTEFACTO"
```

The local site (`npm run web:preparar`, in `.web-local/`) comes out of the same build path; the details of both are in
[Construcción web](construccion-web.md), which is in Spanish.

## Headers

The site's security depends on its headers: a CSP with the fingerprints of the module maps, Trusted Types, cross-origin
isolation (COOP and COEP), script integrity in report mode and the cache. Their only source is
`src/plataforma/cabeceras-web.ts`, with the CSP in `src/plataforma/politica-de-contenidos.ts`: Workray AI's origins and
reCAPTCHA only on the journey, the page that mounts it. The Node server puts them on every response, and the build
writes with them the rules of `dist/firebase.json`, file by file, without what names a server Hosting does not have:
the browser notices (Reporting-Endpoints, Report-To, NEL and the CSP's report-to) and the API catalog link. Each file falls under a single rule, so what Hosting serves does not depend on
the order in which it applies the rules, and the build checks, route by route, that they match those of the Node server
(`pruebas/web-publicacion/alojamiento-firebase.test.ts` fixes this).

- What carries the fingerprint of its content in its name (`js/`, `motor/trozos/`) and the data package
  (`paquete/<fingerprint>/`) are kept for a year without asking again (`immutable`); everything else is `no-cache`; the
  journey mode and the sections are `no-store`.
- What the Node server never serves as a file (the real administration panel in `administracion/`, maintenance and the
  API routes) goes in the `ignore` of `firebase.json`: Hosting does not publish it.
- The root of the site redirects to `inicio.html`, as it does locally. It is the only response without the site's
  headers: Hosting does not apply its header rules to a redirect, which has no body; the home page does carry them.
- For an address that does not exist, Hosting answers with a 404 and its `404.html`, a fixed name that cannot be
  configured. The build writes it into `dist/web/` by copying, byte for byte, the already built `no-existe.html`, which
  remains the only source. Hosting applies to it the rules of the name `/404.html`, not those of the requested address,
  and that rule carries the headers with which the Node server answers that page: those of every page, without cache
  (`no-store`).

On the published site, App Check uses reCAPTCHA Enterprise. That is why the CSP admits its `/recaptcha/` routes in
`script-src`, `frame-src` and `connect-src`, and why Trusted Types admits two more policies, `goog#html` (reCAPTCHA's)
and `default` (the one in `web/scripts/keeper/recaptcha.js`, which lets through only the two addresses of the reCAPTCHA
script). Origin isolation does not change: reCAPTCHA serves its scripts and its frame with the headers that COEP
requires. The site loads reCAPTCHA only when the person has allowed the cloud
([Hybrid AI](hybrid-ai.md#production-app-check)).

## Test what gets published

```sh
npm run probar:hosting
```

It starts the Firebase Hosting emulator (`firebase-tools`, in the development dependencies) on `dist/`, without the Node
server, at `http://127.0.0.1:5057`. It checks the real headers of every published file, that what is reserved is not
served and that the output carries no debug token. Then it walks through the home page, the sample panel and the journey
up to the report in Chromium, with no CSP or Trusted Types violation, and reloads the journey from the offline copy with
the emulator switched off. The emulator starts with a demonstration project and without the team's Firebase session, and
the browser cuts every request to another origin: nothing leaves the machine.

## Publish

Publishing is a manual command, run after building and testing, with a Firebase CLI session that has access to the
project (`firebase login`):

```sh
npm run construir
npm run probar:hosting
cd dist && ../node_modules/.bin/firebase deploy --only hosting --project rewire-2
```

It publishes `dist/web/` on the `workray` site (https://workray.web.app) with the headers of `dist/firebase.json`. With
another project, give its identifier to `--project`.

## Update the data

The data is prepared on a machine. `npm run datos:actualizar` downloads each source according to its policy, prepares and
validates module by module and, at the end, exports the package to `datos/`; `npm run datos:exportar` exports again,
without a network, the packages already admitted. New data reaches the site with the next build. The repository has no
scheduled or remote update, and no data publication on Firebase.
