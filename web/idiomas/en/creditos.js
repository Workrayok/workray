// Credits, sources and sample report texts in English. They are merged into the en.js dictionary.

/** A license shared by several sources: the one for INE data. */
const LICENCIA_INE = 'CC BY 4.0, crediting INE';
/** A license shared by several sources: the one for European Union data. */
const LICENCIA_UE = '© European Union; reuse allowed with credit to the source';
/** A license shared by several sources: the one for Idescat data. */
const LICENCIA_IDESCAT = 'Idescat legal notice: cite the source and the date, without modifying the data';
/** A license shared by several sources: the one for SEPE data ({0}, its citation). */
const LICENCIA_SEPE = 'SEPE legal notice: “{0}” and the date';
/** A license shared by several sources: the one for the Generalitat's open data. */
const LICENCIA_OBERTA_CATALUNYA = "Llicència oberta d'ús d'informació – Catalunya";

/**
 * Read-only dictionary (key -> text) in English with the credits, the sources and the sample report.
 * @type {Readonly<Record<string, string>>}
 */
export const TEXTOS_CREDITOS = {
  'creditos.vectores.uso':
    'Vectors that relate texts, occupations and courses. Fine-tuned and distilled for Faro, the project Lightkeeper is built on, with data from ESCO and the ILO.',
  'creditos.vectores.avisos': 'Attribution and modifications by Lightkeeper',
  'creditos.vectores.condiciones': 'Gemma Prohibited Use Policy',

  // ---------- Credits (creditos.html) ----------
  'creditos.colaboradores.i2tic':
    'Collaborated with Faro, the project Lightkeeper is built on, by contributing its research on artificial intelligence and the transformation of employment.',
  'creditos.colaboradores.i2tic.organismo': 'Research group of the Universitat Oberta de Catalunya (UOC)',
  'creditos.colaboradores.sintech':
    'Collaborated on the feasibility study and the development of Faro, the project Lightkeeper is built on, with a trade union and academic perspective on AI and work: it helped identify possible impacts, biases and areas for improvement.',
  'creditos.marco':
    'Lightkeeper is built on Faro, a project by the same author. Faro was developed within the 2026 Innovative Public Procurement (Compra Pública Innovadora) program of {0} (Fundació pel Foment de la Societat del Coneixement), in response to the challenge of designing an AI tool that helps workers understand the impact of AI on their occupation and the skills they need, and it was selected for the feasibility study phase (phase 2). Lightkeeper is a separate project, not developed within that program: it adds the Keeper and the English version, and its code is under the Apache License 2.0. Lightkeeper and its content are the sole responsibility of its author.',
  'creditos.categoria.colaboradores.marco': 'Project framework',
  'creditos.colaboradores.odee.cita': 'Data source: ODEE and Cambra de Comerç de Barcelona.',
  'creditos.globo.natural-earth.licencia': 'Public domain. {0}',
  'creditos.globo.natural-earth.uso':
    'The borders on the globe: countries at 1:110m scale; Catalonia, with its provinces, at 1:10m. They are de facto borders: the map takes no position on disputed borders.',
  'creditos.globo.nasa.licencia':
    'Under NASA’s terms of use, its content is generally not subject to copyright in the United States; NASA is credited as the source, without suggesting its endorsement.',
  'creditos.globo.nasa.uso': 'The image of the Earth on the “Global data” globe.',
  'creditos.globo.nasa.obra': 'Blue Marble: Next Generation (July 2004)',
  'creditos.campo.version': 'Version',
  'creditos.colaboracion.oit-nask': 'ILO in collaboration with NASK',
  'creditos.colaboracion.ine-oit': 'INE in collaboration with the ILO',
  'creditos.organismo.msit': 'MSIT and NIA (South Korea)',
  'creditos.organismo.union-europea': 'European Union',
  'creditos.organismo.comision-europea': 'European Commission',
  'creditos.indice.unidad': 'credits',
  'creditos.licencia.eurostat': 'Eurostat copyright notice (Decision 2011/833/EU)',
  'creditos.grupo.condiciones': 'Common terms for the group',
  'creditos.campo.codigo': 'Code:',
  'creditos.campo.autoria': 'Authorship',
  'creditos.campo.avisos': 'Notices',
  'creditos.campo.fuente': 'Source',
  'creditos.campo.consulta': 'Date accessed',
  'creditos.campo.cita': 'Citation',
  'creditos.campo.licencia': 'License',
  'creditos.campo.uso': 'Use in Lightkeeper',
  'creditos.campo.papel': 'Role',
  'creditos.campo.organismo': 'Organization',
  'creditos.categoria.tipografias.intro':
    'The three typefaces of Lightkeeper. They are served from the website itself, under the SIL Open Font License 1.1.',
  'creditos.categoria.tipografias': 'Typefaces',
  'creditos.categoria.imagenes.intro': 'The cover photographs.',
  'creditos.categoria.mapas.intro': 'The image of the Earth and the borders on the “Global data” globe.',
  'creditos.categoria.mapas': 'Geography and maps',
  'creditos.categoria.normativa.intro':
    'The laws, decisions and recommendations that Lightkeeper cites or summarizes, with the link to the official text.',
  'creditos.categoria.normativa': 'Regulations and reference documents',
  'creditos.categoria.clasificaciones.intro':
    'Classifications, reference frameworks and vocabularies that Lightkeeper uses to organize occupations and skills and to recognize proper names.',
  'creditos.categoria.clasificaciones': 'Classifications and vocabularies',
  'creditos.categoria.otros-paises.intro':
    'The statistics offices and ministries of other countries whose figures are used in “The world”, in “Global data”: the use of AI, which each country measures in its own way and is not compared across countries, and employment by occupation, which is used to calculate exposure. None of them has reviewed or endorses Lightkeeper.',
  'creditos.categoria.otros-paises': 'Statistics from other countries',
  'creditos.categoria.estadisticas.intro':
    'The official figures in the report, in “Global data” and in the PDF sheets of the Library. Each figure appears with its source and its year. What Lightkeeper calculates from them is its own work. None of these organizations has reviewed or endorses Lightkeeper.',
  'creditos.categoria.estadisticas': 'Official data and statistics',
  'creditos.categoria.colaboradores.grupo': 'Collaborators',
  'creditos.categoria.colaboradores': 'Collaborators and project framework',
  'creditos.licencia.idescat': LICENCIA_IDESCAT,
  'creditos.grupo.idescat.licencia':
    'Idescat legal notice (https://www.idescat.cat/institut/web/?lang=es) and terms of use of its APIs (https://www.idescat.cat/dev/api/?lang=es): reuse is allowed when citing the source (“Source: own elaboration based on Idescat data”) with the date of the latest update, linking to idescat.cat, without modifying the data when presenting it and without suggesting that Idescat endorses the use.',
  'creditos.abre-en-otra-pestana': 'Links to other websites open in a new tab.',
  'creditos.autoria': 'Lightkeeper is made by the Lightkeeper team.',
  'creditos.bibliotecas.country-flag-icons.uso':
    'The country flags in “The world”, except those designed by Lightkeeper, and the British flag in the language selector',
  'creditos.bibliotecas.firebase.uso':
    'The Keeper’s connection to Firebase AI Logic: the on-device model in Chrome and, only with your permission, Gemini in the cloud. These are four modules of the package, copied with the changes described in their record.',
  'creditos.bibliotecas.firebase.avisos': 'Origin and changes',
  'creditos.modelos.gemini.uso':
    'The Keeper’s model in the cloud. It is used only with your permission, through Firebase AI Logic.',
  'creditos.modelos.gemini.condiciones': 'Gemini API terms of service',
  'creditos.modelos.gemini-nano.uso':
    'The Keeper’s model on this device, when Chrome offers it. Chrome downloads and runs it; Lightkeeper does not distribute it.',
  'creditos.modelos.gemini-nano.condiciones': 'Generative AI Prohibited Use Policy',
  'creditos.bibliotecas.noble.uso': 'Cryptography to check the signatures of the Lightkeeper website',
  'creditos.bibliotecas.qrcode-generator.uso': 'The QR code in “Move to another device”',
  'creditos.citar': 'How to cite Lightkeeper',
  'creditos.citar-texto': 'Lightkeeper team (2026). Lightkeeper · AI, work and training. Version 1.0.0.',
  'creditos.colaboradores.gracias':
    'Thanks also to the organizations that publish their data under open licenses and keep it up to date.',
  'creditos.colaboradores.odee':
    'The Observatori Dona, Empresa i Economia provided Faro, the project Lightkeeper is built on, with the by-occupation table from its study {0} (2026).',
  'creditos.descripcion':
    'Who makes Lightkeeper possible and where its data, images and software come from, with their license.',
  'creditos.entradilla':
    'Who makes Lightkeeper possible and where its data, images and software come from, with the license of each.',
  'creditos.formacion.intro':
    'Who publishes the training, certificates and accreditations that Lightkeeper suggests to you. Lightkeeper shows the details of each course and links to its official page.',
  'creditos.fuente.acreditacion-competencias.conjunto': 'Professional certificates and skills accreditation',
  'creditos.fuente.acreditacion-competencias.licencia':
    "BOE terms, INE legal notice, ODC-BY 1.0 and Llicència oberta d'ús d'informació – Catalunya",
  'creditos.fuente.acreditacion-competencias.nombre': 'BOE, INE, SOC and Agència FP.CAT',
  'creditos.fuente.acreditacion-competencias.uso':
    'The professional certificates related to your occupation and the skills accreditation service in Catalonia.',
  'creditos.fuente.actic.conjunto': 'Digital skills accreditation (ACTIC)',
  'creditos.fuente.actic.licencia':
    "DOGC provisions, not subject to intellectual property; portal: Llicència oberta d'ús d'informació – Catalunya",
  'creditos.fuente.actic.uso':
    'The ACTIC accreditation in the digital skills section, under orders EMT/47/2026 and EMT/48/2026 (DOGC 9634) and EMT/136/2026 (DOGC 9712).',
  'creditos.fuente.barcelona-activa.conjunto': 'Cibernàrium catalog of occupations and AI training',
  'creditos.fuente.barcelona-activa.licencia':
    'Barcelona Activa legal notice: Lightkeeper only links to it, without copying its texts',
  'creditos.fuente.barcelona-activa.uso':
    'The page for your occupation in its catalog and its AI training, with the link only.',
  'creditos.fuente.cambra.licencia': 'Written permission: credit ODEE and the Cambra next to the figure',
  'creditos.fuente.cambra.uso':
    'The gender figure for Catalonia as a whole, with the page of the study. Lightkeeper does not publish its table.',
  'creditos.fuente.citilab-cursos.conjunto': 'Courses on citilab.eu',
  'creditos.fuente.citilab-cursos.licencia': 'Informational use, citing the source',
  'creditos.fuente.citilab-cursos.uso':
    'The in-person courses at Citilab in Cornellà: only the facts (name, dates, price), with the link to their page.',
  'creditos.fuente.clasificaciones.conjunto':
    'National Classification of Occupations (CNO-11) and its correspondence with CIUO-08 (ISCO-08)',
  'creditos.fuente.clasificaciones.licencia': 'INE legal notice, citing the source',
  'creditos.fuente.clasificaciones.uso':
    'The names of the occupation groups and the link between the Spanish classification and the international one.',
  'creditos.fuente.consorci-cursos.conjunto': 'Scheduled courses',
  'creditos.fuente.consorci-cursos.licencia': LICENCIA_OBERTA_CATALUNYA,
  'creditos.fuente.consorci-cursos.uso': 'Courses for people in work.',
  'creditos.fuente.crl.conjunto': 'Recommendations on digitalization and AI for collective bargaining (2025)',
  'creditos.fuente.crl.licencia': 'CC BY-NC-ND 3.0: Lightkeeper summarizes it and links to it',
  'creditos.fuente.crl.uso': 'The summary of what it recommends about AI at work, with the link to the document.',
  'creditos.fuente.derechos-formacion.conjunto':
    'Workers’ Statute (Estatuto de los Trabajadores), Royal Decree 694/2017 and Organic Law 3/2018',
  'creditos.fuente.derechos-formacion.licencia': 'Legal texts, not subject to intellectual property; citing the BOE',
  'creditos.fuente.derechos-formacion.uso':
    'Your rights to training and regarding technology at work, quoted word for word.',
  'creditos.fuente.digcomp.conjunto': 'DigComp 3.0, the European digital competence framework',
  'creditos.fuente.digcomp.licencia': 'CC BY 4.0, crediting the JRC',
  'creditos.fuente.digcomp.nombre': 'Joint Research Centre (JRC)',
  'creditos.fuente.digcomp.uso': 'The digital competence levels used to describe the digital skills courses.',
  'creditos.fuente.esco.aviso': 'Adapted ESCO data; the European Commission is not responsible for this adaptation.',
  'creditos.fuente.esco.conjunto':
    'ESCO v1.2.1: European Skills, Competences, Qualifications and Occupations classification',
  'creditos.fuente.esco.licencia': LICENCIA_UE,
  'creditos.fuente.esco.uso': 'Recognizing your occupation by its feminine, masculine and alternative names.',
  'creditos.fuente.eures-cosispe.conjunto': 'ESCO – CO-SISPE 2011 correspondence',
  'creditos.fuente.eures-cosispe.licencia': LICENCIA_UE,
  'creditos.fuente.eures-cosispe.nombre': 'EURES',
  'creditos.fuente.eures-cosispe.uso': 'Relating your ESCO occupation to the occupations used by SEPE.',
  'creditos.fuente.idescat-censo-anual.conjunto': 'Annual population census',
  'creditos.fuente.idescat-censo-anual.uso':
    'How the number of employed people in your group has changed in Catalonia.',
  'creditos.fuente.idescat-classificacions.conjunto': 'CIUO-2008 and CCO-2011 in Catalan',
  'creditos.fuente.idescat-classificacions.uso': 'The official Catalan names of the occupation groups.',
  'creditos.fuente.ine-censo-2021-api.conjunto': '2021 Census, by age and education',
  'creditos.fuente.ine-censo-2021-api.licencia': LICENCIA_INE,
  'creditos.fuente.ine-censo-2021-api.uso': 'Who works in your group: age and education, for Catalonia as a whole.',
  'creditos.fuente.ine-censo-2021.conjunto': '2021 Population Census',
  'creditos.fuente.ine-censo-2021.licencia': LICENCIA_INE,
  'creditos.fuente.ine-censo-2021.uso': 'How many people work in your occupation group in Catalonia.',
  'creditos.fuente.ine-ees-2022.conjunto': '2022 Wage Structure Survey',
  'creditos.fuente.ine-ees-2022.licencia': LICENCIA_INE,
  'creditos.fuente.ine-ees-2022.uso':
    'The average gross annual salary of the major group of your occupation in Catalonia.',
  'creditos.fuente.ine-tich-2025.conjunto': 'Survey on Equipment and Use of ICT in Households (TIC-H) 2025',
  'creditos.fuente.ine-tich-2025.licencia': LICENCIA_INE,
  'creditos.fuente.ine-tich-2025.uso':
    'How many people in your group say they use generative AI: our own calculation from the microdata.',
  'creditos.fuente.nombres.conjunto': 'Most frequent first names and surnames',
  'creditos.fuente.nombres.licencia': LICENCIA_INE,
  'creditos.fuente.nombres.uso':
    'Recognizing proper names in what you write and removing them before sending it to the AI.',
  'creditos.fuente.observatori-treball.licencia': LICENCIA_OBERTA_CATALUNYA,
  'creditos.fuente.observatori-treball.uso':
    'Hiring in your group in Catalonia and by province over the last twelve months.',
  'creditos.fuente.oit.cita': 'ILO citation and notices',
  'creditos.fuente.oit.conjunto': 'Generative AI exposure index by task (Working Paper 140, 2025)',
  'creditos.fuente.oit.licencia': 'CC BY 4.0, with the ILO citation and notices',
  'creditos.fuente.oit.uso':
    'The official tasks of each type of work and their exposure score, with the task-level scores published by its lead author. Lightkeeper translates them with AI and summarizes them.',
  'creditos.fuente.sepe-especialidades.conjunto': 'Catalog of Training Specialties',
  'creditos.fuente.sepe-especialidades.licencia': LICENCIA_SEPE,
  'creditos.fuente.sepe-especialidades.uso': 'The training specialties that SEPE relates to your occupation.',
  'creditos.fuente.sepe-observatorio.conjunto':
    'Occupations Observatory: training needs and certificates by occupation',
  'creditos.fuente.sepe-observatorio.licencia': LICENCIA_SEPE,
  'creditos.fuente.sepe-observatorio.uso':
    'What training your occupation calls for and other professional certificates that SEPE relates to it.',
  'creditos.fuente.soc-cursos.conjunto': 'Courses and training specialties',
  'creditos.fuente.soc-cursos.licencia': "ODC-BY 1.0 and Llicència oberta d'ús d'informació – Catalunya",
  'creditos.fuente.soc-cursos.uso': 'The vocational training courses that teach the specialties of your occupation.',
  'creditos.fuente.uned-abierta.conjunto': 'Open online courses (iedra)',
  'creditos.fuente.uned-abierta.licencia': 'Links only, without reusing their content',
  'creditos.fuente.uned-abierta.uso':
    'Free online digital skills courses. Lightkeeper writes its own course pages and links to the course.',
  'creditos.imagenes.aprendizaje.tema': 'A pen on a notebook',
  'creditos.imagenes.aprendizaje.uso': 'Entry to “How it works”.',
  'creditos.imagenes.autoria': 'Photo by {0} · {1}',
  'creditos.imagenes.faro-penmon.tema': 'Trwyn Du Lighthouse, Penmon (Wales)',
  'creditos.imagenes.faro-penmon.uso': 'Cover of the home page and of the report.',
  'creditos.imagenes.faro-portland.tema': 'Portland Head Light, Cape Elizabeth (United States)',
  'creditos.imagenes.faro-portland.uso': 'Entry to and header of “What is Lightkeeper”.',
  'creditos.imagenes.intro':
    'The photographs come from Unsplash and are used under its license, which does not require credit: we give it anyway. They have only been resized and converted to WebP.',
  'creditos.imagenes.licencia': 'Unsplash License',
  'creditos.imagenes.marca':
    'The Lightkeeper symbol, its icons and the Spanish and Catalan flags in the language selector are our own drawings.',
  'creditos.imagenes.trabajo.tema': 'Hands typing on a laptop',
  'creditos.imagenes.trabajo.uso': 'Entry to and header of “What is AI”.',
  'creditos.indice.nombre': 'On this page',
  'creditos.licencias': 'License texts',
  'creditos.reutilizar.1':
    'Code: Apache License 2.0. You may use, copy, modify and distribute it, also for commercial purposes, as long as you keep the license and its notices and mark the files you change.',
  'creditos.reutilizar.2':
    'Lightkeeper’s own texts and calculations (notes by occupation, task summaries): CC BY 4.0 license. If you reuse them, credit Lightkeeper and the original source.',
  'creditos.reutilizar.3':
    'Third-party data: keeps its license. If you reuse it, cite the original source as it appears on this page.',
  'creditos.reutilizar.4':
    'The ILO tasks that Lightkeeper shows are translations made with AI, not official translations: they carry the ILO notice.',
  'creditos.reutilizar.5': 'The ODEE and Cambra table cannot be reused from Lightkeeper: request it from ODEE.',
  'creditos.reutilizar.6':
    'The guides and readings in the Library belong to their authors and keep their license: Lightkeeper links to them as published. Lightkeeper writes their summaries in its own words (CC BY 4.0).',
  'creditos.rotulo': 'Transparency',
  'creditos.seccion.formacion': 'Training',
  'creditos.seccion.imagenes': 'Images and photography',
  'creditos.seccion.reutilizar': 'Reuse',
  'creditos.seccion.software': 'Software and AI models',
  'creditos.software.intro':
    'What reaches your browser in addition to Lightkeeper’s own code, with its license, and the AI models the Keeper uses, with their terms.',
  'creditos.tipografias.jetbrains-mono.uso': 'Figures and codes',
  'creditos.tipografias.sora.uso': 'Brand and headings',
  'creditos.tipografias.space-grotesk.uso': 'Body text',
  'creditos.titulo': 'Credits · Lightkeeper',
  'creditos.titulo-principal': 'Credits',
  // ---------- Sample report (informe-ejemplo.html; the report is written by the engine) ----------
  'informe-ejemplo.aviso': 'Sample Lightkeeper report with a fictional case and official data. {0}',
  'informe-ejemplo.descripcion':
    'Sample Lightkeeper report with a fictional case: what AI may change in a job, task by task, and where each figure comes from.',
  'informe-ejemplo.no-guarda':
    'In the journey, this button erases the report and everything written on the page. This sample saves nothing.',
  'informe-ejemplo.titulo': 'Sample report · Lightkeeper',
  'verificable.descripcion':
    'Verifiable Lightkeeper: check in your browser that the engine and the data Lightkeeper downloads are the ones in its list of fingerprints.',
  'verificable.titulo': 'Verifiable Lightkeeper · Lightkeeper',
  'verificable.rotulo': 'Verifiable Lightkeeper',
  'verificable.titulo-principal': 'Check that Lightkeeper is the one that was published',
  'verificable.entradilla':
    'To use Lightkeeper on this device, your browser downloads the Lightkeeper engine and its data. This page requests them again, calculates the SHA-256 fingerprint of each file and compares it with the list of fingerprints for this version, the manifest.',
  'verificable.huellas.titulo': 'Fingerprints and signature',
  'verificable.huellas.texto':
    'Matching fingerprints show that the files are the ones the manifest names. Only its signature shows who published the manifest, and it is checked with the root keys included in the Lightkeeper code. If this version does not include them yet, the page says so and does not treat Lightkeeper as verified.',
  'verificable.repetir': 'Check again',
  'verificable.estado.comprobando': 'Checking…',
  'verificable.resultado.titulo': 'Result',
  'verificable.firma': 'Signature:',
  'verificable.firma.comprobada': 'checked with the root keys of this version of Lightkeeper',
  'verificable.firma.sin-activar': 'not activated: this version of Lightkeeper does not include the root keys yet',
  'verificable.firma.sin-comprobar': 'not checked: there is no valid manifest to check',
  'verificable.firma.no-valida': 'not valid (technical reason: {motivo})',
  'verificable.paquete': 'Data package:',
  'verificable.paquete.desconocido': 'not read: there is no valid manifest to state it',
  'verificable.cuantos': 'Files:',
  'verificable.cuantos.valor': '{coinciden} of {total} match the manifest',
  'verificable.archivo.coincide': 'Matches',
  'verificable.archivo.no-coincide': 'Does not match',
  'verificable.archivo.no-disponible': 'Could not be downloaded',
  'verificable.veredicto.verificado': 'Verified: the manifest signature is valid and all {total} files match it.',
  'verificable.veredicto.coinciden-sin-firma':
    'Signature not activated; the fingerprints match the manifest: the {total} files are the ones it names.',
  'verificable.veredicto.no-coinciden': '{fallan} of {total} files do not match the manifest.',
  'verificable.veredicto.incompleto': '{faltan} of {total} files could not be downloaded; the rest match the manifest.',
  'verificable.veredicto.sin-manifiesto': 'The manifest could not be downloaded: there is nothing to compare against.',
  'verificable.veredicto.manifiesto-no-valido': 'The manifest is not valid: there is nothing to compare against.',
  'verificable.veredicto.firma-no-valida': 'The manifest signature is not valid: no file is compared.',
  'verificable.significado.verificado':
    'What Lightkeeper uses on this device is, byte for byte, what was signed with the Lightkeeper keys.',
  'verificable.significado.coinciden-sin-firma':
    'The files your browser receives are the ones named in the manifest for this version. Since the signature is not activated yet, this does not prove who published the manifest: it comes from the same server as the files.',
  'verificable.significado.no-coinciden':
    'The marked files are not the ones the manifest names. It may be an update in progress: check again in a few minutes. If nothing changes, what this device receives is not what was published.',
  'verificable.significado.incompleto':
    'Without a connection, or while the offline copy of Lightkeeper is not complete, some files do not arrive. What has arrived matches; check again with a connection.',
  'verificable.significado.sin-manifiesto':
    'Without the manifest, nothing can be checked. Check your connection and try again.',
  'verificable.significado.manifiesto-no-valido':
    'It is not the manifest that Lightkeeper writes when it publishes a version, so it cannot be used to compare any file.',
  'verificable.significado.firma-no-valida':
    'A list of fingerprints whose signature is not valid says nothing about the files. Until it is valid, the Lightkeeper engine does not use anything on this device either.',
  'informe.compartir': 'Share my report',
  'informe.compartir.ayuda':
    'It is shared from your device, with the app you choose: Lightkeeper does not send it anywhere.',
  'informe.compartir.fallo': 'The report could not be shared from this device. You can save it as a PDF.',
  'informe.escuchar': 'Listen to my report',
  'informe.escuchar.pausar': 'Pause reading',
  'informe.escuchar.seguir': 'Resume reading',
  'informe.escuchar.parar': 'Stop reading',
  'informe.escuchar.ayuda':
    'A voice on your device reads it: the text does not leave it. If you use a screen reader, pause it meanwhile so the two voices do not overlap.',
  'informe.escuchar.sin-voz':
    'To listen to your report, a {lengua} voice must be installed on this device. Lightkeeper does not use online voices: that way the text does not leave it.',
  'informe.escuchar.fallo': 'The device voice could not read the report.',
  'creditos.fuente.fundae.conjunto': 'Subsidized training for workers',
  'creditos.fuente.fundae.cita':
    'FUNDAE (Fundación Estatal para la Formación en el Empleo): subsidized training for workers.',
  'creditos.fuente.fundae.uso':
    'Details of the calls, organizations and target groups, with links to their pages. Applying to enroll does not guarantee a place.',
  'creditos.fuente.fundae.licencia': 'FUNDAE terms of use. No open license is attributed to this catalog.',
  'creditos.fuente.fundae.condiciones': 'FUNDAE information and terms',
  'informacion-y-creditos.datos.encuesta':
    'If you take part in the Lightkeeper pilot, you may be given an invitation link to answer a short survey at the end of the journey. The survey is anonymous: the code in the link does not carry your name, is not stored with your answers and stops working as soon as you use it. Lightkeeper only stores how many people chose each answer.',
  'informacion-y-creditos.datos.invitacion':
    'If you arrive with a pilot invitation, its code is stored only in this tab until you answer the survey or close the tab, and “Erase everything” also erases it. The link stays in your email and in your browser history, and if the browser restores the closed tab, the code comes back with it.',
};
