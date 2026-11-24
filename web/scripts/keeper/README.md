# The Keeper module (Workray AI)

Workray AI, Workray's hybrid generative-AI layer: Gemini Nano on the device through Firebase AI Logic, Gemini in the
cloud only with the person's permission. The design, the routing table, the privacy guarantee and the setup are in
[`docs/hybrid-ai.md`](../../../docs/hybrid-ai.md).

## Files

| File | Role |
| --- | --- |
| `keeper.js` | The facade. The only file the interface imports (through `ui/core.js`). |
| `runner.js` | One task end to end: cloud conditions, route, scrubbing, model, generation, with the permission read again before anything is sent and the check that no figure is invented. |
| `briefing.js` | The full briefing: one request in the cloud, or on the device one single-turn request per section, each checked, asked for once more and otherwise replaced by its fixed text. |
| `routing.js` | `decideRoute`: where a task runs and with which `InferenceMode`. Pure. |
| `firebase.js` | The only file that imports the Firebase SDK (`../../terceros/firebase/`). Every module is loaded on first use. |
| `settings.js` | The Remote Config parameters (cloud model, cloud switch, on-device text limit), their defaults in the code and the bounds that keep a value that is missing or out of range at its default. Pure: it does not touch the SDK. |
| `device.js` | Availability of Gemini Nano for a task's languages, and its download. |
| `prompts.js` | Instructions, JSON schemas and the checks on each answer. |
| `conversation.js` | The same for the conversation with the engine: saying its question like a person, and mapping a free answer to one of its options. |
| `courses.js` | The same for the course advice: a request turned into search parameters, and at most three courses of the engine's list, each with why it fits. |
| `facts.js` | The facts sheet a report task may use. |
| `labels.js` | The English labels of the report's coded values. |
| `wording.js` | Dates, periods and official names written for the person's language. |
| `photo.js` | A photo of a CV or a job offer: its format and size checked by its bytes, its route (the device only, never the cloud), the instruction, and the scrubbing of what was read. The reading goes through the Firebase AI Logic SDK like every task, by the device-only app in `ONLY_ON_DEVICE` mode (`readImage` in `firebase.js`), which has no path to the network. |
| `privacy.js` | Personal-data scrubbing before the cloud; fails closed. |
| `config.js` | Reads `keeper.config.json` (shape: `web/keeper.config.example.json`): App Check with the debug token (local development) or with the reCAPTCHA Enterprise site key (published site). |
| `recaptcha.js` | The Trusted Types `default` policy for reCAPTCHA Enterprise, created only on the cloud route: it admits the two reCAPTCHA script addresses and nothing else. |
| `ui/` | The interface: the choice of where the AI works (device, cloud or none, remembered), status line, consent dialog, badges, the "What I understood" card, the engine's questions as a conversation (`question.js`), the course box of the roadmap (`courses.js`, `course-search.js`), the photo of a CV or a job offer (`photo.js`), task proposals, report panel and the line under its "Full briefing" (`briefing.js`). |

## Contract of the facade

```js
/** @typedef {'device' | 'cloud'} Source  where the SDK says the answer was produced (inferenceSource) */
/** @typedef {{ off: 'no-model' | 'needs-consent' | 'not-configured' | 'offline' | 'disabled' | 'too-long' | 'language' | 'failed', aborted?: true }} Off */

keeperState();                    // Promise<{ device: 'available' | 'downloadable' | 'downloading' | 'unavailable',
                                  //   cloud: 'ready' | 'needs-consent' | 'not-configured' | 'offline' | 'disabled' }>
onKeeperChange(listener);         // returns the function that stops listening
downloadDeviceModel(onProgress);  // from the person's gesture; progress 0..1; rejects if the download fails
allowCloud(); forbidCloud(); cloudAllowed();

interpretStory(text, { uiLanguage, signal });
//  → { source, language, occupation, workplace, tasks: string[], engineText } | Off
//    occupation, workplace and tasks in the person's language; engineText in Spanish, for the engine
matchTasks(mentioned, official /* { id, text }[] */, { signal });   // → { source, ids: string[] } | Off
phraseQuestion({ question, options, story }, { uiLanguage, signal });  // → { source, text } | Off
readAnswer(answer, { question, options, story }, { uiLanguage, signal });  // → { source, option: string | null } | Off
//  options: { id, text }[], the engine's own; option is one of their ids, or null when the Keeper is not sure
searchCourses(request, { uiLanguage, signal });  // → { source, words: string[], mode, pace } | Off
adviseCourses(request, { occupation, tasks, courses /* { id, sheet }[] */ }, { uiLanguage, signal });
//  → { source, lead: string | null, picks: { id, why: string | null }[] } | Off; ids only from courses, at most three
explainReport(facts, { uiLanguage, focus, signal, onChunk });        // → { source, text, note? } | Off
askAboutReport(question, facts, { uiLanguage, previous, signal, onChunk });  // → the same
briefReport(facts, { uiLanguage, report, signal, onChunk, onPart, fixedPart });
//  → { source, text, fixed?: string[] } | Off: in the cloud with permission and a connection; otherwise on the
//    device, one section of `report` (the InformeBreve) at a time; onPart(part, parts) as each starts; fixed lists
//    the sections written with fixedPart(section), without AI
briefingRoute(uiLanguage);           // → { route: 'cloud' | 'device' } | Off: where the briefing would be written now
factsFromReport(brief, uiLanguage);  // the facts sheet of an InformeBreve, dates in uiLanguage; '' if not a report
photoRoute(uiLanguage);              // → { route: 'device', language } | Off: only ever the device; language is 'es' for 'ca'
readPhoto(photo, { kind /* 'cv' | 'offer' */, uiLanguage, signal });  // → { source: 'device', text, language } | Off
checkPhoto(photo);                   // → { format } | { problem: 'format' | 'size' }: JPEG or PNG by its bytes, MAX_PHOTO_MB
```

No function of the facade throws: a task that cannot run resolves to `Off`, and the journey continues by hand.
`createKeeper(dependencies)` builds a Keeper with its dependencies replaced; the tests in `pruebas/web-keeper/` use
it with a double of the SDK.
