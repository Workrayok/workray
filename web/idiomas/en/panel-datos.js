// Notices about the data status: the edition a survey publishes, what the last output leaves out and the course store failure.
export const TEXTOS_AVISOS_DATOS = {
  'panel.datos.almacen.almacen-ausente':
    'The course catalog store is missing from this installation. Lightkeeper has not built a new catalog. What to do: ask the technical team to restore the kept copy of the store or, if there is none, to create a new one.',
  'panel.datos.almacen.almacen-ilegible':
    'The course catalog store cannot be read correctly. Lightkeeper has not built a new catalog. What to do: ask the technical team to restore the kept copy of the store.',
  'panel.datos.almacen.almacen-vacio':
    'The course catalog store has no courses after applying the sources. Lightkeeper does not publish an empty catalog. What to do: ask the technical team to restore the kept copy of the store or to wait until a source provides courses.',
  'panel.datos.aviso-instalacion': 'Notice about the data of this installation',
  'panel.datos.atencion-por-aviso': 'This source needs a person to review it: the notice below says what to do.',
  'panel.datos.edicion-nueva.publicada-sin-microdatos':
    'Edition {v0} published, still without its microdata. Observed: {v1}.',
  'panel.datos.edicion-nueva.pendiente-de-incorporar':
    'Edition {v0} published with its microdata; Lightkeeper still shows the previous one. Observed: {v1}.',
  'panel.datos.aviso-edicion.edicion-no-verificable':
    'It was not possible to check which edition the INE announces; the current one is still shown.',
  'panel.datos.aviso-edicion.observacion-anterior-descartada':
    'The latest query discarded an earlier record that could not be read; the date of the new edition is the date of that query.',
  'panel.datos.aviso-edicion.sin-contraste-con-la-tich':
    'The Idescat figures come from an edition earlier than the INE survey edition Lightkeeper uses; they will be cross-checked when Idescat publishes the same edition.',
  'panel.datos.aviso-edicion.sin-contraste-del-motivo':
    'The Idescat figures on people who did not know how to use AI could not be cross-checked with Lightkeeper’s calculation, because that calculation does not exist yet for the same edition. The other figures have been checked.',
  'panel.datos.grupos-en-su-gran-grupo.uno':
    '{v0} occupation group is shown with the figure of its major group because the EPA does not confirm how they are distributed.',
  'panel.datos.grupos-en-su-gran-grupo.otros':
    '{v0} occupation groups are shown with the figure of their major group because the EPA does not confirm how they are distributed.',
  'panel.datos.salida-parcial': 'The latest published update of this source does not include everything: {v0}.',
  'panel.datos.salida-parcial.descartadas.uno': '{v0} course page discarded',
  'panel.datos.salida-parcial.descartadas.otros': '{v0} course pages discarded',
  'panel.datos.salida-parcial.motivo.indice-caido':
    'The FUNDAE catalog did not respond: the previous offer is kept. Lightkeeper will query it again in the next update.',
  'panel.datos.salida-parcial.motivo.fichas-fallidas':
    'Some course pages did not respond: the courses on those pages stay as they were until the next query.',
  'panel.datos.salida-parcial.motivo.tope-de-consultas':
    'The query stopped when it reached its request limit: what was not queried stays as it was and will be queried in the next update.',
  'panel.datos.salida-parcial.motivo.plazo-de-la-descarga':
    'The query stopped when it ran out of time: what was not queried stays as it was and will be queried in the next update.',
  'panel.datos.salida-parcial.motivo.censo-ia-parcial':
    'The list of Cibernàrium AI training arrived incomplete: the previous one is kept.',
  'panel.datos.salida-parcial.motivo.censo-del-canal-sin-admitir-completo':
    'It was not possible to check the full Cibernàrium catalog: the previous list is kept.',
  'panel.datos.salida-parcial.motivo.pagina-de-ambitos-caida':
    'The Cibernàrium areas page did not respond: its list of AI training was not queried and the previous list is kept.',
  'panel.datos.salida-parcial.motivo.portlet-no-encontrado':
    'The address of its query was not found on the Cibernàrium page: the previous list is kept. What to do: ask the technical team to review the Cibernàrium filters page.',
  'panel.datos.salida-parcial.motivo.ambito-ia-sin-nombre':
    'The Cibernàrium areas page no longer shows the Artificial Intelligence area: the previous list is kept. What to do: ask the technical team to review the filters page.',
  'panel.datos.salida-parcial.motivo.ambito-ia-cambiado':
    'Cibernàrium has renamed its Artificial Intelligence area: the previous list is kept. What to do: ask the technical team to check what it is called now.',
  'panel.datos.salida-parcial.motivo.portlet-cambiado':
    'Cibernàrium changed the address of its query: the new one was used. Nothing needs to be done.',
  'panel.datos.salida-parcial.motivo.codigo-de-inscripcion-desconocido':
    'One or more Cibernàrium training programs have a registration status that Lightkeeper does not recognize: their places are not recorded. What to do: ask the technical team to review it.',
  'panel.datos.salida-parcial.motivo.texto-de-plazas-desconocido':
    'One or more Cibernàrium training programs give their places with different wording: they are not recorded. What to do: ask the technical team to review it.',
  'panel.datos.edicion-nueva.detenida-por-controles':
    'Edition {v0} stopped: it has not passed all its checks and the previous one is still published. Observed: {v1}.',
  'panel.datos.edicion-nueva.motivo.enunciado-distinto':
    'The question in the new edition is not worded the same as in the series. What to do: ask the technical team to review it before adding it.',
  'panel.datos.edicion-nueva.motivo.tablas':
    'Its tables, documents or data could not be found or downloaded. What to do: tell the technical team.',
  'panel.datos.edicion-nueva.motivo.controles': 'Its data did not pass a check. What to do: tell the technical team.',
  'panel.datos.edicion-nueva.parte.pregunta': 'The question has changed.',
  'panel.datos.edicion-nueva.parte.periodo': 'The period the question asks about has changed.',
  'panel.datos.edicion-nueva.parte.opciones': 'The answer options about the use of AI at work have changed.',
  'panel.datos.edicion-nueva.parte.codigos': 'The answer values have changed.',
  'panel.datos.aviso-edicion.edicion-no-coincide':
    'The year of the published edition does not match the edition Lightkeeper is using. What to do: ask the technical team to review it.',
  'panel.datos.grupos-sin-clase.uno':
    '{v0} occupation group has no manual or non-manual class in this edition; its report does not say how many people did not know how to use AI.',
  'panel.datos.grupos-sin-clase.otros':
    '{v0} occupation groups have no manual or non-manual class in this edition; their report does not say how many people did not know how to use AI.',
  'panel.datos.enlaces': 'Course links: {v0}.',
  'panel.datos.enlaces.comprobados.uno': '{v0} link checked',
  'panel.datos.enlaces.comprobados.otros': '{v0} links checked',
  'panel.datos.enlaces.ocultos.uno': '{v0} link hidden because its page no longer exists',
  'panel.datos.enlaces.ocultos.otros': '{v0} links hidden because their pages no longer exist',
  'panel.datos.enlaces.sin-comprobar.uno': '{v0} link not checked yet',
  'panel.datos.enlaces.sin-comprobar.otros': '{v0} links not checked yet',
  'panel.datos.salida-parcial.motivo.censo-digitalizate-sin-lista':
    'The Digitalízate provider list did not respond: no courses are added or removed today.',
  'panel.datos.salida-parcial.motivo.censo-digitalizate-sin-lista-de-baja':
    'The Digitalízate list of withdrawn providers did not respond: no courses are added or removed today.',
  'panel.datos.salida-parcial.motivo.censo-digitalizate-fichas-fallidas':
    'One of the Digitalízate provider pages did not respond: no courses are added or removed today.',
  'panel.datos.salida-parcial.motivo.censo-digitalizate-recuento-descuadrado':
    'The Digitalízate provider pages do not bring the courses their list announces: no courses are added or removed today.',
  'panel.datos.salida-parcial.motivo.censo-digitalizate-forma-inesperada':
    'The Digitalízate provider pages have changed format: the affected courses stay as they were. What to do: ask the technical team to review it.',
  'panel.datos.salida-parcial.motivo.censo-digitalizate-tope-de-proveedores':
    'Digitalízate lists more providers than Lightkeeper queries in one day: no courses are added or removed today. What to do: tell the technical team.',
  'panel.datos.salida-parcial.motivo.censo-digitalizate-contradice-al-indice':
    'The Digitalízate provider pages and its search engine disagree on a course: what the active providers’ pages say prevails, and anything doubtful stays as it was.',
  'panel.datos.salida-parcial.motivo.fundae-conjunto-sin-aplicar':
    'There is a FUNDAE update prepared with a course catalog different from the current one: it has not been applied and is kept. What to do: ask the technical team to review it.',
  'panel.datos.salida-parcial.motivo.dominio-con-limite':
    'A website asked to be queried less: the rest of its links are left for the next update.',
  'panel.datos.salida-parcial.motivo.indice-de-hp-life-sin-completar':
    'Lightkeeper could not read the full HP LIFE course list. It continues with the courses it already knows and does not remove any until it can check the list.',
  'panel.datos.salida-parcial.motivo.ficha-integra-fuera-del-listado':
    'One or more courses no longer appear in the HP LIFE catalog, but their page still works. Lightkeeper keeps them and will review them again.',
  'panel.datos.salida-parcial.motivo.ausente-del-listado-sin-confirmar':
    'One or more courses no longer appear in the HP LIFE catalog and their page could not be checked. Lightkeeper keeps them and will review them again.',
  'panel.datos.salida-parcial.motivo.gratuidad-de-hp-life-sin-comprobar':
    'Lightkeeper could not check that HP LIFE still declares its courses free. It keeps the last checked information and does not renew it until it can check it.',
  'panel.datos.salida-parcial.motivo.curso-fuera-del-catalogo-con-su-pagina':
    'One or more courses no longer appear in the Cibervoluntarios catalog, but the course page still works. Lightkeeper keeps them and will review them again.',
  'panel.datos.salida-parcial.motivo.curso-fuera-del-catalogo-sin-confirmar':
    'One or more courses no longer appear in the Cibervoluntarios catalog and their page could not be checked. Lightkeeper keeps them and will review them again.',
  'panel.datos.salida-parcial.motivo.estado-desconocido-en-el-catalogo':
    'The Cibervoluntarios catalog has a status that Lightkeeper does not recognize: no course is removed today. What to do: ask the technical team to review it.',
  'panel.datos.salida-parcial.a-revisar.uno':
    '{v0} excluded FUNDAE specialty seems to be about AI, digital skills or data. The technical team can decide whether to include it.',
  'panel.datos.salida-parcial.a-revisar.otros':
    '{v0} excluded FUNDAE specialties seem to be about AI, digital skills or data. The technical team can decide whether to include them.',
};
