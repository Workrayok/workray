// Texts for the panel log of the last data publication: phase, error, dates and the limit of the reading.
export const TEXTOS_PANEL_ACTIVACION = {
  'panel.activacion.consulta-inicial': 'Check the last publication to see what the server has recorded.',
  'panel.activacion.sin-registro': 'No data publication is recorded yet.',
  'panel.activacion.fase.reservada': 'Publication requested; not yet recorded as finished.',
  'panel.activacion.fase.preparada': 'Publication prepared; not yet recorded as finished.',
  'panel.activacion.fase.subiendo-cursos':
    'The training is being uploaded; the publication is not yet recorded as finished.',
  'panel.activacion.fase.cursos-subida': 'Training uploaded; the publication is not yet recorded as finished.',
  'panel.activacion.fase.promoviendo-cursos':
    'The new training is being published; in the meantime, the training may appear as not available.',
  'panel.activacion.fase.cursos-confirmado':
    'The new training is already published, but it will not be shown until the rest of the website finishes publishing; in the meantime it appears as not available.',
  'panel.activacion.fase-dos-servicios.subiendo':
    'The rest of the website is being uploaded; until it finishes, the training appears as not available.',
  'panel.activacion.fase-dos-servicios.subida':
    'The rest of the website is already uploaded, but it has not been published yet; until it finishes, the training appears as not available.',
  'panel.activacion.fase-dos-servicios.promoviendo':
    'The rest of the website is being published; until it finishes, the training appears as not available.',
  'panel.activacion.fase.subiendo': 'The data is being uploaded; the publication is not yet recorded as finished.',
  'panel.activacion.fase.subida': 'Data uploaded; the publication is not yet recorded as finished.',
  'panel.activacion.fase.promoviendo': 'Publication in progress; not yet recorded as finished.',
  'panel.activacion.fase.confirmada': 'Publication finished according to the server log.',
  'panel.activacion.fase.rechazada': 'The publication was not completed according to the server log.',
  'panel.activacion.fase.abandonada':
    'The publication was closed without finishing and the previous version of the website is still being served.',
  'panel.activacion.abandono.a-mano':
    'It was closed by hand and the previous version is still being served. Lightkeeper will not try again on its own: to publish this data, do it by hand following the remote update guide.',
  'panel.activacion.abandono.rechazo-previo':
    'It closed on its own because something changed in the website hosting before publishing, and the website was not modified. Lightkeeper will try again on its own in the next update.',
  'panel.activacion.abandono.rechazo-previo-sin-reintento':
    'It closed on its own because something changed in the website hosting before publishing, and the website was not modified. Lightkeeper will not try again on its own: to publish this data, do it by hand following the remote update guide.',
  'panel.activacion.abandono.rechazo-previo-reintento':
    'The second attempt also closed because something changed in the website hosting before publishing, and the website was not modified. Lightkeeper will not try again on its own: to publish this data, do it by hand following the remote update guide.',
  'panel.activacion.abandono.rechazo-proveedor':
    'It closed on its own because the website hosting rejected the publication, and the website was not modified. Lightkeeper will not try again on its own: to publish this data, do it by hand following the remote update guide.',
  'panel.activacion.reintento':
    'This is the second attempt to publish data that could not be published the first time.',
  'panel.activacion.sin-publicar-reintento':
    'There is validated data unpublished since {v0}; Lightkeeper is trying to publish it again.',
  'panel.activacion.abandono.rechazo-previo-sin-artefacto':
    'Lightkeeper could not try again because the package is no longer kept. To publish this data, do it by hand following the remote update guide.',
  'panel.activacion.sin-publicar':
    'There is validated data unpublished since {v0}. In the meantime, the website still shows the previous data.',
  'panel.activacion.detenida.rechazo-previo':
    'The publication stopped because something changed in the website hosting before publishing, and that step was not carried out.',
  'panel.activacion.detenida.rechazo-proveedor':
    'The publication stopped because the website hosting rejected that step, and it was not carried out.',
  'panel.activacion.detenida.cambiado':
    'What the website serves has changed outside this publication. Check which version each part serves by following the remote update guide before finishing or closing it.',
  'panel.activacion.detenida.desconocido':
    'It was not possible to check what the website serves. Check it by following the remote update guide before finishing or closing it.',
  'panel.activacion.detenida.sin-formacion':
    'The new training is already published and appears as not available until it finishes; the rest of the website is still on the previous version. To finish it or go back, follow the remote update guide.',
  'panel.activacion.error.candidato_no_verificable': 'The data that was going to be published could not be checked.',
  'panel.activacion.error.despliegue_no_admitido': 'The website hosting did not accept the publication.',
  'panel.activacion.error.servido_distinto':
    'It was not tried again because the website has changed since the publication was closed, so that nothing published in between is undone. To publish this data, do it by hand following the remote update guide.',
  'panel.activacion.cierre.boton': 'Close this publication',
  'panel.activacion.cierre.confirmar':
    'Lightkeeper will close this publication without finishing it, and only if the website is still serving the previous version. To do so, Lightkeeper will start an update; if it finds new data, it will publish it afterwards. Do you want to close it?',
  'panel.activacion.cierre.en-curso':
    'You asked to close this publication. Lightkeeper will do it when the update it has just started finishes; you will see the result here.',
  'panel.activacion.cierre.no-cumplido': 'The closing you asked for was not carried out. You can ask for it again.',
  'panel.activacion.cierre.sin-constancia':
    'The update that was to close this publication has finished, but the closing is not recorded yet. If it is still the same in a few minutes, ask for it again.',
  'panel.activacion.cierre.web-cambiada':
    'It was not closed because the website no longer serves the previous version. Check which version each part serves by following the remote update guide and ask again.',
  'panel.activacion.cierre.ejecucion-en-curso':
    'It cannot be closed yet because the publication is still running. Wait until it finishes and try again.',
  'panel.activacion.cierre.sin-confirmacion':
    'It was not possible to check whether the publication has finished. Try again in a few minutes.',
  'panel.activacion.cierre.no-despachado': 'It was not possible to start the closing. Try again in a few minutes.',
  'panel.activacion.cierre.conflicto':
    'It was not possible to ask for the closing because the publication or an update changed while you were asking. Review its status and try again if needed.',
  'panel.activacion.limite':
    'This log does not check which version people see now or whether all sources are up to date.',
  'panel.activacion.fechas': 'Recorded {v0}. Last change {v1}.',
  'panel.activacion.version': 'Recorded version: {v0}.',
  'panel.activacion.despliegue': 'Recorded deployment: {v0}.',
};
