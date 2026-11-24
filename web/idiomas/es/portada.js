// Textos de la portada (inicio.html): la apertura sobre la foto de la primera luz y los tres bloques de debajo, que
// explican el producto en pocos segundos: cómo funciona, la IA híbrida (el sol es el dispositivo y el cielo, la nube)
// y los motores que lleva dentro. El nombre de la IA sale de {ia} (marca.ia, en keeper.js).
/** @type {Readonly<Record<string, string>>} */
export const TEXTOS_PORTADA = {
  'inicio.portada.etiqueta': 'IA híbrida · en tu dispositivo',
  'inicio.portada.lema': 'La radiografía de tu trabajo en la era de la IA.',
  'inicio.portada.intro':
    'Cuéntale a {ia} a qué te dedicas. Tu historia se queda en tu dispositivo, y la nube solo ayuda cuando dices que sí.',
  'inicio.portada.como': 'Cómo funciona',
  'inicio.portada.foto':
    'Los primeros rayos del sol asoman sobre el horizonte de la Tierra, vistos desde la Estación Espacial Internacional.',
  'inicio.como.titulo': 'Tres pasos. Datos oficiales. Tus palabras.',
  'inicio.como.paso-1.titulo': 'Cuéntale a {ia} a qué te dedicas',
  'inicio.como.paso-1.texto':
    'Con tus propias palabras, en castellano, catalán o inglés. O enséñale a {ia} una foto de tu currículum o de una oferta.',
  'inicio.como.paso-2.titulo': 'Encuentra tu ocupación oficial',
  'inicio.como.paso-2.texto':
    'Tres motores en tu dispositivo relacionan tu trabajo con la clasificación oficial. {ia} te pregunta cuando algo no está claro.',
  'inicio.como.paso-3.titulo': 'Recibe tu informe y un plan',
  'inicio.como.paso-3.texto':
    'Cada tarea con su exposición a la IA, el mercado laboral de tu trabajo y formación oficial que puedes hacer a continuación.',
  'inicio.hibrido.titulo': 'Híbrida por diseño.',
  'inicio.hibrido.dispositivo.quien': 'Gemini Nano en Chrome · a través de Firebase AI Logic',
  'inicio.hibrido.dispositivo.1': 'Leer tu historia y tu currículum',
  'inicio.hibrido.dispositivo.2': 'Hacerte preguntas y entender tus respuestas',
  'inicio.hibrido.dispositivo.3': 'Explicarte tu informe y responder a tus preguntas',
  'inicio.hibrido.dispositivo.4': 'Funciona sin conexión. Gratis. Nada sale de este dispositivo.',
  'inicio.hibrido.nube.quien': 'Solo con tu permiso · protegida por App Check',
  'inicio.hibrido.nube.1': 'Los documentos largos, como el resumen completo de tu informe',
  'inicio.hibrido.nube.2': 'El catalán, que el modelo del dispositivo aún no escribe',
  'inicio.hibrido.nube.3': 'Los dispositivos sin modelo propio, como los móviles',
  'inicio.hibrido.nube.4': 'Workray quita los datos personales que reconoce antes de enviar nada.',
  'inicio.hibrido.franja':
    'Cada respuesta dice dónde se hizo: {0} o {1}. Sin {ia}, cada paso sigue funcionando a mano.',
  'inicio.motores.titulo': 'Dentro de Workray.',
  'inicio.motores.entrada':
    '{ia} es quien traduce. Las decisiones salen de motores deterministas que funcionan en tu navegador.',
  'inicio.motores.vectores.nombre': 'Vectores semánticos',
  'inicio.motores.vectores.texto':
    'Destilados de EmbeddingGemma, de Google, y ajustados con los textos oficiales de ESCO y de la OIT.',
  'inicio.motores.vectores.ficha': '256 dimensiones · int8 · en el dispositivo',
  'inicio.motores.clasificador.nombre': 'Clasificador de frases',
  'inicio.motores.clasificador.texto':
    'Lee cómo habla de verdad la gente de su trabajo y vota por un grupo de ocupaciones.',
  'inicio.motores.clasificador.ficha': 'regresión logística · en el dispositivo',
  'inicio.motores.preguntas.nombre': 'Preguntas bayesianas',
  'inicio.motores.preguntas.texto': 'Elige la pregunta que más le dice, y {ia} la hace con palabras sencillas.',
  'inicio.motores.preguntas.ficha': 'ganancia de información esperada',
  'inicio.motores.ia.texto': 'Gemini Nano en tu dispositivo y Gemini en la nube con tu permiso. Un solo SDK.',
  'inicio.motores.ia.ficha': 'Firebase AI Logic · híbrida',
};
