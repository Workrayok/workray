# Workray

## How to judge this in 60 seconds

Watch the demo video (under three minutes): <https://www.youtube.com/watch?v=3OSg3HP7abU>.

1. Open the demo in Chrome on a desktop: <https://workray.web.app>.
2. Press **Start**, then **Try an example** in the journey. You do not need to write anything. In English, reading
   a free story is the AI's work; without AI, you write the name of the job or a short sentence, as the example does.
3. Look at three things:
   - **The source badge and its "why here".** Every answer of Workray AI says where it was produced, "On this device"
     or "Gemini in the cloud", and a sentence under it says why it was produced there.
   - **The cloud permission dialog.** Nothing is sent to Google until you allow it. The dialog appears when a task
     needs the cloud, for example in a browser without Gemini Nano, and says what is sent, to whom and what is
     removed first.
   - **The routing table.** Each task is routed by one function to a Firebase AI Logic `InferenceMode`
     (`ONLY_ON_DEVICE`, `PREFER_ON_DEVICE` or `ONLY_IN_CLOUD`). The table is
     [below](#workray-ai-hybrid-inference-with-firebase-ai-logic) and, with the reasons, in
     [`docs/hybrid-ai.md`](docs/hybrid-ai.md#the-routing-table).
4. To see the device route, use Chrome on a desktop with Gemini Nano, which has the requirements listed in
   [Gemini Nano on the device](#gemini-nano-on-the-device). Without it, the cloud answers with your permission, or you
   do the journey by hand.
5. The SDK in the code: [`firebase.js`](web/scripts/keeper/firebase.js) (`getAI`, `getGenerativeModel`, `InferenceMode`
   and the `inferenceSource` of each answer), [`routing.js`](web/scripts/keeper/routing.js) (`decideRoute`) and
   [`photo.js`](web/scripts/keeper/photo.js) (a photo of a CV is read through the same SDK, always `ONLY_ON_DEVICE`).

The Node server also carries a server mode inherited from Faro; it is not part of this submission
([details](#the-server-mode-inherited-from-faro)).

Workray shows a worker how generative AI affects their occupation, task by task, using official data and
engines that run in the browser. Workray AI, its generative AI layer, lets people describe their work in their own
words and explains the report in plain language, on the device with Gemini Nano when Chrome offers it and with Gemini
in the cloud through Firebase AI Logic only when the person allows it.

## The problem and who it is for

People working in Spain and Catalonia hear every week that AI will change their jobs, but have no way to check
what that means for the work they actually do. The official answers exist: the International Labour Organization
(ILO) measures the exposure of each occupational task to generative AI, and ESCO, INE, SEPE and the Generalitat
publish occupations, skills, job market figures and training. They are written in the administrative Spanish of the
classifications, while people describe their work with their own words and in their own language: "I do the payroll
for a small firm", "faig de cambrera en un hotel", "I fix lifts".

Workray closes that gap. The person tells it what they do; the occupation engine recognizes the official
occupation; the report lists its official tasks with their exposure, the job market context for their province, and
training and accreditation they can take next. Everything is available in English, Spanish and Catalan. The estimates
describe exposure; they do not predict whether one person will lose their job.

## Workray AI: hybrid inference with Firebase AI Logic

Workray AI never replaces the engines: it translates between the person and the official data. These are its main
tasks; [`docs/hybrid-ai.md`](docs/hybrid-ai.md) lists them all, with the conversation, the course advice and the
photo.
"Keeper" is only the name of its module in the code (`web/scripts/keeper/`); the name the person reads, "Workray AI",
lives in one dictionary key per language (`marca.ia`, cited as `{ia}` in every text that names it).

| Task | What it does | Where it runs |
| --- | --- | --- |
| Understand | Turns the person's own story, in any language, into the vocabulary of the official classifications, which the engine then uses to decide the occupation. The person sees what Workray AI understood. | Device first |
| Match tasks | Marks which official tasks of the chosen occupation the person mentioned, as a proposal they confirm. | Device first |
| Explain and answer | Explains the report and answers questions using only the facts of that report. | Device first |
| Brief | Writes the full summary of the report, a long document. | Cloud with permission and a connection; otherwise the device, one section at a time |

Every request goes through one pure function, `decideRoute` in
[`web/scripts/keeper/routing.js`](web/scripts/keeper/routing.js), which picks a route and a Firebase AI Logic
`InferenceMode`:

| Situation | Route | `InferenceMode` |
| --- | --- | --- |
| Gemini Nano available, language supported, text fits, cloud not allowed | Device | `ONLY_ON_DEVICE` |
| The same, with the cloud allowed | Device, with the cloud as a safety net | `PREFER_ON_DEVICE` |
| Catalan output (Gemini Nano does not write Catalan), cloud allowed | Cloud | `ONLY_IN_CLOUD` |
| Catalan output, cloud not allowed | Device, in Spanish, with a notice | `ONLY_ON_DEVICE` |
| Full brief, cloud allowed and online | Cloud: a long document reads better from the larger model | `ONLY_IN_CLOUD` |
| Full brief, Gemini Nano available, no usable cloud (offline, not allowed, or the person chose the device) | Device, one single-turn request per section | `ONLY_ON_DEVICE` |
| Full brief in Catalan, no usable cloud | Not written on the device: the permission is asked, or the panel says why | none |
| A text larger than the on-device window | Cloud if allowed; otherwise Workray AI asks | `ONLY_IN_CLOUD` |
| Gemini Nano downloadable | Workray AI offers the download (the person's gesture starts it) | none |
| No on-device model, cloud allowed | Cloud | `ONLY_IN_CLOUD` |
| No on-device model, cloud configured but not allowed | Workray AI asks for permission | none |
| No on-device model and no usable cloud (not configured, offline or switched off in Remote Config) | Off: the journey is done by hand | none |

Firebase App Check protects the cloud calls, and Remote Config can change the cloud model, switch the cloud off and
tune the on-device text limit without a new release. The full design, with the reasons behind each rule, is in
[`docs/hybrid-ai.md`](docs/hybrid-ai.md).

## Privacy

1. The engines and the data run on the device. What the person writes is not sent to any Workray server. There
   are no accounts.
2. Workray AI uses a generative AI model. If the browser offers one (Chrome with Gemini Nano), it works on the
   device and nothing leaves it.
3. If the device cannot do the task, Workray AI stays off until the person allows the cloud. With that permission,
   the text is sent to Gemini (Google) through Firebase AI Logic, after removing the personal data Workray
   recognizes (emails, phone numbers, identity documents and similar).
4. Long documents (the full summary of the report) are written in the cloud, with that same permission, when there is
   a connection. Otherwise Gemini Nano writes them on the device, one section at a time, and nothing leaves it.
5. Every answer of Workray AI says where it was made: "On this device" or "Gemini in the cloud".
6. Workray AI can be wrong. The figures of the report come from official sources; Workray AI only explains them.
7. Without Workray AI everything still works: the whole journey can be done by hand.
8. A photo of a CV or of a job offer is read only on the device, never in the cloud, not even with the permission:
   nothing can remove a name or a face from a picture. The image is not stored, and only the text the person confirms
   enters the journey.

Before the person allows the cloud, the product makes no request to Google at all: no App Check, no Remote Config, no
Installations, no model. [`pruebas/plataforma/csp-origenes-del-keeper.test.ts`](pruebas/plataforma/csp-origenes-del-keeper.test.ts)
fixes the four Firebase origins the security policy admits, and
[`pruebas/web-service-worker/keeper-otro-origen.test.ts`](pruebas/web-service-worker/keeper-otro-origen.test.ts)
checks how the service worker treats requests to them.

## What has been run

The device route works end to end in Chrome 157 with Gemini Nano. A story written in English becomes, on the device,
a "What I understood" card with the "On this device" badge (8 to 11 seconds on the test machine, which runs the model
on its CPU). The occupation engine proposes the official occupation, Workray AI marks the tasks the person mentioned,
the report comes out in English, and the question panel of the report explains it and answers questions. That whole journey
makes no request to any other origin.

A photo of a CV (an invented one, in PNG and in JPEG) is read on the device through Firebase AI Logic in
`ONLY_ON_DEVICE` mode in about 7 seconds on the same machine, with no request to any other origin.

The cloud route is implemented and covered by tests with a stand-in SDK; this README does not report results from it.
[Firebase for the cloud fallback](#firebase-for-the-cloud-fallback) explains how to set it up with your own project.

## Where to look

| Path | What it shows |
| --- | --- |
| [`docs/hybrid-ai.md`](docs/hybrid-ai.md) | The design of Workray AI: tasks, routing table, privacy guarantee, Gemini Nano, Firebase setup and measured limits. |
| [`web/scripts/keeper/firebase.js`](web/scripts/keeper/firebase.js) | The only module that imports the Firebase SDK: `getAI`, `getGenerativeModel` and `InferenceMode`, with the mode chosen by the router, plus App Check and Remote Config for the cloud. On-device tasks use a device-only app without a project; App Check and Remote Config start only when a task goes to the cloud with permission. The source of each answer is read from the SDK's `inferenceSource`. |
| [`web/scripts/keeper/routing.js`](web/scripts/keeper/routing.js) | `decideRoute`, the hybrid routing table above, without side effects. |
| [`web/scripts/keeper/runner.js`](web/scripts/keeper/runner.js) | How one task runs: device state, route, personal data scrubbing, model in the chosen inference mode, answer. |
| [`web/scripts/keeper/keeper.js`](web/scripts/keeper/keeper.js) | The facade the interface uses: state, download of the on-device model, consent and every task. |
| [`web/scripts/keeper/`](web/scripts/keeper/README.md) | The rest of the module, described in its README: prompts and JSON schemas (`prompts.js`), the fact sheet built from a report (`facts.js`), the scrubbing before the cloud (`privacy.js`), on-device availability (`device.js`) and the interface (`ui/`). |
| [`web/terceros/firebase/`](web/terceros/firebase/) | The four ESM modules of `firebase@13.3.0`, served from the site itself, with their license and a `procedencia.json` that records every change. [`herramientas/terceros/firebase.ts`](herramientas/terceros/firebase.ts) (`npm run terceros:firebase`) reproduces the copy from npm and checks its hashes. |
| [`web/keeper.config.example.json`](web/keeper.config.example.json) | The shape of the Firebase configuration for the cloud route: the debug token for local development, or the reCAPTCHA Enterprise site key of the published site. |
| [`web/scripts/keeper/recaptcha.js`](web/scripts/keeper/recaptcha.js) | The Trusted Types `default` policy for production App Check: it admits only the two reCAPTCHA Enterprise script addresses. |
| [`pruebas/web-keeper/`](pruebas/web-keeper/) | The tests of Workray AI: routing, Firebase with a stand-in SDK, facade, privacy, prompts, fact sheet, configuration and interface. |
| [`src/plataforma/politica-de-contenidos.ts`](src/plataforma/politica-de-contenidos.ts) | The Content Security Policy: only the journey, the one page that mounts Workray AI, admits the four Firebase origins it needs and reCAPTCHA; every other page admits no outside origin. |
| [`src/seguridad/privacidad.ts`](src/seguridad/privacidad.ts) | The personal data filter shared by the engine and Workray AI. |

## Built during the submission period

The submission period of #BuildHybridAI runs from 11 to 30 November 2026. In that period this repository added:

- **Workray AI**: the hybrid generative AI layer described above, with Firebase AI Logic (Gemini Nano on the device,
  Gemini in the cloud), Firebase App Check and Firebase Remote Config, its interface, its tests and the security
  policy changes that allow only its origins.
- **English** as a third language of the whole product, next to Spanish and Catalan: the interface dictionaries
  ([`web/idiomas/en/`](web/idiomas/en/)) and the report in English. Occupational content in English comes from official
  sources in [`datos/ingles.json`](datos/ingles.json): 3,264 ILO task statements and 436 ILO group titles, and 3,039
  ESCO labels with 30,387 alternative labels. The short task names were translated with AI and are marked as such.
  What exists only in Spanish or Catalan (official course names, legal quotations) is shown in its original language,
  marked with `lang`.
- **English occupation search** for when Workray AI is off
  ([`motores/ocupaciones/src/busqueda/ingles.ts`](motores/ocupaciones/src/busqueda/ingles.ts)): it finds the right
  occupation in 94.4% of a bank of 72 English job names and short sentences
  ([`busqueda-ingles.test.ts`](motores/ocupaciones/pruebas/busqueda-ingles.test.ts)). It reads job names and short
  sentences, not free stories: in English, a story told in your own words is read by Workray AI, and without AI the
  journey asks for the name of the job or a short sentence.
- **The visible name Workray** in the three languages.
- **The opening of the code** under the Apache License 2.0, with this documentation in English.

These changes did not alter the occupation engine's results: its measurement bank (2,112 sentences and 2,473 simulated
people) gives the same three reference fingerprints as before, and the engine's seal was renewed.

## Where it comes from

Workray is built on Faro 1.0.0, a career guidance web app by the same author. The first commit of this repository
is exactly the Faro 1.0.0 source. Faro brought:

- Its own engines, which run in the browser: the occupation engine, which recognizes the official occupation from free
  text, and the training engine, which proposes courses and accreditations.
- The official data package (ESCO, ILO, INE, SEPE, Generalitat de Catalunya and others), checked by SHA-256 hashes
  against a manifest, and the data platform that rebuilds it.
- An installable PWA with a verified offline copy, local reports and printable PDFs, in Spanish and Catalan.

## Run it locally

Run these commands from the repository root with Node.js 24.22.3 or a later 24.x release. The official
24.22.3 build bundles SQLite 3.54.1. Use Chrome for Workray AI.

```sh
npm ci
npm run servir
```

`npm run servir` builds the local site into `.web-local/` when the build is missing or its sources have changed. Open
`http://127.0.0.1:8787` in Chrome. After editing anything in `web/`, stop the server and start it again: it checks
its sources only when it starts. [`docs/operacion-local.md`](docs/operacion-local.md) covers the address, the port and
the optional services.

### Gemini Nano on the device

Chrome 148 or later exposes Gemini Nano to web pages through its Prompt API. Chrome publishes these requirements:
Windows 10 or 11, macOS 13 or later, Linux, or ChromeOS on Chromebook Plus; at least 22 GB free on the volume that
holds the Chrome profile; a GPU with more than 4 GB of video memory, or 16 GB of RAM and 4 CPU cores; and an unmetered
connection for the first download. The model is downloaded once, when Workray AI offers it and you accept; after that
it works without a network. If Workray AI says the on-device model is not available, `chrome://on-device-internals`
shows the reason.

### Firebase for the cloud fallback

The device route needs no Firebase project. The cloud route does:

1. In the [Firebase console](https://console.firebase.google.com), create a project (Google Analytics is not
   needed). The no-cost Spark plan is enough.
2. Open **AI Services > AI Logic**, choose **Get started** and select the **Gemini Developer API**.
3. Register a web app and copy its `firebaseConfig` object.
4. In **Security > App Check > APIs**, check that Firebase AI Logic is enforced.
5. In **App Check > Apps**, open the app's menu, choose **Manage debug tokens** and add a debug token.
6. Copy the example configuration and replace each `<placeholder>` with the `firebaseConfig` values (`firebase`) and
   the debug token you registered (`appCheckDebugToken`):

   ```sh
   cp web/keeper.config.example.json web/keeper.config.json
   ```

7. Restart `npm run servir`.

Without a complete `web/keeper.config.json`, the cloud counts as not configured and Workray AI works on the device
only. The file is ignored by Git. Never commit it: the App Check debug token grants access to your project. The
[Firebase section of `docs/hybrid-ai.md`](docs/hybrid-ai.md#firebase-for-the-cloud) covers the optional Remote Config
parameters (cloud model, cloud switch, on-device text limit);
[Production App Check](docs/hybrid-ai.md#production-app-check) explains how the published site uses reCAPTCHA
Enterprise instead of a debug token.

### Publishing on Firebase Hosting

`npm run construir` writes the static site (`dist/web/`) and Firebase Hosting configuration (`dist/firebase.json`
and `dist/.firebaserc`) to `dist/`. It reads the source revision from Git. For a source archive, pass the original
40-character commit hash with `npm run construir -- --revision-codigo <sha>`.

The build writes `dist/web/keeper.config.json` when `web/keeper.config.json` supplies the matching Firebase project ID,
API key and app ID. The published file includes the reCAPTCHA site key and omits the debug token.
`npm run probar:hosting` requires this published configuration and
[Playwright Chromium](pruebas/navegadores/README.md). It serves `dist/` in the Firebase Hosting emulator
and walks the site in Chromium with external requests blocked in the browser.

From the repository root, run the deploy command with a Firebase CLI session that has access to the project.

```sh
cd dist && ../node_modules/.bin/firebase deploy --only hosting --project rewire-2
```

`rewire-2` is the fixed identifier of the Firebase project that hosts the `workray` site; Firebase does not let a
project identifier be renamed. The build accepts only that project and stops if `web/keeper.config.json` names another
one. To publish with your own project, change `proyecto` (the project identifier), `sitio` (the Hosting site, which must
be unique in Firebase) and `claveDelSitio` (your reCAPTCHA Enterprise site key) in the `ALOJAMIENTO` object of
[`herramientas/web/alojamiento-firebase.ts`](herramientas/web/alojamiento-firebase.ts), update the values that
[`pruebas/web-publicacion/alojamiento-firebase.test.ts`](pruebas/web-publicacion/alojamiento-firebase.test.ts) fixes
for them, and give your project identifier to `--project`. [`docs/despliegue.md`](docs/despliegue.md) has the details.

## Tests

Single test files run with Node's test runner and no network. The tests of Workray AI in `pruebas/web-keeper/` and the
security policy test `pruebas/plataforma/csp-origenes-del-keeper.test.ts` need only `npm ci`: no ESCO database, no
Python, no browser and no build. The service worker test `pruebas/web-service-worker/keeper-otro-origen.test.ts`
needs the local site built first (`npm run web:preparar`). Run them one file at a time:

```sh
node --import=./pruebas/ayudas/sin-red.ts --test pruebas/web-keeper/routing.test.ts
```

`npm test` runs the Node unit tests, the browser tests in Chromium, Firefox and WebKit, and the Python tests.
Prepare the local site with `npm run web:preparar` or `npm run servir`,
[install the three Playwright browsers](pruebas/navegadores/README.md), and prepare the Python environment and local
ESCO files described below. `npm run verificar` adds type, style, generated-file and production build checks.

The Python environment requires Python 3.12.15 or a later final 3.12 release, linked against SQLite
3.54.1 or later with FTS5. The dependency installer supports Linux x86_64 and macOS ARM64. It downloads the wheels
over HTTPS, verifies the hashes in `config/dependencias-python.lock.json`, and installs them in a new `.venv`. Run it
when `.venv` is absent. The [local operations guide](docs/operacion-local.md#intérpretes-y-sqlite) explains how to
prepare a compatible interpreter.

```sh
python3.12 -m plataforma_datos.orquestacion.preparar_dependencias "$PWD"
```

### Full verification and the ESCO database

The first stage of `npm run verificar` and `npm test` requires two files under
`var/actualizacion/validados/esco/`: `biblioteca-esco.sqlite` and `validacion.json`. A public clone can run the
focused tests above without them. Running the full suite requires the verified pair or access to the original pinned
capture of the ESCO 1.2.1 API (`biblioteca-api.zip` and `procedencia.json`, 83 MB). To generate the pair, place the
capture in `var/actualizacion/originales/esco/` and run these commands with the Python environment ready.

On every push, the GitHub workflow checks types, style and merges, runs the focused tests above and builds the site.
It adds the browser journeys and the full suite only when the repository has a release tagged `datos-verificacion`
holding the verified pair. Without that release, as in a new public clone or a fork, the run skips them and says so
in its summary.

```sh
shasum -a 256 -c plataforma_datos/ocupaciones/fuentes/esco/captura.sha256 &&
  .venv/bin/python -m plataforma_datos.ocupaciones.fuentes.esco.lector preparar &&
  .venv/bin/python -m plataforma_datos.ocupaciones.fuentes.esco.lector validar
```

On Linux, use `sha256sum -c` for the checksum step. The verifier checks both files against the pinned hashes and reports
missing files or mismatches under "Base ESCO para la verificación". Use `lector descargar` to capture fresh data for
an update. See the [local operations guide](docs/operacion-local.md#base-esco-en-la-integración-continua-y-en-la-verificación).

## Repository layout

The code inherited from Faro is written in Spanish: file names, identifiers, comments and the operation manuals. The
module of Workray AI and the public documentation are in English. Internal identifiers keep the `faro` prefix (storage keys,
caches, `FARO_*` variables), because renaming them would break the hashes and seals that protect the data and the
engine.

| Folder | Contents |
| --- | --- |
| [`web/`](web/) | The PWA: pages, styles, interface scripts (`web/scripts/`), Workray AI (`web/scripts/keeper/`), the dictionaries of the three languages (`web/idiomas/`) and bundled third-party code (`web/terceros/`). |
| [`motores/`](motores/) | The occupation engine (`ocupaciones/`) and the training engine (`cursos/`), with their own tests. |
| [`src/`](src/) | Domain logic, reports, the service worker, security and the local Node server. |
| [`compartido/`](compartido/) | Contracts shared between components. |
| [`datos/`](datos/README.md) | The official data package the app reads, with its manifest of hashes. |
| [`plataforma_datos/`](plataforma_datos/README.md) | Python data platform: sources, contracts, validation and the rebuild of `datos/`. |
| [`herramientas/`](herramientas/) | Build, local server, OpenAPI and maintenance commands. |
| [`scripts/`](scripts/) | The general verification. |
| [`pruebas/`](pruebas/) | Integration, web, browser and service tests. |
| [`config/`](config/) | Declarative configuration and templates without secrets. |
| [`docs/`](docs/README.md) | Manuals, with an index in English. |

To read the inherited code for the first time, follow this order: [architecture](docs/arquitectura.md) (principles,
parts, the path of a query and of a data point, and a glossary), the [engines](motores/README.md) and the
[application code](src/README.md), the [web journey](web/scripts/recorrido/README.md), the
[data platform](plataforma_datos/README.md), and the [verification harness](scripts/README.md) and
[tests](pruebas/README.md). These guides are in Spanish, like the code they describe.

## The server mode inherited from Faro

The Node server (`npm run servir`) still carries what Faro offered to institutions: an administration panel, a partner
API and the MCP and A2A connectors for agents. They ship switched off. They are inherited from Faro and are not part of
this submission: Workray is published as a static site on Firebase Hosting, which runs none of them. Their manuals
stay in [`docs/`](docs/README.md), in Spanish.

## Data sources and licenses

Every data set keeps its source, period, license and citation; [`datos/README.md`](datos/README.md) describes each
one. Third-party libraries, models, typefaces, photographs and maps are listed with their notices in
[`AVISOS-DE-TERCEROS.md`](AVISOS-DE-TERCEROS.md). [`SECURITY.md`](SECURITY.md) explains how to report a
vulnerability and [`CHANGELOG.md`](CHANGELOG.md) records the changes from Faro 1.0.0.

## License

The original source code is licensed under the [Apache License 2.0](LICENSE). See [`NOTICE`](NOTICE). The license
does not cover third-party materials (official data, models, photographs, typefaces), which keep their own terms.
