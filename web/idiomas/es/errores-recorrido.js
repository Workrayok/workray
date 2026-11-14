// Textos de errores y reparación del recorrido.

/** @type {Readonly<Record<string, string>>} */
export const ERRORES_RECORRIDO = {
  'recorrido.error.actualizar':
    'Esta página de Lightkeeper necesita actualizarse. Recárgala para seguir; al recargar se borra lo que llevas hecho.',
  'recorrido.error.cancelada': 'Petición cancelada.',
  'recorrido.error.contenido':
    'Lightkeeper no ha podido usar este texto. Escríbelo de otra manera, contando qué haces en tu trabajo, y vuelve a enviarlo.',
  'recorrido.error.formato': 'No he podido leer las tareas. Revísalas y vuelve a intentarlo.',
  'recorrido.error.generico': 'Algo ha fallado en Lightkeeper. Vuelve a intentarlo.',
  'recorrido.error.motor-no-coincide':
    'Es necesario reparar la copia de Lightkeeper guardada en este dispositivo. Conéctate a Internet y pulsa «Reparar Lightkeeper». Tus preferencias se conservarán. Al completar la reparación, esta conversación volverá a empezar.',
  'recorrido.reparar': 'Reparar Lightkeeper',
  'recorrido.reparando': 'Lightkeeper se está reparando…',
  'recorrido.reparado': 'Lightkeeper ya está reparado.',
  'recorrido.error.reparar-sin-completar':
    'No se ha podido reparar Lightkeeper. Comprueba la conexión y vuelve a intentarlo.',
  'recorrido.error.reparar-no-coincide': 'No se ha podido reparar Lightkeeper ahora. Inténtalo de nuevo más tarde.',
  'recorrido.error.instalacion-no-coincide':
    'Lightkeeper no ha podido cargarse correctamente en este dispositivo. Inténtalo de nuevo más tarde.',
  'recorrido.error.motor-local':
    'Lightkeeper no ha podido responder en este dispositivo. Recarga la página y vuelve a intentarlo; al recargar se borra lo que llevas hecho.',
  'recorrido.error.sin-conexion':
    'Tu dispositivo no tiene conexión a internet. Puedes leer las secciones guardadas y hacer el recorrido si terminó su descarga para usarlo sin conexión. Vuelve a conectarte para completar la descarga si hace falta.',
  'recorrido.error.sin-datos':
    'Lightkeeper aún no ha terminado de prepararse. Vuelve a intentarlo dentro de un momento.',
  'recorrido.error.bloqueo': 'Lightkeeper no ha podido prepararse. Vuelve a intentarlo.',
  'recorrido.error.service-worker-no-disponible':
    'Este navegador no permite preparar Lightkeeper. Usa un navegador compatible para continuar.',
  'recorrido.error.sin-service-worker':
    'No he podido preparar Lightkeeper en este navegador. Vuelve a cargar la página para intentarlo de nuevo.',
  'recorrido.error.servicio-no-disponible':
    'Lightkeeper no ha podido responder ahora mismo. Vuelve a intentarlo en unos minutos.',
  'recorrido.error.sin-limpieza':
    'No he podido preparar el texto en este dispositivo. Puedes buscar tu ocupación en la clasificación oficial o recargar la página y volver a intentarlo. Al recargar se borra lo que llevas hecho.',
  'recorrido.error.tarda': 'Lightkeeper está tardando demasiado en responder. Vuelve a intentarlo en unos minutos.',
};
