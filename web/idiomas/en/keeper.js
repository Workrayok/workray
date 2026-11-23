// Texts of the Keeper, the generative AI layer of the journey: its status, the cloud permission, what it understood,
// the tasks it suggests and the panel of the report.
/** @type {Readonly<Record<string, string>>} */
export const TEXTOS_KEEPER = {
  // The visible name of the AI, provisional. Every text cites it as {ia} (scripts/textos.js), so changing it means
  // editing this value in the three languages.
  'marca.ia': 'Workray AI',
  'keeper.status.name': '{ia} status',
  'keeper.status.device': '{ia} ready on this device',
  'keeper.status.cloud': '{ia} ready · Gemini in the cloud',
  'keeper.status.download': 'Get the on-device model',
  'keeper.status.downloading': 'Getting the on-device model · {percent}%',
  'keeper.status.download-failed': 'The on-device model could not be downloaded. You can try again.',
  'keeper.status.allow': '{ia} is off · allow the cloud',
  'keeper.status.withdraw': 'Withdraw cloud permission',
  'keeper.consent.title': 'Allow {ia} to use the cloud?',
  'keeper.consent.what':
    '{ia} works on this device when your browser offers a model. When it cannot, it needs the cloud, which also writes long documents such as the full briefing when you allow it. With your permission, what you write about your work and the facts of your report that you ask about are sent to Gemini, from Google, through Firebase AI Logic.',
  'keeper.consent.clean':
    'Before anything is sent, Workray removes the personal data it recognizes: email addresses, phone numbers, identity documents and similar.',
  'keeper.consent.rest':
    'Nothing is sent to Google until you allow it, and nothing is sent to a Workray server. You can withdraw this permission whenever you want, with “Withdraw cloud permission” next to {ia}’s status. Without {ia}, the whole journey still works by hand.',
  'keeper.consent.allow': 'Allow the cloud',
  'keeper.consent.decline': 'Not now',
  'keeper.source.device': 'On this device',
  'keeper.source.cloud': 'Gemini in the cloud',
  'keeper.choice.title': 'Where should {ia} work?',
  'keeper.choice.lead': 'You can change it whenever you want from {ia}’s status.',
  'keeper.choice.device.who': 'Gemini Nano in Chrome · through Firebase AI Logic',
  'keeper.choice.device.text': 'Nothing you write leaves this device.',
  'keeper.choice.device.use': 'Use this device',
  'keeper.choice.device.downloadable': 'Chrome can download the model to this device.',
  'keeper.choice.device.coming': 'Chrome is getting the model for this device.',
  'keeper.choice.device.unavailable': 'This browser does not offer a model on this device.',
  'keeper.choice.cloud.who': 'Gemini, from Google · through Firebase AI Logic',
  'keeper.choice.cloud.text':
    'What you write about your work is sent to Gemini only with your permission, after Workray removes the personal data it recognizes.',
  'keeper.choice.cloud.use': 'Use the cloud',
  'keeper.choice.cloud.meanwhile': 'You can use it while the model downloads.',
  'keeper.choice.cloud.offline': 'There is no connection right now.',
  'keeper.choice.cloud.unavailable': 'The cloud is not available here right now.',
  'keeper.choice.none.title': 'Without AI',
  'keeper.choice.none.text': 'Every step of the journey works by hand. The report uses the same official data.',
  'keeper.choice.none.use': 'Continue without AI',
  'keeper.choice.change': 'Change where {ia} works',
  'keeper.choice.status.none': '{ia} is off · the journey works by hand',
  'keeper.understood.reading': '{ia} is reading what you wrote…',
  'keeper.understood.title': 'What I understood',
  'keeper.understood.occupation': 'Occupation',
  'keeper.understood.workplace': 'Workplace',
  'keeper.understood.tasks': 'Tasks',
  'keeper.understood.engine': 'See the official Spanish terms passed to the engine',
  'keeper.understood.confirm': 'That’s right',
  'keeper.understood.rephrase': 'Let me rephrase',
  'keeper.understood.rephrase-reply': 'Tell me again, in your own words.',
  'keeper.question.phrasing': '{ia} is writing the question…',
  'keeper.question.original': 'See the engine’s question',
  'keeper.question.answer.label': 'Your answer',
  'keeper.question.answer.placeholder': 'Answer in your own words, or pick an option above.',
  'keeper.question.reading': '{ia} is reading your answer…',
  'keeper.question.taken': '{ia} took this as',
  'keeper.question.quoted': '“{option}”',
  'keeper.question.change': 'Change',
  'keeper.question.pick': 'I am not sure which option your answer means. Pick the one that fits best.',
  'keeper.courses.ask': 'What would you like to learn?',
  'keeper.courses.placeholder':
    'For example: I would like to use AI to write my notes faster, but I only have evenings.',
  'keeper.courses.send': 'Find courses',
  'keeper.courses.searching': '{ia} is reading what you would like to learn…',
  'keeper.courses.choosing': '{ia} is choosing from the catalog…',
  'keeper.courses.lead': 'These are the courses in the catalog that best fit what you asked.',
  'keeper.courses.why': 'Why it fits:',
  'keeper.courses.free': 'Free',
  'keeper.courses.note':
    '{ia} only suggests courses that are in the catalog, with their official details. It never invents one.',
  'keeper.courses.found': 'These courses in the catalog match your words.',
  'keeper.courses.none': 'No course in the catalog fits what you asked. You can look through the full catalog.',
  'keeper.courses.catalog': 'See the full catalog',
  'keeper.courses.failed': 'The catalog could not be searched just now. Try again.',
  'keeper.tasks.suggested': 'Suggested by {ia}',
  'keeper.tasks.marked-one': '{ia} marked one task you mentioned. Keep it if it is yours, or untick it.',
  'keeper.tasks.marked-many':
    '{ia} marked {count} tasks you mentioned. Keep the ones that are yours and untick the rest.',
  'keeper.panel.title': 'Ask {ia}',
  'keeper.panel.lead':
    '{ia} explains your report in plain language. It can be wrong: the data in the report comes from official sources, and {ia} only explains it.',
  'keeper.panel.explain': 'Explain my report',
  'keeper.panel.briefing': 'Full briefing',
  'keeper.panel.briefing.note': 'The full briefing is a long document and is written in the cloud.',
  'keeper.panel.briefing.note.device':
    'Without the cloud, {ia} writes the full briefing on this device, one part at a time.',
  'keeper.panel.briefing.off.offline':
    'The full briefing needs a connection or {ia}’s model on this device, and neither is available now. Your report is complete without it. Try again when you are back online.',
  'keeper.panel.briefing.off.no-model':
    'To write the full briefing on this device, get {ia}’s model first. You can also allow the cloud. Your report is complete without it.',
  'keeper.panel.briefing.off.language':
    'The model on this device does not write your language, so the full briefing can only be written in the cloud, which cannot be used now. Your report is complete without it.',
  'keeper.panel.briefing.part': 'Writing part {part} of {parts} on this device…',
  'keeper.panel.briefing.fixed':
    '{ia} could not write every part on this device. Those parts say where to find them in your report.',
  'keeper.briefing.fixed.occupation':
    'About your occupation: {ia} could not write this part on this device. Your report shows your exposure to AI, with its score.',
  'keeper.briefing.fixed.tasks':
    'About your tasks: {ia} could not write this part on this device. Your report goes through them one by one, with the exposure of each.',
  'keeper.briefing.fixed.market':
    'About the job market: {ia} could not write this part on this device. Your report shows its figures, each with its source.',
  'keeper.briefing.fixed.ai-at-work':
    'About AI at work today: {ia} could not write this part on this device. Your report gives these figures, each with its source.',
  'keeper.briefing.fixed.closing':
    'What to look at first: {ia} could not write this part on this device. Your report lists what to watch, with its dates.',
  'keeper.panel.question.1': 'Which of my tasks are most exposed to AI?',
  'keeper.panel.question.2': 'What does the job market look like for my occupation?',
  'keeper.panel.question.3': 'What should I look at first?',
  'keeper.panel.ask.label': 'Your question about the report',
  'keeper.panel.ask.placeholder': 'Ask about your report',
  'keeper.panel.ask.send': 'Ask',
  'keeper.panel.answers': 'Answers from {ia}',
  'keeper.panel.thinking': '{ia} is thinking…',
  'keeper.off.no-model': '{ia}’s model is not on this device yet, so it cannot answer here.',
  'keeper.off.needs-consent': 'This needs the cloud, and {ia} does not have your permission to use it.',
  'keeper.off.not-configured': 'The cloud is not set up in this copy of Workray, so {ia} cannot do this here.',
  'keeper.off.offline': 'There is no connection, so {ia} cannot reach the cloud. Try again when you are back online.',
  'keeper.off.disabled': '{ia}’s cloud service is switched off for now. Try again later.',
  'keeper.off.too-long': 'This is too long for the on-device model. It can only be done in the cloud.',
  'keeper.off.language':
    'The model on this device does not write your language, and the cloud cannot be used now. Try again later.',
  'keeper.off.failed': '{ia} could not answer. Try again.',
};
