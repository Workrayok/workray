// Texts for the Pilot section: invitation batches, links, closing and survey results.
export const TEXTOS_PILOTO = {
  'panel.segmentos.piloto': 'Pilot',
  'panel.piloto.titulo': 'Pilot survey',
  'panel.piloto.intro':
    'Create a batch of invitations for each partner organization and send it its links. Each link is for one person only: with it, they do the journey and answer an anonymous survey at the end.',
  'panel.piloto.consultar': 'Check the survey',
  'panel.piloto.consulta-inicial': 'Check the survey to see its batches and be able to create invitations.',
  'panel.piloto.consultando': 'Checking the survey…',
  'panel.piloto.consultada-abierta': 'The survey is open. You can create batches of invitations.',
  'panel.piloto.consultada-cerrada': 'The survey is closed. You can now see and download the results.',
  'panel.piloto.nuevo-lote': 'New batch of invitations',
  'panel.piloto.nombre': 'Name of the partner organization',
  'panel.piloto.nombre-ayuda':
    'From 1 to 60 characters. It is used to recognize the batch and to name the file of links.',
  'panel.piloto.quien': 'Who will answer?',
  'panel.piloto.tipo.participante': 'Participants',
  'panel.piloto.tipo.profesional': 'Career guidance professionals',
  'panel.piloto.cantidad': 'How many invitations?',
  'panel.piloto.cantidad-ayuda':
    'Between 3 and 200. With fewer than 3, the use of the batch would reveal whether a specific person has answered.',
  'panel.piloto.crear': 'Create the invitations',
  'panel.piloto.creando': 'Creating the invitations…',
  'panel.piloto.creado': '{cantidad} invitations have been created for {nombre}. Their links are below.',
  'panel.piloto.error.nombre':
    'Type the name of the organization: from 1 to 60 characters, on a single line, without tabs or invisible characters.',
  'panel.piloto.error.cantidad': 'Type a whole number of invitations between {minimo} and {maximo}.',
  'panel.piloto.error.sin-conexion':
    'There is no connection, so nothing has been created. Check the connection and try again.',
  'panel.piloto.enlaces.titulo': 'Links for {nombre} ({cantidad})',
  'panel.piloto.enlaces.aviso':
    'These links can only be seen now: Lightkeeper does not store them, and they disappear when you leave this section. Copy or download them before you continue. If they are lost, create another batch.',
  'panel.piloto.enlaces.encabezado': 'Links to send',
  'panel.piloto.enlaces.lista': 'Links, one per line',
  'panel.piloto.copiar': 'Copy all the links',
  'panel.piloto.descargar': 'Download the links as a text file',
  'panel.piloto.olvidar': 'Hide and forget the links',
  'panel.piloto.olvidados': 'The links have been removed from the screen and cannot be seen again.',
  'panel.piloto.copiados': 'Links copied. Paste them into the email to the organization.',
  'panel.piloto.correo': 'Text for the email to the organization',
  'panel.piloto.copiar-correo': 'Copy the email text',
  'panel.piloto.correo-copiado': 'Email text copied.',
  'panel.piloto.copia-manual': 'It could not be copied automatically. The text is selected: copy it with the keyboard.',
  'panel.piloto.correo.saludo': 'Hello, {nombre} team,',
  'panel.piloto.correo.participante':
    'We are sending you {cantidad} invitation links for the Lightkeeper pilot. Each link is for one person only: give one to each participant, without writing down who gets which. With their link, the person does the Lightkeeper journey and, at the end, answers a few questions.',
  'panel.piloto.correo.profesional':
    'We are sending you {cantidad} invitation links for career guidance professionals in the Lightkeeper pilot. Each link is for one person only: give one to each professional, without writing down who gets which. With their link, they answer a few questions about the session.',
  'panel.piloto.correo.anonimo':
    'The survey is anonymous: Lightkeeper does not know which link each person has and does not store who answers. Each link can be used to answer only once.',
  'panel.piloto.correo.contrasena':
    'To enter Lightkeeper you also need the general password for the site, which we are sending you separately.',
  'panel.piloto.correo.enlaces': 'The links follow, one per line (or in the attached file):',
  'panel.piloto.correo.despedida': 'Thank you for your collaboration.',
  'panel.piloto.lotes': 'Batches of invitations',
  'panel.piloto.sin-lotes': 'There are no batches of invitations yet.',
  'panel.piloto.sin-nombre': 'No name',
  'panel.piloto.columna.lote': 'Batch',
  'panel.piloto.columna.entidad': 'Organization',
  'panel.piloto.columna.tipo': 'For',
  'panel.piloto.columna.emitidas': 'Issued',
  'panel.piloto.columna.usadas': 'Used',
  'panel.piloto.columna.quedan': 'Unused',
  'panel.piloto.abierta':
    'While the survey is open, no answers are shown: comparing two readings in a row would reveal what a specific person answered. The counts appear when it is closed.',
  'panel.piloto.cerrar': 'Close the survey',
  'panel.piloto.cerrar-ayuda': 'Close it when the pilot has ended. This is final: it cannot be opened again.',
  'panel.piloto.confirmar-cierre':
    'Do you want to close the survey? This is final: it cannot be opened again and no new batches can be created, and unused links will stop working. Afterwards you will be able to see and download the results.',
  'panel.piloto.cerrando': 'Closing the survey…',
  'panel.piloto.cerrada-ahora': 'The survey has been closed. Unused links no longer work. The results are below.',
  'panel.piloto.cerrada':
    'The survey is closed. Each figure says how many people chose that answer and out of how many it is counted.',
  'panel.piloto.resultados.participante': 'Participants',
  'panel.piloto.resultados.profesional': 'Career guidance professionals',
  'panel.piloto.respuestas': 'Answers received: {n}.',
  'panel.piloto.grupo-pequeno':
    'There are only {n} answers from this group. With so few, anyone who knows who answered could work out specific answers: share them with care.',
  'panel.piloto.recuento': '{valor}: {n} of {total} ({porcentaje} %)',
  'panel.piloto.recuento-sin-base': '{valor}: {n} of {total}',
  'panel.piloto.cuestionario': 'Questionnaire: {id}.',
  'panel.piloto.metas-referencia':
    'The pilot targets appear as a reference. With a small sample chosen by invitation, a result describes the people who answered and cannot be generalized.',
  'panel.piloto.media': 'Average: {media} out of 5, with {n} answers.',
  'panel.piloto.media-sin-respuestas': 'Average: there are no answers yet.',
  'panel.piloto.meta.media': 'Pilot target: an average of at least {objetivo} out of 5.',
  'panel.piloto.meta.proporcion':
    'Pilot target: at least {objetivo} %. Result: {favorables} of {base} ({porcentaje} %).',
  'panel.piloto.meta.proporcion-sin-base':
    'Pilot target: at least {objetivo} %. There are no answers that count toward it yet.',
  'panel.piloto.meta.fuera':
    'Left out of the base because they did not get to see the training proposal: {n} of {total}.',
  'panel.piloto.csv.cuestionario': 'Survey questionnaire',
  'panel.piloto.csv.media': 'Average out of 5 (sum of points and answers)',
  'panel.piloto.csv.meta-media': 'Pilot target: an average of at least {objetivo} out of 5',
  'panel.piloto.csv.meta-proporcion': 'Pilot target: at least {objetivo} % favorable answers',
  'panel.piloto.csv.fuera': 'Out of the base: they did not get to see the training proposal',
  'panel.piloto.error.cuestionario_anterior':
    'This installation stores answers from an earlier questionnaire, so Lightkeeper does not open the survey, to avoid mixing them with those of the current questionnaire. Start again the version of Lightkeeper that collected those answers, close the survey there and download its results; then open the current questionnaire in a new installation. The pilot survey guide explains each step.',
  'panel.piloto.csv': 'Download the results (CSV)',
  'panel.piloto.archivo.enlaces': 'faro-invitaciones',
  'panel.piloto.archivo.resultados': 'faro-resultados-encuesta.csv',
  'panel.piloto.csv.emitidas': 'Invitations issued',
  'panel.piloto.csv.usadas': 'Invitations used',
  'panel.piloto.csv.respuestas': 'Answers received',
  'panel.piloto.error.lote_demasiado_pequeno':
    'A batch needs at least 3 invitations, so that its use does not reveal whether a specific person has answered. Type a larger number.',
  'panel.piloto.error.encuesta_cerrada':
    'The survey is already closed, so no new batches can be created. You can see and download the results.',
  'panel.piloto.error.limite_lotes':
    'The survey already has 50 batches, the maximum. If an organization needs more invitations, tell the technical team.',
  'panel.piloto.error.incierta':
    'The operation could not be confirmed. Check the survey before repeating it: if a batch was created, its links can no longer be seen and you will need to create another one.',
  'panel.deshacer.boton': 'Undo the last change',
  'panel.deshacer.cambiado':
    'The configuration has changed since your change, so it can no longer be undone. Review the current values before changing them again.',
  'panel.piloto.grupo-pequeno-uno':
    'There is only 1 answer from this group: anyone who knows who answered could find out what they said. Share it with care.',
  'panel.piloto.csv.fecha': 'Downloaded: {fecha}, Catalonia time',
};
