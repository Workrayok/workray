// Texts of the “What is AI” guide (entender-ia.html) in English: its seven parts, the next-word example
// (scripts/ejemplo-ia.js), the glossary (scripts/glosario.js) and the challenge (scripts/desafio-ia.js). They are
// merged into the en.js dictionary. The page HTML carries the same texts written in Spanish, with their key in
// data-texto: without JavaScript it reads in Spanish.

/**
 * Read-only dictionary (key -> text) in English with the texts of the “What is AI” guide.
 * @type {Readonly<Record<string, string>>}
 */
export const TEXTOS_GUIA_IA = {
  // ---------- Header and parts ----------
  'entender-ia.titulo': 'What is AI · Lightkeeper',
  'entender-ia.descripcion':
    'Lightkeeper’s guide to artificial intelligence: what it is, how it learns, what precautions to take and what it may change in your work. With a glossary and a challenge to test yourself.',
  'entender-ia.antetitulo': 'What is AI · Lightkeeper guide',
  'entender-ia.titulo-principal': 'Artificial intelligence',
  'entender-ia.intro':
    'The essentials to understand what it is, how it works, what precautions to take and what it may change in your work. It takes a few minutes to read and, at the end, you can test yourself with the challenge. If a word stops you, look it up in the {0}.',
  'entender-ia.intro.glosario': 'glossary',
  'entender-ia.etapas.nombre': 'Parts of the guide',
  'entender-ia.etapas.controles': 'Change part',
  'entender-ia.etapas.rotulo': 'Lightkeeper guide · {numero} of {total}',
  'entender-ia.etapas.paso': '{numero} of {total} · {nombre}',
  'entender-ia.etapas.final': 'End of the guide',
  'entender-ia.etapas.empezar': 'Start your journey',
  'entender-ia.etapa.1': 'What is AI',
  'entender-ia.etapa.2': 'How it learns',
  'entender-ia.etapa.3': 'AI that writes',
  'entender-ia.etapa.4': 'Precautions',
  'entender-ia.etapa.5': 'AI in your work',
  'entender-ia.etapa.6': 'Glossary',
  'entender-ia.etapa.7': 'Challenge',
  'entender-ia.etapa.7.largo': 'Challenge: how much do you know about AI?',

  // ---------- 1 · What is AI ----------
  'entender-ia.p1.titulo': 'What artificial intelligence is',
  'entender-ia.p1.definicion':
    'Artificial intelligence (AI) is a technology that learns from a huge number of examples to do tasks such as understanding what you say, translating a text or writing an email. It does not think or understand like a person: it looks for similarities with what it has already seen and gives the answer that seems most likely.',
  'entender-ia.p1.usos':
    'You probably use it already without noticing. It is in the phone keyboard that suggests the next word, in the email that sets spam aside, in the dictation that turns your voice into text and in the automatic subtitles of a video. At work it shows up, for example, in the translator that helps you understand a message in another language. Introductory courses sum it up in two traits: it does tasks without anyone spelling out each step, and it improves as it sees more examples{0}.',
  'entender-ia.p1.ahora.titulo': 'What has changed',
  'entender-ia.p1.ahora':
    'AI has been working in the background for years, out of sight. What is new is that, since late 2022, anyone can talk to AI assistants that write, summarize, translate and answer in full sentences. You just type what you need in your own language, without knowing anything about computers. That is why it is so noticeable in office work, much of which is reading and writing: emails, reports, minutes or replies to customers. This kind of AI, which creates text, images or voices, is called {0}, and it takes up most of this guide.',
  'entender-ia.p1.termino.generativa': 'generative AI',
  'entender-ia.p1.no-es.titulo': 'What it is not',
  'entender-ia.p1.no-es':
    'The name is a little misleading. “Intelligence” suggests someone who thinks, and that is not the case. AI has no opinions, intentions or awareness, and it does not know whether what it says is true: it only knows what is likely. That is why, although it is right very often, it sounds just as sure when it is wrong. Nor is it a robot or a single machine: it is a technology built into many apps you already know.',
  'entender-ia.p1.ley.titulo': 'Why it pays to understand it',
  'entender-ia.p1.ley':
    'The European Union has its own law on AI{0}. Since February 2025 it asks the organizations that build or use AI to help their staff understand it. This guide gives you that foundation, without jargon: how it learns, what precautions are worth taking and what it may change in your work.',
  'entender-ia.p1.cierre':
    'Used well, AI saves you time when you have to read, write or summarize. The final word, and the responsibility for what you send, are still yours.',

  // ---------- 2 · How it learns ----------
  'entender-ia.p2.titulo': 'How it learns',
  'entender-ia.p2.cancion':
    'Think of a song you have heard many times. The first notes play on the radio and you already know which one it is. Nobody gave you a rule to recognize it: you have heard it so often that your ear recognizes what repeats. AI learns in a similar way, with far more examples. This is called {0}{1}.',
  'entender-ia.p2.termino.aprendizaje': 'machine learning',
  'entender-ia.p2.correo.titulo': 'An example: the email filter',
  'entender-ia.p2.correo':
    'A spam filter starts by looking at thousands of messages that other people have already marked as spam or not. From them it discovers what repeats: words like “prize” or “free,” unknown senders, strange links. When a new email arrives, it checks which group it looks most like and either leaves it in your inbox or sets it aside.',
  'entender-ia.p2.fallo':
    'That is why it sometimes gets it wrong. A notice from your city council about a “free workshop” can end up in spam. It is worth glancing at that folder now and then.',
  'entender-ia.p2.ejemplos.titulo': 'Only as good as its examples',
  'entender-ia.p2.ejemplos':
    'The learning phase is called {0}, and what it has learned, the {1}. This leads to an important idea: AI is only as good as the examples it learned from. If they are few, old or do not reflect reality well, its answers will fail. And if those examples carry prejudices, AI learns those too.',
  'entender-ia.p2.termino.entrenamiento': 'training',
  'entender-ia.p2.termino.modelo': 'model',

  // ---------- 3 · AI that writes, with the next-word example ----------
  'entender-ia.p3.titulo': 'AI that writes',
  'entender-ia.p3.intro':
    'When you type a question into an AI assistant and the answer appears word by word, you are using a {0}. It is the best-known form of {1}, the kind that creates new text, images or voices.',
  'entender-ia.p3.termino.lenguaje': 'language model',
  'entender-ia.p3.termino.generativa': 'generative AI',
  'entender-ia.p3.teclado':
    'You already know its basic idea: the phone keyboard that suggests the next word{0}. A language model does the same on a large scale. It has learned from enormous amounts of text and works out which word is most likely to come after what is already written{1}. It adds that word, works it out again and so, word by word, writes whole texts.',
  'entender-ia.ejemplo.titulo': 'Try it: choose the start of a sentence',
  'entender-ia.ejemplo.leyenda': 'Sentence starts',
  'entender-ia.ejemplo.0.frase': 'This morning I went to the…',
  'entender-ia.ejemplo.1.frase': 'To prepare an invoice I need the details of the…',
  'entender-ia.ejemplo.2.frase': 'The deadline to file the complaint is two…',
  'entender-ia.ejemplo.frase-medida': 'Measured in Spanish: {0} (“{traduccion}”)',
  'entender-ia.ejemplo.cabecera': 'Words that may come next, from most to least likely',
  'entender-ia.ejemplo.mas': 'Show 15 more words',
  'entender-ia.ejemplo.menos': 'Show only the top 5',
  'entender-ia.ejemplo.resumen':
    'These {numero} words add up to {suma} of the possibilities. That leaves {resto} for thousands of other words (and a few marks, such as the period), and none of them goes above {tope}.',
  'entender-ia.ejemplo.cifra': '{cifra}',
  'entender-ia.ejemplo.cifra.vocal': '{cifra}',
  'entender-ia.ejemplo.nota':
    'These are real percentages from Salamandra 2B, an open language model from the Barcelona Supercomputing Center, calculated on October 19, 2026. The model shares out 100 % among all the words it knows; here you see the most likely ones.',
  'entender-ia.p3.probable':
    'That is the basis of everything it writes, and it is why it writes so fluently. The underlying idea is simple: {0}. Often they are the same thing, but not always. If you ask it about the deadline for a complaint without explaining your case or letting it check sources, it may give you the one that appears most often in texts, not necessarily yours. And it does not always take the first word on the list: it picks among the most likely ones, like a loaded die where the top ones come up more often, so that it does not always write the same thing. That is why the same question can give you slightly different answers.',
  'entender-ia.p3.probable.idea': 'it picks what is likely, not what is true',
  'entender-ia.p3.pedir.titulo': 'How to ask it for things',
  'entender-ia.p3.pedir':
    'What you write to it is called an {0}, or more commonly a {1}. It is its only starting point. Asking “write an email” is not the same as asking “write a short, friendly email to a customer who has been waiting a week for their order.” The more context you give it, the better the answer fits what you need.',
  'entender-ia.p3.termino.instruccion': 'instruction',

  // ---------- 4 · Precautions ----------
  'entender-ia.p4.titulo': 'Precautions',
  'entender-ia.p4.bien':
    'Today’s AI assistants do many text tasks very well. They draft, summarize, translate and explain with high quality, and they analyze the documents you give them: a contract, a report or a spreadsheet. Some also search for information and cite where they found it. Used with care, they save a lot of time.',
  'entender-ia.p4.alucinaciones.titulo': 'The main precaution: hallucinations',
  'entender-ia.p4.alucinaciones':
    'Sometimes AI makes up, with complete confidence, a fact, a figure, a quote, a rule or a reference that does not exist. This is called a {0}. It happens because it generates the most likely answer, not a checked one. It happens less and less, especially with newer models and when they consult sources, but it still happens. In addition, each model learned from texts gathered up to a certain date, its cutoff date: it knows nothing about what has happened since, unless it looks it up online or in other current sources. So take special care with figures, dates, quotes, laws, names and very specific or very recent facts.',
  'entender-ia.p4.termino.alucinacion': 'hallucination',
  'entender-ia.p4.oficina':
    'An office example: you ask AI for an email to a customer with the price of maintenance, but you do not give it the rate. The email comes out flawless and says: “Annual maintenance costs €240.” That figure was nowhere to be found: it put it there because it sounds reasonable, and it states it in the same confident tone as everything else.',
  'entender-ia.p4.habitos.titulo': 'Five practical precautions',
  'entender-ia.p4.habitos.1':
    'Check anything that matters against the original source. As the Spanish Data Protection Agency (AEPD) points out, that check is each person’s responsibility{0}.',
  'entender-ia.p4.habitos.2':
    'Ask it for its sources and open them: citing a document does not guarantee the document says that.',
  'entender-ia.p4.habitos.3': 'Give it context, because it only knows about your case what you tell it.',
  'entender-ia.p4.habitos.4':
    'Do not paste personal or confidential data, yours or anyone else’s, and follow your organization’s rules on which tools to use.',
  'entender-ia.p4.habitos.5':
    'Watch for possible bias when it talks about people: it can repeat prejudices from the texts it learned from, such as linking certain professions more with men than with women{0}.',
  'entender-ia.p4.cierre':
    'With these precautions, AI is a good help. And remember that what you send carries your name: its answer is a starting point, not the final word.',

  // ---------- 5 · AI in your work ----------
  'entender-ia.p5.titulo': 'What it means for your work',
  'entender-ia.p5.pregunta':
    'When people talk about AI and jobs, the usual question is: “Is my job going to disappear?” The useful question is a different one: which tasks in my job could AI do or change? A job is a set of tasks, and AI does not affect them all equally. The International Labour Organization (ILO) concludes that most occupations are only partly exposed, and that generative AI is more likely to complement work than to replace it{0}.',
  'entender-ia.p5.recepcion':
    'Think of the reception staff at an office or a clinic. In the ILO index that Lightkeeper uses, booking appointments has twice the exposure score of greeting the people who arrive{0}. A task being exposed does not mean it will disappear: AI could do part of it or change the way it is done. What happens also depends on employers, on the law and on the people who do the work.',
  'entender-ia.p5.accion.titulo': 'What you can do',
  'entender-ia.p5.accion':
    'Looking at your work task by task helps you make informed decisions. In some tasks, AI can save you time, such as preparing drafts or summarizing documents. Others depend on what a person brings: dealing with people, experience and judgment. Knowing which is which helps you choose which skills to strengthen or what training to look for.',
  'entender-ia.p5.cierre':
    'In the end, AI suggests and you decide. Lightkeeper shows you the data task by task, without telling you what to do. When you want to see it applied to your own work, {0}.',
  'entender-ia.p5.cierre.enlace': 'start your journey',

  // ---------- 6 · Glossary (scripts/glosario.js sorts it by language) ----------
  'entender-ia.glosario.titulo': 'Glossary',
  'entender-ia.glosario.intro': 'The words of AI, explained in one sentence.',
  'entender-ia.glosario.explicado': 'We explain it in: {0}',
  'entender-ia.glosario.algoritmo.termino': 'Algorithm',
  'entender-ia.glosario.algoritmo.definicion':
    'A series of ordered steps to solve a task, like a recipe. AI also uses algorithms, but it learns part of what it does from examples.',
  'entender-ia.glosario.algoritmo.ejemplo': 'Example: the steps your phone follows to sort your photos by date.',
  'entender-ia.glosario.aprendizaje.termino': '{0}',
  'entender-ia.glosario.aprendizaje.definicion':
    'The way AI learns: from many examples, without anyone explaining each step.',
  'entender-ia.glosario.aprendizaje.ejemplo':
    'Example: a spam filter learns from thousands of emails that other people have already marked.',
  'entender-ia.glosario.profundo.termino': '{0}',
  'entender-ia.glosario.profundo.definicion':
    'A form of machine learning that uses neural networks with many layers. It is the basis of almost all of today’s AI, from the kind that recognizes voices and images to the kind that writes text.',
  'entender-ia.glosario.profundo.ejemplo':
    'Example: your phone’s dictation, which understands what you say even when there is noise.',
  'entender-ia.glosario.generativa.termino': 'Generative AI',
  'entender-ia.glosario.generativa.definicion':
    'AI that creates new content from what you ask it for: text, images, audio or video.',
  'entender-ia.glosario.generativa.ejemplo': 'Example: asking it for a draft letter or an image for a poster.',
  'entender-ia.glosario.ia.termino': 'Artificial intelligence (AI)',
  'entender-ia.glosario.ia.definicion':
    'A technology that learns from a huge number of examples to do tasks and gives the answer that seems most likely. It does not think or understand like a person.',
  'entender-ia.glosario.ia.ejemplo': 'Example: the phone keyboard that suggests the next word.',
  'entender-ia.glosario.modelo.termino': 'Model',
  'entender-ia.glosario.modelo.definicion': 'What AI has learned during training and then uses to answer.',
  'entender-ia.glosario.modelo.ejemplo':
    'Example: what lets your phone recognize your face even when you wear glasses.',
  'entender-ia.glosario.red.termino': 'Neural network',
  'entender-ia.glosario.red.definicion':
    'A model made of many connected calculation units arranged in layers, loosely inspired by the neurons in the brain. During training, the strength of each connection is adjusted.',
  'entender-ia.glosario.red.ejemplo': 'Example: the network that recognizes your face to unlock your phone.',
  'entender-ia.glosario.sistema.termino': 'AI system',
  'entender-ia.glosario.sistema.definicion':
    'What European law calls a machine or program that works with some autonomy and, from the input it receives, generates outputs such as predictions, content, recommendations or decisions.',
  'entender-ia.glosario.sistema.ejemplo': 'Example: a program that sorts the applications that arrive at an office.',
  'entender-ia.glosario.datos-entrenamiento.termino': 'Training data',
  'entender-ia.glosario.datos-entrenamiento.definicion':
    'The specific examples a model learned from. If they contain errors or prejudices, the model inherits them.',
  'entender-ia.glosario.datos-entrenamiento.ejemplo':
    'Example: twenty years of hiring records used to teach an AI that helps screen job applicants.',
  'entender-ia.glosario.entrenamiento.termino': 'Training',
  'entender-ia.glosario.entrenamiento.definicion':
    'The phase in which AI looks at a huge number of examples and learns what repeats in them.',
  'entender-ia.glosario.entrenamiento.ejemplo':
    'Example: before it reaches your inbox, the spam filter has already seen thousands of messages.',
  'entender-ia.glosario.fecha-corte.termino': '{0}',
  'entender-ia.glosario.fecha-corte.definicion':
    'The point up to which the training texts were gathered. The model does not know what happened after it, unless it consults current sources.',
  'entender-ia.glosario.fecha-corte.ejemplo':
    'Example: a rule that changed recently and that the assistant quotes in its old version.',
  'entender-ia.glosario.multimodal.termino': 'Multimodal AI',
  'entender-ia.glosario.multimodal.definicion':
    'AI that works with several kinds of information at once: text, images, sound or video.',
  'entender-ia.glosario.multimodal.ejemplo':
    'Example: you give it a photo of an invoice and it summarizes what it says.',
  'entender-ia.glosario.lenguaje.termino': 'Language model ({0})',
  'entender-ia.glosario.lenguaje.definicion':
    'Generative AI that works with text: it works out which word is most likely to come next and, that way, writes word by word.',
  'entender-ia.glosario.lenguaje.ejemplo': 'Example: what sits behind an assistant that drafts an email.',
  'entender-ia.glosario.parametros.termino': 'Parameters',
  'entender-ia.glosario.parametros.definicion':
    'The internal values a model adjusts during training and that store what it has learned. Today’s language models have billions of them.',
  'entender-ia.glosario.parametros.ejemplo':
    'Example: if a news story says a model has “70 billion parameters,” it is talking about its size.',
  'entender-ia.glosario.token.termino': 'Token',
  'entender-ia.glosario.token.definicion':
    'A piece of text that a language model works with: a word, part of a word or a punctuation mark. It reads and writes token by token, and many services measure usage in tokens.',
  'entender-ia.glosario.token.ejemplo':
    'Example: a long word, such as “intelligence,” can take up two or three tokens.',
  'entender-ia.glosario.contexto.termino': 'Context (context window)',
  'entender-ia.glosario.contexto.definicion':
    'What AI takes into account in a conversation: what you have written, the documents you give it and its earlier answers. It has a limit, the context window: if something falls outside it, the AI does not “remember” it.',
  'entender-ia.glosario.contexto.ejemplo':
    'Example: in a very long conversation, the assistant may not take into account what you told it at the start.',
  'entender-ia.glosario.agente.termino': 'AI agent',
  'entender-ia.glosario.agente.definicion':
    'An AI assistant that, besides answering, carries out multi-step tasks on its own: searching for information, using other programs or filling in forms. It calls for even closer supervision.',
  'entender-ia.glosario.agente.ejemplo':
    'Example: an agent that searches for flights, compares prices and prepares the booking for you to confirm.',
  'entender-ia.glosario.asistente.termino': 'AI assistant ({0})',
  'entender-ia.glosario.asistente.definicion':
    'A service you talk to in writing or out loud, and that answers you using generative AI.',
  'entender-ia.glosario.asistente.ejemplo':
    'Example: a website chat that helps you draft an email or summarize a document.',
  'entender-ia.glosario.respuesta.termino': '{0} (answer or result)',
  'entender-ia.glosario.respuesta.definicion':
    'What AI gives you back: a text, an image, a classification or a figure. Review it before you use it.',
  'entender-ia.glosario.respuesta.ejemplo': 'Example: the summary the assistant gives you after your prompt.',
  'entender-ia.glosario.instruccion.termino': '{0} (instruction)',
  'entender-ia.glosario.instruccion.definicion':
    'What you write or say to ask generative AI for something. It is its starting point.',
  'entender-ia.glosario.instruccion.ejemplo':
    'Example: “Summarize these minutes in five points for a colleague who could not attend.”',
  'entender-ia.glosario.alfabetizacion.termino': 'AI literacy',
  'entender-ia.glosario.alfabetizacion.definicion':
    'The basic knowledge needed to use AI with good judgment: what it does, how it learns, what precautions it calls for and what risks it carries. European law sets it out in its Article 4.',
  'entender-ia.glosario.alfabetizacion.ejemplo':
    'Example: knowing that an assistant can make up a figure and that it is worth checking before you use it.',
  'entender-ia.glosario.alucinacion.termino': 'Hallucination',
  'entender-ia.glosario.alucinacion.definicion':
    'A fact, quote, rule or reference that AI presents as real but is made up. It is less and less common, but it still happens, and AI states it in the same confident tone.',
  'entender-ia.glosario.alucinacion.ejemplo': 'Example: a law number, perfectly formatted, that does not exist.',
  'entender-ia.glosario.decision.termino': 'Automated decision',
  'entender-ia.glosario.decision.definicion':
    'A decision made by a system without a person taking part. If it significantly affects you, data protection law gives you rights, such as asking for a person to step in.',
  'entender-ia.glosario.decision.ejemplo':
    'Example: an application rejected solely on the basis of a program’s calculation.',
  'entender-ia.glosario.deepfake.termino': 'Deepfake',
  'entender-ia.glosario.deepfake.definicion': 'A fake image, video or audio made with AI that looks real.',
  'entender-ia.glosario.deepfake.ejemplo':
    'Example: an audio message in your boss’s voice asking you for an urgent payment. If in doubt, confirm it another way.',
  'entender-ia.glosario.uso-general.termino': 'General-purpose AI',
  'entender-ia.glosario.uso-general.definicion':
    'An AI model that can be used for very different tasks, such as large language models, and on which many assistants are built. European law sets specific obligations for those who create them.',
  'entender-ia.glosario.uso-general.ejemplo':
    'Example: a single model that translates, summarizes, writes code and answers questions.',
  'entender-ia.glosario.reglamento.termino': 'EU Artificial Intelligence Act ({0})',
  'entender-ia.glosario.reglamento.definicion':
    'The European Union’s law on artificial intelligence (Regulation 2024/1689). It sets stricter conditions for high-risk uses and asks the organizations that build or use AI to help their staff understand it.',
  'entender-ia.glosario.reglamento.ejemplo': 'Example: an AI that helps screen job applicants is considered high-risk.',
  'entender-ia.glosario.sesgo.termino': 'Algorithmic bias',
  'entender-ia.glosario.sesgo.definicion':
    'An unfair leaning that an AI system inherits from its data or its design and repeats in its answers or decisions.',
  'entender-ia.glosario.sesgo.ejemplo': 'Example: linking certain professions more with men than with women.',
  'entender-ia.glosario.supervision.termino': 'Human oversight',
  'entender-ia.glosario.supervision.definicion':
    'A person monitoring what AI does, able to correct it and with the final word. European law requires it for high-risk systems.',
  'entender-ia.glosario.supervision.ejemplo':
    'Example: a person reviews the applicants the AI has screened out before deciding.',

  // ---------- 7 · Challenge (scripts/desafio-ia.js): fixed texts, the script and the twelve situations ----------
  'entender-ia.desafio.titulo': 'How much do you know about AI?',
  'entender-ia.desafio.intro':
    'Twelve situations to test what you have read. Tap the answer that seems best to you and you will see why it is or is not correct. There is no time limit and nothing is saved.',
  'entender-ia.desafio.ver-respuesta': 'See the answer',
  'entender-ia.desafio.progreso': 'Question {numero} of {total}',
  'entender-ia.desafio.siguiente': 'Next question',
  'entender-ia.desafio.ver-resultado': 'See your result',
  'entender-ia.desafio.correcto': 'Correct.',
  'entender-ia.desafio.incorrecto': 'Not correct.',
  'entender-ia.desafio.marca.correcta': 'Correct',
  'entender-ia.desafio.marca.incorrecta': 'Incorrect',
  'entender-ia.desafio.marca.tuya': 'Your answer',
  'entender-ia.desafio.resultado.titulo': 'Your result',
  'entender-ia.desafio.resultado': '{aciertos} of {total}',
  'entender-ia.desafio.todas': 'You got them all right. You have a solid foundation for using AI with good judgment.',
  'entender-ia.desafio.bien': 'Good result. If you want to sharpen it, you can reread:',
  'entender-ia.desafio.repasar': 'These parts of the guide are worth reading again:',
  'entender-ia.desafio.cuenta.una': '(1 question)',
  'entender-ia.desafio.cuenta.varias': '({n} questions)',
  'entender-ia.desafio.repetir': 'Start over',
  'entender-ia.desafio.1.pregunta': 'Is this AI? Your phone unlocks when it recognizes your face.',
  'entender-ia.desafio.1.a': 'Yes: it learned to recognize faces by looking at a huge number of photos.',
  'entender-ia.desafio.1.a.porque':
    'It recognizes your face in different light or with glasses because it learned from a huge number of examples of faces.',
  'entender-ia.desafio.1.b': 'No: it is a sensor, like a light switch.',
  'entender-ia.desafio.1.b.porque':
    'A switch does not recognize anything. The phone learned to tell faces apart from many examples.',
  'entender-ia.desafio.1.c': 'It is only AI if the phone is connected to the internet.',
  'entender-ia.desafio.1.c.porque': 'Many kinds of AI run inside the device itself, offline.',
  'entender-ia.desafio.2.pregunta': 'Is this AI? An alarm clock.',
  'entender-ia.desafio.2.a': 'Yes, because it goes off on its own every morning.',
  'entender-ia.desafio.2.a.porque':
    'Doing something on its own is not enough. The alarm does not learn from examples: it goes off at the time you set.',
  'entender-ia.desafio.2.b': 'No: it goes off at the time you set and learns nothing.',
  'entender-ia.desafio.2.b.porque':
    'It always does the same thing. It does not look for similarities or improve with examples.',
  'entender-ia.desafio.2.c': 'Yes, if it is the alarm on your phone.',
  'entender-ia.desafio.2.c.porque':
    'Being on a phone does not make it AI. Phones use AI in some features, not all of them.',
  'entender-ia.desafio.3.pregunta': 'An AI assistant answers you with great confidence. What does that mean?',
  'entender-ia.desafio.3.a': 'That it knows what it says is true.',
  'entender-ia.desafio.3.a.porque':
    'AI does not know whether something is true. It sounds just as sure when it is right as when it is wrong.',
  'entender-ia.desafio.3.b': 'That an expert has reviewed the answer.',
  'entender-ia.desafio.3.b.porque': 'Nobody reviews it before you read it. That review is up to you.',
  'entender-ia.desafio.3.c': 'That it has given the answer that seems most likely to it.',
  'entender-ia.desafio.3.c.porque':
    'It looks for similarities with what it has seen and gives the most likely answer, which may not be the true one.',
  'entender-ia.desafio.4.pregunta':
    'A genuine notice from your city council about a “free workshop” ends up in your spam folder. Why?',
  'entender-ia.desafio.4.a': 'It looks like the spam the filter saw while it was learning.',
  'entender-ia.desafio.4.a.porque':
    '“Free” came up a lot in spam, and the filter trusts that similarity. That is why it is worth checking that folder.',
  'entender-ia.desafio.4.b': 'The filter is broken.',
  'entender-ia.desafio.4.b.porque':
    'It works as it should: it decides by similarity, and similarities can be misleading.',
  'entender-ia.desafio.4.c': 'Someone at the email provider read it and set it aside.',
  'entender-ia.desafio.4.c.porque': 'Nobody reads your email to filter it. The AI decides based on what it learned.',
  'entender-ia.desafio.5.pregunta':
    'An AI sorts the applications that come into your office. It learned only from typed applications. Today a handwritten one arrives. What is most likely?',
  'entender-ia.desafio.5.a': 'That it sorts it as well as the others.',
  'entender-ia.desafio.5.a.porque':
    'It only handles well what looks like its examples, and a handwritten application is something it has not seen.',
  'entender-ia.desafio.5.b': 'That it warns you it cannot read it.',
  'entender-ia.desafio.5.b.porque': 'Usually it gives no warning: it still gives its most likely answer.',
  'entender-ia.desafio.5.c': 'That it makes more mistakes with it.',
  'entender-ia.desafio.5.c.porque':
    'AI is only as good as its examples. Faced with a case unlike the ones it saw, it fails more often.',
  'entender-ia.desafio.6.pregunta':
    'You ask an AI assistant for an email to a customer and it writes “Your order will arrive on Thursday.” You did not give it any date. Where does “Thursday” come from?',
  'entender-ia.desafio.6.a': 'From your company’s orders, which the assistant checks on its own.',
  'entender-ia.desafio.6.a.porque': 'It could only know if you gave it that information. You did not.',
  'entender-ia.desafio.6.b': 'It is the continuation that seemed most likely to it.',
  'entender-ia.desafio.6.b.porque':
    'It has completed the sentence with something that sounds right. You need to check the date or remove it.',
  'entender-ia.desafio.6.c': 'The assistant knows how long deliveries take.',
  'entender-ia.desafio.6.c.porque':
    'It knows nothing about your order: it imitates how these emails are usually written.',
  'entender-ia.desafio.7.pregunta':
    'You want to summarize the minutes of a meeting for a colleague who could not attend. Which prompt works best?',
  'entender-ia.desafio.7.a':
    '“Summarize these minutes in five points for a colleague who was not there. Say who is doing each task and by when.”',
  'entender-ia.desafio.7.a.porque':
    'It explains who the summary is for and what it should include. With more context, the answer fits better.',
  'entender-ia.desafio.7.b': '“Summarize this.”',
  'entender-ia.desafio.7.b.porque': 'It is too brief. Without context, the AI does not know what matters to you.',
  'entender-ia.desafio.7.c': '“Make it perfect and error-free.”',
  'entender-ia.desafio.7.c.porque': 'Asking for it does not guarantee it. What improves the answer is context.',
  'entender-ia.desafio.8.pregunta':
    'A colleague uses an AI assistant to summarize the minutes of a meeting. What should she check before sending the summary?',
  'entender-ia.desafio.8.a': 'That it has no spelling mistakes.',
  'entender-ia.desafio.8.a.porque': 'It usually writes without spelling mistakes. The risk lies in the content.',
  'entender-ia.desafio.8.b': 'Nothing, if the summary sounds clear and confident.',
  'entender-ia.desafio.8.b.porque': 'A confident tone guarantees nothing: it sounds the same when it is wrong.',
  'entender-ia.desafio.8.c': 'That the names, dates and agreements match the original minutes.',
  'entender-ia.desafio.8.c.porque':
    'It can turn a proposal into an agreement or make something up. It has to be compared with the original.',
  'entender-ia.desafio.9.pregunta':
    'An AI that helps screen job applicants learned from twenty years of hiring in which almost all management positions went to men. What is the risk?',
  'entender-ia.desafio.9.a': 'None, because the data are real.',
  'entender-ia.desafio.9.a.porque':
    'Being real does not make them fair. If the past was unbalanced, AI learns that imbalance.',
  'entender-ia.desafio.9.b': 'That it repeats that imbalance and favors men.',
  'entender-ia.desafio.9.b.porque':
    'That is bias: AI inherits the leanings of its examples. This is why human oversight is needed.',
  'entender-ia.desafio.9.c': 'That it takes longer to decide.',
  'entender-ia.desafio.9.c.porque': 'The problem is not speed, but that it repeats an unfair leaning.',
  'entender-ia.desafio.10.pregunta':
    'Lucía asks an AI assistant to help her reply to an upset customer. What should she not write?',
  'entender-ia.desafio.10.a': 'That the order is a week late.',
  'entender-ia.desafio.10.a.porque': 'That context helps and does not identify anyone.',
  'entender-ia.desafio.10.b': 'That she wants a friendly, formal tone.',
  'entender-ia.desafio.10.b.porque': 'Stating the tone improves the answer.',
  'entender-ia.desafio.10.c': 'The customer’s full name, address and ID number.',
  'entender-ia.desafio.10.c.porque':
    'Personal data should not leave where they are. Lucía adds them herself at the end, in her email.',
  'entender-ia.desafio.11.pregunta':
    'You work at a reception desk. In Lightkeeper you see that “booking appointments” is one of your tasks most exposed to AI. What does that mean?',
  'entender-ia.desafio.11.a': 'That AI could do part of that task or change how it is done.',
  'entender-ia.desafio.11.a.porque': 'It is information to help you decide, not a verdict.',
  'entender-ia.desafio.11.b': 'That your job is going to disappear.',
  'entender-ia.desafio.11.b.porque': 'Exposure is about tasks, not jobs, and it does not say what will happen.',
  'entender-ia.desafio.11.c': 'That you no longer need to know how to do that task.',
  'entender-ia.desafio.11.c.porque': 'Quite the opposite: knowing it well helps you review what AI suggests.',
  'entender-ia.desafio.12.pregunta':
    'In a meeting someone says: “Improve the prompt and review the output.” What do they mean?',
  'entender-ia.desafio.12.a': 'That you should update the program and reinstall it.',
  'entender-ia.desafio.12.a.porque':
    'There is nothing to install. They are the words for the instruction you give and the answer you get.',
  'entender-ia.desafio.12.b': 'That you should improve what you ask AI for and review what it gives you back.',
  'entender-ia.desafio.12.b.porque':
    'The prompt is the instruction you give it, and the output is its answer. Asking well and reviewing are up to you.',
  'entender-ia.desafio.12.c': 'That you should replace the AI assistant with a better one.',
  'entender-ia.desafio.12.c.porque':
    'There is no need to change tools: it refers to what you ask for and what you get back.',

  // ---------- References with their own text ----------
  'entender-ia.referencias.titulo': 'References',
  'entender-ia.referencia.1': 'Russell, S. and Norvig, P. (2021). {0}, 4th ed. Pearson. Chapters 19 to 21.',
  'entender-ia.referencia.3':
    'Gmyrek, P., Berg, J. and Bescond, D. (2023). {0}. ILO Working Paper 96. Geneva: International Labour Organization. {1}',
  'entender-ia.referencia.5':
    'Regulation (EU) 2024/1689 of the European Parliament and of the Council of 13 June 2024 laying down harmonised rules on artificial intelligence (Artificial Intelligence Act). Official Journal of the European Union, L series, 12 July 2024. Articles 3.1, 4, 14 and 113. {0} Articles 4 and 113 are quoted as worded by Regulation (EU) 2026/1744 of 8 July 2026 (Official Journal of the European Union, L series, 24 July 2026). {1}',
  'entender-ia.referencia.6':
    'University of Helsinki and MinnaLearn. {0} (online course, version for Spain), chapter 1.1. {1}',
  'entender-ia.referencia.7': 'Maldita.es (June 24, 2025). {0}. {1}',
  'entender-ia.referencia.8': 'España Digital (January 27, 2026). {0}. {1}',
};
