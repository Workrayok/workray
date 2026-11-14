# Lightkeeper

Lightkeeper shows a worker how generative AI affects their occupation, task by task, using official data and
engines that run in the browser. The Keeper, its generative AI layer, lets people describe their work in their own
words and explains the report in plain language, on the device with Gemini Nano when Chrome offers it and with Gemini
in the cloud through Firebase AI Logic only when the person allows it.

## The problem and who it is for

People working in Spain and Catalonia hear every week that AI will change their jobs, but have no way to check
what that means for the work they actually do. The official answers exist: the International Labour Organization
(ILO) measures the exposure of each occupational task to generative AI, and ESCO, INE, SEPE and the Generalitat
publish occupations, skills, job market figures and training. They are written in the administrative Spanish of the
classifications, while people describe their work with their own words and in their own language: "I do the payroll
for a small firm", "faig de cambrera en un hotel", "I fix lifts".

Lightkeeper closes that gap. The person tells it what they do; the occupation engine recognizes the official
occupation; the report lists its official tasks with their exposure, the job market context for their province, and
training and accreditation they can take next. Everything is available in English, Spanish and Catalan. The estimates
describe exposure; they do not predict whether one person will lose their job.

## The Keeper: hybrid inference with Firebase AI Logic

The Keeper does four things. It never replaces the engines: it translates between the person and the official data.

| Task | What it does | Where it runs |
| --- | --- | --- |
| Understand | Turns the person's own story, in any language, into the vocabulary of the official classifications, which the engine then uses to decide the occupation. The person sees what the Keeper understood. | Device first |
| Match tasks | Marks which official tasks of the chosen occupation the person mentioned, as a proposal they confirm. | Device first |
| Explain and answer | Explains the report and answers questions using only the facts of that report. | Device first |
| Brief | Writes the full summary of the report, a long document. | Cloud, with permission |

Every request goes through one pure function, `decideRoute` in
[`web/scripts/keeper/routing.js`](web/scripts/keeper/routing.js), which picks a route and a Firebase AI Logic
`InferenceMode`:

| Situation | Route | `InferenceMode` |
| --- | --- | --- |
| Gemini Nano available, language supported, text fits, cloud not allowed | Device | `ONLY_ON_DEVICE` |
| The same, with the cloud allowed | Device, with the cloud as a safety net | `PREFER_ON_DEVICE` |
| Catalan output (Gemini Nano does not write Catalan), cloud allowed | Cloud | `ONLY_IN_CLOUD` |
| Catalan output, cloud not allowed | Device, in Spanish, with a notice | `ONLY_ON_DEVICE` |
| Full brief, or a text larger than the on-device window | Cloud if allowed; otherwise the Keeper asks | `ONLY_IN_CLOUD` |
| Gemini Nano downloadable | The Keeper offers the download (the person's gesture starts it) | none |
| No on-device model, cloud allowed | Cloud | `ONLY_IN_CLOUD` |
| No on-device model, cloud configured but not allowed | The Keeper asks for permission | none |
| No on-device model and no usable cloud (not configured, offline or switched off in Remote Config) | Off: the journey is done by hand | none |

Firebase App Check protects the cloud calls, and Remote Config can change the cloud model, switch the cloud off and
tune the on-device text limit without a new release. The full design, with the reasons behind each rule, is in
[`docs/hybrid-ai.md`](docs/hybrid-ai.md).

## Privacy

1. The engines and the data run on the device. What the person writes is not sent to any Lightkeeper server. There
   are no accounts.
2. The Keeper uses a generative AI model. If the browser offers one (Chrome with Gemini Nano), it works on the
   device and nothing leaves it.
3. If the device cannot do the task, the Keeper stays off until the person allows the cloud. With that permission,
   the text is sent to Gemini (Google) through Firebase AI Logic, after removing the personal data Lightkeeper
   recognizes (emails, phone numbers, identity documents and similar).
4. Long documents (the full summary of the report) are written in the cloud, with that same permission.
5. Every answer of the Keeper says where it was made: "On this device" or "Gemini in the cloud".
6. The Keeper can be wrong. The figures of the report come from official sources; the Keeper only explains them.
7. Without the Keeper everything still works: the whole journey can be done by hand.

Before the person allows the cloud, the product makes no request to Google at all: no App Check, no Remote Config, no
Installations, no model. The tests check this.

## Where to look

| Path | What it shows |
| --- | --- |
| [`web/scripts/keeper/firebase.js`](web/scripts/keeper/firebase.js) | The only module that imports the Firebase SDK: `initializeApp`, `getAI` and `getGenerativeModel` with the inference mode chosen by the router, plus App Check and Remote Config for the cloud. On-device tasks use a device-only app without a project; App Check and Remote Config start only when a task goes to the cloud with permission. |
| [`web/scripts/keeper/routing.js`](web/scripts/keeper/routing.js) | `decideRoute`, the hybrid routing table above, without side effects. |
| [`web/scripts/keeper/keeper.js`](web/scripts/keeper/keeper.js) | The facade the interface uses: state, download of the on-device model, consent and the four tasks. Each answer carries its `inferenceSource`. |
| [`web/scripts/keeper/`](web/scripts/keeper/) | The rest of the module: on-device availability (`device.js`), prompts and JSON schemas (`prompts.js`), the fact sheet built from a report (`facts.js`), the scrubbing before the cloud (`privacy.js`) and the interface (`ui/`). |
| [`web/terceros/firebase/`](web/terceros/firebase/) | The four ESM modules of `firebase@13.3.0`, served from the site itself, with their license and a provenance file that records every change. [`herramientas/terceros/firebase.ts`](herramientas/terceros/firebase.ts) (`npm run terceros:firebase`) reproduces the copy from npm and checks its hashes. |
| [`pruebas/web-keeper/`](pruebas/web-keeper/) | The Keeper's tests: the routing table row by row, the facade, and the privacy invariant. |
| [`src/plataforma/cabeceras-web.ts`](src/plataforma/cabeceras-web.ts) | The Content Security Policy: `connect-src` admits exactly the four Firebase origins the Keeper needs. |
| [`src/seguridad/privacidad.ts`](src/seguridad/privacidad.ts) | The personal data filter shared by the engine and the Keeper. |

## Built during the submission period

The submission period of #BuildHybridAI runs from 11 to 30 November 2026. In that period this repository added:

- **The Keeper**: the hybrid generative AI layer described above, with Firebase AI Logic (Gemini Nano on the device,
  Gemini in the cloud), Firebase App Check and Firebase Remote Config, its interface, its tests and the security
  policy changes that allow only its origins.
- **English** as a third language of the whole product, next to Spanish and Catalan. Occupational content in English
  comes only from official sources already in the data: ILO task statements and group titles, and ESCO English labels.
  What exists only in Spanish or Catalan (official course names, legal quotations) is shown in its original language,
  marked with `lang`.
- **The opening of the code** under the Apache License 2.0, with this documentation in English.

## Where it comes from

Lightkeeper is built on Faro 1.0.0, a career guidance web app by the same author. The first commit of this repository
is exactly the Faro 1.0.0 source. Faro brought:

- Its own engines, which run in the browser: the occupation engine, which recognizes the official occupation from free
  text, and the training engine, which proposes courses and accreditations.
- The official data package (ESCO, ILO, INE, SEPE, Generalitat de Catalunya and others), checked by SHA-256 hashes
  against a manifest, and the data platform that rebuilds it.
- An installable PWA with a verified offline copy, local reports and printable PDFs, in Spanish and Catalan.

## Run it locally

Requirements: Node.js 24.22.1 or a later 24.x release (`engines` in `package.json` admits `>=24.22.1 <25`), and
Chrome for the Keeper.

```sh
npm ci
npm run servir
```

`npm run servir` builds the local site into `.web-local/` the first time, then serves it. Open
`http://127.0.0.1:8787` in Chrome. After editing anything in `web/`, stop the server and start it again: it checks
its sources only when it starts. [`docs/operacion-local.md`](docs/operacion-local.md) covers the address, the port and
the optional services.

### Gemini Nano on the device

Chrome 148 or later exposes Gemini Nano to web pages through its Prompt API. Chrome publishes these requirements:
Windows 10 or 11, macOS 13 or later, Linux, or ChromeOS on Chromebook Plus; at least 22 GB free on the volume that
holds the Chrome profile; a GPU with more than 4 GB of video memory, or 16 GB of RAM and 4 CPU cores; and an unmetered
connection for the first download. The model is downloaded once, when the Keeper offers it and you accept; after that
it works without a network. If the Keeper says the on-device model is not available, `chrome://on-device-internals`
shows the reason.

### Firebase for the cloud fallback

The device route needs no Firebase project. The cloud route does:

1. In the [Firebase console](https://console.firebase.google.com), create a project (Google Analytics is not
   needed). The no-cost Spark plan is enough.
2. Open **AI Services > AI Logic**, choose **Get started** and select the **Gemini Developer API**.
3. Register a web app and copy its `firebaseConfig` object.
4. In **Security > App Check > APIs**, check that Firebase AI Logic is enforced.
5. In **App Check > Apps**, open the app's menu, choose **Manage debug tokens** and add a debug token.
6. Copy the example configuration and fill it in with the `firebaseConfig` values and the debug token:

   ```sh
   cp web/keeper.config.example.json web/keeper.config.json
   ```

7. Restart `npm run servir`.

`web/keeper.config.json` is ignored by Git. Never commit it: the App Check debug token grants access to your project.
Optionally, create the Remote Config parameters described in [`docs/hybrid-ai.md`](docs/hybrid-ai.md) to change the
cloud model or switch the cloud off.

## Tests

Single test files run with Node's test runner and no network:

```sh
node --import=./pruebas/ayudas/sin-red.ts --test pruebas/web-keeper/routing.test.ts
```

`npm test` runs the whole battery: the Node unit tests, the browser tests in Firefox and the Python tests. It needs
the local site built (`npm run web:preparar` or a first `npm run servir`), the Playwright browsers, the Python
environment and the local ESCO database described below. `npm run verificar` adds types, style, generated files and
the production builds. The command that installs the Playwright browsers is in
[`pruebas/navegadores/README.md`](pruebas/navegadores/README.md). The Python environment needs Python 3.12.15 or a
later 3.12 release; this command creates a new `.venv` from the wheels and hashes pinned in
`config/dependencias-python.lock.json`:

```sh
python3.12 -m plataforma_datos.orquestacion.preparar_dependencias "$PWD"
```

### Full verification and the ESCO database («Base ESCO para la verificación»)

The first stage of `npm run verificar` and `npm test` checks the occupation engine against a local ESCO database,
`var/actualizacion/validados/esco/biblioteca-esco.sqlite`. It is prepared from a pinned capture of the official ESCO
1.2.1 API (`biblioteca-api.zip` and `procedencia.json`, 83 MB), which is not in this repository because of its size.
With the capture placed in `var/actualizacion/originales/esco/` and the Python environment ready:

```sh
shasum -a 256 -c plataforma_datos/ocupaciones/fuentes/esco/captura.sha256 &&
  .venv/bin/python -m plataforma_datos.ocupaciones.fuentes.esco.lector preparar &&
  .venv/bin/python -m plataforma_datos.ocupaciones.fuentes.esco.lector validar
```

On Linux, `sha256sum -c` reads the same file. Without the database, both commands stop at that stage and say what is
missing; they never skip the check. A new capture (`lector descargar`) is a data update and does not match the pinned
hashes.

## Repository layout

The code inherited from Faro is written in Spanish: file names, identifiers, comments and the operation manuals. The
Keeper module and the public documentation are in English. Internal identifiers keep the `faro` prefix (storage keys,
caches, `FARO_*` variables), because renaming them would break the hashes and seals that protect the data and the
engine.

| Folder | Contents |
| --- | --- |
| [`web/`](web/) | The PWA: pages, styles, interface scripts (`scripts/`), the Keeper (`scripts/keeper/`), the dictionaries of the three languages (`idiomas/`) and bundled third-party code (`terceros/`). |
| [`motores/`](motores/) | The occupation engine (`ocupaciones/`) and the training engine (`cursos/`), with their own tests. |
| [`src/`](src/) | Domain logic, reports, the service worker, security and the platform adapters (local server and Cloudflare). |
| [`compartido/`](compartido/) | Contracts shared between components. |
| [`datos/`](datos/README.md) | The official data package the app reads, with its manifest of hashes. |
| [`plataforma_datos/`](plataforma_datos/README.md) | Python data platform: sources, contracts, validation and the rebuild of `datos/`. |
| [`herramientas/`](herramientas/) | Build, local server, OpenAPI and maintenance commands. |
| [`scripts/`](scripts/) | The general verification. |
| [`pruebas/`](pruebas/) | Integration, web, browser and service tests. |
| [`config/`](config/) | Declarative configuration and templates without secrets. |
| [`docs/`](docs/README.md) | Manuals, with an index in English. |

## Data sources and licenses

Every data set keeps its source, period, license and citation; [`datos/README.md`](datos/README.md) describes each
one. Third-party libraries, models, typefaces, photographs and maps are listed with their notices in
[`AVISOS-DE-TERCEROS.md`](AVISOS-DE-TERCEROS.md). [`SECURITY.md`](SECURITY.md) explains how to report a
vulnerability and [`CHANGELOG.md`](CHANGELOG.md) records the changes from Faro 1.0.0.

## License

The original source code is licensed under the [Apache License 2.0](LICENSE). See [`NOTICE`](NOTICE). The license
does not cover third-party materials (official data, models, photographs, typefaces), which keep their own terms.
