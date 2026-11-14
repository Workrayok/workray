// Textos del Keeper, la capa de IA generativa del recorrido: su estado, el permiso de nube, lo que entendió, las
// tareas que propone y el panel del informe.
/** @type {Readonly<Record<string, string>>} */
export const TEXTOS_KEEPER = {
  'keeper.status.name': 'Estado del Keeper',
  'keeper.status.device': 'El Keeper está listo en este dispositivo',
  'keeper.status.cloud': 'El Keeper está listo · Gemini en la nube',
  'keeper.status.download': 'Descargar el modelo para este dispositivo',
  'keeper.status.downloading': 'Descargando el modelo para este dispositivo · {percent} %',
  'keeper.status.download-failed':
    'No se ha podido descargar el modelo para este dispositivo. Puedes volver a intentarlo.',
  'keeper.status.allow': 'El Keeper está apagado · permitir la nube',
  'keeper.status.withdraw': 'Retirar el permiso de nube',
  'keeper.consent.title': '¿Permites que el Keeper use la nube?',
  'keeper.consent.what':
    'El Keeper trabaja en este dispositivo cuando tu navegador ofrece un modelo. Cuando no puede, y para los documentos largos como el resumen completo, necesita la nube. Con tu permiso, lo que escribes sobre tu trabajo y los hechos de tu informe sobre los que preguntas se envían a Gemini, de Google, a través de Firebase AI Logic.',
  'keeper.consent.clean':
    'Antes de enviar nada, Lightkeeper quita los datos personales que reconoce: correos, teléfonos, documentos de identidad y similares.',
  'keeper.consent.rest':
    'No se envía nada a Google hasta que lo permites, y nada se envía a ningún servidor de Lightkeeper. Puedes retirar este permiso cuando quieras, con «Retirar el permiso de nube», junto al estado del Keeper. Sin el Keeper, el recorrido completo se puede hacer a mano.',
  'keeper.consent.allow': 'Permitir la nube',
  'keeper.consent.decline': 'Ahora no',
  'keeper.source.device': 'En este dispositivo',
  'keeper.source.cloud': 'Gemini en la nube',
  'keeper.understood.reading': 'El Keeper está leyendo lo que has escrito…',
  'keeper.understood.title': 'Lo que he entendido',
  'keeper.understood.occupation': 'Ocupación',
  'keeper.understood.workplace': 'Lugar de trabajo',
  'keeper.understood.tasks': 'Tareas',
  'keeper.understood.engine': 'Ver los términos oficiales en castellano que recibe el motor',
  'keeper.understood.confirm': 'Es correcto',
  'keeper.understood.rephrase': 'Lo cuento de otra manera',
  'keeper.understood.rephrase-reply': 'Cuéntamelo otra vez, con tus palabras.',
  'keeper.tasks.suggested': 'Propuesta por el Keeper',
  'keeper.tasks.marked-one': 'El Keeper ha marcado una tarea que mencionaste. Consérvala si es tuya o desmárcala.',
  'keeper.tasks.marked-many':
    'El Keeper ha marcado {count} tareas que mencionaste. Conserva las que son tuyas y desmarca las demás.',
  'keeper.panel.title': 'Pregunta al Keeper',
  'keeper.panel.lead':
    'El Keeper explica tu informe con palabras llanas. Puede equivocarse: los datos del informe salen de fuentes oficiales y el Keeper solo los explica.',
  'keeper.panel.explain': 'Explicar mi informe',
  'keeper.panel.briefing': 'Resumen completo',
  'keeper.panel.briefing.note': 'El resumen completo es un documento largo y se escribe en la nube.',
  'keeper.panel.question.1': '¿Cuáles de mis tareas están más expuestas a la IA?',
  'keeper.panel.question.2': '¿Cómo está el mercado laboral de mi ocupación?',
  'keeper.panel.question.3': '¿Qué debería mirar primero?',
  'keeper.panel.ask.label': 'Tu pregunta sobre el informe',
  'keeper.panel.ask.placeholder': 'Pregunta sobre tu informe',
  'keeper.panel.ask.send': 'Preguntar',
  'keeper.panel.answers': 'Respuestas del Keeper',
  'keeper.panel.thinking': 'El Keeper está pensando…',
  'keeper.off.no-model': 'El modelo del Keeper aún no está en este dispositivo, así que aquí no puede responder.',
  'keeper.off.needs-consent': 'Esto necesita la nube, y el Keeper no tiene tu permiso para usarla.',
  'keeper.off.not-configured':
    'La nube no está configurada en esta copia de Lightkeeper, así que el Keeper no puede hacerlo aquí.',
  'keeper.off.offline':
    'No hay conexión, así que el Keeper no llega a la nube. Vuelve a intentarlo cuando la recuperes.',
  'keeper.off.disabled': 'El servicio de nube del Keeper está apagado por ahora. Vuelve a intentarlo más tarde.',
  'keeper.off.too-long': 'Esto es demasiado largo para el modelo del dispositivo. Solo se puede hacer en la nube.',
  'keeper.off.failed': 'El Keeper no ha podido responder. Vuelve a intentarlo.',
};
