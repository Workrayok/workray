// The panel “Notices” card and the status of each channel in the watcher check.
export const TEXTOS_AVISOS = {
  'panel.avisos.titulo': 'Notices',
  'panel.avisos.intro':
    'If the data update stops or needs attention, Lightkeeper notifies you by email. Here you choose which address receives the notices.',
  'panel.avisos.campo': 'Email address',
  'panel.avisos.guardar': 'Save',
  'panel.avisos.probar': 'Send a test notice',
  'panel.avisos.quitar': 'Remove',
  'panel.avisos.reintentar': 'Check again',
  'panel.avisos.en-curso.leer': 'Checking where the notices are sent…',
  'panel.avisos.en-curso.cambiar': 'Saving the address…',
  'panel.avisos.en-curso.quitar': 'Removing the address…',
  'panel.avisos.en-curso.probar': 'Sending the test notice…',
  'panel.avisos.resumen.sin_destino':
    'There is no address yet: nobody will receive a notice if the update stops. Type an address and save it.',
  'panel.avisos.resumen.pendiente':
    'The notices will go to {correo} once you confirm it. Pending confirmation: send a test notice.',
  'panel.avisos.resumen.verificado': 'The notices are sent to {correo}.',
  'panel.avisos.resumen.no-leido':
    'It was not possible to check where the notices are sent. Check the connection and select “Check again”.',
  'panel.avisos.resumen.no-disponible':
    'This Lightkeeper installation does not send email notices, so no address can be saved here.',
  'panel.avisos.resultado.guardado': 'You saved the address. To confirm it, send a test notice.',
  'panel.avisos.resultado.quitado': 'You removed the address. No more notices will arrive by email.',
  'panel.avisos.resultado.conflicto':
    'Someone changed the address in the meantime: review the new one before saving again.',
  'panel.avisos.resultado.correo-invalido':
    'That address is not valid. Write it in the form name@domain, without spaces, and save it again.',
  'panel.avisos.resultado.vacio': 'Type an email address before saving.',
  'panel.avisos.resultado.prueba-enviada':
    'We sent the test notice and the address is now confirmed: from now on the notices will arrive there. If you cannot find it, look in your spam folder.',
  'panel.avisos.resultado.prueba-fallida': 'The test notice could not be delivered. {motivo}',
  'panel.avisos.resultado.prueba-no-enviada': 'The test notice was not sent. {motivo}',
  'panel.avisos.resultado.fallo': 'The action could not be completed. Check the connection and try again in a moment.',
  'panel.avisos.resultado.desconocido':
    'We do not know whether the change was completed. Select “Check again” to see the current address before trying again.',
  'panel.avisos.confirmar.guardar':
    'The notices will be sent to {correo}. To confirm the address, you will then need to send a test notice.',
  'panel.avisos.confirmar.quitar':
    'You are about to remove the address {correo}. Nobody will receive an email notice if the update stops. Do you want to remove it?',
  'panel.avisos.canal.no-configurado':
    'This Lightkeeper installation cannot send email notices yet. You can save the address: the notices will go out when whoever maintains the service turns sending on.',
  'panel.avisos.canal.remitente-no-admitido':
    'Email notices cannot go out because the address Lightkeeper sends them from is not on the service’s domain. Ask whoever maintains the service to correct it.',
  'panel.avisos.ultimo.enviado': 'The last notice was sent {fecha}.',
  'panel.avisos.ultimo.fallido': 'The last notice could not be delivered {fecha}. {motivo}',
  'panel.avisos.comprobaciones-desactivadas':
    'No notice will go out right now, because the automatic update checks are turned off. You can still save the address: the notices will arrive when they are turned on again.',
  'panel.avisos.motivo.remitente-no-configurado':
    'Lightkeeper’s email service is not ready to send notices yet. Ask whoever maintains the service to finish setting it up.',
  'panel.avisos.motivo.destinatario-no-permitido':
    'The email service does not accept this address yet. Ask whoever maintains the service to register it and try again.',
  'panel.avisos.motivo.limite-alcanzado': 'Too many emails have been sent in a short time. Wait a while and try again.',
  'panel.avisos.motivo.rechazo-del-destino':
    'The mailbox for this address did not accept the notice. Check that the address is spelled correctly and that the mailbox is not full.',
  'panel.avisos.motivo.error-temporal': 'The email service had a temporary problem. Try again in a few minutes.',
  'panel.avisos.motivo.plazo-agotado': 'The email service took too long to respond. Try again in a few minutes.',
  'panel.avisos.motivo.envio-rechazado':
    'The email service did not accept the notice. Try again later; if it happens again, ask whoever maintains the service to review it.',
  'panel.avisos.motivo.destino-no-admitido':
    'This address cannot be used to send notices. Type another one in the form name@domain and save it.',
  'panel.avisos.motivo.sin-destino': 'There is no address yet. Save one before sending the test notice.',
  'panel.avisos.motivo.destino-sin-verificar': 'The address is not confirmed yet. Send a test notice to confirm it.',
  'panel.avisos.motivo.canal-no-configurado':
    'This Lightkeeper installation cannot send emails yet. Ask whoever maintains the service to turn on notice sending.',
  'panel.avisos.motivo.limite-de-pruebas': 'A test notice was sent very recently. Wait ten minutes and try again.',
  'panel.vigilante.avisos.ninguno':
    'Notices are not set up: nobody will receive a notice if the update stops. To turn them on, save an email address in “Notices”.',
  'panel.vigilante.avisos.correo.no-configurado': 'This Lightkeeper installation can no longer send email notices.',
  'panel.vigilante.avisos.correo.remitente-no-admitido':
    'Email notices cannot go out: the address Lightkeeper sends them from is not on the service’s domain. Ask whoever maintains the service to correct it.',
  'panel.vigilante.avisos.correo.sin-destino': 'There is no address for email notices yet. Save it in “Notices”.',
  'panel.vigilante.avisos.correo.pendiente':
    'The address for email notices is pending confirmation: send a test notice from “Notices”.',
  'panel.vigilante.avisos.correo.verificado': 'Notices arrive by email at the address confirmed in “Notices”.',
  'panel.vigilante.avisos.correo.intento.enviado': 'The last email notice was sent {fecha}.',
  'panel.vigilante.avisos.correo.intento.fallido':
    'The last email notice could not be delivered {fecha}. {motivo} It will be tried again in the next daily check.',
  'panel.vigilante.avisos.url.no-configurados': 'Notices to the service’s web address are no longer set up.',
  'panel.vigilante.avisos.url.configurados': 'Notices also arrive at the web address set up in the service.',
  'panel.vigilante.avisos.url.destino-no-admitido':
    'The web address for notices is not valid: it must start with https and must not include a user name or password. Ask whoever maintains the service to correct it.',
  'panel.vigilante.avisos.url.intento.enviado': 'The last notice to the web address was sent {fecha}.',
  'panel.vigilante.avisos.url.intento.fallido.respuesta-no-admitida':
    'The last notice to the web address could not be delivered {fecha}: the service that receives the notices did not accept it. It will be tried again in the next daily check.',
  'panel.vigilante.avisos.url.intento.fallido.sin-respuesta':
    'The last notice to the web address could not be delivered {fecha}: the service that receives the notices did not respond. It will be tried again in the next daily check.',
  'panel.vigilante.avisos.url.intento.fallido.plazo-agotado':
    'The last notice to the web address could not be delivered {fecha}: the service that receives the notices took too long. It will be tried again in the next daily check.',
  'panel.vigilante.avisos.url.intento.fallido.destino-no-admitido':
    'The last notice to the web address was not sent {fecha} because the address is not valid. Ask whoever maintains the service to correct it.',
};
