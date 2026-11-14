// Guides and Library texts in English, merged into the en.js dictionary.
// This file is maintained by hand: the source data (datos/lecturas.json) only carries Spanish and Catalan.
// Its keys match web/idiomas/es/lecturas.js one to one and in the same order, and it keeps the same section
// markers, so any change to the Spanish file must be carried over here.

/**
 * Read-only dictionary (key -> text) in English with the Guides and Library texts.
 * @type {Readonly<Record<string, string>>}
 */
export const TEXTOS_LECTURAS = {
  // ---------- Guías y Biblioteca: lo escribe herramientas/web/lecturas.ts ----------
  'biblioteca.antetitulo': 'Readings and reports',
  'biblioteca.aviso':
    'Selected by the Lightkeeper team, reviewed on October 7, 2026. None of these organizations has reviewed Lightkeeper or endorses it. The summaries are our own: if in doubt, the original document prevails.',
  'biblioteca.comprobado': 'Checked on {fecha}',
  'biblioteca.comprobado-con-incidencia':
    "Checked on {fecha}. At the last review, this link did not respond as expected. If it does not open, search for the document by its title on the source's website.",
  'biblioteca.cuenta': 'Showing {vistas} of {total} readings.',
  'biblioteca.descripcion':
    'Lightkeeper library: short readings and reports on AI and work, each with its source, its date and our own summary.',
  'biblioteca.enlace-incidencia':
    "At the last review, this link did not respond as expected. If it does not open, search for the document by its title on the source's website.",
  'biblioteca.enlace-no-disponible': 'Link not available',
  'biblioteca.entradilla': 'Short readings and reports on AI and work, from official and research sources.',
  'biblioteca.filtrar-por': 'Filter by',
  'biblioteca.filtros': 'Filter the library',
  'biblioteca.pagina': 'Page {numero} of {total}',
  'biblioteca.paginas': 'Pages',
  'biblioteca.quitar-filtros': 'Clear filters',
  'biblioteca.recuento': '{total} readings',
  'biblioteca.recuento-parcial': '{vistas} of {total} readings',
  'biblioteca.segmentos': 'Library sections',
  'biblioteca.tipos.guia': 'Guides',
  'biblioteca.tipos.nota': 'Notes',
  'biblioteca.titulo': 'Library · Lightkeeper',
  'biblioteca.todos': 'All',
  'guias.aviso':
    'Selected by the Lightkeeper team, reviewed on October 7, 2026. None of the organizations cited has reviewed Lightkeeper or endorses it. The guides give general information: they are not legal advice.',
  'lecturas.abre.pagina-faro': 'Lightkeeper page',
  'lecturas.adopcion-ia-empresas-espanolas-banco-espana.interes':
    "It gives the employers' view, useful to compare with that of workers. It uses economic vocabulary.",
  'lecturas.adopcion-ia-empresas-espanolas-banco-espana.resumen':
    "Article in the Banco de España's Economic Bulletin based on its business survey: almost 20% of firms use AI systems, most of them still in trials. The main obstacle is the lack of qualified staff, followed by costs and the lack of data. 80% of firms believe AI will not affect their employment.",
  'lecturas.adopcion-ia-empresas-espanolas-banco-espana.titulo':
    'How Spanish firms are adopting AI (Banco de España, 2025)',
  'lecturas.anonimitzar-actes-amb-ia-aoc.interes':
    'It shows how a real administrative task can change and why the final decision still rests with a person. It is a trial run by the organization itself, not an independent evaluation.',
  'lecturas.anonimitzar-actes-amb-ia-aoc.resumen':
    'The Open Administration Consortium of Catalonia (AOC) describes a generative AI trial that suggests which personal data to hide in the minutes of municipal council meetings, taking the context into account. A person reviews and corrects the suggestion before publication. In 52 sets of minutes from 9 town councils, 96% of what it flagged was correctly flagged.',
  'lecturas.anonimitzar-actes-amb-ia-aoc.titulo': 'AI to hide personal data in municipal minutes, with human review',
  'lecturas.barometre-de-la-innovacio-a.interes': 'It shows where businesses around you are heading.',
  'lecturas.barometre-de-la-innovacio-a.resumen':
    "Survey by ACCIÓ, the Generalitat de Catalunya's agency for business competitiveness, on innovation and digital transformation in Catalan businesses. 30.4% of businesses with more than nine workers invested in AI in 2025, compared with 24.0% in 2024.",
  'lecturas.bones-practiques-xatbot-ia-generativa-aoc.interes':
    'It shows which safeguards a public-service chatbot should have. It is written for those who deploy it and uses technical terms.',
  'lecturas.bones-practiques-xatbot-ia-generativa-aoc.resumen':
    "Guide by the Open Administration Consortium of Catalonia (AOC) for public administrations that want a service chatbot: choosing the solution, meeting the requirements, designing, securing, training and evaluating it. It is based on the organization's own experience.",
  'lecturas.bones-practiques-xatbot-ia-generativa-aoc.titulo': 'Good practices for launching a generative AI chatbot',
  'lecturas.brecha-digital-genero-ontsi-2026.interes':
    'It gives the official data on the digital gender gap by age: among people aged 75 or over, women who have never used the internet make up 53%. It is a gap in use, not in ability. Pages 2 and 3 sum up the key points.',
  'lecturas.brecha-digital-genero-ontsi-2026.resumen':
    'Report by the National Observatory for Technology and Society (ONTSI) comparing women and men in internet use, digital skills, education, employment and security, with 2025 data. 39.9% of men and 35.9% of women used generative AI in the last three months, and women are more cautious about its risks. Women make up 19.6% of digital specialists.',
  'lecturas.brecha-digital-genero-ontsi-2026.titulo': 'The digital gender gap in Spain (ONTSI, 2026 edition)',
  'lecturas.brecha-digital-ia-resumen-ugt.interes':
    "It shows that age, education and gender weigh on who learns to use AI. It is the short entry point to the union's full report.",
  'lecturas.brecha-digital-ia-resumen-ugt.resumen':
    'Executive summary of the UGT Research Service report on the digital divide and AI. According to INE data, 37.9% of the population uses generative AI and more than 23 million people do not. Among non-users, 55.5% are women and the average age is 56; the gap by level of education exceeds 50 points.',
  'lecturas.brecha-digital-ia-resumen-ugt.titulo': 'Who is left out of AI: summary of the UGT report',
  'lecturas.chatbots-demasiada-confianza-cuando-se-equivocan.interes':
    'It reminds you that an answer given with confidence is not a verified answer. These are 2025 versions: the figures do not apply to every current tool.',
  'lecturas.chatbots-demasiada-confianza-cuando-se-equivocan.resumen':
    'News story on a Carnegie Mellon University (United States) study that compared people and four language models on tasks such as general knowledge questions. All of them overestimated how often they were right, but only the people adjusted their confidence after getting it wrong.',
  'lecturas.chatbots-demasiada-confianza-cuando-se-equivocan.titulo': 'Chatbots are wrong with too much confidence',
  'lecturas.como-implanta-algoritmos-un-ayuntamiento.interes':
    'It shows which safeguards should come with the public use of algorithms.',
  'lecturas.como-implanta-algoritmos-un-ayuntamiento.resumen':
    'Barcelona City Council protocol that walks step by step through the life of a municipal algorithmic system, from the idea to its withdrawal: impact assessment, transparency, procurement, data quality and oversight. It dates from 2022, before the EU AI Act.',
  'lecturas.como-implanta-algoritmos-un-ayuntamiento.titulo':
    'How a city council introduces algorithms: method and protocols',
  'lecturas.consells-ciberseguretat-gent-gran.interes':
    'It is a good starting point if you find the internet hard to navigate or want to help an older person close to you.',
  'lecturas.consells-ciberseguretat-gent-gran.resumen':
    'Page by the Agència de Ciberseguretat de Catalunya with advice for older people: do not give out personal data by phone or online, use strong passwords, shop safely, set up your phone and spot fake news and AI-generated images. It includes infographics and short videos. It names some commercial services.',
  'lecturas.consells-ciberseguretat-gent-gran.titulo': 'Digital safety tips for older people',
  'lecturas.dades-compartides-ia-agencia-ciberseguretat.interes':
    "It gives you four simple steps to protect your data when you use a chatbot. It repeats part of the AEPD's ten tips, but adds checking permissions and history.",
  'lecturas.dades-compartides-ia-agencia-ciberseguretat.resumen':
    'Page by the Agència de Ciberseguretat de Catalunya: it explains what data AI apps collect (personal data, location, what you type and upload, technical data) and its risks, such as profiling, leaks or impersonation. It ends with four tips: do not share personal data, consider turning off the history, review what you have already shared and check app permissions.',
  'lecturas.dades-compartides-ia-agencia-ciberseguretat.titulo': 'What data AI keeps and how to protect it',
  'lecturas.de-los-chatbots-a-las.interes': 'It helps you judge a new tool by how it changes your working conditions.',
  'lecturas.de-los-chatbots-a-las.resumen':
    'It summarizes a review of studies on AI at work: uses that prevent risks, and problems such as surveillance, opacity or lack of training.',
  'lecturas.de-los-chatbots-a-las.titulo': 'From chatbots to assembly lines: AI and safety at work',
  'lecturas.derecho-revision-humana-decisiones-automatizadas.interes':
    'It tells you when you can ask for a person to step in, give your point of view and challenge the decision. It dates from 2024, before Royal Decree 723/2026.',
  'lecturas.derecho-revision-humana-decisiones-automatizadas.resumen':
    'AEPD page on the right not to be subject to decisions based solely on automated processing of your data, including profiling, when they significantly affect you; it gives performance at work as an example. It explains the exceptions and links to a form to exercise the right.',
  'lecturas.derecho-revision-humana-decisiones-automatizadas.titulo':
    'Your right to have a person review an automated decision',
  'lecturas.detectar-noticies-falses-agencia-ciberseguretat.interes':
    'It gives you a short routine to check a news story before sharing it.',
  'lecturas.detectar-noticies-falses-agencia-ciberseguretat.resumen':
    'Page by the Agència de Ciberseguretat de Catalunya on disinformation: why it is hard to spot and five steps to check a news story, such as looking at the source, reading the whole text, searching other sources and watching for images that may have been manipulated with AI. It cites commercial browser extensions as examples.',
  'lecturas.detectar-noticies-falses-agencia-ciberseguretat.titulo': 'How to spot fake news',
  'lecturas.detectar-sesgos-respuestas-ia-ehu.interes':
    'It gives you specific questions to review an AI answer before using it, for example in a job posting. It does not deal only with gender bias.',
  'lecturas.detectar-sesgos-respuestas-ia-ehu.resumen':
    'Page by the University of the Basque Country (UPV/EHU) with simple strategies to recognize bias: check whether the examples always repeat the same gender, age or cultural profile, look for stereotypes in professional roles, ask for the same answer from other perspectives and compare several answers.',
  'lecturas.detectar-sesgos-respuestas-ia-ehu.titulo': 'How to spot bias in AI answers',
  'lecturas.detectar-y-reducir-alucinaciones-ia.interes':
    'It helps you not to trust an answer just because it sounds convincing. The examples come from the university, but they work for any job.',
  'lecturas.detectar-y-reducir-alucinaciones-ia.resumen':
    'The University of the Basque Country (UPV/EHU) explains that AI can confidently write something false, which is called a “hallucination”. It gives warning signs, such as very precise figures without a source or answers that change when you repeat the question, and seven habits, such as asking it not to make things up and checking what matters by hand.',
  'lecturas.detectar-y-reducir-alucinaciones-ia.titulo': 'How to spot and reduce the errors AI makes up',
  'lecturas.dones-en-les-tic-2025.interes':
    'It gives the data for Catalonia on the gender gap in AI use. The AI section is on pages 17 to 19.',
  'lecturas.dones-en-les-tic-2025.resumen':
    'Statistical dossier by the Institut Català de les Dones on women and technology in Catalonia: internet use, education, employment, research and cybersecurity. In 2025, 49% of men and 42.9% of women aged 16 to 74 used generative AI; among non-users, women are more concerned about privacy and security.',
  'lecturas.dones-en-les-tic-2025.titulo': 'Women in ICT 2025: data for Catalonia',
  'lecturas.en-esta-pestana': 'in this tab',
  'lecturas.en-otra-pestana': 'in a new tab',
  'lecturas.estafas-fraudes-financieros-ia-autoridades-europeas.interes':
    'It is a practical checklist to recognize fraud carried out with AI, even when it seems to come from your bank or from someone you know. It focuses on money, not on work.',
  'lecturas.estafas-fraudes-financieros-ia-autoridades-europeas.resumen':
    "Leaflet by the three European Supervisory Authorities (banking, insurance and securities), published in Spanish by Spain's National Securities Market Commission (CNMV). It lists warning signs, such as fake voices or videos and pressure to pay quickly, steps to protect yourself, such as checking through a channel you know or agreeing on a safe word with your family, and what to do if you have already been scammed.",
  'lecturas.estafas-fraudes-financieros-ia-autoridades-europeas.titulo':
    'AI-driven financial scams: warning signs and how to protect yourself',
  'lecturas.estafes-amb-intelligencia-artificial-consells.interes':
    'It helps you recognize a fake call or video asking for money or data, even if it seems to come from someone at your company.',
  'lecturas.estafes-amb-intelligencia-artificial-consells.resumen':
    'The Agència de Ciberseguretat de Catalunya explains how AI is used for scams: fake voices and videos, messages personalized with data from social media and invented identities. It gives advice such as being wary of pressure to act fast, checking with the person involved through another channel and not sharing biometric data.',
  'lecturas.estafes-amb-intelligencia-artificial-consells.titulo': 'Artificial intelligence scams: how to avoid them',
  'lecturas.estereotipos-de-genero-en-los.interes':
    'It shows that language models can repeat gender stereotypes in the texts they write. The study used models from before 2024; current ones may behave differently.',
  'lecturas.estereotipos-de-genero-en-los.resumen':
    'UNESCO press release (March 7, 2024) on its study of several language models: it found that they associated women with words such as “home” and “family”, and men with “business”, “salary” or “career”. The full report is in English.',
  'lecturas.estereotipos-de-genero-en-los.titulo': 'Gender stereotypes in language models',
  'lecturas.eurobarometro-ia-lugar-de-trabajo.interes':
    'It shows that many people accept AI at work but want clear rules. These are opinions, not data on actual use.',
  'lecturas.eurobarometro-ia-lugar-de-trabajo.resumen':
    'European Commission press release with the results of a 2025 Eurobarometer survey: more than 60% of people in Europe view robots and AI at work positively, and 84% believe it must be managed carefully to protect privacy and ensure transparency.',
  'lecturas.eurobarometro-ia-lugar-de-trabajo.titulo': 'What people in Europe think of AI at work (Eurobarometer 2025)',
  'lecturas.formato.web': 'Web page',
  'lecturas.gestionar-personas-con-ia-oit.interes':
    'It helps you ask what an application filter or an automated assessment really measures.',
  'lecturas.gestionar-personas-con-ia-oit.resumen':
    'Article by an ILO economist on AI in human resources: hiring, pay, scheduling and performance evaluation. It explains that a system works well or badly depending on its goal, the data it learns from and how it is programmed, and gives examples of selection tests that measure questionable things.',
  'lecturas.gestionar-personas-con-ia-oit.titulo': 'Managing people with AI: does it really work?',
  'lecturas.guia-practica-ejemplos-reglamento-ia-aesia.interes':
    "The examples bring the law closer to real work situations. It complements the same agency's introduction.",
  'lecturas.guia-practica-ejemplos-reglamento-ia-aesia.resumen':
    'Guide by the Spanish Agency for the Supervision of Artificial Intelligence (AESIA) for businesses getting to know the AI Act. It explains their obligations with examples, such as a biometric identification system at work. It is updated after the Digital Omnibus and is not binding.',
  'lecturas.guia-practica-ejemplos-reglamento-ia-aesia.titulo': 'The EU AI Act with practical examples',
  'lecturas.guia-uso-seguro-ia-cyberzaintza.interes':
    'It is useful if your team has to decide how AI is used. It is aimed mainly at organizations, but each step includes precautions that also help those who use it every day.',
  'lecturas.guia-uso-seguro-ia-cyberzaintza.resumen':
    'Guide by the Basque Cybersecurity Centre (Cyberzaintza) with five steps to use AI safely: regulate its use, list the use cases, analyze the risks, control the use and evaluate the results. It warns of risks such as entering personal or confidential data into unauthorized tools, made-up answers and bias. It states that it was written partly with the help of AI and reviewed by the center.',
  'lecturas.guia-uso-seguro-ia-cyberzaintza.titulo': 'Using AI safely: five steps',
  'lecturas.ia-brechas-genero-empleo-bie.interes':
    "It reminds you that workers' legal representatives have the right to know the criteria behind algorithms (article 64.4.d of the Workers' Statute). The recommendations are addressed to businesses and public administrations.",
  'lecturas.ia-brechas-genero-empleo-bie.resumen':
    'Equality in Employment Bulletin of the Ministry of Equality: it reviews how AI can widen or narrow inequalities between women and men at work, for example in hiring and evaluation. It goes over the rules and recommends assessing the gender impact before using a system, auditing algorithms and providing equality training.',
  'lecturas.ia-brechas-genero-empleo-bie.titulo': 'How AI affects gender gaps in employment',
  'lecturas.ia-empleo-personas-con-discapacidad-oit.interes':
    'It shows when a tool is a support and when it can create a new barrier. It is aimed mainly at those who develop, buy or regulate these tools.',
  'lecturas.ia-empleo-personas-con-discapacidad-oit.resumen':
    'ILO article: tools such as text-to-speech or real-time captioning help many people with disabilities, but systems that screen applications can exclude them, for example if they penalize “non-standard” faces or ways of speaking. It calls for including them in the design of the tools and for real human review of decisions.',
  'lecturas.ia-empleo-personas-con-discapacidad-oit.titulo':
    'The two faces of AI for the employment of people with disabilities',
  'lecturas.ia-en-la-seleccion-de.interes': 'It helps you ask about the automated filters used in hiring or promotion.',
  'lecturas.ia-en-la-seleccion-de.resumen':
    'Experts from the Universitat Oberta de Catalunya (UOC) explain how the data and criteria of an automated filter can repeat inequalities between women and men, and which safeguards they propose.',
  'lecturas.ia-en-la-seleccion-de.titulo': 'AI in recruitment and gender discrimination',
  'lecturas.ia-generativa-empleo-oit-2025.interes':
    'It explains how exposure is measured and its limits: the ILO itself says it looks for the direction of change, not exact figures.',
  'lecturas.ia-generativa-empleo-oit-2025.resumen':
    "ILO research brief, in Spanish, summarizing the update of its generative AI exposure index: one in four employed people worldwide has a job with some degree of exposure, but most jobs will be transformed rather than disappear, because they still need people. Exposure is higher in women's employment.",
  'lecturas.ia-generativa-empleo-oit-2025.titulo': "Generative AI and jobs: the ILO's 2025 update",
  'lecturas.ia-gestion-trabajadores-salud-eu-osha.interes':
    'It gives you arguments to ask for participation and prevention when a system that organizes or monitors your tasks arrives at your workplace. It runs to 24 pages of technical language.',
  'lecturas.ia-gestion-trabajadores-salud-eu-osha.resumen':
    'Spanish summary of a report by the European Agency for Safety and Health at Work (EU-OSHA). AI systems that assign tasks to staff, monitor them or evaluate them can help control hazards, but they bring risks, especially psychosocial ones. It proposes designing them with workers, transparently and to support them, not to replace them.',
  'lecturas.ia-gestion-trabajadores-salud-eu-osha.titulo':
    'Artificial intelligence for worker management: implications for occupational safety and health',
  'lecturas.ia-homogeniza-lenguaje-sinc.interes':
    'It invites you to review what AI rewrites for you, because it can strip your text of its own features. The authors warn that this may affect language-based assessments, including in recruitment. It uses technical terms.',
  'lecturas.ia-homogeniza-lenguaje-sinc.resumen':
    'News story on a University of Southern California (United States) study: it analyzed more than 880,000 texts and asked three language models to rewrite thousands of them. The rewritten texts almost always kept their meaning, but lost differences in style between people.',
  'lecturas.ia-homogeniza-lenguaje-sinc.titulo': 'Writing with AI makes texts more alike',
  'lecturas.ia-hospitales-limites-lectura-facil.interes':
    'It is a very short and simple reading about a key idea: AI helps, but a person has to review its work.',
  'lecturas.ia-hospitales-limites-lectura-facil.resumen':
    'Easy Read news story from Planeta Fácil, by Plena inclusión, with a glossary: some hospitals use AI programs to review tests or assess risks before an operation, but doctors must always check what they say. It summarizes a story from La Vanguardia.',
  'lecturas.ia-hospitales-limites-lectura-facil.titulo': 'AI helps in hospitals, but it has limits (Easy Read)',
  'lecturas.ia-mercado-trabajo-espana-funcas.interes':
    'It is a recent Spanish estimate that explains its assumptions and limits. It is not a prediction about any specific job: the parameters are assumptions taken from other studies.',
  'lecturas.ia-mercado-trabajo-espana-funcas.resumen':
    'Working paper by Funcas, an economic research foundation, that adapts an international exposure index to Spanish occupations. Over ten years, its model estimates a gross loss of 1.7 to 2.3 million jobs, with an uncertainty the author himself calls “very high”, partly offset by new occupations and by productivity gains for 2.8 to 3.5 million people.',
  'lecturas.ia-mercado-trabajo-espana-funcas.titulo': 'AI and the job market in Spain: exposure, employment and firms',
  'lecturas.ia-mujeres-en-cifras-inmujeres-2026.interes':
    'It brings together on one page how women and men use and see AI. The data come from different sources and years (2019 to 2023) and do not match the 2025 INE figures: do not mix them. It is an image, and screen readers do not read its text.',
  'lecturas.ia-mujeres-en-cifras-inmujeres-2026.resumen':
    'Infographic by the Instituto de las Mujeres with data from several sources on the gender gap in AI. In 2023, 42.1% of the population in Spain had used AI: 38.6% of women and 45.9% of men. Women make up 19.5% of digital specialists and associate AI more with unemployment (27.8% compared with 19.0%).',
  'lecturas.ia-mujeres-en-cifras-inmujeres-2026.titulo': 'Women and artificial intelligence, in figures (2026)',
  'lecturas.ia-necessita-bones-dades-aoc.interes':
    'It explains why sorting and reviewing records is part of using AI well in an office. It uses technical terms such as “metadata” or “master data”.',
  'lecturas.ia-necessita-bones-dades-aoc.resumen':
    'Article by the Open Administration Consortium of Catalonia (AOC) for town councils: before using AI, you need to know which problem you want to solve and which data you have. It explains how incomplete or poorly described data lead to wrong results and why human oversight is a safeguard, not a formality. In part it presents initiatives by the Diputació de Barcelona and by the AOC itself.',
  'lecturas.ia-necessita-bones-dades-aoc.titulo': 'AI needs good data, not just good algorithms',
  'lecturas.ia-seleccion-personal-sesgos-genero.interes':
    'It is written for businesses, but its key points help you tell whether an AI-based hiring process takes equality into account, whether you are looking for work or represent the workforce.',
  'lecturas.ia-seleccion-personal-sesgos-genero.resumen':
    "Recommendation sheet by Fundación Mujeres for businesses that use AI in hiring, at three stages: before (choosing the tool, reviewing the data and informing workers' legal representatives and applicants), during (keeping human oversight) and after (comparing results for women and men and correcting unjustified differences).",
  'lecturas.ia-seleccion-personal-sesgos-genero.titulo': 'AI and recruitment: keys to avoiding gender bias',
  'lecturas.ideas-equivocadas-sobre-la-ia.interes':
    'It helps you understand how a data protection regulator thinks about generative AI. It is not a guide for users.',
  'lecturas.ideas-equivocadas-sobre-la-ia.resumen':
    'AEPD blog post (March 11, 2025) that translates seven clarifications by the UK data protection regulator on generative AI; for example, that processing data “by accident” is still processing it. It is aimed at those who develop these systems.',
  'lecturas.ideas-equivocadas-sobre-la-ia.titulo': 'Misconceptions about AI and personal data',
  'lecturas.idiomas.ca': 'Catalan',
  'lecturas.idiomas.es': 'Spanish',
  'lecturas.idiomas.es-ca': 'Spanish and Catalan',
  'lecturas.impacte-ia-generativa-mercat-laboral-cambra.interes':
    'It is the study that best describes administrative occupations in Catalonia. Its indicator measures the potential for transformation, not the risk of losing your job.',
  'lecturas.impacte-ia-generativa-mercat-laboral-cambra.resumen':
    'Study by the Women, Business and Economy Observatory of the Barcelona Chamber of Commerce. Using Census data and the ILO method, it measures the exposure of 163 occupations in Catalonia to generative AI. The most exposed are concentrated in administrative and information management tasks, with a strong presence of women. It also analyzes hiring and collective layoffs between 2023 and 2025.',
  'lecturas.impacte-ia-generativa-mercat-laboral-cambra.titulo':
    'The impact of generative AI on the Catalan job market, from a gender and age perspective',
  'lecturas.impacte-ia-mercat-laboral-presentacio-cambra.interes':
    'It is the short entry point to the study, with brief sentences and charts. Exposure measures how much tasks can change, not the risk of losing your job; the Census data predate the arrival of generative AI.',
  'lecturas.impacte-ia-mercat-laboral-presentacio-cambra.resumen':
    'Presentation of the results of the Barcelona Chamber of Commerce study (May 2026). Using 2021-2022 Census data and the ILO method, 26% of employed people in Catalonia have medium or high exposure to generative AI: 30% of women and 23% of men. The most exposed occupations are administrative and customer-facing, with a strong presence of women.',
  'lecturas.impacte-ia-mercat-laboral-presentacio-cambra.titulo':
    'Generative AI and employment in Catalonia, by gender and age: the results',
  'lecturas.impacto-socioeconomico-laboral-cambio-tecnologico-ces.interes':
    'It is a long analysis in Spanish that brings together several points of view. It is best to read only the sections that interest you.',
  'lecturas.impacto-socioeconomico-laboral-cambio-tecnologico-ces.resumen':
    'Document by the Economic and Social Council (CES), a body in which trade unions, employer organizations and other entities take part. It analyzes the effects of AI on the economy, employment, social dialogue and collective bargaining, and social protection, with a section on gender bias.',
  'lecturas.impacto-socioeconomico-laboral-cambio-tecnologico-ces.titulo':
    'The economic, labor and social impact of AI (CES, 2025)',
  'lecturas.indicadores-uso-ia-espana-ontsi-2026.interes':
    'It brings together in one document the official data on businesses and people, with international comparisons. It has many tables and charts; pages 4 and 5 sum up the key points.',
  'lecturas.indicadores-uso-ia-espana-ontsi-2026.resumen':
    'Report by the National Observatory for Technology and Society (ONTSI) with 2025 data: 20.5% of businesses with 10 or more employees use AI, above the European Union and OECD averages, and 55.2% of internet users have used generative AI. It also covers what the public thinks of its impact.',
  'lecturas.indicadores-uso-ia-espana-ontsi-2026.titulo': 'Indicators of artificial intelligence use in Spain (2026)',
  'lecturas.ine-uso-ia-empresas-2025.interes':
    'It gives an idea of how many businesses have started to use AI. It is about businesses, not about how many people use it in their jobs.',
  'lecturas.ine-uso-ia-empresas-2025.resumen':
    'Main results of the INE business survey, published in its press section: in the first quarter of 2025, 21.1% of businesses with 10 or more employees used artificial intelligence, 8.7 points more than a year earlier. The services sector uses it the most. Madrid, Catalonia and the Basque Country have the highest use of digital technologies.',
  'lecturas.ine-uso-ia-empresas-2025.titulo': 'How many businesses use AI in Spain (INE, 2025)',
  'lecturas.ine-uso-tic-hogares-2025.interes':
    'It is the most recent official figure on AI use in Spain, with the difference between women and men. It measures whether it is used, not how well.',
  'lecturas.ine-uso-tic-hogares-2025.resumen':
    'Main results of the 2025 survey by the National Statistics Institute (INE), published in its press section: 37.9% of people aged 16 to 74 used generative AI tools in the last three months; 39.9% of men and 35.9% of women. It also gives internet use and digital skills.',
  'lecturas.ine-uso-tic-hogares-2025.titulo': 'How many people use generative AI in Spain (INE, 2025)',
  'lecturas.informacion-algoritmica-en-el-trabajo.interes':
    'It gives you specific questions for when an algorithm influences your schedule, your pay or your evaluation.',
  'lecturas.informacion-algoritmica-en-el-trabajo.resumen':
    "What information about the company's algorithms workers' representatives can request, with a list of questions to do so. It predates the EU AI Act.",
  'lecturas.informacion-algoritmica-en-el-trabajo.titulo': 'Algorithmic information at work: guide and tool',
  'lecturas.inteligencia-artificial-genero-trabajo-uclm.interes':
    'It analyzes from a gender perspective what happens when an algorithm organizes or evaluates work. It is a long academic text.',
  'lecturas.inteligencia-artificial-genero-trabajo-uclm.resumen':
    'Legal article by a professor of Labor Law at the University of Castilla-La Mancha (UCLM). It explains why algorithms can repeat discrimination against women (unequal data and mostly male teams) and what effects algorithmic management of work has: biased evaluations, strict control and more difficulty balancing work and family life.',
  'lecturas.inteligencia-artificial-genero-trabajo-uclm.titulo': 'Artificial intelligence, gender and work',
  'lecturas.interes': 'Why it may interest you.',
  'lecturas.intervencion-sindical-en-la-gestion.interes':
    'It is written for workforce representatives: it gives warning signs and model requests for when the company uses algorithms. It is long and legal.',
  'lecturas.intervencion-sindical-en-la-gestion.resumen':
    'CCOO guide for union representatives: it explains what algorithmic management is, how it can discriminate and what European and Spanish rules say. It has a practical section with signs that the company uses AI and model letters to request information. Updated edition from April 2026.',
  'lecturas.intervencion-sindical-en-la-gestion.titulo': 'Union action on algorithmic management (2026 edition)',
  'lecturas.introduccion-ia-lectura-facil-plena-inclusion.interes':
    'It is in Easy Read: short sentences, simple words and definitions in the margin. When it talks about job losses, keep in mind that studies measure exposed tasks, not jobs that will disappear.',
  'lecturas.introduccion-ia-lectura-facil-plena-inclusion.resumen':
    'Easy Read manual, with short sentences and explained words. It covers what AI is, what it is for, that it also makes mistakes, its advantages and disadvantages, who should decide and how to ask it for things. It names commercial programs as examples.',
  'lecturas.introduccion-ia-lectura-facil-plena-inclusion.titulo':
    'Introduction to artificial intelligence, in Easy Read',
  'lecturas.la-estrategia-de-barcelona-para.interes':
    'It explains what the public can demand from an institution that uses AI.',
  'lecturas.la-estrategia-de-barcelona-para.resumen':
    'Barcelona City Council government measure (April 2021) that sets out how to introduce algorithms with safeguards: digital rights, transparency and participation. It includes pilot cases and technical recommendations. It predates the EU AI Act and the arrival of generative AI.',
  'lecturas.la-estrategia-de-barcelona-para.titulo': "Barcelona's strategy for ethical municipal AI",
  'lecturas.la-exposicion-a-la-ia-2.interes': 'It applies the ILO method to Spain with open data and in Spanish.',
  'lecturas.la-exposicion-a-la-ia-2.resumen':
    'Quarterly bulletin by Fedea and BBVA Research (September 2026). The first part reviews employment and unemployment; the second applies the ILO index to Spanish occupations: slightly more than 30% of employment is in the most exposed group, and since 2022 employment has grown in every group. The authors themselves warn that the data are descriptive and do not prove causes.',
  'lecturas.la-exposicion-a-la-ia-2.titulo': 'AI exposure in Spanish occupations',
  'lecturas.la-ia-discrimina-por-edad.interes':
    'It helps you spot prejudice about what you can learn or do because of your age. It covers five tools: it does not prove that AI is free of gender bias.',
  'lecturas.la-ia-discrimina-por-edad.resumen':
    'A study involving the Universitat Oberta de Catalunya (UOC) “interviewed” five chatbots with invented scenarios. They avoided assigning roles by gender, but not by age: they linked older people with help and simplification, and younger people with creativity and learning.',
  'lecturas.la-ia-discrimina-por-edad.titulo': 'Chatbots avoid sexism more than age bias',
  'lecturas.la-ley-europea-de-ia.interes':
    'It clarifies what the law requires and of whom. National authorities have enforced it since August 2, 2026.',
  'lecturas.la-ley-europea-de-ia.resumen':
    'European Commission page on Article 4 of the AI Act, as amended by the Digital Omnibus Regulation: those who provide or use AI systems in an organization must take measures to train their staff, without any specific level being required of anyone. The page also reviews European plans for AI training and talent. It is a machine translation.',
  'lecturas.la-ley-europea-de-ia.titulo': 'The EU AI Act and AI literacy (Article 4)',
  'lecturas.la-recomendacion-de-la-unesco.interes':
    'It is a starting point to learn the ethical principles agreed between countries. The full text is long.',
  'lecturas.la-recomendacion-de-la-unesco.resumen':
    'Short UNESCO page presenting its Recommendation on the Ethics of Artificial Intelligence, the first global framework on the subject, adopted by its 193 Member States in November 2021. It links to the full text.',
  'lecturas.la-recomendacion-de-la-unesco.titulo': 'UNESCO Recommendation on the Ethics of Artificial Intelligence',
  'lecturas.min': 'minutes',
  'lecturas.model-avaluacio-impacte-drets-fonamentals-apdcat.interes':
    'It shows which questions an organization should ask itself before using AI to make decisions about people, including its own staff. It is written for data protection specialists.',
  'lecturas.model-avaluacio-impacte-drets-fonamentals-apdcat.resumen':
    "Guide by the Catalan Data Protection Authority (APDCAT) with a model to assess, before using an AI system, how it may affect people's rights: plan, analyze the risks with probability and severity tables and decide on measures. It applies the model to real cases, including a human resources management tool.",
  'lecturas.model-avaluacio-impacte-drets-fonamentals-apdcat.titulo':
    'How to assess the impact of an AI system on fundamental rights',
  'lecturas.modelos-lenguaje-confunden-creencias-hechos.interes':
    'It explains with data a little-known limit of AI. It uses technical terms and names specific models.',
  'lecturas.modelos-lenguaje-confunden-creencias-hechos.resumen':
    'News story on a Stanford University study with 24 language models and 13,000 questions. It describes answers that accept a false statement from the person asking, and the risks in medicine, law or journalism.',
  'lecturas.modelos-lenguaje-confunden-creencias-hechos.titulo':
    'Language models confuse what someone believes with what is true',
  'lecturas.nivel': 'Level',
  'lecturas.niveles.empezar': 'Beginner',
  'lecturas.niveles.investigacion': 'Advanced',
  'lecturas.niveles.profundizar': 'Intermediate',
  'lecturas.oit-uno-de-cada-cuatro-empleos.interes':
    'It explains in a few minutes what “exposure” means and why it is not the same as losing your job.',
  'lecturas.oit-uno-de-cada-cuatro-empleos.resumen':
    'ILO press release on its 2025 index: 25% of global employment is in occupations potentially exposed to generative AI (34% in high-income countries). Clerical jobs are the most exposed, and women more than men. Transformation is more likely than replacement.',
  'lecturas.oit-uno-de-cada-cuatro-empleos.titulo': 'One in four jobs exposed to generative AI (ILO, 2025)',
  'lecturas.osh-pulse-2025-digitalizacion-infografia.interes':
    'It puts European figures on algorithmic management of work and its effects on health. The data cover the whole EU, not just Spain; the Spain factsheet from the same survey is also in the Library. You need to read charts.',
  'lecturas.osh-pulse-2025-digitalizacion-infografia.resumen':
    'Infographic by the European Agency for Safety and Health at Work (EU-OSHA) with its 2025 survey of 25,688 workers in the European Union. It shows how many people use digital technologies and AI-based programs or machines, what effects they report (faster pace, heavier workload, more isolation) and how many have tasks or shifts assigned by an algorithm, or are evaluated or monitored by one.',
  'lecturas.osh-pulse-2025-digitalizacion-infografia.titulo':
    'Digital technology, algorithms and health at work in Europe (OSH Pulse 2025)',
  'lecturas.osh-pulse-2025-espana-ficha.interes':
    'It shows with charts how people experience technology at work, including automated monitoring of tasks and schedules. You need to read bar charts.',
  'lecturas.osh-pulse-2025-espana-ficha.resumen':
    'Spain factsheet from a European Agency for Safety and Health at Work (EU-OSHA) survey of 1,006 workers in 2025. It compares Spain with the European Union on work-related stress and health problems, on the use of digital technologies, including AI tools, and on how they affect the pace and workload.',
  'lecturas.osh-pulse-2025-espana-ficha.titulo': 'Mental health and technology at work in Spain (OSH Pulse 2025)',
  'lecturas.personas-mayores-y-exclusion-tecnologica.interes':
    'It reminds you that learning technology requires accessibility, support and alternatives.',
  'lecturas.personas-mayores-y-exclusion-tecnologica.resumen':
    'Study by the UGT Research Service (August 2025) that uses statistical data to review the digital barriers older people face in e-government, health, banking and information, and proposes support measures. It deals with digital technology in general; AI appears only in passing.',
  'lecturas.personas-mayores-y-exclusion-tecnologica.titulo': 'Older people and technological exclusion',
  'lecturas.que-es-la-alfabetizacion-en.interes':
    'It explains where the obligation to provide AI training comes from and what is expected of businesses and public administrations. It is long and meant for those who organize that training.',
  'lecturas.que-es-la-alfabetizacion-en.resumen':
    'European Commission questions and answers on Article 4 of the AI Act: who it applies to, what changed with the Digital Omnibus (a “sufficient” level is no longer required) and how organizations can support training for their staff. It is a machine translation, and its first paragraph still uses the old wording.',
  'lecturas.que-es-la-alfabetizacion-en.titulo': 'AI literacy: questions and answers',
  'lecturas.que-es-la-ia-generativa.interes':
    'It is the starting point if no one has ever explained to you how AI works, and the challenge tells you what is worth going over.',
  'lecturas.que-es-la-ia-generativa.resumen':
    'What artificial intelligence is, how it learns, how an assistant writes, what precautions to take and what may change in your job. With a glossary of 30 words and a 12-question challenge.',
  'lecturas.que-es-la-ia-generativa.titulo': "What AI is: Lightkeeper's guide",
  'lecturas.que-es-un-deepfake.interes':
    'It is a clear one-minute definition that leads you to real cases to learn to doubt.',
  'lecturas.que-es-un-deepfake.resumen':
    'Short factsheet by the Spanish National Cybersecurity Institute (INCIBE): it defines a deepfake as a video manipulated with AI that changes faces or voices to make people believe someone said or did something that never happened, and what it is used for, such as spreading disinformation or discrediting someone. It links to other INCIBE resources.',
  'lecturas.que-es-un-deepfake.titulo': 'What a deepfake is',
  'lecturas.recomendaciones-sobre-la-ia-en.interes': 'It explains which existing rights each recommendation relies on.',
  'lecturas.recomendaciones-sobre-la-ia-en.resumen':
    "It proposes how to address digitalization and AI in collective agreements: information for workers' representatives without their having to ask for it, training when a new tool arrives and analysis of the impact of algorithms on women and men.",
  'lecturas.recomendaciones-sobre-la-ia-en.titulo': 'Recommendations on AI in collective bargaining',
  'lecturas.registro-de-sistemas-de-ia.interes':
    'It shows real cases of AI in public services and how much a person still decides.',
  'lecturas.registro-de-sistemas-de-ia.resumen':
    'Public register of the Generalitat de Catalunya with 35 systems (31 AI systems and 4 algorithms), 33 in use and 2 in development. For each one it gives its purpose, the risk it declares and how much a person is involved. Open data.',
  'lecturas.registro-de-sistemas-de-ia.titulo': 'Register of AI systems of the Generalitat de Catalunya',
  'lecturas.repensar-impacto-ia-futuro-trabajo.interes':
    'It helps you read headlines about AI and jobs calmly. These are the opinions of the author, with a global outlook.',
  'lecturas.repensar-impacto-ia-futuro-trabajo.resumen':
    'Questions and answers with an adviser at the International Labour Organization (ILO): the debate on AI should not focus only on job losses, but also on wages, working conditions and inequality. It notes that women are more exposed because they are overrepresented in clerical work and that there are no definitive conclusions yet.',
  'lecturas.repensar-impacto-ia-futuro-trabajo.titulo': 'Beyond the number of jobs: AI and the quality of work',
  'lecturas.resumen-recomendaciones-ia-generativa-aepd.interes':
    'It is a concrete model of rules for using AI in a public office. It is written for those who deploy AI and uses technical terms, but the last section applies to anyone who uses it at work.',
  'lecturas.resumen-recomendaciones-ia-generativa-aepd.resumen':
    'Four-page summary by the Spanish Data Protection Agency (AEPD) of the obligations and recommendations it sets for itself on using generative AI: governance, data protection, transparency, security, procurement and training. It ends with what every user should know: use only authorized tools, check the results by hand, do not enter personal or confidential data and do not use generated text in official documents without human review.',
  'lecturas.resumen-recomendaciones-ia-generativa-aepd.titulo':
    'How a public administration should organize its use of generative AI: the AEPD checklist',
  'lecturas.riesgos-laborales-de-la-digitalizacion.interes':
    'It is written for those who represent the workforce or negotiate a collective agreement in Catalonia.',
  'lecturas.riesgos-laborales-de-la-digitalizacion.resumen':
    'Occupational health guide by CCOO de Catalunya for health and safety representatives: it explains the risks of digitalization, including algorithms, and gives guidance for union action and bargaining, from a gender perspective.',
  'lecturas.riesgos-laborales-de-la-digitalizacion.titulo':
    'Occupational risks of digitalization and collective bargaining',
  'lecturas.sesgos-genero-ia-perspectiva-interseccional.interes':
    'It is the official Spanish reference report on gender bias in AI. Its language is dense and conceptual.',
  'lecturas.sesgos-genero-ia-perspectiva-interseccional.resumen':
    'Report by the Instituto de las Mujeres that explains where discrimination arises in algorithmic systems: in the data, in the algorithms or in the teams that build them. It covers their life cycle, several sectors of application and regulation, and makes recommendations. It dates from 2023.',
  'lecturas.sesgos-genero-ia-perspectiva-interseccional.titulo':
    'Gender bias in AI, from an intersectional perspective',
  'lecturas.supervision-humana-de-los-sistemas.interes':
    'It shows how a company that builds an AI system is expected to organize human oversight. It is technical.',
  'lecturas.supervision-humana-de-los-sistemas.resumen':
    'How human review of an AI system should be organized so that it is real: who reviews, with what preparation and with what power to correct. It is written for companies that develop AI systems.',
  'lecturas.supervision-humana-de-los-sistemas.titulo': 'Human oversight of AI systems',
  'lecturas.tendencias-mercado-trabajo-sepe-2026.interes':
    'It places AI within employment in Spain as a whole. The summary does not explain what “affected” means: take it as a rough figure.',
  'lecturas.tendencias-mercado-trabajo-sepe-2026.resumen':
    'Summary by the Spanish Public Employment Service (SEPE) on the economy, sectors, occupations with the best prospects and training needs. It has a brief section on AI: it says that two in ten jobs are “affected” by this technology and that it is used most in technology and professional activities.',
  'lecturas.tendencias-mercado-trabajo-sepe-2026.titulo': 'Job market trends in Spain 2026 (summary)',
  'lecturas.tipo.guia': 'Guide',
  'lecturas.transcripcion-voz-ia-responsabilidad-derechos.interes':
    'It is useful if meetings or calls are recorded at your work to be transcribed with AI. It is written for organizations and uses legal language.',
  'lecturas.transcripcion-voz-ia-responsabilidad-derechos.resumen':
    'AEPD blog post, the second in a series: when an organization uses AI to turn conversations into text, such as minutes or calls, it is responsible for that data. It covers transcription errors, informing people and how to handle their rights.',
  'lecturas.transcripcion-voz-ia-responsabilidad-derechos.titulo':
    'Transcribing conversations with AI: responsibilities and rights',
  'lecturas.transparencia-que-deben-explicarte-de.interes':
    'It explains what information the maker of a system must give to those who use it. It is technical.',
  'lecturas.transparencia-que-deben-explicarte-de.resumen':
    'What information the user of an AI system needs to understand what it is for, its limits and how to read its results. It is written for companies that develop AI systems.',
  'lecturas.transparencia-que-deben-explicarte-de.titulo': 'Transparency: what the maker of an AI system must explain',
  'lecturas.tus-derechos-ante-la-ia.interes':
    'It sets out in 8 pages what information you must be given if an algorithm makes decisions about your work. It is written mainly for businesses and uses legal language.',
  'lecturas.tus-derechos-ante-la-ia.resumen':
    "AEPD note (October 7, 2026) on Royal Decree 723/2026: the employer must state in writing that it uses algorithmic systems and, if they decide on working conditions, their criteria and rules. It also explains an AEPD warning about an AI tool for scoring applications and links it to the General Data Protection Regulation (GDPR) and to the rights of workers' legal representatives.",
  'lecturas.tus-derechos-ante-la-ia.titulo': 'Algorithms at work: transparency and data protection',
  'lecturas.un-radar-para-anticipar-las.interes':
    'It teaches you to read with caution the data used to talk about future skills.',
  'lecturas.un-radar-para-anticipar-las.resumen':
    'How the UOC combines job postings, skills classifications and interviews, and why job ads alone do not tell the whole story of demand.',
  'lecturas.un-radar-para-anticipar-las.titulo': 'A radar to anticipate the skills employers will ask for',
  'lecturas.unos': 'about',
  'lecturas.us-segur-ia-empresa-agencia-ciberseguretat.interes':
    'It helps you know what you should not put into an AI tool at work and what you can ask of your company: clear rules and training. Some measures are for the IT team.',
  'lecturas.us-segur-ia-empresa-agencia-ciberseguretat.resumen':
    "Page by the Agència de Ciberseguretat de Catalunya on “shadow AI”: the use of AI tools at work without the company's permission. With office examples, such as drafting a report or answering customers, it explains the risks (data leaks, breaching data protection rules, damage to reputation) and recommends a use policy, authorized tools and training.",
  'lecturas.us-segur-ia-empresa-agencia-ciberseguretat.titulo':
    "Using AI at work without putting the company's data at risk",
  'lecturas.usar-la-ia-en-el.interes':
    'It is a clear list of what you should not type into a chatbot, with a specific tip for those who use it at work.',
  'lecturas.usar-la-ia-en-el.resumen':
    "Ten tips from the Spanish Data Protection Agency (AEPD) for using AI without putting your privacy at risk: do not upload personal data or sensitive information, respect other people's data, do not include confidential work information, review the terms of service and do not believe everything it answers.",
  'lecturas.usar-la-ia-en-el.titulo': 'Be careful what you share with AI: ten tips',
  'lecturas.viejas-competencias-nuevas-tecnologias-oit.interes':
    'It helps you not to assume that you need to be an AI specialist to keep working. The data come from job ads in other countries and do not predict what will happen in your job.',
  'lecturas.viejas-competencias-nuevas-tecnologias-oit.resumen':
    'Article by two International Labour Organization (ILO) economists based on millions of online job postings in seven countries, none of them European. Employers mainly ask for cognitive and socio-emotional skills; specialized AI knowledge accounts for around 1% or less of what they ask for.',
  'lecturas.viejas-competencias-nuevas-tecnologias-oit.titulo': 'Are long-standing skills enough to work with AI?',
  'lecturas.vistazo.abre': 'Opens',
  'lecturas.vistazo.idioma': 'Language',
  'lecturas.vistazo.lectura': 'Reading',
  'lecturas.xatejar-amb-la-ia-agencia-ciberseguretat.interes':
    'It sums up in a few minutes the limits of a chatbot, including for work or health decisions.',
  'lecturas.xatejar-amb-la-ia-agencia-ciberseguretat.resumen':
    'Page by the Agència de Ciberseguretat de Catalunya: AI generates answers, but it does not understand people or replace a professional. It warns that it can confidently make up data and give unsuitable advice, and advises always checking what it says and not making important decisions based on it alone. It stresses that it is not a source of emotional support and gives 061 as a helpline.',
  'lecturas.xatejar-amb-la-ia-agencia-ciberseguretat.titulo': 'Chatting with AI: what it can and cannot do',
  // ---------- Fin de Guías y Biblioteca ----------
};
