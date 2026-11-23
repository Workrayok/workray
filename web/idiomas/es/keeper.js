// Textos del Keeper, la capa de IA generativa del recorrido: su estado, el permiso de nube, lo que entendió, las
// tareas que propone y el panel del informe.
/** @type {Readonly<Record<string, string>>} */
export const TEXTOS_KEEPER = {
  // El nombre visible de la IA, provisional. Los textos lo citan con {ia} (scripts/textos.js) y las frases no le ponen
  // artículo ni adjetivos con género, así que cambiarlo es editar este valor en los tres idiomas.
  'marca.ia': 'Workray AI',
  'keeper.status.name': 'Estado de {ia}',
  'keeper.status.device': '{ia} funciona en este dispositivo',
  'keeper.status.cloud': '{ia} funciona · Gemini en la nube',
  'keeper.status.download': 'Descargar el modelo para este dispositivo',
  'keeper.status.downloading': 'Descargando el modelo para este dispositivo · {percent} %',
  'keeper.status.download-failed':
    'No se ha podido descargar el modelo para este dispositivo. Puedes volver a intentarlo.',
  'keeper.status.allow': '{ia} sin activar · permitir la nube',
  'keeper.status.withdraw': 'Retirar el permiso de nube',
  'keeper.consent.title': '¿Permites que {ia} use la nube?',
  'keeper.consent.what':
    '{ia} trabaja en este dispositivo cuando tu navegador ofrece un modelo. Cuando no puede, y para los documentos largos como el resumen completo, necesita la nube. Con tu permiso, lo que escribes sobre tu trabajo y los hechos de tu informe sobre los que preguntas se envían a Gemini, de Google, a través de Firebase AI Logic.',
  'keeper.consent.clean':
    'Antes de enviar nada, Workray quita los datos personales que reconoce: correos, teléfonos, documentos de identidad y similares.',
  'keeper.consent.rest':
    'No se envía nada a Google hasta que lo permites, y nada se envía a ningún servidor de Workray. Puedes retirar este permiso cuando quieras, con «Retirar el permiso de nube», junto al estado de {ia}. Sin {ia}, el recorrido completo se puede hacer a mano.',
  'keeper.consent.allow': 'Permitir la nube',
  'keeper.consent.decline': 'Ahora no',
  'keeper.source.device': 'En este dispositivo',
  'keeper.source.cloud': 'Gemini en la nube',
  'keeper.understood.reading': '{ia} está leyendo lo que has escrito…',
  'keeper.understood.title': 'Lo que he entendido',
  'keeper.understood.occupation': 'Ocupación',
  'keeper.understood.workplace': 'Lugar de trabajo',
  'keeper.understood.tasks': 'Tareas',
  'keeper.understood.engine': 'Ver los términos oficiales en castellano que recibe el motor',
  'keeper.understood.confirm': 'Es correcto',
  'keeper.understood.rephrase': 'Lo cuento de otra manera',
  'keeper.understood.rephrase-reply': 'Cuéntamelo otra vez, con tus palabras.',
  'keeper.question.phrasing': '{ia} está escribiendo la pregunta…',
  'keeper.question.original': 'Ver la pregunta del motor',
  'keeper.question.answer.label': 'Tu respuesta',
  'keeper.question.answer.placeholder': 'Responde con tus palabras o elige una opción de arriba.',
  'keeper.question.reading': '{ia} está leyendo tu respuesta…',
  'keeper.question.taken': '{ia} lo ha entendido como',
  'keeper.question.quoted': '«{option}»',
  'keeper.question.change': 'Cambiar',
  'keeper.question.pick': 'No tengo claro qué opción quieres decir. Elige la que mejor encaje.',
  'keeper.tasks.suggested': 'Propuesta por {ia}',
  'keeper.tasks.marked-one': '{ia} ha marcado una tarea que mencionaste. Consérvala si es tuya o desmárcala.',
  'keeper.tasks.marked-many':
    '{ia} ha marcado {count} tareas que mencionaste. Conserva las que son tuyas y desmarca las demás.',
  'keeper.panel.title': 'Pregunta a {ia}',
  'keeper.panel.lead':
    '{ia} explica tu informe con palabras llanas. Puede equivocarse: los datos del informe salen de fuentes oficiales y {ia} solo los explica.',
  'keeper.panel.explain': 'Explicar mi informe',
  'keeper.panel.briefing': 'Resumen completo',
  'keeper.panel.briefing.note': 'El resumen completo es un documento largo y se escribe en la nube.',
  'keeper.panel.question.1': '¿Cuáles de mis tareas están más expuestas a la IA?',
  'keeper.panel.question.2': '¿Cómo está el mercado laboral de mi ocupación?',
  'keeper.panel.question.3': '¿Qué debería mirar primero?',
  'keeper.panel.ask.label': 'Tu pregunta sobre el informe',
  'keeper.panel.ask.placeholder': 'Pregunta sobre tu informe',
  'keeper.panel.ask.send': 'Preguntar',
  'keeper.panel.answers': 'Respuestas de {ia}',
  'keeper.panel.thinking': '{ia} está pensando…',
  'keeper.off.no-model': 'El modelo de {ia} aún no está en este dispositivo, así que aquí no puede responder.',
  'keeper.off.needs-consent': 'Esto necesita la nube, y {ia} no tiene tu permiso para usarla.',
  'keeper.off.not-configured':
    'La nube no está configurada en esta copia de Workray, así que {ia} no puede hacerlo aquí.',
  'keeper.off.offline': 'No hay conexión, así que {ia} no llega a la nube. Vuelve a intentarlo cuando la recuperes.',
  'keeper.off.disabled': 'El servicio de nube de {ia} está apagado por ahora. Vuelve a intentarlo más tarde.',
  'keeper.off.too-long': 'Esto es demasiado largo para el modelo del dispositivo. Solo se puede hacer en la nube.',
  'keeper.off.failed': '{ia} no ha podido responder. Vuelve a intentarlo.',
};
