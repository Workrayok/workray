# Hybrid AI in Workray

Workray AI is Workray's generative-AI layer. It runs Gemini Nano on the device through Firebase AI Logic and
uses Gemini in the cloud, through the same SDK, only when the person allows it. Everything else in Workray (the
occupation engine, the exposure figures, the job-market data, the report) works without it: Workray AI reads and
explains, and the official figures stay the authority.

"Keeper" is only the name of its module in the code (`web/scripts/keeper/`). The interface shows the AI under its
visible name, "Workray AI", one dictionary key per language (`marca.ia`, resolved for every `{ia}` marker by
`web/scripts/textos.js`).

This document covers what Workray AI does, how it decides where each task runs, the privacy guarantee and how it is
tested, where each piece lives in the code, and how to set up Chrome and Firebase to run it.

## What Workray AI does

| Task | Facade function | What it does | Where it runs |
| --- | --- | --- | --- |
| Understand | `interpretStory` | Turns the person's own description of their work, in any language, into the Spanish vocabulary of the official classifications. The occupation engine then decides; the person first sees a "What I understood" card in their own words. Every task Workray AI extracts must be backed by a quote that is really in the story; the others are dropped. | Device first |
| Ask like a person | `phraseQuestion` | When the occupation engine is unsure, it chooses the question with the most expected information; Workray AI says that same question like a person, with what the person already told. The options do not change. A wording that adds a figure, asks a second question or breaks the product's voice is rejected, and the engine's own question is shown. | Device first; in Catalan, cloud with permission or the engine's own words |
| Hear a free answer | `readAnswer` | Maps the person's own words to exactly one option of that question, a number bounded by the schema and checked against the closed list. If Workray AI is not sure, it does not decide: the person picks an option. Under the answer, a line says how it was taken, where, and offers "Change". The engine only ever receives the chosen option. | Device first |
| Match tasks | `matchTasks` | With the occupation chosen, marks the official tasks the person mentioned, as a proposal they keep or untick. Proposals are recorded as AI contributions, so the report's provenance stays true. | Device first |
| Search the catalog | `searchCourses` | Turns what the person would like to learn, in their own words, into the parameters the training engine already takes: a few keywords, the format and the pace. Only admitted values are kept; without Workray AI, the request's own words are the keywords. | Device first |
| Advise on courses | `adviseCourses` | The training engine searches the real catalog on the device; Workray AI chooses at most three of the courses it found and says in one sentence why each fits, after a first sentence with the conclusion. Only numbers of that list count, once each. A reason that cites a figure or a price its course's official sheet does not have is dropped, and so is one that contains an address (a link or an email), which a reason never carries; the course is shown without it. Title, hours, format, price and link come from the catalog. Without Workray AI, the engine's matches are shown without reasons. | Device first; in Catalan, cloud with permission or the bare list |
| Explain and answer | `explainReport`, `askAboutReport` | Explains the report in plain language and answers questions about it, using only a facts sheet built from the report. | Device first |
| Brief | `briefReport`, `briefingRoute` | Writes the full summary of the report, a long document of 350 to 500 words. With the cloud allowed and a connection, it is one request to Gemini in the cloud. Otherwise Gemini Nano writes it on the device one section at a time (occupation and exposure, tasks, job market, AI at work today, and a closing with one recommendation): each section is a single-turn request that carries only its own facts and is checked for figures that are not in them; one that fails is asked for once more and then replaced by a fixed text that says where the report shows it. "Writing part 2 of 5 on this device" moves on only when a part is finished. Before the person asks, the panel says where it would be written, or why it cannot be. | Cloud with permission and a connection; otherwise the device by sections; in Catalan, only the cloud |
| Read a photo | `photoRoute`, `readPhoto` | Reads a photo of the person's CV (their tasks) or of a job offer (the tasks of the post they apply for), JPEG or PNG up to 10 MB, checked by its bytes. Gemini Nano, through Firebase AI Logic in `ONLY_ON_DEVICE` mode, writes the job title and its tasks, one per line, without personal data; the engine's cleaner scrubs that answer anyway, and the person sees it as text they can correct, with "I left out your name, address, phone and dates of birth. Is this right?". Only what they confirm enters the journey, by the same path as anything they write. The reading has its own 30-second limit. Without the on-device model, the person is offered to paste the text, which follows the usual path. | Device only, always; in Catalan, written in Spanish |

Every result says where it was produced: "On this device" or "Gemini in the cloud". That label comes from the SDK's
`response.inferenceSource` (`ON_DEVICE` or `IN_CLOUD`), not from Workray AI's own expectation. Under each answer, a
"why here" line says in one sentence why it was produced there.

Every text the person reads as it is (the explanation, the answer to a question and the full briefing) is also checked
for figures: no number may appear that was not in what the model read, which is the facts sheet. The check is the same
on the device and in the cloud, and it runs while the text is written (`figureGate` in
[`prompts.js`](../web/scripts/keeper/prompts.js)) and again on the finished text (`onlyKnownFigures`): a figure that is
not yet complete waits, the first figure the model did not read closes the gate so that nothing more of that attempt
is shown, and the request is made once more without showing it (`runChecked` in [`runner.js`](../web/scripts/keeper/runner.js); on the device, each section of the briefing
has its own check). If the second attempt fails too, there is no answer, and nothing invented reaches the person.

## The routing table

One pure function, `decideRoute` in [`web/scripts/keeper/routing.js`](../web/scripts/keeper/routing.js), decides
where a task runs and which Firebase AI Logic `InferenceMode` makes that happen. Its inputs are the task, the output
language, the size of the whole prompt, the state of the on-device model (`LanguageModel.availability()`:
`available`, `downloadable`, `downloading` or `unavailable`) and four cloud conditions: configured, allowed by the
person, online, and enabled in Remote Config.

| Situation | Route | `InferenceMode` |
| --- | --- | --- |
| Gemini Nano available, language supported, text fits, cloud not allowed | Device | `ONLY_ON_DEVICE` |
| The same, with the cloud allowed | Device, with the cloud as a safety net | `PREFER_ON_DEVICE` |
| Catalan output (Gemini Nano does not write Catalan), cloud allowed | Cloud | `ONLY_IN_CLOUD` |
| Catalan output, cloud not allowed | Device, in Spanish, with a notice | `ONLY_ON_DEVICE` |
| Catalan question in the conversation (`phrase`), cloud not allowed | Not phrased: the engine's own words are shown, or the permission is asked | none |
| Catalan course advice (`advise`), cloud not allowed | No reasons: the courses the engine found are shown as they are, or the permission is asked | none |
| Full brief, cloud allowed and online | Cloud: a long document reads better from the larger model | `ONLY_IN_CLOUD` |
| Full brief, Gemini Nano available, no usable cloud (offline, not allowed, or the person chose the device) | Device, one single-turn request per section (`document-in-parts`) | `ONLY_ON_DEVICE` |
| Full brief in Catalan, no usable cloud | Not written on the device: the permission is asked, or the panel says why (`language`) | none |
| A photo, Gemini Nano available, whatever the cloud (`image-on-device`) | Device; in Catalan, written in Spanish | `ONLY_ON_DEVICE` |
| A photo, no on-device model, whatever the cloud | Not read: the download is offered if it is possible, and the person can paste the text instead | none |
| A prompt larger than the on-device window | Cloud if allowed; otherwise Workray AI asks for permission | `ONLY_IN_CLOUD` |
| Gemini Nano downloadable | Workray AI offers the download (the person's click starts it) | none |
| No on-device model, cloud allowed | Cloud | `ONLY_IN_CLOUD` |
| No on-device model, cloud configured but not allowed | Workray AI asks for permission | none |
| No on-device model and no usable cloud (not configured, offline, or switched off in Remote Config) | Off: the journey is done by hand | none |

A prompt larger than anything Workray AI sends (60,000 characters) is refused in every case. The order of the rules
is the privacy policy: the device comes first, and without the person's permission the only inference mode the router
can return is `ONLY_ON_DEVICE`.

## The privacy guarantee

1. Before the person allows the cloud, Workray makes no request to Google: no App Check, no Remote Config, no
   Firebase Installations, no model call. On-device tasks use a separate Firebase app (`keeper-device`) built with
   placeholder options that identify no project; in `ONLY_ON_DEVICE` mode the SDK has no code path to the network.
   The cloud app (`keeper-cloud`), App Check and Remote Config are created only by a task that goes to the cloud with
   permission. Reading the state of the cloud, which the status line does all the time, contacts nothing: it uses the
   Remote Config values a cloud task has already fetched, or the defaults in the code until the first one
   (`knownSettings` in [`firebase.js`](../web/scripts/keeper/firebase.js)).
2. The permission is stored in `localStorage` under `faro-keeper-nube`. The `faro-` prefix is the product's storage
   namespace, so "Erase everything" erases it. Withdrawing the permission cancels any cloud task in flight, deletes the
   cloud app and the debug token from the page, and deletes the databases the SDK created in the browser. If the
   browser cannot store the permission (storage blocked or full), it lasts for the page only; if it can, the stored
   value decides.
   The permission is also the "cloud" choice of where the AI works: allowing it, from the choice or from the full
   briefing, clears a stored "device" choice, and with "device" the core holds no permission, so the only mode the
   router can return is `ONLY_ON_DEVICE`.
   The permission is read again before anything leaves the device: when the task is routed, before its model is built
   and after the cloud SDK has loaded. A task that withdrawal catches on its way keeps its route if it was a device task, and
   then runs strictly in `ONLY_ON_DEVICE`; a cloud task sends nothing.
3. Before any text can leave the device, it goes through `limpiarDatosPersonales`, the same personal-data cleaner the
   engine applies to every story (`src/seguridad/privacidad.ts`, loaded from the engine build). It removes emails,
   phone numbers, identity documents, bank accounts and similar data. If the cleaner cannot be loaded, nothing is
   sent: a cloud task stops, and a device task with the cloud as a safety net runs strictly on the device.
4. Report tasks see only the facts sheet built from the report (below), never the person's story.
5. A photo never leaves the device, not even with the cloud permission: the cleaner works on text, and nothing can
   remove a name, a face or an address from a picture before it is sent. The photo goes through Firebase AI Logic like
   every other task, by the device-only app in `ONLY_ON_DEVICE` mode, which answers with Gemini Nano or throws and has
   no code path to the network; the image input is declared in the on-device model's expected inputs
   (`expectedWithImage`) and sent as inline data (`readImage` in `firebase.js`). The SDK hands the image to Chrome as
   a `data:` address that the browser answers with the address's own bytes, without the network; that is the only
   reason the site's `connect-src` admits the `data:` scheme, on the pages that have Workray AI and nowhere else, and
   it opens no origin. The photo is never stored: nothing is written to `localStorage`, IndexedDB or the Cache
   Storage, and the file picker lets go of the file at once. While it is read, the image lives in the memory of the
   page, inside the on-device session that the SDK keeps after answering and offers no call to close; that session is
   destroyed when the next on-device request creates its own, or when the page is closed, and never goes to disk or to
   the network. Without Gemini Nano the person pastes the text, which is scrubbed and goes to the cloud only with
   their permission.

### How it is tested

The tests run with Node's test runner and no network (`pruebas/ayudas/sin-red.ts` blocks every connection that
leaves the machine). One file at a time:

```sh
node --import=./pruebas/ayudas/sin-red.ts --test pruebas/web-keeper/routing.test.ts
```

| File | What it fixes |
| --- | --- |
| `pruebas/web-keeper/routing.test.ts` | Every row of the routing table, and an exhaustive walk through 540 situations without permission in which no decision reaches the cloud. |
| `pruebas/web-keeper/briefing.test.ts` | The full briefing over a real report: where it is written (device offline, cloud with permission and a connection, not offered without the model offline or in Catalan offline), one single-turn request per section with only its facts, one more attempt and then the fixed text, and the part number moving on only when a part is finished. |
| `pruebas/web-keeper/keeper.test.ts` | The facade end to end, with the real router, the real gateway over a double of the Firebase SDK, and the engine's real cleaner: no App Check, Remote Config or cloud app before permission; scrubbed text in the cloud; nothing sent without the cleaner; `source` as the SDK reports it; the Catalan fallback note; Remote Config switching the cloud off; withdrawal. |
| `pruebas/web-keeper/firebase.test.ts` | The gateway with the SDK double (`sdk-double.ts`): what each kind of model loads, App Check in debug mode before `getAI`, `inferenceSource`, streaming, Remote Config bounds, withdrawal of the permission while the SDK loads, the hybrid parameters (declared languages, the schema on both sides, no image inputs in a text model). |
| `pruebas/web-keeper/privacy.test.ts` | The scrubber with the real cleaner, and its fail-closed behavior. |
| `pruebas/web-keeper/photo.test.ts` | The photo: never a cloud route in any of the 16 cloud situations, Spanish for Catalan, JPEG and PNG checked by their bytes (a PDF, a GIF or a renamed file are refused), the 10 MB limit, the reading through the SDK (the device-only app, `ONLY_ON_DEVICE`, the image declared and sent with the instruction in one turn), the real cleaner on the answer and failing closed, cancellation, and nothing written to any storage. |
| `pruebas/web-keeper/conversation.test.ts` | The conversation tasks: only an option of the closed list counts (good, ambiguous, empty and invented answers), the checks on a wording, the route (device, cloud only with permission and scrubbed, never a Catalan question in Spanish). |
| `pruebas/web-keeper/courses.test.ts` | The course-advice tasks: only courses of the list the engine found, at most three and without repeats; a reason with a figure or a price its sheet does not have, or with any address, is dropped; only admitted search values; the route (device, cloud only with permission and scrubbed, never a Catalan reason in Spanish). |
| `pruebas/web-keeper/prompts.test.ts` | How answers are checked: invented tasks and reused quotes are dropped, malformed answers give nothing, task numbers that do not exist are ignored; the report instructions. |
| `pruebas/web-keeper/facts.test.ts` | The facts sheet over a real report: dates and periods in the person's language, official names quoted, no Spanish keyword without its English label. |
| `pruebas/web-keeper/config.test.ts` | The example configuration has the shape the loader reads, its placeholders never count as a configuration, and App Check is in exactly one of its two modes (debug token or site key). |
| `pruebas/web-keeper/app-check.test.ts` | Production App Check with the SDK double: the reCAPTCHA Enterprise provider with the site key and automatic renewal, no debug token, and a Trusted Types default policy that admits only the two reCAPTCHA script addresses. |
| `pruebas/web-keeper/ui-*.test.ts` | The interface: the status line, the "What I understood" card, the engine's questions as a conversation (fallback to the engine's question and to the buttons, and the engine receiving exactly the chosen option), the course box (fallback to the engine's matches without reasons, and a clear sentence when nothing fits), the task proposals in the journey, the line under "Full briefing" with its step line, and the photo of a CV or a job offer (no model, formats and size, confirmation before anything enters the journey, discarding, its 30-second limit, Catalan, no storage, and the parity of its texts in the three languages). |

At the network level, `pruebas/plataforma/csp-origenes-del-keeper.test.ts` fixes that the site's Content Security
Policy admits exactly the four origins listed under "Content Security Policy" below, so the browser itself blocks any
other destination.

## Where each piece lives

| Path | Role |
| --- | --- |
| [`web/scripts/keeper/keeper.js`](../web/scripts/keeper/keeper.js) | The facade the interface uses: state, download, consent and every task in the table above. |
| [`web/scripts/keeper/runner.js`](../web/scripts/keeper/runner.js) | How one task runs: cloud conditions, route, scrubbing, model, generation, the permission read again before anything is sent, and the check of figures. |
| [`web/scripts/keeper/briefing.js`](../web/scripts/keeper/briefing.js) | The full briefing: in the cloud, or on the device by sections, each checked, retried once and otherwise fixed. |
| [`web/scripts/keeper/routing.js`](../web/scripts/keeper/routing.js) | `decideRoute`, the table above, without side effects. |
| [`web/scripts/keeper/firebase.js`](../web/scripts/keeper/firebase.js) | The only module that imports the Firebase SDK: `initializeApp`, App Check, Remote Config, `getAI` with `GoogleAIBackend`, `getGenerativeModel` with the chosen `InferenceMode`, `initializeDeviceModel`, `generateContent` and `generateContentStream`, and `readImage` for a photo. |
| [`web/scripts/keeper/settings.js`](../web/scripts/keeper/settings.js) | The Remote Config parameters, their defaults in the code and the bounds that keep a mistake in the console from breaking anything. Pure: no SDK. |
| [`web/scripts/keeper/device.js`](../web/scripts/keeper/device.js) | `LanguageModel.availability()` with the task's languages (and the image input, for a photo), and the model download. |
| [`web/scripts/keeper/photo.js`](../web/scripts/keeper/photo.js) | A photo of a CV or a job offer: its format and size, its route (device only), the instruction, and the scrubbing of what was read. The reading itself is `readImage` in `firebase.js`. |
| [`web/scripts/keeper/prompts.js`](../web/scripts/keeper/prompts.js), [`conversation.js`](../web/scripts/keeper/conversation.js), [`courses.js`](../web/scripts/keeper/courses.js) | Every instruction and JSON schema, and the checks on each answer; the conversation tasks and the course-advice tasks in their own files. |
| [`web/scripts/keeper/facts.js`](../web/scripts/keeper/facts.js), [`labels.js`](../web/scripts/keeper/labels.js), [`wording.js`](../web/scripts/keeper/wording.js) | The facts sheet a report task may use, the English labels of the report's coded values, and the dates and official names written for the person's language. |
| [`web/scripts/keeper/privacy.js`](../web/scripts/keeper/privacy.js) | The scrubbing before the cloud. |
| [`web/scripts/keeper/config.js`](../web/scripts/keeper/config.js) | Reads `keeper.config.json` from the site's own origin, with App Check in debug mode (local) or with the reCAPTCHA Enterprise site key (published site). |
| [`web/scripts/keeper/recaptcha.js`](../web/scripts/keeper/recaptcha.js) | The Trusted Types `default` policy for reCAPTCHA Enterprise: it admits only the two reCAPTCHA script addresses. |
| [`web/scripts/keeper/ui/`](../web/scripts/keeper/ui/) | The interface. `core.js` is its only door to the core of the module and `start.js` mounts it in the journey. `choice.js` offers where the AI works, `status.js` is the status line, `consent.js` the cloud permission dialog and `badge.js` the source badge. Step 1 of the journey has `intake.js` (what the occupation step needs from it), `photo.js` (the photo of a CV or a job offer) and `understood.js` (the "What I understood" card); `question.js` puts the engine's questions as a conversation, and `tasks.js` and `provenance.js` handle the task proposals and their AI provenance. The roadmap has the "What would you like to learn?" course box (`courses.js`, with its logic in `course-search.js`). The report panel (`panel.js`, titled by the `keeper.panel.title` key, "Ask {ia}") writes its answers with `answer.js` and the full briefing with `briefing.js`. |
| [`web/terceros/firebase/`](../web/terceros/firebase/) | The ESM builds of `firebase@13.3.0`, served from this site, with their license and provenance. |

The facts sheet deserves a word. The brief report carries some fields as Spanish text (periods such as "12 meses a
junio de 2026", group and sector names, survey wording). Handed to a model as they are, those words leak into an
English answer half translated. So the sheet writes every date and period again in the person's language with
`Intl.DateTimeFormat`, writes every coded value (levels, trends, times) as an English label, and keeps official names
that exist only in Spanish or Catalan exactly as published, in double quotes, saying they are official names. The
instructions tell the model to copy quoted text literally.

## Gemini Nano in Chrome

Chrome on desktop exposes Gemini Nano to web pages through its Prompt API from Chrome 148; Firebase AI Logic supports
on-device inference from Chrome 139 with SDK 12.5.0 or later. Chrome publishes these requirements: Windows 10 or 11,
macOS 13 or later, Linux, or ChromeOS on Chromebook Plus; at least 22 GB free on the volume that holds the Chrome
profile; a GPU with more than 4 GB of video memory, or 16 GB of RAM and 4 CPU cores; and an unmetered connection for
the first download. If free space falls below 10 GB after the download, Chrome removes the model.

1. Open Workray in Chrome on `http://localhost` or `http://127.0.0.1` (`npm run servir`), or on its HTTPS address.
2. If Workray AI's status line offers "Get the on-device model", click it. Chrome downloads the model once; the
   status line shows the real progress. Afterwards the model works without a network.
3. If Workray AI says the on-device model is not available, open `chrome://on-device-internals`: it shows the model's
   state and why Chrome declined it.

Everything except a photo sends text only. Reading a photo needs a model that accepts image input: Workray AI asks Chrome with `LanguageModel.availability()`, declaring the image input, and without a positive answer it offers the download when that is possible or to paste the text instead.

## Firebase for the cloud

The device route needs no Firebase project. The cloud route does:

1. In the [Firebase console](https://console.firebase.google.com), create a project. Google Analytics is not needed;
   the no-cost Spark plan is enough.
2. Open **AI Services > AI Logic**, choose **Get started** and select the **Gemini Developer API**. The console
   enables the APIs it needs and creates the Gemini API key on the server side; that key never goes into the app.
3. Register a web app when the console asks, and copy its `firebaseConfig` object.
4. App Check: Firebase AI Logic rejects every request without a valid App Check token. In **Security > App Check >
   APIs**, check that Firebase AI Logic is enforced. Then, in **App Check > Apps**, open the web app's menu, choose
   **Manage debug tokens** and add a debug token. For local development, Workray uses App Check with that debug token
   and a custom provider that is never called, so no reCAPTCHA script is loaded. The published site uses reCAPTCHA
   Enterprise instead ([Production App Check](#production-app-check)).
5. Copy the example configuration and fill it in with the `firebaseConfig` values and the debug token:

   ```sh
   cp web/keeper.config.example.json web/keeper.config.json
   ```

   ```json
   {
     "firebase": { "apiKey": "…", "authDomain": "…", "projectId": "…", "storageBucket": "…",
       "messagingSenderId": "…", "appId": "…" },
     "appCheckDebugToken": "…"
   }
   ```

   `apiKey`, `projectId`, `appId` and one App Check field are required: `appCheckDebugToken` for local development,
   or `appCheckSiteKey` on the published site; a debug token wins when both are present. Values that still start with
   `<` count as missing, and without them the cloud stays "not configured". `web/keeper.config.json` is ignored by
   Git, and the publishable build replaces it (see below).
6. Optionally, create these parameters in **Remote Config** and publish them. Until a fetch succeeds, and always
   before the person's permission, the defaults in the code apply.

| Parameter | Type | Default | Effect |
| --- | --- | --- | --- |
| `keeper_cloud_model` | String | `gemini-3.5-flash-lite` | The cloud model. A value that is not a plain model name keeps the default. |
| `keeper_cloud_enabled` | Boolean | `true` | `false` switches the cloud off for everyone: Workray AI then works on the device only. |
| `keeper_device_max_chars` | Number | `12000` | The largest prompt, in characters, sent to the on-device model; larger ones need the cloud. Values outside 1,000 to 24,000 keep the default. |

Remote Config is fetched at most once an hour, with a 10-second timeout; a failed fetch keeps the last values or the
defaults.

### Content Security Policy

The site's `connect-src` admits exactly the origins the cloud route of Workray AI uses, and only these:
`https://firebasevertexai.googleapis.com` (the model), `https://content-firebaseappcheck.googleapis.com` (App Check),
`https://firebaseremoteconfig.googleapis.com` and `https://firebaseinstallations.googleapis.com` (Remote Config). The
SDK modules are served from the site itself. The only other origins are the `/recaptcha/` paths of reCAPTCHA
Enterprise, for production App Check. Besides origins, it admits the `data:` scheme, for the photo
([privacy guarantee](#the-privacy-guarantee), point 5): it opens no origin.

### Production App Check

The published site protects the cloud with App Check and the reCAPTCHA Enterprise provider (the console calls it
Fraud Defense), with a score-based site key for the site's domains. The site key is public; there is no secret key to
configure.

- **What the build publishes.** `npm run construir` writes the published `keeper.config.json`: the Firebase project of
  the local file and the site key (`appCheckSiteKey`), never the debug token. It refuses to produce an output that
  contains the local debug token in any file ([Deployment](despliegue.md)).
- **What runs in the browser.** Only after the person allows the cloud, `firebase.js` initializes App Check with
  `ReCaptchaEnterpriseProvider` and `isTokenAutoRefreshEnabled: true`, as the
  [App Check documentation](https://firebase.google.com/docs/app-check/web/recaptcha-enterprise-provider) sets it:
  the SDK renews the token at about half its lifetime. The SDK then loads
  `https://www.google.com/recaptcha/enterprise.js?render=explicit`, which loads its versioned script from
  `https://www.gstatic.com/recaptcha/` and an invisible frame from `https://www.google.com/recaptcha/`.
- **Content Security Policy.** `script-src`, `frame-src` and `connect-src` admit the paths that the
  [reCAPTCHA documentation](https://docs.cloud.google.com/recaptcha/docs/faq) gives for a policy without nonces:
  `https://www.google.com/recaptcha/` and `https://www.gstatic.com/recaptcha/` for scripts,
  `https://www.google.com/recaptcha/` and `https://recaptcha.google.com/recaptcha/` for frames, and
  `https://www.google.com/recaptcha/` for connections. There is still no inline script.
- **Trusted Types.** Both the App Check SDK and the reCAPTCHA loader assign their script address as a plain string,
  which an enforced Trusted Types policy only accepts through a policy named `default`.
  [`recaptcha.js`](../web/scripts/keeper/recaptcha.js) creates it with one rule: those two script addresses, and no
  HTML or script text. reCAPTCHA's own script creates its policy, `goog#html`. Both names are declared in the CSP.
- **Cross-origin isolation.** COOP and COEP do not change. reCAPTCHA serves its scripts with
  `Cross-Origin-Resource-Policy: cross-origin`, and its frame with `Cross-Origin-Embedder-Policy: require-corp`.

## Production hardening

- **The App Check debug token is for local development only.** It grants access to the project's Firebase AI Logic
  quota to whoever holds it. Never commit `web/keeper.config.json`, never publish a site with a debug token in it, and
  revoke tokens in the console when they are no longer needed.
- **The published site uses reCAPTCHA Enterprise** ([Production App Check](#production-app-check)). Never add
  `localhost` to the reCAPTCHA key's domains: local development uses the debug token.
- **Restrict the Firebase API key by API and rely on App Check, not on the referrer.** The site sends
  `Referrer-Policy: no-referrer`, so an HTTP-referrer restriction on the key would block every request. Restrict the
  key to the APIs it needs in the Google Cloud console instead, and keep App Check enforced.
- **The free tier of the Gemini Developer API may use the data sent to improve Google's products.** Workray
  removes the personal data it recognizes before sending, and the consent dialog says what is sent and to whom. A
  deployment that needs stronger terms should use a paid tier or the Agent Platform backend.

## Measured limits

Measured in Chrome 157 on desktop with Gemini Nano, November 2026:

- The on-device context window is 9,216 tokens. The facts sheet is kept under about 1,500 tokens (6,000 characters)
  and the whole prompt under 12,000 characters, which leaves room for the answer.
- The on-device model reads and writes English, Spanish, French, German and Japanese. It does not write Catalan:
  Catalan readers get a Spanish answer on the device with a note saying why, or a Catalan answer from the cloud with
  permission.
- One turn per request: the on-device model has no chat. A follow-up question carries the last three questions and
  answers inside the prompt.
- A session starts and gives its first answer in about 2 seconds; a JSON answer constrained by a schema takes about
  6 seconds; a streamed answer shows its first words after about 0.7 seconds.
- The Prompt API is not available in Web Workers, so Workray AI runs on the page.
- Firebase's AI monitoring does not show on-device requests.
