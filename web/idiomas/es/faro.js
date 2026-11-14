// Textos de «Qué es Lightkeeper» y del enlace al informe.
/** @type {Readonly<Record<string, string>>} */
export const TEXTOS_FARO = {
  'que-es-faro.titulo': 'Qué es Lightkeeper · Lightkeeper',
  'que-es-faro.descripcion':
    'Qué es Lightkeeper, cómo funciona y qué obtienes: una herramienta de orientación profesional que lee tus tareas a la luz de los datos oficiales sobre la IA y te muestra la formación oficial relacionada con tu ocupación. Sin cuenta, y Lightkeeper no guarda lo que escribes.',
  'que-es-faro.antetitulo': 'Lightkeeper · Orientación profesional ante la IA',
  'que-es-faro.intro':
    'Lightkeeper lee tu trabajo tarea a tarea, a la luz de los datos oficiales: qué puede cambiar con la inteligencia artificial, qué sigue dependiendo de ti y qué formación oficial se relaciona con tu ocupación. Sin cuenta y sin tecnicismos.',
  'que-es-faro.etapas.rotulo': 'Qué es Lightkeeper · {numero} de {total}',
  'que-es-faro.etapas.paso': '{numero} de {total} · {nombre}',
  'que-es-faro.etapa.1': 'Qué es Lightkeeper',
  'que-es-faro.etapa.2': 'Cómo funciona',
  'que-es-faro.etapa.3': 'Tu privacidad',
  'que-es-faro.etapa.4': 'Conectividad',
  'que-es-faro.referencia.1':
    'OIT, Clasificación Internacional Uniforme de Ocupaciones (CIUO-08), con sus títulos en castellano del INE.',
  'que-es-faro.referencia.2': 'Comisión Europea. {0}.',
  'que-es-faro.referencia.3':
    'OIT, índice de exposición a la IA generativa por tareas (2025). Referencias completas en {0}.',
  'que-es-faro.referencia.4':
    'INE, Censo de Población 2021; Idescat; Observatori del Treball (Generalitat de Catalunya); Observatori Dona, Empresa i Economia y Cambra de Comerç de Barcelona (2026).',
  'que-es-faro.referencia.5':
    "SEPE; Servei Públic d'Ocupació de Catalunya; Consorci per a la Formació Contínua; Agència FP.CAT.",
  'que-es-faro.siguiente': 'Cuéntale a Lightkeeper a qué te dedicas',
  'que-es-faro.enlace.informe': 'Cómo leer el informe',
  'que-es-faro.nuevo.que': 'Una herramienta para entender tu trabajo',
  'que-es-faro.nuevo.descripcion':
    'Lightkeeper te ayuda a explorar cómo puede influir la inteligencia artificial en las tareas de tu ocupación y qué formación puede ayudarte. Es una herramienta de orientación: no evalúa a las personas ni decide por ti.',
  'que-es-faro.nuevo.limite': 'Sus resultados describen posibilidades, no predicen tu futuro.',
  'que-es-faro.nuevo.funciona': 'De tus tareas a tu informe',
  'que-es-faro.nuevo.pasos':
    'Cuéntale a Lightkeeper a qué te dedicas, confirma la ocupación que mejor encaja y elige o añade tus tareas. Indica cuánto tiempo dedicas a cada una.',
  'que-es-faro.nuevo.resultados':
    'Recibirás un informe sobre tus tareas y el contexto de tu ocupación, que puedes leer o guardar en PDF. También puedes preparar una hoja de ruta con formación, según tus preferencias y la oferta disponible.',
  'que-es-faro.nuevo.fuentes':
    'Lightkeeper combina tus respuestas con clasificaciones y datos publicados por organismos como la OIT, la Comisión Europea y fuentes de empleo y formación. El informe distingue datos publicados y estimaciones e identifica sus fuentes.',
  'que-es-faro.nuevo.keeper':
    'El Keeper es la IA generativa de Lightkeeper. Convierte tus palabras en los términos de las clasificaciones oficiales, propone qué tareas oficiales has mencionado y explica tu informe con palabras llanas. Puede equivocarse: el motor sigue decidiendo, los datos salen de fuentes oficiales y tú confirmas cada paso. Sin el Keeper, puedes hacer el recorrido completo a mano.',
  'que-es-faro.nuevo.privacidad': 'Tu privacidad',
  'que-es-faro.nuevo.local':
    'Los motores y los datos de Lightkeeper funcionan en este dispositivo. Lo que escribes no se envía a ningún servidor de Lightkeeper, y no hay cuentas. El recorrido permanece en la página abierta y se borra al cerrarla o al empezar de nuevo.',
  'que-es-faro.nuevo.keeper-dispositivo':
    'Cuando tu navegador ofrece un modelo en el dispositivo (Chrome con Gemini Nano), el Keeper trabaja en este dispositivo y nada sale de él.',
  'que-es-faro.nuevo.keeper-nube':
    'Cuando el dispositivo no puede, el Keeper queda apagado hasta que le permites usar la nube. Con tu permiso, el texto se envía a Gemini, de Google, a través de Firebase AI Logic, después de que Lightkeeper le quite los datos personales que reconoce, como correos, teléfonos y documentos de identidad. El resumen completo de tu informe es un documento largo y se escribe siempre en la nube, con ese mismo permiso.',
  'que-es-faro.nuevo.keeper-control':
    'Cada respuesta del Keeper dice dónde se hizo: «En este dispositivo» o «Gemini en la nube». Puedes retirar el permiso cuando quieras, junto al estado del Keeper. Lo que hace Google con el texto que recibe se explica en {0}.',
  'que-es-faro.nuevo.guardado':
    'El navegador puede guardar tus preferencias, una clave aleatoria, si has permitido que el Keeper use la nube y una copia de páginas y datos públicos para funcionar sin conexión. Los documentos que descargues quedan donde tú los guardes.',
  'que-es-faro.nuevo.cuidado': 'Evita escribir nombres, datos de salud o información de otras personas.',
  'que-es-faro.nuevo.conectividad': 'Conectividad',
  'que-es-faro.nuevo.conectar':
    'Cuando el servicio esté activo y sea accesible para tu asistente, puedes conectar Lightkeeper para consultar datos públicos sobre ocupaciones, formación y empleo. La disponibilidad depende de tu cuenta y de la configuración del servicio.',
  'que-es-faro.nuevo.chatgpt':
    'En ChatGPT en la web, abre Plugins, pulsa + y elige añadir un servidor MCP personalizado. Ponle un nombre, pega la dirección y revisa la conexión.',
  'que-es-faro.nuevo.claude':
    'En Claude, abre Personalizar y Conectores. Añade un conector personalizado, ponle un nombre, pega la dirección y revisa la conexión.',
  'que-es-faro.nuevo.uso':
    'En una conversación, selecciona el conector y pide la información que necesitas. Si el servicio está apagado o no se puede comprobar, inténtalo más tarde.',
  'que-es-faro.nuevo.proveedor':
    'Consulta los pasos oficiales de {0} y {1}; las opciones pueden cambiar según la cuenta.',
  'comun.menu.salir': 'Salir',
  'comun.menu.salir-error': 'No se ha podido cerrar la sesión. Vuelve a intentarlo.',
  'comun.menu.recorrido.real': 'Recorrido activo: real',
  'comun.menu.recorrido.consultando': 'Comprobando el recorrido…',
  'comun.menu.recorrido.no-disponible': 'No se puede comprobar el recorrido. Vuelve a intentarlo con conexión.',
};
