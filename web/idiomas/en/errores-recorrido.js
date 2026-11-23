// Journey error and repair texts.

/** @type {Readonly<Record<string, string>>} */
export const ERRORES_RECORRIDO = {
  'recorrido.error.actualizar':
    'This Lightkeeper page needs to be updated. Reload it to continue; reloading erases what you have done so far.',
  'recorrido.error.cancelada': 'Request canceled.',
  'recorrido.error.contenido':
    'Lightkeeper could not use this text. Write it another way, describing what you do at work, and send it again.',
  'recorrido.error.formato': 'I could not read the tasks. Check them and try again.',
  'recorrido.error.generico': 'Something went wrong in Lightkeeper. Please try again.',
  'recorrido.error.motor-no-coincide':
    'The copy of Lightkeeper saved on this device needs to be repaired. Connect to the internet and select “Repair Lightkeeper”. Your preferences will be kept. Once the repair is complete, this conversation will start over.',
  'recorrido.reparar': 'Repair Lightkeeper',
  'recorrido.reparando': 'Lightkeeper is being repaired…',
  'recorrido.reparado': 'Lightkeeper has been repaired.',
  'recorrido.error.reparar-sin-completar': 'Lightkeeper could not be repaired. Check your connection and try again.',
  'recorrido.error.reparar-no-coincide': 'Lightkeeper cannot be repaired right now. Please try again later.',
  'recorrido.error.instalacion-no-coincide':
    'Lightkeeper could not load correctly on this device. Please try again later.',
  'recorrido.error.motor-local':
    'Lightkeeper could not respond on this device. Try again. If it still does not respond, reload the page; reloading erases what you have done so far.',
  'recorrido.error.sin-datos': 'Lightkeeper is not ready yet. Please try again in a moment.',
  'recorrido.error.bloqueo': 'Lightkeeper could not get ready. Please try again.',
  'recorrido.error.service-worker-no-disponible':
    'This browser cannot set up Lightkeeper. Use a compatible browser to continue.',
  'recorrido.error.sin-service-worker': 'I could not set up Lightkeeper in this browser. Reload the page to try again.',
  'recorrido.error.sin-limpieza':
    'I could not prepare the text on this device. You can search for your occupation in the official classification, or reload the page and try again. Reloading erases what you have done so far.',
  'recorrido.error.tarda': 'Lightkeeper is taking too long to respond. Please try again in a few minutes.',
  'recorrido.error.reloj-atrasado':
    'The date on this device seems to be behind: it is earlier than the date of Lightkeeper’s data. Correct the date and time on your device and try again.',
  'recorrido.error.sin-resultado': 'Lightkeeper could not get a result this time. Try again.',
};
