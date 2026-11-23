// Shared texts and texts for the introductory pages in English. They are added to the dictionary in en.js.

/**
 * Read-only dictionary (key -> text) in English with the texts of the shared and introductory pages.
 * @type {Readonly<Record<string, string>>}
 */
export const TEXTOS_PAGINAS = {
  'contacto.titulo': 'Publisher contact',
  'contacto.responsable': 'Responsible party: {0}',
  'contacto.correo': 'Contact email: {0}',
  'contacto.no-disponible': 'No contact email is available.',

  // ---------- Shared by every page: header, menu, navigation, footer and language selector ----------
  'comun.accion.conocer-faro': 'Discover Lightkeeper',
  'comun.accion.entender-ia': 'Understand AI',
  'comun.accion.ir-biblioteca': 'Go to the Library',
  'comun.aviso.nombre': 'Information about Lightkeeper',
  'comun.cerrar': 'Close',
  'comun.etapas.anterior': 'Previous',
  'comun.etapas.controles': 'Change stage',
  'comun.etapas.nombre': 'Page stages',
  'comun.etapas.paso': 'Step {numero} of {total} · {nombre}',
  'comun.etapas.rotulo': 'Journey · Step {numero} of {total}',
  'comun.etapas.segmento': 'Part {numero} of {total} · {nombre}',
  'comun.etapas.siguiente': 'Next · {0} of {1}',
  'comun.etapas.vista': ', already viewed',
  'comun.idioma.aviso-nombre': 'Language notice',
  'comun.idioma.boton': 'Language: English',
  'comun.idioma.no-cargado': 'We could not load {idioma}. Check your connection and choose it again.',
  'comun.idioma.no-cargado-version':
    'We could not load {idioma}: Lightkeeper has been updated since you opened this page. Reload the page to change the language; reloading erases what you have done on it.',
  'comun.idioma.nombre.ca': 'Catalan',
  'comun.idioma.nombre.en': 'English',
  'comun.idioma.nombre.es': 'Spanish',
  'comun.idioma.titulo': 'Language',
  'comun.marca.inicio': 'Lightkeeper, home',
  'comun.menu.abrir': 'Open menu',
  'comun.menu.cerrar': 'Close menu',
  'comun.menu.nombre': 'Main menu',
  'comun.menu.pasar': 'Move to another device',

  'comun.pie.creditos': 'Credits',
  'comun.pie.derechos': '© 2026 Lightkeeper team',
  'comun.pie.doctor': 'Check Lightkeeper',
  'comun.pie.instalar': 'Install Lightkeeper',
  'comun.pie.datos': 'Your data',
  'comun.pie.nombre': 'Information and help',
  'comun.referencia': 'Reference ',
  'comun.referencias': 'References',
  'comun.saltar': 'Skip to content',
  'comun.seccion.biblioteca': 'Library',
  'comun.seccion.como': 'How it works',
  'comun.seccion.empezar': 'Get started',
  'comun.seccion.ia': 'What is AI',
  'comun.seccion.inicio': 'Home',
  'comun.siguiente.nombre': 'Continue in Lightkeeper',
  'comun.siguiente.paso': 'Next step',
  'comun.siguiente.seccion': 'Next section',
  'comun.tema.a-dia': 'Switch to day mode',
  'comun.tema.a-noche': 'Switch to night mode',
  'comun.tema.titulo': 'Day / night mode',
  'comun.titulo.faro': 'What is Lightkeeper',
  'comun.pie.accesibilidad': 'Accessibility',
  'comun.pie.verificable': 'Verifiable Lightkeeper',
  'comun.seccion.datos-globales': 'Global data',

  // ---------- Home (inicio.html) and its section search ----------
  'inicio.buscar.ayuda': 'Find the section you need.',
  'inicio.buscar.boton': 'Search',
  'inicio.buscar.cerrar': 'Close search',
  'inicio.buscar.como': 'The four steps and what you get.',
  'inicio.buscar.ejemplo': 'Training, tasks, report…',
  'inicio.buscar.empezar': 'Tell us what you do, mark your tasks and get your report, task by task.',
  'inicio.buscar.encontrada': '{numero} section found.',
  'inicio.buscar.encontradas': '{numero} sections found.',
  'inicio.buscar.etiqueta': 'Search for a section by topic',
  'inicio.buscar.faro': 'What it is for and how it can help you.',
  'inicio.buscar.ia': 'What it does and what to keep in mind.',
  'inicio.buscar.nombre': 'Search Lightkeeper',
  'inicio.buscar.titulo': 'What are you looking for?',
  'inicio.buscar.vacio': 'Lightkeeper cannot find that section. Try “AI”, “work” or “training”.',
  'inicio.descripcion':
    'Understand how artificial intelligence may change your work, task by task, and explore the official training related to your occupation.',
  'inicio.explorar.titulo': 'Choose where to start.',
  'inicio.historia.faro.numero': '02 / Discover',
  'inicio.historia.faro.texto': 'A tool for exploring changes in your work and your training options.',
  'inicio.historia.ia.numero': '01 / Understand',
  'inicio.historia.ia.texto': 'What it is, how it learns and what precautions to take, with a challenge at the end.',
  'inicio.historia.proceso.numero': '03 / Prepare',
  'inicio.historia.proceso.texto':
    'Guides, reports and notes from official sources, from the simplest to the most advanced.',
  'inicio.portada.foto': 'Trwyn Du Lighthouse at Penmon, Wales, surrounded by a calm sea under a blue and pink sky.',
  'inicio.portada.intro': 'Find out how AI may change work and decide what you want to train in.',
  'inicio.portada.titulo-1': 'AI and your',
  'inicio.portada.titulo-2': 'career.',
  'inicio.titulo': 'Lightkeeper · AI and your career',

  // The texts for “What is Lightkeeper” (que-es-faro.html) are in en/faro.js.

  // ---------- Your data (informacion-y-creditos.html) ----------
  'informacion-y-creditos.borrar.boton': 'Erase everything',
  'informacion-y-creditos.borrar.confirmar':
    'Erase everything Lightkeeper has stored in this browser? This cannot be undone.',
  'informacion-y-creditos.borrar.error':
    'We could not erase everything. Close any other Lightkeeper tabs and try again.',
  'informacion-y-creditos.borrar.nota':
    'Erases your data and settings on this device. Afterwards, the page returns to the home page.',
  'informacion-y-creditos.datos.1': 'You do not need an account to complete the journey or look up courses.',
  'informacion-y-creditos.datos.2':
    'The journey is kept in the open page and disappears when you close it or start again. The browser stores your theme and language preferences, a random local key to recognize the calculations made on this device, whether you allowed the Keeper to use the cloud, and copies of public pages and data so they can be used offline.',

  'informacion-y-creditos.datos.5':
    'Lightkeeper does not store your report or share it with employers or public services: only you see it and, if you wish, you can save it as a PDF. The Keeper sends facts from your report to Google only if you allow the cloud.',
  'informacion-y-creditos.descripcion': 'What happens to what you write in Lightkeeper and how to erase it.',
  'informacion-y-creditos.datos.local':
    'Lightkeeper’s engines process what you write on this device, and nothing you write is sent to a Lightkeeper server. The filter removes the personal data it recognizes, also before the Keeper sends anything to the cloud. It may not recognize all of it: do not write your name, your employer’s name, health information or details about other people.',
  'informacion-y-creditos.intro':
    'What happens to what you write in Lightkeeper and how to erase it. Where the data comes from and under which license, in {0}.',
  'informacion-y-creditos.rotulo': 'Privacy',
  'informacion-y-creditos.titulo': 'Your data · Lightkeeper',
  'informacion-y-creditos.titulo-principal': 'Your data',
  'informacion-y-creditos.datos.titulo': 'What happens to what you write',
  'datos-globales.descripcion':
    'Global data: AI at work in Catalonia, Spain and Europe, with official regional statistics, each figure with its source and year.',
  'datos-globales.titulo': 'Global data · Lightkeeper',
  'datos-globales.rotulo': 'Dossier · Global data',
  'datos-globales.muestra': 'Sample figures for testing the page: they are not real data.',
  'datos-globales.sin-script': 'The figures are drawn in your browser: you need JavaScript turned on to see them.',
  'datos-globales.estado.cargando': 'Loading the data…',
  'datos-globales.estado.no-disponibles': 'The global data is not available right now. Please try again later.',
  'datos-globales.estado.no-validos':
    'The global data in this version cannot be shown: it does not match its format, and Lightkeeper does not show figures it has not been able to check.',
  'datos-globales.globo.nombre': 'Globe with the data for each country',
  'datos-globales.grafico.fuente': 'Source: {fuente}',
  'datos-globales.sin-cifra': 'No official figure published',
  'datos-globales.unidad.puntos': 'points',
  'datos-globales.puntos': '{puntos} points',
  'datos-globales.naturaleza.medido': 'Measured',
  'datos-globales.naturaleza.estimado': 'Estimated',
  'datos-globales.naturaleza.opinion': 'Opinion survey',
  'datos-globales.ficha.ambito': 'Coverage',
  'datos-globales.ficha.anios': 'Years',
  'datos-globales.ficha.tecnologias': 'Technologies',
  'datos-globales.ficha.usos': 'Uses',
  'datos-globales.ficha.motivos': 'Reasons',
  'datos-globales.ficha.calculo': 'Calculation',
  'datos-globales.ficha.metas': 'Targets',
  'datos-globales.ficha.capacidades': 'Skills',
  'datos-globales.ficha.especialistas': 'Specialists',
  'datos-globales.ficha.empresas': 'Businesses',
  'datos-globales.ficha.pymes': 'SMEs',
  'datos-globales.ficha.niveles': 'Levels',
  'datos-globales.ficha.formacion': 'Training',
  'datos-globales.ue.empresas.tema': 'Businesses',
  'datos-globales.ue.empresas.todas': 'All (10 or more)',
  'datos-globales.ue.empresas.10-49': '10 to 49',
  'datos-globales.ue.empresas.50-249': '50 to 249',
  'datos-globales.ue.empresas.250': '250 or more',
  'datos-globales.ue.empresas.ficha.que-mide':
    'Businesses with 10 or more employees that use at least one AI technology (text analysis, speech recognition, generating text, speech or code, image recognition, machine learning, task automation, autonomous robots and, with data only for 2025, generating images, video or audio).',
  'datos-globales.ue.empresas.ficha.ambito':
    'EU-27 (EU27_2020): the 27 countries together. Industry and services, excluding agriculture and finance.',
  'datos-globales.ue.empresas.ficha.fuente':
    'Eurostat, EU survey on ICT usage in enterprises: isoc_eb_ai, indicator E_AI_TANY, unit PC_ENT (% of enterprises), by size (size_emp).',
  'datos-globales.ue.tecnologias.tema': 'Technologies',
  'datos-globales.ue.tecnologias.titular.neutro': 'What kind of AI businesses in the EU use',
  'datos-globales.ue.tecnologias.alguna': 'Any of them',
  'datos-globales.ue.tecnologias.texto': 'Analyze text',
  'datos-globales.ue.tecnologias.imagen-video-sonido': 'Create images or sound',
  'datos-globales.ue.tecnologias.lenguaje': 'Write or code',
  'datos-globales.ue.tecnologias.voz': 'Understand speech',
  'datos-globales.ue.tecnologias.automatizacion': 'Automate tasks',
  'datos-globales.ue.tecnologias.aprendizaje-automatico': 'Learn from data',
  'datos-globales.ue.tecnologias.reconocimiento-imagenes': 'Recognize images',
  'datos-globales.ue.tecnologias.robots': 'Autonomous robots',
  'datos-globales.ue.tecnologias.uso.marketing-ventas': 'Marketing or sales',
  'datos-globales.ue.tecnologias.uso.administracion': 'Administration',
  'datos-globales.ue.tecnologias.uso.finanzas': 'Accounting',
  'datos-globales.ue.tecnologias.uso.produccion': 'Production',
  'datos-globales.ue.tecnologias.uso.seguridad-informatica': 'Cybersecurity',
  'datos-globales.ue.tecnologias.uso.id-innovacion': 'R&D and innovation',
  'datos-globales.ue.tecnologias.uso.logistica': 'Logistics',
  'datos-globales.ue.tecnologias.sectores': 'By sector',
  'datos-globales.ue.tecnologias.frena': 'The main obstacles',
  'datos-globales.ue.tecnologias.nota':
    'A business may use several kinds of AI, so the figures do not add up to the total.',
  'datos-globales.ue.tecnologias.ficha.que-mide':
    'Businesses with 10 or more employees that use each AI technology and what they use it for, per 100 businesses.',
  'datos-globales.ue.tecnologias.ficha.tecnologias':
    'Analyze text: text mining. Understand speech: speech recognition. Write or code: generating written or spoken language, or code. Create images or sound: generating images, video or audio; only asked since 2025. Learn from data: machine learning. Automate tasks: robotic process automation and decision support. Autonomous robots: robots, vehicles and drones that move on their own.',
  'datos-globales.ue.tecnologias.ficha.usos':
    'Administration: administrative organization or business management. Accounting: accounting, controlling or financial management. Cybersecurity: ICT security.',
  'datos-globales.ue.tecnologias.ficha.sectores':
    'Information and communication (NACE section J): {j}%. Construction (section F): {f}%. Table isoc_eb_ain2.',
  'datos-globales.ue.tecnologias.ficha.motivos':
    'The question is put to businesses that do not use AI but have considered using it ({penso} per 100). The three reasons cited most often: lack of expertise ({conocimientos}), uncertainty about the legal consequences ({legales}), and data protection and privacy concerns ({datos}), per 100 businesses.',
  'datos-globales.ue.tecnologias.ficha.fuente':
    'Eurostat, isoc_eb_ai (indicators E_AI_T*, E_AI_P* and E_AI_B*) and isoc_eb_ain2 (E_AI_TANY by sector), unit PC_ENT, EU-27.',
  'datos-globales.ue.personas.tema': 'People',
  'datos-globales.ue.personas.cualquier': 'For any purpose',
  'datos-globales.ue.personas.privada': 'For their private life',
  'datos-globales.ue.personas.trabajo': 'For their work',
  'datos-globales.ue.personas.estudios': 'For their studies',
  'datos-globales.ue.edad.16-24': 'Aged 16 to 24',
  'datos-globales.ue.edad.25-34': 'Aged 25 to 34',
  'datos-globales.ue.edad.35-44': 'Aged 35 to 44',
  'datos-globales.ue.edad.45-54': 'Aged 45 to 54',
  'datos-globales.ue.edad.55-64': 'Aged 55 to 64',
  'datos-globales.ue.edad.65-74': 'Aged 65 to 74',
  'datos-globales.ue.personas.por-que': 'Why they do not use it',
  'datos-globales.ue.personas.ficha.que-mide':
    'People aged 16 to 74 who used a generative AI tool in the three months before the survey, in total and by purpose.',
  'datos-globales.ue.personas.ficha.base':
    'All people aged 16 to 74 in the EU, whether or not they use the internet (unit PC_IND). Among those who used the internet in the previous three months (PC_IND_IU3, the base used on the “Catalonia” page), the total figure is {internet}.',
  'datos-globales.ue.personas.ficha.motivos':
    'Among those who did not use generative AI (PC_IND_IUAIX): they do not need it, {necesita}; they do not know how to use it, {sabe}; they did not know it existed, {existia}; they are concerned about privacy or security, {privacidad}. Table isoc_ai_iaiuxr.',
  'datos-globales.ue.personas.ficha.anio': '{anio} (the first year the question was asked)',
  'datos-globales.ue.personas.ficha.fuente':
    'Eurostat, EU survey on ICT usage in households: isoc_ai_iaiu (I_IUAI, I_IUAIPR, I_IUAIWP, I_IUAIFE) and isoc_ai_iaiuxr, EU-27.',
  'datos-globales.ue.genero.tema': 'Women and men',
  'datos-globales.ue.genero.capacidades': 'Digital skills',
  'datos-globales.ue.genero.ficha.que-mide':
    'Women and men aged 16 to 74 who used a generative AI tool in the previous three months, by purpose.',
  'datos-globales.ue.genero.ficha.base':
    'All women and all men aged 16 to 74, whether or not they use the internet (PC_IND).',
  'datos-globales.ue.genero.ficha.calculo':
    'The differences are calculated from unrounded figures, so they sometimes differ by a tenth of a point from subtracting the rounded figures.',
  'datos-globales.ue.genero.ficha.anio': '{anio}',
  'datos-globales.ue.genero.ficha.fuente':
    'Eurostat, isoc_ai_iaiu (groups F_Y16_74 and M_Y16_74) and isoc_sk_dskl_i21 (I_DSK2_BAB), EU-27.',
  'datos-globales.ue.trabajo.tema': 'Work and education',
  'datos-globales.ue.trabajo.titular.neutro': 'Generative AI at work, by occupation and education',
  'datos-globales.ue.trabajo.todas': 'All',
  'datos-globales.ue.trabajo.tic': 'ICT professionals',
  'datos-globales.ue.trabajo.no-manual': 'Non-manual occupation',
  'datos-globales.ue.trabajo.manual': 'Manual occupation',
  'datos-globales.ue.trabajo.superiores': 'High',
  'datos-globales.ue.trabajo.medios': 'Medium',
  'datos-globales.ue.trabajo.bajos': 'Low or no formal education',
  'datos-globales.ue.trabajo.tic.titulo': 'ICT professionals',
  'datos-globales.ue.trabajo.ficha.que-mide':
    'People aged 16 to 74 who used generative AI for their work in the previous three months, by occupation and education.',
  'datos-globales.ue.trabajo.ficha.grupos':
    'In work: employees, self-employed people and family workers. Non-manual: ISCO-08 major groups 0 to 5; manual: 6 to 9 (the same split as on the “Catalonia” page). ICT professionals: Eurostat definition; they are also counted among non-manual workers. Education: low, ISCED 0–2; medium, 3–4; high, 5–8.',
  'datos-globales.ue.trabajo.ficha.base':
    'The whole population of each group, whether or not they use the internet (PC_IND).',
  'datos-globales.ue.trabajo.ficha.anio': '{anio}',
  'datos-globales.ue.trabajo.ficha.fuente':
    'Eurostat, isoc_ai_iaiu, indicator I_IUAIWP (groups SAL_SELF_FAM, ISCO_ICT, ISCO0_5, ISCO6_9, IND_TOTAL, I5_8, I3_4 and I0_2), EU-27.',
  'datos-globales.ue.capacidades.tema': 'Digital skills',
  'datos-globales.ue.capacidades.al-menos': 'At least basic',
  'datos-globales.ue.capacidades.avanzadas': 'Above basic',
  'datos-globales.ue.capacidades.solo-basicas': 'Basic',
  'datos-globales.ue.capacidades.bajas': 'Low',
  'datos-globales.ue.capacidades.reducidas': 'Narrow',
  'datos-globales.ue.capacidades.limitadas': 'Limited',
  'datos-globales.ue.capacidades.ninguna': 'None',
  'datos-globales.ue.capacidades.sin-evaluar': 'Did not use the internet',
  'datos-globales.ue.capacidades.las-cinco': 'All five at once',
  'datos-globales.ue.capacidades.area.comunicacion': 'Communicating',
  'datos-globales.ue.capacidades.area.informacion': 'Finding information',
  'datos-globales.ue.capacidades.area.resolucion-problemas': 'Solving problems',
  'datos-globales.ue.capacidades.area.seguridad': 'Safety',
  'datos-globales.ue.capacidades.area.contenidos': 'Creating content',
  'datos-globales.ue.capacidades.area.comunicacion.frase': 'communicating',
  'datos-globales.ue.capacidades.area.informacion.frase': 'finding information',
  'datos-globales.ue.capacidades.area.resolucion-problemas.frase': 'solving problems',
  'datos-globales.ue.capacidades.area.seguridad.frase': 'using the internet safely',
  'datos-globales.ue.capacidades.area.contenidos.frase': 'creating digital content',
  'datos-globales.ue.capacidades.avanzadas.titulo': 'Above basic',
  'datos-globales.ue.capacidades.dificil': 'The hardest area',
  'datos-globales.ue.capacidades.nota':
    '“At least basic” requires all five areas at once, which is why it is lower than each area on its own.',
  'datos-globales.ue.capacidades.ficha.que-mide':
    'Eurostat’s digital skills indicator (version 2.0): based on what each person says they did online in the previous three months, it scores five areas: information and data literacy, communication and collaboration, digital content creation, safety, and problem solving.',
  'datos-globales.ue.capacidades.ficha.niveles':
    'Above basic: all five areas above basic. Basic: all five at least at basic level, without all being above it. Low: four out of five. Narrow: three out of five. Limited: two out of five. None: no area. Did not use the internet: cannot be measured. The eight levels add up to 100 (not counting the “At least basic” row, which is the sum of the first two).',
  'datos-globales.ue.capacidades.ficha.base': 'All people aged 16 to 74 (PC_IND).',
  'datos-globales.ue.capacidades.ficha.anios': 'Measured every two years: 2021, 2023 and 2025.',
  'datos-globales.ue.capacidades.ficha.fuente':
    'Eurostat, isoc_sk_dskl_i21: I_DSK2_BAB, I_DSK2_AB, I_DSK2_B, I_DSK2_LW, I_DSK2_N, I_DSK2_LM, I_DSK2_X, I_DSK2_NA and, by area, I_DSK2_CC_BAB, I_DSK2_IL_BAB, I_DSK2_PS_BAB, I_DSK2_SF_BAB and I_DSK2_DCC_BAB; EU-27.',
  'datos-globales.ue.capacidades.ficha.formacion':
    'There is no current Eurostat table on people who train to improve their digital skills: the latest one (“Way of obtaining ICT skills”, isoc_sk_how_i) ends in 2018.',
  'datos-globales.ue.metas.tema': '2030 targets',
  'datos-globales.ue.metas.titular.neutro': 'How the EU is progressing toward its 2030 digital targets',
  'datos-globales.ue.metas.millones': '{cifra} million',
  'datos-globales.ue.metas.faltan.puntos': '{faltan} points short of the {meta} target.',
  'datos-globales.ue.metas.faltan.millones': '{faltan} million short of the target of {meta} million.',
  'datos-globales.ue.metas.meta-capacidades-digitales': 'People aged 16 to 74 with at least basic digital skills',
  'datos-globales.ue.metas.meta-especialistas-tic': 'ICT specialists employed in the EU',
  'datos-globales.ue.metas.meta-empresas-nube-datos-ia': 'Businesses using at least one of cloud, data analytics or AI',
  'datos-globales.ue.metas.meta-pymes-intensidad-digital':
    'SMEs (10 to 249 employees) with at least a basic level of digital intensity',
  'datos-globales.ue.metas.ficha.metas':
    'Decision (EU) 2022/2481 establishing the Digital Decade Policy Programme 2030, Article 4 (verbatim): {textos}',
  'datos-globales.ue.metas.ficha.capacidades':
    'Eurostat, isoc_sk_dskl_i21, indicator I_DSK2_BAB (all five areas at basic level or above), PC_IND. Measured every two years.',
  'datos-globales.ue.metas.ficha.especialistas':
    'Eurostat, isoc_sks_itspt (thousands of people and % of total employment) and isoc_sks_itsps (% women), Labour Force Survey. Eurostat flags the EU figures with “e” (estimated).',
  'datos-globales.ue.metas.ficha.empresas':
    'Eurostat, isoc_eb_ai, indicator E_AI_CC1SI_DA_ANY: businesses that use AI, buy sophisticated or intermediate cloud services, or analyze data. The law says “big data” and the survey asks about data analytics.',
  'datos-globales.ue.metas.ficha.pymes':
    'Eurostat, isoc_e_dii, indicator E_DI3_GELO (digital intensity index, version 3), businesses with 10 to 249 employees, PC_ENT. “Basic” means using at least four of twelve technologies. {version4}; the two versions cannot be compared with each other.',
  'datos-globales.ue.metas.ficha.pymes.version4': 'Version 4 (even years) gave {cifra} in {anio}',
  'datos-globales.ue.metas.ficha.pymes.version4.sin-dato': 'Version 4 (even years), no data',
  'datos-globales.ue.especialistas.tema': 'ICT specialists',
  'datos-globales.ue.especialistas.titular.neutro': 'EU businesses and ICT specialists',
  'datos-globales.ue.especialistas.emplean': 'Employ them',
  'datos-globales.ue.especialistas.buscan': 'Tried to hire',
  'datos-globales.ue.especialistas.vacantes': 'Hard-to-fill vacancies',
  'datos-globales.ue.especialistas.faltan-candidaturas': 'Few applicants',
  'datos-globales.ue.especialistas.salarios': 'High salary demands',
  'datos-globales.ue.especialistas.formacion': 'Lack of qualifications',
  'datos-globales.ue.especialistas.experiencia': 'Lack of experience',
  'datos-globales.ue.especialistas.mitad': 'More than half',
  'datos-globales.ue.especialistas.quien': 'Who employs them',
  'datos-globales.ue.especialistas.ficha.que-mide':
    'Businesses with 10 or more employees that employ ICT specialists (people whose main job is in computing), that tried to hire them in the previous year and that had vacancies that were hard to fill, and why it was difficult.',
  'datos-globales.ue.especialistas.ficha.base':
    'First chart: all businesses (PC_ENT). Second chart: businesses that hired or tried to hire ICT specialists (PC_ENT_ITSPRCR2). A business may give several reasons.',
  'datos-globales.ue.especialistas.ficha.anios': 'The survey asks this every two years ({anterior}).',
  'datos-globales.ue.especialistas.ficha.anios.anterior': '{anio}: {cifra} with hard-to-fill vacancies',
  'datos-globales.ue.especialistas.ficha.anios.sin-dato': 'previous edition, no data',
  'datos-globales.ue.especialistas.ficha.fuente':
    'Eurostat, EU survey on ICT usage in enterprises: isoc_ske_itspen2 (E_ITSP2) and isoc_ske_itrcrn2 (E_ITSPRCR2, E_ITSPVAC2, E_ITSPDLA, E_ITSPDSAL, E_ITSPDLET, E_ITSPDLWE), EU-27, industry and services excluding finance.',
  'datos-globales.ue.formacion.tema': 'Training',
  'datos-globales.ue.formacion.su-personal': 'For their staff',
  'datos-globales.ue.formacion.otro': 'For other staff',
  'datos-globales.ue.formacion.especialistas': 'For ICT specialists',
  'datos-globales.ue.formacion.sexo': 'Women and men',
  'datos-globales.ue.formacion.ficha.que-mide':
    'People aged 25 to 64 who took part in some education or training activity in the four weeks before the survey. And businesses with 10 or more employees that provided computer (ICT) training to their staff: to anyone (E_ITT2), to their ICT specialists (E_ITSPT2) or to other staff (E_ITUST2).',
  'datos-globales.ue.formacion.ficha.anios':
    'Adults: the series starts in 2021, when the Labour Force Survey changed (Eurostat flags it with “b”). Businesses: the survey asks this every two years.',
  'datos-globales.ue.formacion.ficha.fuente':
    'Eurostat, trng_lfse_04 (Labour Force Survey, % of people, EU-27) and isoc_ske_ittn2 (E_ITT2, E_ITUST2 and E_ITSPT2, PC_ENT, EU-27).',
  'datos-globales.ue.opinion.tema': 'Opinion',
  'datos-globales.ue.opinion.titular.hallazgo': 'In the EU, most people view AI at work positively',
  'datos-globales.ue.opinion.titular.neutro': 'What people in the EU think about AI at work',
  'datos-globales.ue.opinion.titular.reglas': 'In the EU, most people view AI at work positively and call for rules',
  'datos-globales.ue.opinion.trabajo': 'People who work for a company or an employer',
  'datos-globales.ue.opinion.cuidado': 'They need to be managed carefully',
  'datos-globales.ue.opinion.destruira': 'They will eliminate more jobs than they create',
  'datos-globales.ue.opinion.sociedad': 'They are good for society',
  'datos-globales.ue.opinion.positiva': 'They view their use at work positively',
  'datos-globales.ue.opinion.regla.intimidad': 'Protect privacy',
  'datos-globales.ue.opinion.regla.trabajadores': 'Involve workers',
  'datos-globales.ue.opinion.regla.transparencia': 'More transparency in HR',
  'datos-globales.ue.opinion.regla.decisiones': 'Ban fully automated decisions',
  'datos-globales.ue.opinion.regla.vigilancia': 'Limit automated monitoring',
  'datos-globales.ue.opinion.herramientas': 'Tools and training',
  'datos-globales.ue.opinion.ficha.preguntas':
    'Those from the questionnaire included with the data file, with their numbers: {preguntas}. Each row of the charts and each card is one question, with its name.',
  'datos-globales.ue.opinion.ficha.base':
    'The QB3 questions are asked only of people who work for a company or an employer; the rest, of everyone aged 15 or over.',
  'datos-globales.ue.opinion.ficha.cifras':
    'Sum of the answers that agree, are positive or say it is important. The Eurobarometer publishes whole percentages, so they are shown without decimals.',
  'datos-globales.ue.opinion.ficha.encuesta':
    'European Commission, Special Eurobarometer 554, “Artificial Intelligence and the future of work” (wave 101.4): 26,415 interviews with people aged 15 or over in the 27 countries (fieldwork: 04/25–05/22/2024). Published in 2025.',
  'datos-globales.ficha.sectores': 'Sectors',
  'datos-globales.genero.mujeres': 'Women',
  'datos-globales.genero.hombres': 'Men',
  'datos-globales.genero.cabecera': 'Difference',
  'datos-globales.fuentes.titulo': 'Sources',
  'datos-globales.fuentes.eurostat': 'Eurostat. {0} ({1}). Updated: {2}.',
  'datos-globales.fuentes.eurostat.dos': 'Eurostat. {0} ({1}) and {2} ({3}). Updated: {4}.',
  'datos-globales.fuentes.eurobarometro':
    'European Commission. {0} (wave 101.4, April and May 2024), volume A. Opinion survey.',
  'datos-globales.fuentes.ceo': 'Centre d’Estudis d’Opinió. {0} (REO 1151), question P26. Opinion survey.',
  'datos-globales.fuentes.decada-digital':
    'Decision (EU) 2022/2481 of the European Parliament and of the Council of 14 December 2022 establishing the Digital Decade Policy Programme 2030 (OJ L 323, 19.12.2022), Article 4, “Digital targets”.',
  'datos-globales.fuentes.tic-h':
    'Idescat, based on the INE TIC-H survey. {0}, tables 3.4.1 and 3.4.2 (“Generative AI”). Published: {1}.',
  'datos-globales.fuentes.clima': 'Idescat. {0}, module “Intel·ligència artificial”, second quarter of 2024.',
  'datos-globales.fuentes.consultadas': 'Accessed: {fecha}.',
  'datos-globales.fuentes.licencias':
    'Eurostat and the European Commission (Decision 2011/833/EU) allow their data to be reused with attribution; Idescat, citing “Font: Idescat”; the CEO, under the Llicència oberta d’ús d’informació – Catalunya, with attribution and a link to the license.',
  'globo.descripcion': 'Globe with NASA satellite imagery. Selected area: {territorio}.',
  'globo.descripcion.ninguno': 'Globe with NASA satellite imagery. No area selected.',
  'globo.mandos': 'Move the globe',
  'globo.mando.izquierda': 'Rotate left',
  'globo.mando.derecha': 'Rotate right',
  'globo.mando.arriba': 'Rotate up',
  'globo.mando.abajo': 'Rotate down',
  'globo.mando.centrar': 'Back to my country',
  'globo.vista-plana': 'Flat view: this browser does not draw the globe in 3D.',
  'globo.mando.acercar': 'Zoom in',
  'globo.mando.alejar': 'Zoom out',
  'datos-globales.pestanas.nombre': 'Global data pages',
  'datos-globales.pestanas.paises': 'Catalonia',
  'datos-globales.pestanas.ue': 'European Union',
  'datos-globales.pestanas.mundo': 'The world',
  'datos-globales.ue.titulo-pagina': 'European Union · Global data · Lightkeeper',
  'datos-globales.ue.descripcion':
    'Global data: AI at work in the European Union, the 27 countries together, with official statistics, each figure with its source and year.',
  'datos-globales.ue.fuentes.licencias':
    'Eurostat and the European Commission (Decision 2011/833/EU) allow their data to be reused with attribution.',
  'datos-globales.mundo.titulo-pagina': 'The world · Global data · Lightkeeper',
  'datos-globales.mundo.descripcion':
    'Global data: AI around the world, country by country, with official statistics, each figure with its source and year.',
  'datos-globales.mundo.titulo': 'Work around the world',
  'datos-globales.mundo.entradilla':
    'AI in each country: how much it is used, where an official statistic measures it. Turn the globe or search for your country.',
  'datos-globales.mundo.creditos': 'Sources and licenses for these figures:',
  'datos-globales.mundo.creditos.enlace': 'Credits · Global data',
  'globo.panel.ia': 'AI in {territorio}',
  'globo.instrucciones':
    'Each marker is a country or region with data: select it to see its profile. The marker for the selected country is yellow and larger. Drag the globe to turn it; with the keyboard: arrow keys, + and −.',
  'globo.sin-webgl': 'This browser cannot draw the globe. The country selector and the profile still work.',
  'globo.no-carga': 'We could not load the globe. The country selector and the profile still work.',
  'globo.sin-datos':
    'Lightkeeper has no data for this country. The countries with data are listed under “Type or choose your country”.',
  'globo.buscar': 'Type or choose your country',
  'globo.selector.abrir': 'See all countries',
  'globo.selector.lista': 'Countries and regions with data',
  'globo.selector.region': '(region of Spain)',
  'globo.selector.ninguno': 'No country with data has that name.',
  'globo.panel.anuncio': 'Country profile: {territorio}.',
  'globo.panel.anuncio-region': 'Region profile: {territorio}.',
  'globo.ficha.antetitulo': 'Country profile',
  'globo.ficha.antetitulo-region': 'Region profile',
  'globo.ficha.sin-dato.titulo': 'No data for {territorio}',
  'globo.ficha.sin-dato.nota':
    'For these figures, the globe uses for each country either the whole population aged 16 to 74 as the base (Eurostat) or ILO data, which are not published for Catalonia. The figure for Spain is not used in their place. The Idescat figures for Catalonia, based on internet users, are on the “Catalonia” page.',
  'globo.ficha.datos': 'Latest data: {anios} · {fuentes}',
  'globo.ficha.anios': '{desde} to {hasta}',
  'globo.ficha.cualquier-uso': 'For any purpose',
  'globo.ficha.para-trabajar': 'For work',
  'globo.ficha.empresas.titulo': 'Businesses that use AI',
  'globo.ficha.empresas.frase': 'Out of every 100 businesses with 10 or more employees, {n} use AI ({anio}).',
  'globo.ficha.empresas.grafico': 'Businesses with 10 or more employees that use AI, per 100',
  'globo.ficha.personas.titulo': 'People who use generative AI',
  'globo.ficha.personas.frase':
    'Out of every 100 people aged 16 to 74, {n} used generative AI in the last three months ({anio}).',
  'globo.ficha.personas.frase-trabajo':
    'Out of every 100 people aged 16 to 74, {n} used generative AI in the last three months and {trabajo} used it for work ({anio}).',
  'globo.ficha.personas.grafico': 'People aged 16 to 74 who used generative AI, per 100',
  'globo.ficha.genero.titulo': 'Women and men',
  'globo.ficha.genero.frase':
    'Out of every 100 women aged 16 to 74, {a} used generative AI; out of every 100 men, {b} ({anio}).',
  'globo.ficha.genero.grafico': 'Women and men aged 16 to 74 who used generative AI, per 100 of each sex',
  'globo.ficha.trabajo.titulo': 'By type of work',
  'globo.ficha.trabajo.frase':
    'Out of every 100 people in non-manual jobs, {a} used generative AI for work; in manual jobs, {b} ({anio}).',
  'globo.ficha.trabajo.grafico': 'Employed people who used generative AI for work, per 100 in each group',
  'globo.ficha.trabajo.no-manual': 'Non-manual jobs',
  'globo.ficha.trabajo.manual': 'Manual jobs',
  'globo.ficha.trabajo.tic': 'ICT professionals',
  'globo.ficha.nacional.titulo': 'Businesses that use AI, according to national statistics',
  'globo.ficha.nacional.frase': 'Out of every 100 businesses, {n} use AI according to the national survey ({anio}).',
  'globo.ficha.nacional.grafico': 'Businesses that use AI according to the national survey, per 100',
  'globo.ficha.nacional-personas.titulo': 'People who have used generative AI, according to national statistics',
  'globo.ficha.nacional-personas.frase':
    'Out of every 100 people, {n} have used generative AI at some point according to the national survey ({anio}).',
  'globo.ficha.exposicion.titulo': 'Exposure to generative AI (calculated)',
  'globo.ficha.exposicion.alta':
    'Out of every 100 employed people, {n} work in occupations with high exposure to generative AI according to the ILO index ({anio}).',
  'globo.ficha.exposicion.alta.cotas':
    'Out of every 100 employed people, between {inferior} and {superior} work in occupations with high exposure to generative AI according to the ILO index ({anio}).',
  'globo.ficha.exposicion.alguna':
    'Some exposure to generative AI, of any level: {n} out of every 100 workers ({anio}).',
  'globo.ficha.exposicion.alguna.cotas':
    'Some exposure to generative AI, of any level: between {inferior} and {superior} out of every 100 workers ({anio}).',
  'globo.ficha.exposicion.intervalo':
    'Calculated from a survey: with 95% confidence, it lies between {desde} and {hasta}.',
  'globo.ficha.exposicion.sin-correspondencia':
    '{parte}% of employment cannot be matched exactly to an occupation in the index, so a range is given instead.',
  'globo.ficha.exposicion.nota':
    'This is the exposure of occupations based on their tasks, as calculated: it is not the use of AI, nor a prediction of jobs lost or created.',
  'globo.ficha.empleo.resumen':
    'The largest occupational group is “{grupo}”: {n} out of every 100 people in work ({anio}).',
  'globo.ficha.empleo.titulo': 'How employment is distributed',
  'globo.ficha.empleo.grupos': 'People in work, by occupational group',
  'globo.ficha.empleo.mujeres.titulo': 'Women in each occupational group',
  'globo.ficha.empleo.grafico': 'Out of every 100 people in work, how many are in each major occupational group',
  'globo.ficha.empleo.mujeres': 'Out of every 100 people in each major group, how many are women',
  'globo.ficha.empleo.grupo.1': 'Managers',
  'globo.ficha.empleo.grupo.2': 'Professionals',
  'globo.ficha.empleo.grupo.3': 'Technicians and associate professionals',
  'globo.ficha.empleo.grupo.4': 'Clerical support',
  'globo.ficha.empleo.grupo.5': 'Services and sales',
  'globo.ficha.empleo.grupo.6': 'Agriculture, forestry and fishing',
  'globo.ficha.empleo.grupo.7': 'Crafts and trades',
  'globo.ficha.empleo.grupo.8': 'Machine operators',
  'globo.ficha.empleo.grupo.9': 'Elementary occupations',
  // ---------- Accessibility statement (accesibilidad.html) ----------
  'accesibilidad.titulo': 'Accessibility · Lightkeeper',
  'accesibilidad.descripcion':
    'Lightkeeper accessibility statement: how far it complies, what is missing and how to let us know.',
  'accesibilidad.rotulo': 'Accessibility',
  'accesibilidad.titulo-principal': 'Accessibility statement',
  'accesibilidad.intro':
    'Lightkeeper aims to be usable by everyone and is committed to making it accessible in accordance with Spain’s Real Decreto 1112/2018 of September 7, on the accessibility of public sector websites and mobile applications. This statement applies to this website and to the app installed from it, which is the same.',
  'accesibilidad.situacion.titulo': 'Compliance status',
  'accesibilidad.situacion.texto':
    'Lightkeeper is partially compliant with Real Decreto 1112/2018, because of the non-compliances listed below and because it has not yet been reviewed with people who use screen readers and other assistive technologies. The reference is level AA of the Web Content Accessibility Guidelines (WCAG) 2.2 and the standard EN 301 549 V4.1.1.',
  'accesibilidad.contenido.titulo': 'Non-accessible content',
  'accesibilidad.contenido.intro': 'Non-compliance with the requirements, and the alternative where there is one:',
  'accesibilidad.contenido.pdf':
    'The report can be read with a screen reader on the page itself and downloaded as a PDF. That PDF, and the roadmap PDF, are created by the browser when printing: Lightkeeper cannot guarantee that they are tagged for screen readers (EN 301 549, chapter 10). Alternative: the report on the page itself and the roadmap in HTML, with the same content.',
  'accesibilidad.preparacion.titulo': 'Preparation of this statement',
  'accesibilidad.preparacion.texto':
    'This statement was prepared on October 10, 2026, based on a self-assessment by the Lightkeeper team, without an external audit: a criterion-by-criterion review of the website code and automated checks of the structure of each page (language, title, main heading, skip-to-content link, field labels, image text alternatives and internal references). A manual review with screen readers, magnifiers and voice control is still to be done. Last reviewed: October 10, 2026.',
  'accesibilidad.contacto.titulo': 'Feedback and contact details',
  'accesibilidad.contacto.texto':
    'To report an accessibility problem, request information in an accessible format or file a complaint, write to {0}.',
  'accesibilidad.reclamacion.titulo': 'Enforcement procedure',
  'accesibilidad.reclamacion.texto': 'You can submit an accessibility complaint to {0}.',
  'informacion-y-creditos.datos.avisos':
    'To detect loading and security failures, Lightkeeper receives technical reports from the browser. It keeps the type, a code from a limited list, the website origin and the approximate time; it does not keep the path, the text of your journey or the free-form content of the report.',
  'informacion-y-creditos.keeper.titulo': 'The Keeper and the cloud',
  'informacion-y-creditos.keeper.dispositivo':
    'The Keeper is the generative AI in Lightkeeper. When your browser offers an on-device model (Chrome with Gemini Nano), the Keeper works on this device and nothing leaves it.',
  'informacion-y-creditos.keeper.nube':
    'When this device cannot, the Keeper stays off until you allow it to use the cloud. With that permission, what you write about your work and the facts of your report that you ask about are sent to Gemini, from Google, through Firebase AI Logic. Long documents, such as the full briefing of your report, are always written in the cloud, with that same permission. Nothing is sent to Google before you allow it.',
  'informacion-y-creditos.keeper.limpieza':
    'Before anything is sent, Lightkeeper removes the personal data it recognizes: email addresses, phone numbers, identity documents and similar. It may not recognize all of it, so avoid writing names, health information or details about other people.',
  'informacion-y-creditos.keeper.google':
    'Google processes the text it receives under its own terms. On the free tier of the Gemini Developer API, the one Firebase AI Logic offers at no cost, Google states that what is sent may be used to improve its products. See the {0}.',
  'informacion-y-creditos.keeper.google.enlace': 'Gemini API terms of service',
  'informacion-y-creditos.keeper.control':
    'Each answer from the Keeper says where it was made: “On this device” or “Gemini in the cloud”. You can withdraw the permission whenever you want with “Withdraw cloud permission”, next to the Keeper’s status, or with “Erase everything”. Without the Keeper, Lightkeeper still works and you can do the whole journey by hand. The Keeper can be wrong: the data in the report comes from official sources, and the Keeper only explains it.',
  'informacion-y-creditos.alojamiento.titulo': 'When you connect to the website',
  'informacion-y-creditos.alojamiento.texto':
    'The hosting service receives your IP address and the technical connection data needed to deliver the pages and protect the service. For installations hosted on Cloudflare, this processing is described in its {0}. The text of your journey is not sent to the hosting service: the engines process it on this device, and only the Keeper, if you allow it, sends text to Google.',
  'informacion-y-creditos.alojamiento.enlace': 'privacy policy',
  'informacion-y-creditos.servicios.titulo': 'Connections from institutions and assistants',
  'informacion-y-creditos.servicios.texto':
    'When connectivity is enabled, Lightkeeper logs institutional queries: date, institution, operation and result. Queries from assistants and agents are counted by day and operation; the assistant’s name is self-declared, not a verified identity. This log does not store arguments, headers or IP addresses, and it keeps up to 10,000 rows for a maximum of 30 days.',
  'informacion-y-creditos.servicios.acceso':
    'To manage institutional access, the dashboard keeps the organization’s name, its contact email if provided, the status of its access and the fingerprints of its credentials. Invitations expire after seven days. Secret keys are shown only once and are not stored in plain text.',
  'informacion-y-creditos.derechos.titulo': 'Control and rights',
  'informacion-y-creditos.derechos.texto':
    'The “Erase everything” button deletes the data Lightkeeper stores in this browser, including the cloud permission; it does not delete any PDFs you have saved, the hosting logs or the text the Keeper has already sent to Google, which Google handles under its own terms. You can contact the responsible party to exercise your rights of access, rectification, erasure, objection, restriction and portability where applicable, and file a complaint with the competent data protection authority. See the {0}.',
  'informacion-y-creditos.derechos.enlace': 'AEPD (Spanish Data Protection Agency) information on these rights',
  'inicio.portada.ejemplo': 'See a sample report',
  'inicio.portada.hecho.dispositivo': 'What you write stays on your device',
  'inicio.portada.hecho.gratis': 'Free',
  'inicio.portada.hecho.registro': 'No sign-up',
};
