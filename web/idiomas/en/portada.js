// Home page texts (inicio.html): the opening over the first-light photo and the three blocks under it, which explain
// the product in a few seconds: how it works, the hybrid AI (the sun is the device, the sky is the cloud) and the
// engines inside. The AI's name comes from {ia} (marca.ia in keeper.js).
/** @type {Readonly<Record<string, string>>} */
export const TEXTOS_PORTADA = {
  'inicio.portada.etiqueta': 'Hybrid AI · on your device',
  'inicio.portada.lema': 'The X-ray of your work in the age of AI.',
  'inicio.portada.intro':
    'Tell {ia} what you do. Your story stays on your device, and the cloud helps only when you say yes.',
  'inicio.portada.como': 'How it works',
  'inicio.portada.foto':
    'The first rays of the sun rise above Earth’s horizon, seen from the International Space Station.',
  'inicio.como.titulo': 'Three steps. Official data. Your words.',
  'inicio.como.paso-1.titulo': 'Tell {ia} what you do',
  'inicio.como.paso-1.texto':
    'In your own words, in English, Spanish or Catalan. Or show {ia} a photo of your CV or a job offer.',
  'inicio.como.paso-2.titulo': 'Find your official occupation',
  'inicio.como.paso-2.texto':
    'Three engines on your device match your work to the official classification. {ia} asks when something is unclear.',
  'inicio.como.paso-3.titulo': 'Get your report and a plan',
  'inicio.como.paso-3.texto':
    'Each task with its exposure to AI, the job market for your work, and official training you can take next.',
  'inicio.hibrido.titulo': 'Hybrid by design.',
  'inicio.hibrido.dispositivo.quien': 'Gemini Nano in Chrome · through Firebase AI Logic',
  'inicio.hibrido.dispositivo.1': 'Reading your story and your CV',
  'inicio.hibrido.dispositivo.2': 'Asking you questions and understanding your answers',
  'inicio.hibrido.dispositivo.3': 'Explaining your report and answering your questions',
  'inicio.hibrido.dispositivo.4': 'Works offline. Free. Nothing leaves this device.',
  'inicio.hibrido.nube.quien': 'Only with your permission · protected by App Check',
  'inicio.hibrido.nube.1': 'Long documents, like the full briefing of your report',
  'inicio.hibrido.nube.2': 'Catalan, which the on-device model does not write yet',
  'inicio.hibrido.nube.3': 'Devices without a local model, like phones',
  'inicio.hibrido.nube.4': 'Workray removes the personal data it recognizes before anything is sent.',
  'inicio.hibrido.franja':
    'Every answer tells you where it was made: {0} or {1}. Without {ia}, every step still works by hand.',
  'inicio.motores.titulo': 'Inside Workray.',
  'inicio.motores.entrada':
    '{ia} is the translator. The decisions come from deterministic engines that run in your browser.',
  'inicio.motores.vectores.nombre': 'Semantic vectors',
  'inicio.motores.vectores.texto': 'Distilled from Google’s EmbeddingGemma and tuned on official ESCO and ILO texts.',
  'inicio.motores.vectores.ficha': '256 dims · int8 · on device',
  'inicio.motores.clasificador.nombre': 'Phrase classifier',
  'inicio.motores.clasificador.texto':
    'Reads how people really talk about their work and votes for an occupation group.',
  'inicio.motores.clasificador.ficha': 'logistic regression · on device',
  'inicio.motores.preguntas.nombre': 'Bayesian questions',
  'inicio.motores.preguntas.texto': 'Chooses the one question that tells it the most, and {ia} asks it in plain words.',
  'inicio.motores.preguntas.ficha': 'expected information gain',
  'inicio.motores.ia.texto': 'Gemini Nano on your device, Gemini in the cloud with your permission. One SDK.',
  'inicio.motores.ia.ficha': 'Firebase AI Logic · hybrid',
};
