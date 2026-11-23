// Journey, conversation and roadmap texts in English. They are added to the en.js dictionary.

import { ERRORES_RECORRIDO } from './errores-recorrido.js';

/**
 * The journey, conversation and roadmap texts, by key: read-only and the same for every page (en.js gathers them
 * into the dictionary).
 * @type {Readonly<Record<string, string>>}
 */
export const TEXTOS_RECORRIDO = {
  // ---------- The journey (recorrido.html and scripts/recorrido/) ----------
  'recorrido.abre-en-otra-pestana': 'This opens in another tab: your conversation stays in this one.',
  'recorrido.autor.faro': 'Lightkeeper',
  'recorrido.autor.persona': 'You',
  'recorrido.aviso-del-motor.datos-personales':
    'Lightkeeper has removed the personal data it recognized from the processed text. Avoid including personal data.',
  'recorrido.aviso-del-motor.fuera-de-tema':
    'I can only help you with the description of your work. Tell me what tasks you do.',
  'recorrido.ayuda.024':
    'If you are going through a difficult time, call {0}, the suicide crisis helpline: it is free, confidential, and available 24 hours a day, 365 days a year. In a life-threatening emergency, call {1}.',
  'recorrido.ayudas.boton': '{0}Help',
  'recorrido.ayudas.cerrar': 'Close help',
  'recorrido.ayudas.nota': 'It is added to what you have written. You decide when to send it.',
  'recorrido.ayudas.relato.1': 'I work as…',
  'recorrido.ayudas.relato.2': 'I take care of…',
  'recorrido.ayudas.relato.3': 'On a normal day…',
  'recorrido.ayudas.relato.4': 'What takes up most of my time is…',
  'recorrido.ayudas.relato.descripcion': 'Choose a beginning and finish it in your own words.',
  'recorrido.ayudas.tareas.1': 'I am in charge of…',
  'recorrido.ayudas.tareas.2': 'Every day…',
  'recorrido.ayudas.tareas.3': 'Every week…',
  'recorrido.ayudas.tareas.4': 'Sometimes I also…',
  'recorrido.ayudas.tareas.descripcion':
    'A task is clearer when it says what you do. Choose a beginning and finish it.',
  'recorrido.ayudas.titulo': 'Help getting started',
  'recorrido.borrado-en-otra-pestana':
    'You erased your Lightkeeper data in another tab, so I have started over here too.',
  'recorrido.compositor.ampliar': 'Expand',
  'recorrido.compositor.aviso-ia': 'Lightkeeper uses AI and can make mistakes.',
  'recorrido.marca.ia': 'AI',
  'recorrido.compositor.contador': '{escritas} of {limite} characters',
  'recorrido.compositor.enter': 'Enter to send',
  'recorrido.compositor.enter-ampliado': '{tecla} + Enter to send',
  'recorrido.compositor.enviar': 'Send to Lightkeeper',
  'recorrido.compositor.etiqueta': 'Your message to Lightkeeper',
  'recorrido.compositor.maximo': 'Your text has reached the maximum of {maximo} characters.',
  'recorrido.compositor.ocupacion.etiqueta': 'What you do for a living',
  'recorrido.compositor.reducir': 'Collapse',
  'recorrido.compositor.respuesta.marcador': 'Write your answer here…',
  'recorrido.compositor.sin-nombres': 'You do not need to name yourself, your company, coworkers, or clients.',
  'recorrido.compositor.tarea.marcador': 'Do you do anything else? Write it here…',
  'recorrido.compositor.teclas':
    ' Enter sends and Shift plus Enter adds a line break; in expanded writing, Enter adds a line break and Control or Command plus Enter sends. ',
  'recorrido.compositor.traduccion': 'Short task names translated with AI',
  'recorrido.confirmar.alternativas': 'Or is it one of these?',
  'recorrido.confirmar.con-subgrupo':
    'The ILO does not publish tasks for this type of work. You can describe yours and choose an official reference if one applies; without an accredited reference, they will have no score.',
  'recorrido.confirmar.filtro': 'Search for your occupation in this list',
  'recorrido.confirmar.leyenda': 'Occupations in this type of work',
  'recorrido.confirmar.ninguna-pero-tipo': 'None of these, but it is this type of work',
  'recorrido.confirmar.queda-una': 'One occupation left.',
  'recorrido.confirmar.quedan': '{numero} occupations left.',
  'recorrido.confirmar.si-es-este': 'Yes, it is this type of work',
  'recorrido.confirmar.sin-referencias':
    'There are no official reference tasks for this type of work: the ones you describe will be kept without a score, as insufficient information.',
  'recorrido.confirmar.sin-resultados':
    'No occupation in this group contains “{palabra}”. Try another word or choose “None of these, but it is this type of work”.',
  'recorrido.confirmar.sin-tareas':
    'The ILO does not publish tasks for this type of work: we will continue with the tasks you tell me about.',
  'recorrido.confirmar.tambien': 'I will also take into account: {titulo}.',
  'recorrido.continuar': 'Continue',
  'recorrido.conversacion.aviso':
    'Lightkeeper uses AI and can make mistakes. You do not need to include your name or the name of your company.',
  'recorrido.conversacion.hoy': 'Today',
  'recorrido.conversacion.titulo': 'Conversation with Lightkeeper',
  'recorrido.descripcion':
    'Lightkeeper: tell Lightkeeper what you do for a living, choose your occupation, mark your tasks, and get your report on AI, task by task.',
  'recorrido.dialogo.aviso':
    'The scores come from the ILO; tasks without an official reference appear without a score.',
  'recorrido.dialogo.enlaces': 'More about Lightkeeper',
  'recorrido.dialogo.texto': 'One conversation, four steps. You can go back whenever you want.',
  'recorrido.documento.hoja': '1 page',
  'recorrido.documento.hojas': '{numero} pages',
  'recorrido.documento.imprimir': 'Save as PDF or print',
  'recorrido.documento.leer': 'Read the report',
  'recorrido.documento.titulo': 'AI and your work',
  ...ERRORES_RECORRIDO,
  'recorrido.espera.buscando-clasificacion': 'Searching the official classification…',
  'recorrido.espera.buscando-grupo': 'Finding the occupations in this type of work…',
  'recorrido.espera.informe': 'I am preparing your report…',
  'recorrido.espera.leyendo-tareas': 'Reading what you do and finding its official task…',
  'recorrido.espera.pensando': 'I am thinking about what you told me…',
  'recorrido.espera.preparando-tareas': 'Finding the official tasks for your occupation…',
  'recorrido.espera.terminando-informe': 'I am finishing your report…',
  'recorrido.explorar.buscar': 'Search the official classification',
  'recorrido.explorar.candidatas': 'From what you have told me, it could be one of these',
  'recorrido.explorar.clasificacion': 'Official classification of occupations',
  'recorrido.explorar.contar': 'I would rather tell you in my own words',
  'recorrido.explorar.dentro': 'Within “{titulo}”',
  'recorrido.explorar.dentro-de': 'Within “{titulo}”, which one is closest to your work?',
  'recorrido.explorar.inicio':
    'This is the official classification of occupations. Choose the group closest to your work: we will go from general to specific.',
  'recorrido.explorar.limite':
    'To spare you more questions, we will look for your occupation in the official classification, from general to specific.',
  'recorrido.explorar.limite-candidatas':
    'To spare you more questions, the options above are the ones that fit what you have told me.',
  'recorrido.explorar.nombre-candidata': '{titulo} · {grupo}',
  'recorrido.explorar.ocupaciones': '{numero} occupations',
  'recorrido.explorar.si-no-es-ninguna':
    'If it is none of these, look for yours in the official classification, from general to specific.',
  'recorrido.explorar.sin-grupo':
    'I could not find your occupation with those words. Look for it in the official classification, from general to specific, or tell me in your own words.',
  'recorrido.explorar.sin-grupo-candidatas':
    'I am not sure what type of work you do. These occupations are similar to what you describe.',
  'recorrido.explorar.una-ocupacion': 'One occupation',
  'recorrido.explorar.vacio': 'There are no more groups here. Go back or tell me in your own words.',
  'recorrido.explorar.volvemos-a': 'Back to “{titulo}”.',
  'recorrido.explorar.volvemos-al-principio': 'Back to the start of the official classification.',
  'recorrido.guia.alternar': 'Journey guide',
  'recorrido.guia.lema': 'A little clarity, step by step.',
  'recorrido.guia.mostrar': 'Show the guide',
  'recorrido.guia.ocultar': 'Hide the guide',
  'recorrido.guia.titulo': 'Your space',
  'recorrido.identidad.lema': 'Your work and artificial intelligence',
  'recorrido.agente.avanzamos': 'Shall we move on to training?',
  'recorrido.agente.encargando': 'Preparing your report',
  'recorrido.agente.entregando': 'I am preparing your report.',
  'recorrido.agente.fallo': 'It could not be finished',
  'recorrido.agente.fallo-nota':
    'You can try again now or continue with your roadmap. I will offer it to you again at the end.',
  'recorrido.agente.listo': 'Your report is ready.',
  'recorrido.agente.paralelo': 'You can continue with your roadmap',
  'recorrido.agente.preparando': 'Lightkeeper is preparing your report right now.',
  'recorrido.agente.si': 'Yes, go ahead',
  'recorrido.agente.sin-terminar': 'Your report could not be finished.',
  'recorrido.agente.solo-informe': 'Not now, just the report',
  'recorrido.agente.terminado': 'Finished · {numero} pages',
  'recorrido.agente.terminado-una': 'Finished · 1 page',
  'recorrido.agente.titulo': 'AI and your work',
  'recorrido.agente.trabajando': 'In preparation',
  'recorrido.agente.ya-estaba-listo': 'Your report was already finished',
  'recorrido.carpeta.aqui-dos': 'Here are your two documents:',
  'recorrido.carpeta.aqui-informe': 'Here is your report:',
  'recorrido.carpeta.guardar-los-dos': 'Save both',
  'recorrido.carpeta.hoja-leer': 'Read the roadmap',
  'recorrido.carpeta.hoja-sin-documento': 'I could not prepare this document. I explain why just below.',
  'recorrido.carpeta.hoja-titulo': 'Roadmap',
  'recorrido.carpeta.hoja-un-curso': 'Plan with one course',
  'recorrido.carpeta.justo-arriba': 'Both documents are in your folder, just above.',
  'recorrido.carpeta.titulo': 'Your folder',

  'recorrido.hoja-doc.fallo':
    'I could not prepare your roadmap document. Your roadmap is still confirmed: please try again.',

  'recorrido.hoja-doc.lista': 'Done: here is your roadmap.',

  'recorrido.hoja.preparar': 'Prepare my roadmap',

  'recorrido.informe.hecho-sin-las-tuyas':
    'This report includes only the official tasks you have marked. The ones you wrote in your own words without an official task were left out this time.',
  'recorrido.informe.no-admitida':
    'I cannot prepare your report with your task {numeros} as it is written. Remove it, or go back to your tasks and write it another way.',
  'recorrido.informe.no-admitidas':
    'I cannot prepare your report with your tasks {numeros} as they are written. Remove them, or go back to your tasks and write them another way.',
  'recorrido.informe.otro-idioma':
    'Your report is written in the language you requested it in: changing the language of the page does not translate it. Go back to your tasks and request it again to read it in this language.',
  'recorrido.informe.pedir': 'See my report',
  'recorrido.informe.quitar-una': 'Remove it and see my report',
  'recorrido.informe.quitar-varias': 'Remove them and see my report',

  'recorrido.informe.sin-citar-una':
    'Your task {numeros} has no score in your report: {motivo} It appears as insufficient information; if you want, remove it or write it another way.',
  'recorrido.informe.sin-citar-varias':
    'Your tasks {numeros} have no score in your report: {motivo} They appear as insufficient information; if you want, remove them or write them another way.',
  'recorrido.informe.sin-estimar-una':
    'The task you wrote, “{tarea}”, does not match any official task, so it has no score: {motivo} In the report it appears as insufficient information.',
  'recorrido.informe.sin-estimar-varias':
    'The {numero} tasks you wrote ({tareas}) do not match any official task, so they have no score: {motivo} In the report they appear as insufficient information.',
  'recorrido.informe.sin-paso':
    'I could not prepare your report: part of Lightkeeper did not load. Check your connection and select “See my report” again. What you have done so far is still here.',
  'recorrido.informe.version-nueva':
    'I cannot prepare your report on this page: Lightkeeper was updated while you were on your journey. To continue, the page must be reloaded, and that erases what you have done so far: first write down anything you want to keep.',
  'recorrido.informe.volver-tareas': 'Back to my tasks',
  'recorrido.lector.faro': 'Lightkeeper: ',
  'recorrido.lector.persona': 'You: ',
  'recorrido.lista.y': '{inicio} and {ultimo}',

  'recorrido.motivo.contenido': 'Lightkeeper cannot assess this text.',
  'recorrido.motivo.otro': 'something went wrong in Lightkeeper.',
  'recorrido.motivo.salida': 'Lightkeeper could not process this task.',
  'recorrido.motivo.sin-estimacion-acreditada': 'Lightkeeper only scores official tasks.',
  'recorrido.motivo.sin-limpieza': 'I could not prepare the personal data filter on this device.',
  'recorrido.motivo.sin-referencias':
    'the ILO does not publish reference tasks for your type of work or for similar ones.',
  'recorrido.motivo.tarda': 'the answer from Lightkeeper did not arrive in time.',
  'recorrido.nueva.borrar': 'Start over',
  'recorrido.nueva.boton': '{0}New conversation',

  'recorrido.nueva.seguir': 'Stay here',
  'recorrido.nueva.texto':
    'This conversation and your whole journey will be erased. If you prefer, you can stay here and continue whenever you want.',
  'recorrido.nueva.titulo': 'New conversation',
  'recorrido.ocupacion.buscar': 'I would rather search the official classification',
  'recorrido.ocupacion.como-seguir': 'Then how would you like to continue?',
  'recorrido.ocupacion.contar': 'I will tell you in my own words',
  'recorrido.ocupacion.creo-que': 'I think your work is of this type:',
  'recorrido.ocupacion.cual-es-la-tuya': 'Which of these occupations is yours?',
  'recorrido.ocupacion.cuentame-mas': 'Tell me a little more: what do you do for a living?',
  'recorrido.ocupacion.dicho-grupo': 'My work is of this type: {titulo}',
  'recorrido.ocupacion.dicho-ninguna': 'It is none of these. Ask me more questions.',
  'recorrido.ocupacion.dicho-parecida': 'It is similar to “{titulo}”, but it is not exactly my occupation.',
  'recorrido.ocupacion.elige-en-lista': 'If so, choose your occupation from the list.',
  'recorrido.ocupacion.elige-o-ninguna':
    'Choose your occupation from the list or select “None of these, but it is this type of work”.',
  'recorrido.ocupacion.entendido': 'Understood: “{titulo}”.',
  'recorrido.ocupacion.es-tu-trabajo': 'Is this your work?',
  'recorrido.ocupacion.grupo-te-dedicas': '“{titulo}”. Is this what you do?',
  'recorrido.ocupacion.la-mas-parecida': 'The closest match',
  'recorrido.ocupacion.leyenda': 'The occupations I suggest',
  'recorrido.ocupacion.mas-preguntas': 'Ask me more questions to narrow it down',
  'recorrido.ocupacion.ninguna': 'None of them is mine',
  'recorrido.ocupacion.ninguna-buscar': 'None of these: I would rather search for my occupation',
  'recorrido.ocupacion.ninguna-entendido':
    'All right, it is none of these. I will ask you a few more questions to narrow it down.',
  'recorrido.ocupacion.otra-cosa': 'No, it is something else',
  'recorrido.ocupacion.otra-vez': 'All right. Tell me again what you do for a living.',
  'recorrido.ocupacion.otras-palabras': 'All right. Tell me in other words what you do for a living.',
  'recorrido.ocupacion.parecida': 'It is similar to “{titulo}”, but not exactly that',
  'recorrido.ocupacion.por-lo-que-dices': 'From what you say (“{cita}”), I think your work is of this type:',
  'recorrido.ocupacion.propuesta-una':
    'From what you tell me, I think this is your occupation. If so, select “Continue”.',
  'recorrido.ocupacion.propuesta-varias':
    'From what you tell me, your occupation may be one of these. I have marked the closest match; if yours is a different one, choose it. Then select “Continue”.',
  'recorrido.ocupacion.te-dedicas': 'Is this what you do?',
  'recorrido.ocupacion.te-dedicas-elige': 'Is this what you do? If so, choose your occupation from the list.',
  'recorrido.ocupacion.volvemos-a-grupo': 'Back to “{titulo}”. Is this what you do?',
  'recorrido.ocupacion.volvemos-a-pregunta': 'Back to my question.',
  'recorrido.pasar.aviso':
    'Anyone who scans the code or receives the link will be able to see your report with your occupation and the official tasks you chose: the code is not encrypted. It carries nothing you wrote in your own words. That device may remember the link in its history.',
  'recorrido.pasar.copiado': 'Link copied.',
  'recorrido.pasar.copiar': 'Copy the link',
  'recorrido.pasar.en-curso':
    'To open the report from another device, first start a new conversation and then open the link again: that way it does not get mixed up with this journey.',
  'recorrido.pasar.enlace': 'Or open this link on the other device',
  'recorrido.pasar.entrada': 'Move to another device',
  'recorrido.pasar.fallo': 'I cannot rebuild this report right now. Open the link again in a moment.',
  'recorrido.pasar.no-valido':
    'This code cannot be read: it may be damaged or incomplete. Create a new one on the other device.',
  'recorrido.pasar.qr': 'QR code with the link to your report. The same link is below.',
  'recorrido.pasar.recibido':
    'This is the report you brought over from another device, rebuilt here with Lightkeeper’s data.',
  'recorrido.pasar.seleccionado': 'Link selected: copy it with your browser menu.',
  'recorrido.pasar.sin-viajar':
    'The tasks you described in your own words stayed on the other device: what you write does not travel.',
  'recorrido.pasar.titulo': 'Move to another device',
  'recorrido.paso.1.detalle': 'Tell me how you work',
  'recorrido.paso.1.nombre': 'Your day-to-day',
  'recorrido.paso.2.detalle': 'I find where it fits',
  'recorrido.paso.2.nombre': 'Your occupation',
  'recorrido.paso.3.detalle': 'Review what you do',
  'recorrido.paso.3.nombre': 'Your tasks',
  'recorrido.paso.4.detalle': 'Results and guidance',
  'recorrido.paso.4.nombre': 'Your report',
  'recorrido.paso.pastilla': 'Step {paso} of {total}',
  'recorrido.pasos.titulo': 'Your journey',
  'recorrido.pensamiento.barra': 'Lightkeeper is thinking…',
  'recorrido.pensamiento.paso.analizar': 'Analyzing your answer',
  'recorrido.pensamiento.paso.clasificador': 'Double-checking the type of work',
  'recorrido.pensamiento.paso.comparar': 'Comparing with the official occupations',
  'recorrido.pensamiento.paso.corregir': 'Correcting the spelling',
  'recorrido.pensamiento.paso.elegir': 'Choosing the closest match',
  'recorrido.pensamiento.paso.ordenar': 'Ranking the {numero} closest matches',
  'recorrido.pensamiento.paso.preguntar': 'Preparing a question',
  'recorrido.pensamiento.paso.significado': 'Looking for similar jobs',
  'recorrido.pensamiento.paso.tareas-buscar': 'Looking for the tasks of your occupation',
  'recorrido.pensamiento.paso.tareas-cercana': 'Adding those of a related occupation',
  'recorrido.pensamiento.paso.tareas-reunir': 'Gathering {numero} official tasks',
  'recorrido.pensamiento.pensando': 'Thinking…',
  'recorrido.pensamiento.resumen': 'How I thought it through',
  'recorrido.persona.mi-ocupacion': 'My occupation: {titulo}',
  'recorrido.privacidad.boton': '{0}Privacy',
  'recorrido.privacidad.local':
    'Lightkeeper uses official data to guide you about your work. Its engines run on this device, and what you write is not sent to any Lightkeeper server. The Keeper, its generative AI, works on this device when your browser offers a model; it sends text to Gemini, from Google, only if you allow the cloud, after Lightkeeper removes the personal data it recognizes. Avoid writing your name, the name of your company, health data, or data about other people.',
  'recorrido.privacidad.mas': 'More about your data and your rights',
  'recorrido.privacidad.texto-2':
    'What you write lives only on this page: when you close it or erase your report, it disappears from Lightkeeper. Each answer from the Keeper says where it was made, and you can withdraw the cloud permission at any time.',
  'recorrido.privacidad.titulo': 'What we do with your text',
  'recorrido.reintentar': 'Try again',
  'recorrido.revision.cambiada-una': 'You changed a task: check its official task before requesting the report.',
  'recorrido.revision.cambiadas': 'You changed {numero} tasks: check each official task before requesting the report.',
  'recorrido.revision.corta': 'Each task needs at least {minimo} letters. Complete task {numero}.',
  'recorrido.revision.falta-tiempo': 'I still need to know how much time you spend on the {numero} marked tasks.',
  'recorrido.revision.falta-tiempo-una': 'I still need to know how much time you spend on the marked task.',
  'recorrido.revision.sin-tareas':
    'I need at least one task to prepare your report. Write it below or add one from the official list.',
  'recorrido.saludo.hola': 'Hello, I am Lightkeeper.',
  'recorrido.saludo.pregunta': 'What do you do for a living?',
  'recorrido.saludo.tras-borrar':
    'I have erased our conversation and everything you had told me. We are starting over.',

  'recorrido.sin-textos': 'The Lightkeeper texts could not be loaded. Check your connection and {0}.',
  'recorrido.sin-textos.recargar': 'reload the page',
  'recorrido.tarea.cambiada':
    'You changed the task: choose its official task again. Without a reference, it will have no score.',
  'recorrido.tarea.cambiada-anuncio': 'Task {numero}: you changed the text; choose its official task again.',
  'recorrido.tarea.de-grupo': 'From: {grupo}',
  'recorrido.tarea.en-ingles': '{0}',
  'recorrido.tarea.en-ingles-en-lista': '{texto}',
  'recorrido.tarea.ninguna': 'None: keep the task without a score',
  'recorrido.tarea.nota-oit': 'ILO score: {nota}',
  'recorrido.tarea.numero': 'Task {numero}',
  'recorrido.tarea.oficial-etiqueta': 'Matching official ILO task',
  'recorrido.tarea.origen.elegida': 'Chosen by you.',
  'recorrido.tarea.origen.propuesta': 'Suggested by Lightkeeper. You can change it.',
  'recorrido.tarea.origen.sin': 'No official task: the text is kept without assigning it a score.',
  'recorrido.tarea.origen.ya-contada':
    'The reference “{oficial}” is already counted in another task. If it is the same task, remove this one so it is not counted twice; if not, keep it without assigning it that reference.',
  'recorrido.tarea.quitar': 'Remove',
  'recorrido.tarea.quitar-nombre': 'Remove task {numero}',
  'recorrido.tarea.rotulo': '{nombre} · ILO score {nota}',
  'recorrido.tarea.rotulo-grupo': '{nombre} · ILO score {nota} · {grupo}',
  'recorrido.tarea.sin-oit':
    'The ILO does not publish tasks for this group. Without an accredited official reference, the task has no score.',
  'recorrido.tarea.sin-referencias':
    'There is no accredited official reference for this task: in the report it will appear as insufficient information.',
  'recorrido.tarea.ya-la-cuentas': 'You already count it in your task “{tarea}”.',
  'recorrido.tareas.algo-mas': 'Do you do anything else?',
  'recorrido.tareas.algo-mas-abajo': 'Do you do anything else? Select “Add another task” and tell me in your words.',
  'recorrido.tareas.algo-mas-nota':
    'Select “Add another task” and write it in your own words. If it matches an official task, choose it from its list; if not, it is kept in your report without a score.',
  'recorrido.tareas.anadida': 'I have added {tareas} to your list. How much time do you spend on it?',
  'recorrido.tareas.anadidas': 'I have added {tareas} to your list. How much time do you spend on each one?',
  'recorrido.tareas.anadir': '{0}Add another task',
  'recorrido.tareas.apuntado':
    'I have also noted what you told me, with its matching official task: you can change it.',
  'recorrido.tareas.apuntado-sin-oficial':
    'I have kept what you wrote. Choose an official task if one applies; without a reference, it will have no score.',
  'recorrido.tareas.aqui-tienes': 'Here are your tasks. Change whatever you want and request your report again.',
  'recorrido.tareas.aviso-ocupacion':
    'None of your tasks matches the official tasks for “{titulo}”. If this is not your occupation, go back and choose another one.',
  'recorrido.tareas.como': 'As {titulo}',
  'recorrido.tareas.confirmado': 'Confirmed',
  'recorrido.tareas.confirmar': 'Confirm',
  'recorrido.tareas.cuantas': '{numero} tasks',
  'recorrido.tareas.cuantas.0': 'no tasks',
  'recorrido.tareas.cuantas.1': 'only one task',
  'recorrido.tareas.cuantas.2': 'two tasks',
  'recorrido.tareas.cuentame':
    'Tell me your tasks below in your own words, and how much time you spend on each one: {estimacion}',
  'recorrido.tareas.debajo': 'Below, under “I also do…”, are the ones for “{titulo}”.',
  'recorrido.tareas.desmarcada': 'Task unmarked.',
  'recorrido.tareas.estas-son':
    'These are the official tasks for “{titulo}”, according to the International Labour Organization (ILO). Mark the ones you do and tell me how much time you spend on each one.',

  'recorrido.tareas.falta.escribe': 'Tell me the tasks you do.',
  'recorrido.tareas.falta.lista-una': 'One task, all set.',
  'recorrido.tareas.falta.listas': '{numero} tasks, all set.',
  'recorrido.tareas.falta.marca': 'Mark the tasks you do.',
  'recorrido.tareas.falta.tiempo': 'The time is missing for {numero} tasks.',
  'recorrido.tareas.falta.tiempo-una': 'The time is missing for one task.',
  'recorrido.tareas.limitado': 'With {cuantas}, the report will be very limited.',
  'recorrido.tareas.limitado-donde':
    'With {cuantas}, the report will be very limited. Mark the ones you do in the official list or write others below.',
  'recorrido.tareas.marcada': 'Task marked. Indicate below how much time you spend on it.',
  'recorrido.tareas.mas-detalle':
    'Write the task with a little more detail; ideally, start with a verb: “Prepare the orders”.',
  'recorrido.tareas.maximo': 'Lightkeeper accepts up to {numero} tasks. Remove one if you want to add another.',
  'recorrido.tareas.ninguna-donde':
    'There are no tasks yet. Mark the ones you do in the official list or write others below.',
  'recorrido.tareas.ninguna-escribe': 'There are no tasks yet. Write the first one below.',
  'recorrido.tareas.no-estimara':
    'Tasks without an accredited official reference are kept without a score, as insufficient information.',
  'recorrido.tareas.oficiales-de': 'Official tasks for “{titulo}”',
  'recorrido.tareas.oficiales-explicacion':
    'Mark the ones you do. The ILO publishes them for this type of work, each with its score.',
  'recorrido.tareas.oficiales-secundario': 'Official tasks for “{titulo}”. Mark the ones you do here too.',
  'recorrido.tareas.que-mas':
    'What else do you do? Write it below in your own words; ideally, start with a verb: “Prepare the orders”.',
  'recorrido.tareas.quitada': 'Task {numero} removed.',
  'recorrido.tareas.retirada':
    'I have removed from your list the official task you had marked for “{titulo}”: it belongs to another type of work.',
  'recorrido.tareas.retiradas':
    'I have removed from your list the {numero} official tasks you had marked for “{titulo}”: they belong to another type of work.',
  'recorrido.tareas.revisar': 'Review my occupation',
  'recorrido.tareas.sin-oficiales': 'The ILO does not publish official tasks for “{titulo}”.',
  'recorrido.tareas.tambien-hago': 'I also do…',
  'recorrido.tareas.vacio': 'There are no tasks yet. Write the first one below.',
  'recorrido.tareas.ya-contada':
    '“{tarea}” is similar to “{oficial}”, which you already count: so that it is not counted twice, I have not linked it.',
  'recorrido.tiempo.algo': 'Part of it',
  'recorrido.tiempo.mucho': 'Most of it',
  'recorrido.tiempo.poco': 'Very little',
  'recorrido.tiempo.pregunta': 'How much time do you spend on it?',
  'recorrido.titulo': 'Your journey · Lightkeeper',
  'recorrido.titulo-principal': 'Your journey with Lightkeeper',
  'recorrido.volver': 'Back',
  'recorrido.volver-inicio': 'Back to the Lightkeeper home page',
  // Texts for the local engine and its setup.
  'recorrido.local.aclarar.texto': 'Can you tell me what you do on a normal day?',
  'recorrido.local.aclarar.titulo': 'I did not fully understand you',
  'recorrido.local.cortesia.como-estas':
    'Hello. I am very well, thank you. Tell me about your work: your job or what you do on a normal day.',
  'recorrido.local.cortesia.despedida':
    'See you soon. If you want to continue, tell me about your work: your job or what you do on a normal day.',
  'recorrido.local.cortesia.gracias':
    'You are welcome. Whenever you are ready, tell me about your work: your job or what you do on a normal day.',
  'recorrido.local.cortesia.saludo': 'Hello. Tell me about your work: your job or what you do on a normal day.',
  'recorrido.local.cortesia.sobre-faro':
    'I am Lightkeeper, and I am not a chatbot: from what you tell me, I find your occupation and its official tasks. Tell me about your work: your job or what you do on a normal day.',
  'recorrido.local.familias.sin-entender':
    'I am sorry, I still do not quite understand. Browse the occupation families: they are all here.',
  'recorrido.local.familias.tras-rechazos': 'I did not guess right. Browse the occupation families: they are all here.',
  'recorrido.local.grupo-oficial': 'Official type of work: {grupo} (ISCO-08 {codigo})',
  'recorrido.local.guiado.cortesia':
    'I am still here. To keep things simple, choose the family your work belongs to; you can also type a word in the filter.',
  'recorrido.local.guiado.sin-cambios':
    'From what you tell me, I still see the same options. To keep things simple, choose the family your work belongs to; you can also type a word in the filter or go back to what I suggested.',
  'recorrido.local.lo-cuento.anadido': 'I will take it into account, along with what you have already told me.',
  'recorrido.local.lo-cuento.boton': 'I will tell you in my own words',
  'recorrido.local.lo-cuento.ejemplo': 'For example: “I do the payroll and the contracts.”',
  'recorrido.local.lo-cuento.etiqueta': 'Tell me what you do, in your own words',
  'recorrido.local.preparando':
    'Lightkeeper is getting its engine ready on your device, so the engine can understand you without sending anything. This only happens the first time and may take a little while: it will continue on its own as soon as it is ready.',
  'recorrido.local.preparando.anuncio': 'Preparing Lightkeeper: {porcentaje}%.',
  'recorrido.local.preparando.anuncio-listo': 'Lightkeeper is ready.',
  'recorrido.local.preparando.archivos': '{guardados} of {archivos} files',
  'recorrido.local.preparando.avance': 'Preparing Lightkeeper on your device: {porcentaje}% ({detalle})',
  'recorrido.local.preparando.barra': 'Lightkeeper setup on your device',
  'recorrido.local.preparando.fase.datos': 'loading the data',
  'recorrido.local.preparando.fase.ia': 'loading the engine’s AI',
  'recorrido.local.preparando.fase.listo': 'ready',
  'recorrido.local.preparando.fase.motor': 'getting Lightkeeper ready to respond',
  'recorrido.local.preparando.fase.reintento': 'retrying…',
  'recorrido.local.preparando.megas': '{hechos} of {total} MB',
  'recorrido.carpeta.hoja-dos-cursos': 'Plan with two courses',
  'recorrido.informe.fallo-al-prepararlo':
    'Lightkeeper could not prepare your full report. You can try again, or prepare a report now with only the official tasks you have marked.',
  'recorrido.informe.hecho-solo-oficiales': 'Here is your report with the official tasks you have marked.',
  'recorrido.informe.solo-oficiales': 'Prepare it with only the official tasks',
  'recorrido.local.comparacion-reducida':
    'This time I could compare less information than usual. Check the occupation I suggest carefully.',
};
