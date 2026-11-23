import { TEXTOS_PILOTO } from './panel-piloto.js';
// Texts for the Service section, the manual reviews, the change confirmation and the panel dates.
export const TEXTOS_SERVICIO = {
  ...TEXTOS_PILOTO,
  'panel.fecha.a-las': 'at {hora}',
  'panel.fecha.a-la': 'at {hora}',
  'panel.fecha.hoy': 'today {hora}',
  'panel.fecha.ayer': 'yesterday {hora}',
  'panel.fecha.manana': 'tomorrow {hora}',
  'panel.fecha.pasado': '{dias} days ago, {fecha} {hora}',
  'panel.fecha.futuro': 'in {dias} days, {fecha} {hora}',
  'panel.dia.hoy': 'today',
  'panel.dia.ayer': 'yesterday',
  'panel.dia.manana': 'tomorrow',
  'panel.dia.pasado': '{dias} days ago, {fecha}',
  'panel.dia.futuro': 'in {dias} days, {fecha}',
  'panel.fecha.utc': 'record in UTC: {fecha}',
  'panel.servicio.titulo': 'Data status',
  'panel.servicio.intro':
    'One row per topic and another for new data. Each status comes from the server’s latest reading; if something could not be read, you will see it as “not checked”.',
  'panel.servicio.sin-comprobar': 'Not checked',
  'panel.servicio.sin-intento': 'No attempt is recorded',
  'panel.servicio.sin-resultado': 'result not kept',
  'panel.servicio.intento': '{fecha} · {resultado}',
  'panel.servicio.ultimo-intento': 'Last attempt',
  'panel.servicio.ultima-valida': 'Last valid check',
  'panel.servicio.que-hacer': 'What to do: {accion}',
  'panel.servicio.accion.ninguna': 'Nothing needs to be done.',
  'panel.servicio.accion.actualizar': 'Select Update data, in Updates.',
  'panel.servicio.accion.equipo': 'Tell the technical team.',
  'panel.servicio.accion.esperar': 'Wait until it finishes; you can see how it is going in Updates.',
  'panel.servicio.accion.consultar': 'Open the panel again or check the reading in its section.',
  'panel.servicio.causa.atencion':
    'The latest data preparation for {fuentes} needs a review. Lightkeeper does not change the published data because of this failure.',
  'panel.servicio.causa.incidencia':
    'The latest query to {fuentes} did not finish well. Lightkeeper does not change the published data because of this failure.',
  'panel.servicio.causa.pendiente':
    'It is time to query {fuentes} again. In the meantime, Lightkeeper does not change the published data.',
  'panel.servicio.causa.sin-observacion': 'No check of {fuentes} is recorded.',
  'panel.servicio.causa.revision': '{fuentes} must be reviewed by hand.',
  'panel.servicio.causa.local':
    'The data from {fuentes} is checked within Lightkeeper, without querying the official source.',
  'panel.servicio.causa.comprobada': 'The sources for this topic were queried successfully in their last check.',
  'panel.servicio.causa.candidata': 'Not used in updates yet: {fuentes}.',
  'panel.servicio.causa.externa': 'The data from {fuentes} is reviewed by another organization.',
  'panel.servicio.causa.productor-local': 'The data from {fuentes} is calculated by Lightkeeper from other sources.',
  'panel.servicio.fuentes.titulo': 'Sources',
  'panel.servicio.fuentes.sin-lectura':
    'The status of the sources could not be read, so it is not possible to say whether they are up to date.',
  'panel.servicio.publicacion.titulo': 'New data and publication',
  'panel.servicio.publicacion.etiqueta': 'Last recorded publication',
  'panel.servicio.publicacion.ninguna': 'None recorded yet',
  'panel.servicio.publicacion.registrada': '{fase} · {fecha}',
  'panel.servicio.nuevos.etiqueta': 'New data',
  'panel.servicio.nuevos.sin-lectura':
    'The latest update could not be read, so it is not known whether there is new data.',
  'panel.servicio.nuevos.ninguno': 'No update has been requested yet, so there is no new data pending.',
  'panel.servicio.nuevos.en-curso': 'An update was requested {fecha}, and it has not finished yet.',
  'panel.servicio.nuevos.sin-cambios':
    'The latest update finished {fecha} with nothing pending and did not prepare new data.',
  'panel.servicio.nuevos.sin-datos':
    'The latest update finished {fecha} without preparing new data. Lightkeeper does not change the published data because of this failure.',
  'panel.servicio.nuevos.preparados-sin-comprobar':
    'There is new data prepared {fecha}, but it was not possible to read whether it is already published.',
  'panel.servicio.nuevos.pendientes': 'New data prepared {fecha}, not published yet.',
  'panel.servicio.nuevos.publicados':
    'According to the server log, the data prepared {fecha} was published {publicados}.',
  'panel.servicio.nuevos.rechazados':
    'The data prepared {fecha} could not be published. Lightkeeper does not change the published data because of this failure.',
  'panel.servicio.nuevos.publicandose': 'The data prepared {fecha} is being published.',
  'panel.servicio.servida.etiqueta': 'Version people see',
  'panel.servicio.servida.sin-comprobar': 'Not checked: the server does not offer this reading yet.',
  'panel.servicio.indicador.al-dia': 'Nothing pending',
  'panel.servicio.indicador.pendiente': 'Not published yet',
  'panel.servicio.indicador.en-curso': 'Not finished',
  'panel.servicio.indicador.atencion': 'Needs attention',
  'panel.servicio.indicador.sin-comprobar': 'Not checked',
  'panel.revisiones.titulo': 'Reviews due',
  'panel.revisiones.intro':
    'Reviews done by hand that the server has already calculated. They are a reminder: they do not change what people see.',
  'panel.revisiones.sin-comprobar': 'Not checked: the data status could not be read.',
  'panel.revisiones.ninguna': 'No pending manual review is recorded in this reading.',
  'panel.revisiones.estado.vencida': 'Due now',
  'panel.revisiones.estado.prevista': 'Scheduled',
  'panel.revisiones.estado.manual': 'Manual review',
  'panel.revisiones.fichas-vencida': 'The review of the course pages is pending: it was due {dia}.',
  'panel.revisiones.fichas-prevista': 'The review of the course pages is due {dia}.',
  'panel.revisiones.manual': 'Last recorded check {fecha}.',
  'panel.revisiones.manual-sin-registro': 'No earlier check is recorded.',
  'panel.revisiones.fuente-sin-nombre': 'Data from another organization',
  'panel.confirmar.intro': 'You are about to save these changes:',
  'panel.confirmar.pregunta': 'Do you want to save them?',
  'panel.confirmar.seccion.cerrar': 'Close “{nombre}”: people will no longer see this page and its links.{efecto}',
  'panel.confirmar.seccion.abrir': 'Open “{nombre}”: people will see this page and its links again.{efecto}',
  'panel.confirmar.recorrido.cerrar': 'Nobody will be able to start the journey or see the sample report.',
  'panel.confirmar.recorrido.abrir': 'People will be able to start the journey and see the sample report.',
  'panel.confirmar.sin-conexion': 'Anyone using Lightkeeper offline will see the change when they reconnect.',
  'panel.confirmar.api.apagar':
    'Turn off the API for applications: institutions will no longer be able to query Lightkeeper from their systems. Their keys are kept.',
  'panel.confirmar.api.encender':
    'Turn on the API for applications: institutions with a key will be able to query Lightkeeper from their systems.',
  'panel.confirmar.mcp.apagar':
    'Turn off the connection for AI assistants: they will no longer be able to query Lightkeeper.',
  'panel.confirmar.mcp.encender':
    'Turn on the connection for AI assistants: they will be able to query Lightkeeper’s public data.',
  'panel.confirmar.a2a.apagar':
    'Turn off the connection for AI agents: they will no longer be able to query Lightkeeper.',
  'panel.confirmar.a2a.encender':
    'Turn on the connection for AI agents: they will be able to query Lightkeeper’s public data.',
  'panel.confirmar.web-sigue': 'The website keeps working the same way for people.',
  'panel.fecha.registro-dia': 'recorded day: {fecha}',
  'panel.servicio.nuevos.retirado': 'The update was withdrawn {fecha} and did not prepare new data.',
  'panel.servicio.nuevos.solo-ultima':
    'Only the latest update is known. If an earlier one prepared data, it is not possible to know here whether it was published.',
  'panel.servicio.accion.revisar-publicacion':
    'If you were expecting data from an earlier update, check “Data publication” or tell the technical team.',
  'panel.servicio.indicador.solo-ultima': 'Not fully checked',
  'panel.servicio.sin-conexion': 'Without a connection, the data status cannot be read.',
  'panel.servicio.ver-detalle': 'See the details of each source for {tema}',
};
