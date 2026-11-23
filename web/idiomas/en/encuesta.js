// Pilot survey texts (encuesta.html and scripts/encuesta.js) in English. They are added to the dictionary
// in en.js.
/**
 * Read-only dictionary (key -> text) in English with the survey texts.
 * @type {Readonly<Record<string, string>>}
 */
export const TEXTOS_ENCUESTA = {
  'encuesta.titulo': 'Survey · Lightkeeper',
  'encuesta.descripcion': 'Tell us with a few closed answers what you thought of Lightkeeper. The survey is anonymous.',
  'encuesta.rotulo': 'Survey',
  'encuesta.titulo-principal': 'Your opinion of Lightkeeper',
  'encuesta.entradilla':
    'This survey helps us know whether Lightkeeper was useful to you and what we should improve. It has five closed questions and takes less than two minutes. It is anonymous: we do not ask for your name or any information about you, and Lightkeeper only stores how many times each answer was chosen. Answering is voluntary: you can leave at any time without sending anything. You can read {0}.',
  'encuesta.entradilla-profesional':
    'This survey collects your assessment as a career guidance professional after using Lightkeeper in your sessions. It has five closed questions and takes about two minutes. It is anonymous and voluntary: we do not ask for your name or your organization’s name, and Lightkeeper only stores how many times each answer was chosen.',
  'encuesta.entradilla.enlace': 'how your answers are protected',
  'encuesta.codigo.titulo': 'Your code',
  'encuesta.codigo.ayuda':
    'Paste or type the code from your invitation. If you open this page with your invitation link, the code is already filled in.',
  'encuesta.codigo.etiqueta': 'Invitation code',
  'encuesta.codigo.formato': 'It starts with PART or PROF and continues with seven groups of four letters or digits.',
  'encuesta.codigo.continuar': 'Continue',
  'encuesta.codigo.cambiar': 'Use another code',
  'encuesta.escala.1': 'Not at all',
  'encuesta.escala.2': 'A little',
  'encuesta.escala.3': 'Somewhat',
  'encuesta.escala.4': 'Quite a lot',
  'encuesta.escala.5': 'A lot',
  'encuesta.participante.titulo': 'Your answers',
  'encuesta.participante.informe': 'Were you able to see your Lightkeeper report?',
  'encuesta.participante.informe.visto': 'Yes, I saw my report',
  'encuesta.participante.informe.sin-ver': 'No, I could not get to it',
  'encuesta.participante.ocupacion': 'Does the occupation in your report match your job?',
  'encuesta.participante.ocupacion.si': 'Yes',
  'encuesta.participante.ocupacion.en-parte': 'Partly',
  'encuesta.participante.ocupacion.no': 'No',
  'encuesta.participante.comprension':
    'How much did your report help you understand how AI may change the tasks in your job?',
  'encuesta.participante.formacion': 'How much did Lightkeeper help you decide what training to look for?',
  'encuesta.participante.formacion.sin-ver': 'I did not get to see the training proposal',
  'encuesta.participante.dificultad': 'Which part was hardest for you?',
  'encuesta.participante.dificultad.describir-trabajo': 'Describing my job',
  'encuesta.participante.dificultad.elegir-tareas': 'Choosing my tasks',
  'encuesta.participante.dificultad.entender-informe': 'Understanding the report',
  'encuesta.participante.dificultad.encontrar-formacion': 'Finding training that suits me',
  'encuesta.participante.dificultad.nada': 'Nothing in particular',
  'encuesta.profesional.titulo': 'Your assessment as a professional',
  'encuesta.profesional.ayuda-orientacion':
    'How much did Lightkeeper help you in your guidance work with the people you assisted?',
  'encuesta.profesional.explicar-cambio':
    'How much did Lightkeeper help you explain how AI may change each person’s tasks?',
  'encuesta.profesional.encaje-formacion':
    'How well does the training Lightkeeper suggests match what those people needed?',
  'encuesta.profesional.fiabilidad': 'How reliable do you find the information Lightkeeper shows?',
  'encuesta.profesional.mejora': 'What would you improve first to use Lightkeeper in your sessions?',
  'encuesta.profesional.mejora.explicacion-informe': 'The explanation of the report',
  'encuesta.profesional.mejora.ocupacion': 'The occupation it suggests',
  'encuesta.profesional.mejora.datos-fuentes': 'The data and its sources',
  'encuesta.profesional.mejora.formacion': 'The training proposal',
  'encuesta.profesional.mejora.uso-sesion': 'Its use during the session',
  'encuesta.profesional.mejora.accesibilidad': 'Accessibility',
  'encuesta.profesional.mejora.nada': 'Nothing in particular',
  'encuesta.enviar': 'Send my answers',
  'encuesta.estado.enviando': 'Sending your answers…',
  'encuesta.estado.codigo-formato':
    'This code does not have the format of the survey codes. Check that you copied all of it, exactly as it appears in your invitation.',
  'encuesta.estado.codigo-no-valido':
    'This code does not work: it may be mistyped, it may have been used already, or the survey may have ended. Check that you typed it exactly as it appears in your invitation; if your link was already used, ask the person who sent it for another one.',
  'encuesta.estado.faltan': 'An answer is missing. Choose an option for each question and send again.',
  'encuesta.estado.muchos': 'Many answers are arriving at the same time right now. Wait a minute and send yours again.',
  'encuesta.estado.sin-conexion':
    'Your answers could not be sent. Check your connection and try again: they are still marked.',
  'encuesta.estado.no-disponible':
    'Lightkeeper cannot receive answers right now. Try again in a few minutes: they are still marked.',
  'encuesta.gracias.titulo': 'Thank you for your time',
  'encuesta.gracias.texto':
    'Your answers have been added to everyone else’s; Lightkeeper does not store what each person answered. Your code no longer works and you can close this page.',
};
