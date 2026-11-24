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
    'Nothing is sent to Google until you allow it, and nothing is sent to a Workray server. On the free tier of the Gemini Developer API, the one Firebase AI Logic offers at no cost, Google states that what is sent may be used to improve its products; the page “Your data” explains it. You can withdraw this permission whenever you want, with “Withdraw cloud permission” next to {ia}’s status. Without {ia}, the whole journey still works by hand.',
  'keeper.consent.allow': 'Allow the cloud',
  'keeper.consent.decline': 'Not now',
  'keeper.consent.recaptcha.before': 'This site is protected by reCAPTCHA and the Google ',
  'keeper.consent.recaptcha.privacy': 'Privacy Policy',
  'keeper.consent.recaptcha.between': ' and ',
  'keeper.consent.recaptcha.terms': 'Terms of Service',
  'keeper.consent.recaptcha.after': ' apply.',
  'keeper.consent.data': 'Read “Your data”: {ia} and the cloud',
  'keeper.source.device': 'On this device',
  'keeper.source.cloud': 'Gemini in the cloud',
  'keeper.why.on-device': 'Gemini Nano is ready in this browser, so this stayed on this device.',
  'keeper.why.on-device-with-cloud-net': 'Gemini Nano is ready in this browser, so the cloud was not needed.',
  'keeper.why.device-to-cloud':
    'The model on this device could not answer this time, so Gemini in the cloud did, with your permission.',
  'keeper.why.language-fallback':
    'Gemini Nano does not write Catalan yet, so this was written in Spanish on this device.',
  'keeper.why.language-needs-cloud':
    'Gemini Nano does not write Catalan yet, so Gemini in the cloud wrote this, with your permission.',
  'keeper.why.long-document':
    'A long document reads better in the cloud, so it was written there, with your permission.',
  'keeper.why.document-in-parts': 'Without the cloud, this device wrote the document one part at a time.',
  'keeper.why.exceeds-device-window':
    'This was too long for the model on this device, so Gemini in the cloud read it, with your permission.',
  'keeper.why.no-device-model':
    'This browser does not offer a model on this device, so Gemini in the cloud answered, with your permission.',
  'keeper.why.image-on-device': 'Your photo never leaves this device.',
  'keeper.choice.title': 'Where should {ia} work?',
  'keeper.choice.lead': 'You can change it whenever you want from {ia}’s status.',
  'keeper.choice.device.who': 'Gemini Nano in Chrome · through Firebase AI Logic',
  'keeper.choice.device.text': 'Nothing you write leaves this device.',
  'keeper.choice.device.use': 'Use this device',
  'keeper.choice.device.downloadable': 'Chrome can download the model to this device.',
  'keeper.choice.device.coming': 'Chrome is getting the model for this device.',
  'keeper.choice.device.unavailable': 'This browser does not offer a model on this device.',
  'keeper.choice.device.where': 'Available in Chrome on a computer, not yet on phones.',
  'keeper.choice.device.needs':
    'Chrome needs Windows 10 or 11, macOS 13 or later, Linux or a Chromebook Plus, with 22 GB of free space and 16 GB of memory or a graphics card with more than 4 GB.',
  'keeper.choice.cloud.who': 'Gemini, from Google · through Firebase AI Logic',
  'keeper.choice.cloud.text':
    'What you write about your work is sent to Gemini only with your permission, after Workray removes the personal data it recognizes.',
  'keeper.choice.cloud.use': 'Use the cloud',
  'keeper.choice.cloud.meanwhile': 'You can use it while the model downloads.',
  'keeper.choice.cloud.offline': 'There is no connection right now.',
  'keeper.choice.cloud.unavailable': 'The cloud is not available here right now.',
  'keeper.choice.none.title': 'Without AI',
  'keeper.choice.none.text':
    'Every step of the journey works by hand, and the report uses the same official data. Without AI, Workray reads the name of your job or a short sentence in English, and you can also search the official classification.',
  'keeper.choice.none.use': 'Continue without AI',
  'keeper.choice.change': 'Change where {ia} works',
  'keeper.choice.status.none': '{ia} is off · the journey works by hand',
  'keeper.understood.reading': '{ia} is reading what you wrote…',
  'keeper.understood.title': 'What I understood',
  'keeper.understood.occupation': 'Occupation',
  'keeper.understood.workplace': 'Workplace',
  'keeper.understood.tasks': 'Tasks',
  'keeper.understood.engine': 'See the official terms Workray used',
  'keeper.understood.confirm': 'That’s right',
  'keeper.understood.rephrase': 'Let me rephrase',
  'keeper.understood.rephrase-reply': 'Tell me again, in your own words.',
  'keeper.question.phrasing': '{ia} is writing the question…',
  'keeper.question.original': 'See the original question',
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
  // A photo of a CV or a job offer, read on this device only (scripts/keeper/ui/photo.js).
  'keeper.photo.button': 'Photo of your CV or a job offer',
  'keeper.photo.ask':
    'Do you want to show me instead of telling me? Choose a photo of your CV or of a job offer you are thinking about. I read it on this device, and the image never leaves it.',
  'keeper.photo.formats': 'I read JPEG and PNG photos of up to {mb} MB.',
  'keeper.photo.language':
    'The model on this device does not write your language, so I will write what I read in Spanish.',
  'keeper.photo.kind.cv': 'My CV',
  'keeper.photo.kind.offer': 'A job offer',
  'keeper.photo.format':
    'I can only read JPEG and PNG photos. A PDF or another kind of file does not work: take a photo or a screenshot of the page and choose that one.',
  'keeper.photo.too-large': 'This photo is larger than {mb} MB. Choose a smaller one, or a screenshot of the page.',
  'keeper.photo.reading.cv': 'Reading your CV on this device…',
  'keeper.photo.reading.offer': 'Reading the job offer on this device…',
  'keeper.photo.reading.note': 'Nothing is uploaded or saved. Only the text you confirm enters your journey.',
  'keeper.photo.read.title': 'What I read',
  'keeper.photo.read.left-out':
    'I tried to leave out your name, address, phone number and date of birth. Please check.',
  'keeper.photo.confirm': 'That’s right',
  'keeper.photo.correct': 'Let me correct it',
  'keeper.photo.discard': 'Discard it',
  'keeper.photo.discarded':
    'Done, I have let it go. You can tell me about your work in your own words, or choose another photo.',
  'keeper.photo.not-sent':
    'I could not add it yet. Wait until I finish answering, or shorten it a little, and confirm it again.',
  'keeper.photo.slow': 'Reading the photo was taking too long on this device, so I stopped.',
  'keeper.photo.failed': 'I could not read this photo. Try a sharper photo of the whole page, taken straight on.',
  'keeper.photo.no-model': 'Reading photos needs {ia}’s model on this device, and this browser does not have it.',
  'keeper.photo.no-model.download':
    'Reading photos needs {ia}’s model on this device. You can get it from {ia}’s status, under the box.',
  'keeper.photo.paste':
    'You can also paste the text of your CV or of the job offer in the box. It follows the same path as anything you write, and no image is sent.',
  'keeper.off.too-long': 'This is too long for the on-device model. It can only be done in the cloud.',
  'keeper.off.language':
    'The model on this device does not write your language, and the cloud cannot be used now. Try again later.',
  'keeper.off.failed': '{ia} could not answer. Try again.',
};
