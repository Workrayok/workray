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
    '{ia} trabaja en este dispositivo cuando tu navegador ofrece un modelo. Cuando no puede, necesita la nube, que también escribe los documentos largos como el resumen completo si se lo permites. Con tu permiso, lo que escribes sobre tu trabajo y los hechos de tu informe sobre los que preguntas se envían a Gemini, de Google, a través de Firebase AI Logic.',
  'keeper.consent.clean':
    'Antes de enviar nada, Workray quita los datos personales que reconoce: correos, teléfonos, documentos de identidad y similares.',
  'keeper.consent.rest':
    'No se envía nada a Google hasta que lo permites, y nada se envía a ningún servidor de Workray. En el nivel gratuito de la API para desarrolladores de Gemini, el que Firebase AI Logic ofrece sin coste, Google indica que lo enviado puede usarse para mejorar sus productos; la página «Tus datos» lo explica. Puedes retirar este permiso cuando quieras, con «Retirar el permiso de nube», junto al estado de {ia}. Sin {ia}, el recorrido completo se puede hacer a mano.',
  'keeper.consent.allow': 'Permitir la nube',
  'keeper.consent.decline': 'Ahora no',
  'keeper.consent.recaptcha.before': 'Este sitio está protegido por reCAPTCHA y se aplican la ',
  'keeper.consent.recaptcha.privacy': 'Política de privacidad',
  'keeper.consent.recaptcha.between': ' y las ',
  'keeper.consent.recaptcha.terms': 'Condiciones del servicio',
  'keeper.consent.recaptcha.after': ' de Google.',
  'keeper.consent.data': 'Leer «Tus datos»: {ia} y la nube',
  'keeper.source.device': 'En este dispositivo',
  'keeper.source.cloud': 'Gemini en la nube',
  'keeper.why.on-device': 'Gemini Nano está listo en este navegador, así que esto no ha salido de este dispositivo.',
  'keeper.why.on-device-with-cloud-net': 'Gemini Nano está listo en este navegador, así que no ha hecho falta la nube.',
  'keeper.why.device-to-cloud':
    'El modelo de este dispositivo no ha podido responder esta vez, así que lo ha hecho Gemini en la nube, con tu permiso.',
  'keeper.why.language-fallback':
    'Gemini Nano todavía no escribe en catalán, así que esto se ha escrito en castellano en este dispositivo.',
  'keeper.why.language-needs-cloud':
    'Gemini Nano todavía no escribe en catalán, así que lo ha escrito Gemini en la nube, con tu permiso.',
  'keeper.why.long-document':
    'Un documento largo queda mejor escrito en la nube, así que se ha escrito allí, con tu permiso.',
  'keeper.why.document-in-parts': 'Sin la nube, este dispositivo ha escrito el documento parte por parte.',
  'keeper.why.exceeds-device-window':
    'Era demasiado largo para el modelo de este dispositivo, así que lo ha leído Gemini en la nube, con tu permiso.',
  'keeper.why.no-device-model':
    'Este navegador no ofrece un modelo en este dispositivo, así que ha respondido Gemini en la nube, con tu permiso.',
  'keeper.why.image-on-device': 'Tu foto nunca sale de este dispositivo.',
  'keeper.choice.title': '¿Dónde quieres que trabaje {ia}?',
  'keeper.choice.lead': 'Puedes cambiarlo cuando quieras desde el estado de {ia}.',
  'keeper.choice.device.who': 'Gemini Nano en Chrome · a través de Firebase AI Logic',
  'keeper.choice.device.text': 'Nada de lo que escribes sale de este dispositivo.',
  'keeper.choice.device.use': 'Usar este dispositivo',
  'keeper.choice.device.downloadable': 'Chrome puede descargar el modelo en este dispositivo.',
  'keeper.choice.device.coming': 'Chrome está descargando el modelo para este dispositivo.',
  'keeper.choice.device.unavailable': 'Este navegador no ofrece un modelo en este dispositivo.',
  'keeper.choice.device.where': 'Disponible en Chrome en un ordenador; en el móvil, todavía no.',
  'keeper.choice.device.needs':
    'Chrome pide Windows 10 u 11, macOS 13 o posterior, Linux o un Chromebook Plus, con 22 GB libres y 16 GB de memoria o una tarjeta gráfica de más de 4 GB.',
  'keeper.choice.cloud.who': 'Gemini, de Google · a través de Firebase AI Logic',
  'keeper.choice.cloud.text':
    'Lo que escribes sobre tu trabajo solo se envía a Gemini con tu permiso, después de que Workray quite los datos personales que reconoce.',
  'keeper.choice.cloud.use': 'Usar la nube',
  'keeper.choice.cloud.meanwhile': 'Puedes usarla mientras se descarga el modelo.',
  'keeper.choice.cloud.offline': 'Ahora no hay conexión.',
  'keeper.choice.cloud.unavailable': 'La nube no está disponible aquí ahora.',
  'keeper.choice.none.title': 'Sin IA',
  'keeper.choice.none.text': 'Cada paso del recorrido funciona a mano. El informe usa los mismos datos oficiales.',
  'keeper.choice.none.use': 'Continuar sin IA',
  'keeper.choice.change': 'Cambiar dónde trabaja {ia}',
  'keeper.choice.status.none': '{ia} sin activar · el recorrido sigue a mano',
  'keeper.understood.reading': '{ia} está leyendo lo que has escrito…',
  'keeper.understood.title': 'Lo que he entendido',
  'keeper.understood.occupation': 'Ocupación',
  'keeper.understood.workplace': 'Lugar de trabajo',
  'keeper.understood.tasks': 'Tareas',
  'keeper.understood.engine': 'Ver los términos oficiales que ha usado Workray',
  'keeper.understood.confirm': 'Es correcto',
  'keeper.understood.rephrase': 'Lo cuento de otra manera',
  'keeper.understood.rephrase-reply': 'Cuéntamelo otra vez, con tus palabras.',
  'keeper.question.phrasing': '{ia} está escribiendo la pregunta…',
  'keeper.question.original': 'Ver la pregunta original',
  'keeper.question.answer.label': 'Tu respuesta',
  'keeper.question.answer.placeholder': 'Responde con tus palabras o elige una opción de arriba.',
  'keeper.question.reading': '{ia} está leyendo tu respuesta…',
  'keeper.question.taken': '{ia} lo ha entendido como',
  'keeper.question.quoted': '«{option}»',
  'keeper.question.change': 'Cambiar',
  'keeper.question.pick': 'No tengo claro qué opción quieres decir. Elige la que mejor encaje.',
  'keeper.courses.ask': '¿Qué te gustaría aprender?',
  'keeper.courses.placeholder':
    'Por ejemplo: me gustaría usar la IA para escribir mis notas más rápido, pero solo tengo las tardes.',
  'keeper.courses.send': 'Buscar cursos',
  'keeper.courses.searching': '{ia} está leyendo lo que te gustaría aprender…',
  'keeper.courses.choosing': '{ia} está eligiendo en el catálogo…',
  'keeper.courses.lead': 'Estos son los cursos del catálogo que mejor encajan con lo que pides.',
  'keeper.courses.why': 'Por qué encaja:',
  'keeper.courses.free': 'Gratuito',
  'keeper.courses.note':
    '{ia} solo propone cursos que están en el catálogo, con sus datos oficiales. Nunca se inventa ninguno.',
  'keeper.courses.found': 'Estos cursos del catálogo coinciden con tus palabras.',
  'keeper.courses.none': 'Ningún curso del catálogo encaja con lo que pides. Puedes consultar el catálogo completo.',
  'keeper.courses.catalog': 'Ver el catálogo completo',
  'keeper.courses.failed': 'Ahora no se ha podido buscar en el catálogo. Vuelve a intentarlo.',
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
  'keeper.panel.briefing.note.device': 'Sin la nube, {ia} escribe el resumen completo en este dispositivo, por partes.',
  'keeper.panel.briefing.off.offline':
    'El resumen completo necesita conexión o el modelo de {ia} en este dispositivo, y ahora no hay ninguno de los dos. Tu informe está completo sin él. Vuelve a intentarlo cuando recuperes la conexión.',
  'keeper.panel.briefing.off.no-model':
    'Para escribir el resumen completo en este dispositivo, primero descarga el modelo de {ia}. También puedes permitir la nube. Tu informe está completo sin él.',
  'keeper.panel.briefing.off.language':
    'El modelo de este dispositivo no escribe en tu idioma, así que el resumen completo solo se puede escribir en la nube, y ahora no se puede usar. Tu informe está completo sin él.',
  'keeper.panel.briefing.part': 'Escribiendo la parte {part} de {parts} en este dispositivo…',
  'keeper.panel.briefing.fixed':
    '{ia} no ha podido escribir todas las partes en este dispositivo. Esas partes dicen dónde encontrarlas en tu informe.',
  'keeper.briefing.fixed.occupation':
    'Sobre tu ocupación: {ia} no ha podido escribir esta parte en este dispositivo. Tu informe muestra tu exposición a la IA, con su puntuación.',
  'keeper.briefing.fixed.tasks':
    'Sobre tus tareas: {ia} no ha podido escribir esta parte en este dispositivo. Tu informe las recorre una a una, con la exposición de cada una.',
  'keeper.briefing.fixed.market':
    'Sobre el mercado laboral: {ia} no ha podido escribir esta parte en este dispositivo. Tu informe muestra sus cifras, cada una con su fuente.',
  'keeper.briefing.fixed.ai-at-work':
    'Sobre la IA en el trabajo hoy: {ia} no ha podido escribir esta parte en este dispositivo. Tu informe da estas cifras, cada una con su fuente.',
  'keeper.briefing.fixed.closing':
    'Qué mirar primero: {ia} no ha podido escribir esta parte en este dispositivo. Tu informe recoge lo que conviene vigilar, con sus fechas.',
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
  // A photo of a CV or a job offer, read on this device only (scripts/keeper/ui/photo.js).
  'keeper.photo.button': 'Foto de tu currículum o de una oferta',
  'keeper.photo.ask':
    '¿Prefieres enseñármelo en vez de contármelo? Elige una foto de tu currículum o de una oferta de empleo que estés mirando. La leo en este dispositivo y la imagen nunca sale de él.',
  'keeper.photo.formats': 'Leo fotos JPEG y PNG de hasta {mb} MB.',
  'keeper.photo.language':
    'El modelo de este dispositivo no escribe en tu idioma, así que escribiré en castellano lo que lea.',
  'keeper.photo.kind.cv': 'Mi currículum',
  'keeper.photo.kind.offer': 'Una oferta de empleo',
  'keeper.photo.format':
    'Solo puedo leer fotos JPEG y PNG. Un PDF u otro tipo de archivo no sirve: haz una foto o una captura de la página y elige esa.',
  'keeper.photo.too-large': 'Esta foto ocupa más de {mb} MB. Elige una más pequeña, o una captura de la página.',
  'keeper.photo.reading.cv': 'Leyendo tu currículum en este dispositivo…',
  'keeper.photo.reading.offer': 'Leyendo la oferta en este dispositivo…',
  'keeper.photo.reading.note': 'No se sube ni se guarda nada. Solo entra en tu recorrido el texto que confirmes.',
  'keeper.photo.read.title': 'Lo que he leído',
  'keeper.photo.read.left-out':
    'He intentado dejar fuera tu nombre, tu dirección, tu teléfono y tu fecha de nacimiento. Compruébalo, por favor.',
  'keeper.photo.confirm': 'Es correcto',
  'keeper.photo.correct': 'Lo corrijo',
  'keeper.photo.discard': 'Descartarlo',
  'keeper.photo.discarded': 'Hecho, lo he descartado. Puedes contarme tu trabajo con tus palabras o elegir otra foto.',
  'keeper.photo.not-sent':
    'Aún no he podido añadirlo. Espera a que termine de responder, o acórtalo un poco, y vuelve a confirmarlo.',
  'keeper.photo.slow': 'Leer la foto estaba tardando demasiado en este dispositivo, así que lo he parado.',
  'keeper.photo.failed':
    'No he podido leer esta foto. Prueba con una foto más nítida de la página entera, tomada de frente.',
  'keeper.photo.no-model':
    'Para leer fotos hace falta el modelo de {ia} en este dispositivo, y este navegador no lo tiene.',
  'keeper.photo.no-model.download':
    'Para leer fotos hace falta el modelo de {ia} en este dispositivo. Puedes descargarlo desde el estado de {ia}, debajo de la caja.',
  'keeper.photo.paste':
    'También puedes pegar en la caja el texto de tu currículum o de la oferta. Sigue el mismo camino que todo lo que escribes, y no se envía ninguna imagen.',
  'keeper.off.too-long': 'Esto es demasiado largo para el modelo del dispositivo. Solo se puede hacer en la nube.',
  'keeper.off.language':
    'El modelo de este dispositivo no escribe en tu idioma, y ahora no se puede usar la nube. Vuelve a intentarlo más tarde.',
  'keeper.off.failed': '{ia} no ha podido responder. Vuelve a intentarlo.',
};
