// Revisión por ID y literal de las 23 afirmaciones de entrada de las 16 fichas observadas.
/** @type {Readonly<Record<string,import('./requisitos-editoriales.js').Decision>>} */
export const REVISION_AMPLIADA = Object.freeze({
  '["claude-academy:claude-101","claude-101-requisito-1"]': {
    tipo: 'condicion',
    evidenciaSha256: 'c81650b8d6ff02145d9b3cf20348123c3e057f21bd1ac19d06590b91e21c0576',
    literal: 'A Claude account on any plan (Free, Pro, Max, Team, or Enterprise)',
    resumen: {
      es: 'Tener una cuenta de Claude en cualquiera de sus planes, incluido el gratuito.',
      ca: 'Tenir un compte de Claude en qualsevol dels seus plans, inclòs el gratuït.',
      en: 'Have a Claude account on any of its plans, including the free one.',
    },
    razon: {
      es: 'Condición específica publicada; el resumen conserva su alcance.',
      ca: 'Condició específica publicada; el resum en conserva l’abast.',
      en: 'A specific published condition; the summary keeps its scope.',
    },
  },
  '["claude-academy:claude-101","claude-101-requisito-2"]': {
    tipo: 'descripcion',
    evidenciaSha256: 'c81650b8d6ff02145d9b3cf20348123c3e057f21bd1ac19d06590b91e21c0576',
    literal: 'No prior experience with Claude or other AI assistants needed',
    razon: {
      es: 'Información de acceso, descripción o recomendación; no añade una barrera obligatoria al curso.',
      ca: 'Informació d’accés, descripció o recomanació; no afegeix una barrera obligatòria al curs.',
      en: 'Access information, a description or a recommendation; it does not add a mandatory barrier to the course.',
    },
  },
  '["claude-academy:claude-101","claude-101-requisito-3"]': {
    tipo: 'informacion-general',
    evidenciaSha256: 'c81650b8d6ff02145d9b3cf20348123c3e057f21bd1ac19d06590b91e21c0576',
    literal:
      'A few features covered here require a paid plan to try hands-on: Cowork and Research (Pro, Max, Team, and Enterprise plans) and Enterprise Search (Team and Enterprise plans). On Team and Enterprise, your admin controls whether designs, decks, and documents are available. Each lesson notes where this applies.',
    razon: {
      es: 'Información de acceso, descripción o recomendación; no añade una barrera obligatoria al curso.',
      ca: 'Informació d’accés, descripció o recomanació; no afegeix una barrera obligatòria al curs.',
      en: 'Access information, a description or a recommendation; it does not add a mandatory barrier to the course.',
    },
  },
  '["claude-academy:claude-101","academy-inscripcion-progreso-1"]': {
    tipo: 'informacion-general',
    evidenciaSha256: '02cb110d617e9017aef8154de55fca5aefe51e73a34dedb48253d16301f44dc9',
    literal:
      'Enrollment and progress: a free Claude account saves course progress and enables completion badges. This does not establish a login requirement for reading all material.',
    razon: {
      es: 'Información de acceso, descripción o recomendación; no añade una barrera obligatoria al curso.',
      ca: 'Informació d’accés, descripció o recomanació; no afegeix una barrera obligatòria al curs.',
      en: 'Access information, a description or a recommendation; it does not add a mandatory barrier to the course.',
    },
  },
  '["claude-academy:introduction-to-claude-tag","introduction-to-claude-tag-requisito-1"]': {
    tipo: 'condicion',
    evidenciaSha256: 'b1429a3f2cdb7d68da84e0c75b24edcdc68a2a84e86925f9b2dc610e46a71544',
    literal: "Claude Tag is installed in your team's workspace, so it can join channels there.",
    resumen: {
      es: 'Claude Tag debe estar instalado en el espacio de trabajo de tu equipo.',
      ca: 'Claude Tag ha d’estar instal·lat a l’espai de treball del teu equip.',
      en: 'Claude Tag must be installed in your team’s workspace.',
    },
    razon: {
      es: 'Condición específica publicada; el resumen conserva su alcance.',
      ca: 'Condició específica publicada; el resum en conserva l’abast.',
      en: 'A specific published condition; the summary keeps its scope.',
    },
  },
  '["claude-academy:introduction-to-claude-tag","introduction-to-claude-tag-requisito-2"]': {
    tipo: 'condicion',
    evidenciaSha256: 'b1429a3f2cdb7d68da84e0c75b24edcdc68a2a84e86925f9b2dc610e46a71544',
    literal:
      'You have access to Claude Tag in one or more channels. Some organizations limit it to certain roles(opens in new tab), so if tagging it returns an access message, ask your admin.',
    resumen: {
      es: 'Tener acceso a Claude Tag en uno o más canales; puede depender del permiso de tu organización.',
      ca: 'Tenir accés a Claude Tag en un o més canals; pot dependre del permís de la teva organització.',
      en: 'Have access to Claude Tag in one or more channels; this may depend on your organization’s permission.',
    },
    razon: {
      es: 'Condición específica publicada; el resumen conserva su alcance.',
      ca: 'Condició específica publicada; el resum en conserva l’abast.',
      en: 'A specific published condition; the summary keeps its scope.',
    },
  },
  '["claude-academy:introduction-to-claude-tag","introduction-to-claude-tag-requisito-3"]': {
    tipo: 'descripcion',
    evidenciaSha256: 'b1429a3f2cdb7d68da84e0c75b24edcdc68a2a84e86925f9b2dc610e46a71544',
    literal: 'Helpful, not required: you have used Claude in a chat.',
    razon: {
      es: 'Información de acceso, descripción o recomendación; no añade una barrera obligatoria al curso.',
      ca: 'Informació d’accés, descripció o recomanació; no afegeix una barrera obligatòria al curs.',
      en: 'Access information, a description or a recommendation; it does not add a mandatory barrier to the course.',
    },
  },
  '["claude-academy:introduction-to-claude-tag","academy-inscripcion-progreso-1"]': {
    tipo: 'informacion-general',
    evidenciaSha256: '02cb110d617e9017aef8154de55fca5aefe51e73a34dedb48253d16301f44dc9',
    literal:
      'Enrollment and progress: a free Claude account saves course progress and enables completion badges. This does not establish a login requirement for reading all material.',
    razon: {
      es: 'Información de acceso, descripción o recomendación; no añade una barrera obligatoria al curso.',
      ca: 'Informació d’accés, descripció o recomanació; no afegeix una barrera obligatòria al curs.',
      en: 'Access information, a description or a recommendation; it does not add a mandatory barrier to the course.',
    },
  },
  '["claude-academy:ai-capabilities-and-limitations","claude-academy-ai-capabilities-and-limitations-requisito-1"]': {
    tipo: 'descripcion',
    evidenciaSha256: 'fbc419851ab477247e0ee796248fa73487d675a4aeca0920e7e786191aca98d9',
    literal:
      "None. This course assumes no technical background and no prior experience with AI tools. If you've already completed AI Fluency: Framework & Foundations, you'll recognize where each property connects to the 4Ds — but it's not required.",
    razon: {
      es: 'Información de acceso, descripción o recomendación; no añade una barrera obligatoria al curso.',
      ca: 'Informació d’accés, descripció o recomanació; no afegeix una barrera obligatòria al curs.',
      en: 'Access information, a description or a recommendation; it does not add a mandatory barrier to the course.',
    },
  },
  '["claude-academy:ai-capabilities-and-limitations","academy-inscripcion-progreso-1"]': {
    tipo: 'informacion-general',
    evidenciaSha256: '02cb110d617e9017aef8154de55fca5aefe51e73a34dedb48253d16301f44dc9',
    literal:
      'Enrollment and progress: a free Claude account saves course progress and enables completion badges. This does not establish a login requirement for reading all material.',
    razon: {
      es: 'Información de acceso, descripción o recomendación; no añade una barrera obligatoria al curso.',
      ca: 'Informació d’accés, descripció o recomanació; no afegeix una barrera obligatòria al curs.',
      en: 'Access information, a description or a recommendation; it does not add a mandatory barrier to the course.',
    },
  },
  '["claude-academy:ai-native-sdlc-playbook","claude-academy-ai-native-sdlc-playbook-requisito-1"]': {
    tipo: 'informacion-general',
    evidenciaSha256: '9032c8b836fcbe049f0052b2d9485ef1dc56110d932f2e9c94def1b01ef4856d',
    literal:
      'To run the plays, you should be comfortable working in Claude Code day to day, and have a Git repository and CI pipeline you are allowed to change. Each play names its own prerequisites under Getting started, and several have none.',
    resumen: {
      es: 'Para ejecutar las prácticas: manejar Claude Code habitualmente y disponer de un repositorio Git y un entorno de integración continua que puedas modificar. Cada práctica concreta sus condiciones.',
      ca: 'Per executar les pràctiques: fer servir Claude Code habitualment i disposar d’un repositori Git i un entorn d’integració contínua que puguis modificar. Cada pràctica concreta les condicions.',
      en: 'To do the exercises: use Claude Code regularly and have a Git repository and a continuous integration setup that you can change. Each exercise states its own conditions.',
    },
    razon: {
      es: 'Condición específica publicada; el resumen conserva su alcance.',
      ca: 'Condició específica publicada; el resum en conserva l’abast.',
      en: 'A specific published condition; the summary keeps its scope.',
    },
  },
  '["claude-academy:ai-native-sdlc-playbook","academy-inscripcion-progreso-1"]': {
    tipo: 'informacion-general',
    evidenciaSha256: '02cb110d617e9017aef8154de55fca5aefe51e73a34dedb48253d16301f44dc9',
    literal:
      'Enrollment and progress: a free Claude account saves course progress and enables completion badges. This does not establish a login requirement for reading all material.',
    razon: {
      es: 'Información de acceso, descripción o recomendación; no añade una barrera obligatoria al curso.',
      ca: 'Informació d’accés, descripció o recomanació; no afegeix una barrera obligatòria al curs.',
      en: 'Access information, a description or a recommendation; it does not add a mandatory barrier to the course.',
    },
  },
  '["claude-academy:claude-code-101","claude-academy-claude-code-101-requisito-1"]': {
    tipo: 'condicion',
    evidenciaSha256: 'edfa306b399fde4e78ce1324e8498b4a4158cb76b4c67007993f6bda21c3bd44',
    literal:
      "Basic familiarity with a code editor and the command line. You'll also need a Claude account (Pro, Max, Team, or Enterprise) or an API key. No prior experience with AI tools is assumed.",
    resumen: {
      es: 'Conocer un editor de código y la línea de comandos. Para las prácticas, tener una cuenta de Claude Pro, Max, Team o Enterprise, o una clave de API. No exige experiencia previa con IA.',
      ca: 'Conèixer un editor de codi i la línia d’ordres. Per a les pràctiques, tenir un compte de Claude Pro, Max, Team o Enterprise, o una clau d’API. No exigeix experiència prèvia amb IA.',
      en: 'Know how to use a code editor and the command line. For the exercises, have a Claude Pro, Max, Team or Enterprise account, or an API key. No previous experience with AI is required.',
    },
    razon: {
      es: 'Condición específica publicada; el resumen conserva su alcance.',
      ca: 'Condició específica publicada; el resum en conserva l’abast.',
      en: 'A specific published condition; the summary keeps its scope.',
    },
  },
  '["claude-academy:claude-code-101","academy-inscripcion-progreso-1"]': {
    tipo: 'informacion-general',
    evidenciaSha256: '02cb110d617e9017aef8154de55fca5aefe51e73a34dedb48253d16301f44dc9',
    literal:
      'Enrollment and progress: a free Claude account saves course progress and enables completion badges. This does not establish a login requirement for reading all material.',
    razon: {
      es: 'Información de acceso, descripción o recomendación; no añade una barrera obligatoria al curso.',
      ca: 'Informació d’accés, descripció o recomanació; no afegeix una barrera obligatòria al curs.',
      en: 'Access information, a description or a recommendation; it does not add a mandatory barrier to the course.',
    },
  },
  '["claude-academy:claude-platform-101","claude-academy-claude-platform-101-requisito-1"]': {
    tipo: 'condicion',
    evidenciaSha256: '181d75013aff9d9955c12a854da70bcdb2a703959eceffd8db9519525b9ccfc0',
    literal:
      'Comfort reading and writing code in at least one language, plus basic command-line familiarity. Most demos use the Python SDK (anthropic, installed with pip). The lessons "Your first API call", "What is tool use?" and "Building with Claude Code" use the TypeScript SDK (@anthropic-ai/sdk) with Node and npm. You don\'t need to be an expert in either language, but you should be able to follow along and run a script. You\'ll need a Claude Console account and an API key from platform.claude.com. New accounts get a small amount of free credit to test the API. After that, you add credit under Settings > Billing. You don\'t need prior experience building with LLMs.',
    resumen: {
      es: 'Poder leer, escribir y ejecutar código y usar la línea de comandos. Para practicar, tener una cuenta de Claude Console y una clave de API; tras el crédito inicial, la API puede tener coste.',
      ca: 'Poder llegir, escriure i executar codi i fer servir la línia d’ordres. Per practicar, tenir un compte de Claude Console i una clau d’API; després del crèdit inicial, l’API pot tenir cost.',
      en: 'Be able to read, write and run code and use the command line. To practice, have a Claude Console account and an API key; after the starting credit, the API may have a cost.',
    },
    razon: {
      es: 'Condición específica publicada; el resumen conserva su alcance.',
      ca: 'Condició específica publicada; el resum en conserva l’abast.',
      en: 'A specific published condition; the summary keeps its scope.',
    },
  },
  '["claude-academy:claude-platform-101","academy-inscripcion-progreso-1"]': {
    tipo: 'informacion-general',
    evidenciaSha256: '02cb110d617e9017aef8154de55fca5aefe51e73a34dedb48253d16301f44dc9',
    literal:
      'Enrollment and progress: a free Claude account saves course progress and enables completion badges. This does not establish a login requirement for reading all material.',
    razon: {
      es: 'Información de acceso, descripción o recomendación; no añade una barrera obligatoria al curso.',
      ca: 'Informació d’accés, descripció o recomanació; no afegeix una barrera obligatòria al curs.',
      en: 'Access information, a description or a recommendation; it does not add a mandatory barrier to the course.',
    },
  },
  '["cibervoluntarios:material:9927659354","cibervoluntarios-material-9927659354-requisito-1"]': {
    tipo: 'descripcion',
    evidenciaSha256: '9e55efcc2f4fb2b1a868273b4acb994ebd94edb66905837289253762e289550b',
    literal:
      'Este curso te ayudará a ganar autonomía digital a través del uso de la inteligencia artificial. Aprenderás de forma sencilla cómo aprovechar herramientas como asistentes virtuales, traductores, correctores de texto o generadores de imágenes para comunicarte mejor, organizarte, crear contenidos y aprender a tu propio ritmo. También conocerás los riesgos de depender demasiado de estas tecnologías y cómo usarlas con seguridad, protegiendo tus datos y desarrollando un pensamiento crítico. No necesitas experiencia previa, solo un dispositivo con conexión a Internet y ganas de descubrir cómo la IA puede hacer tu día a día más fácil.',
    razon: {
      es: 'Información de acceso, descripción o recomendación; no añade una barrera obligatoria al curso.',
      ca: 'Informació d’accés, descripció o recomanació; no afegeix una barrera obligatòria al curs.',
      en: 'Access information, a description or a recommendation; it does not add a mandatory barrier to the course.',
    },
  },
  '["cibervoluntarios:material:9927659354","cibervoluntarios-material-9927659354-requisito-2"]': {
    tipo: 'informacion-general',
    evidenciaSha256: 'f577c44e3d031592b6e4fbbe0949599a58526ab18bb61ceab41b1cf51dbeabaa',
    literal:
      'Tus ganas de aprender y una conexión a Internet son lo único que necesitas para empezar a aprender. Puedes hacer el curso que más te interese desde casa, el autobús, la playa o la universidad',
    razon: {
      es: 'Información de acceso, descripción o recomendación; no añade una barrera obligatoria al curso.',
      ca: 'Informació d’accés, descripció o recomanació; no afegeix una barrera obligatòria al curs.',
      en: 'Access information, a description or a recommendation; it does not add a mandatory barrier to the course.',
    },
  },
  '["cibervoluntarios:material:10059787763","cibervoluntarios-material-10059787763-requisito-1"]': {
    tipo: 'condicion',
    evidenciaSha256: '9e55efcc2f4fb2b1a868273b4acb994ebd94edb66905837289253762e289550b',
    literal: 'Ya usas ChatGPT o Gemini de forma puntual y quieres pasar a un uso más estratégico.',
    resumen: {
      es: 'Haber usado ChatGPT o Gemini de forma puntual.',
      ca: 'Haver fet servir ChatGPT o Gemini puntualment.',
      en: 'Have used ChatGPT or Gemini now and then.',
    },
    razon: {
      es: 'Condición específica publicada; el resumen conserva su alcance.',
      ca: 'Condició específica publicada; el resum en conserva l’abast.',
      en: 'A specific published condition; the summary keeps its scope.',
    },
  },
  '["cibervoluntarios:material:10059787763","cibervoluntarios-material-10059787763-requisito-2"]': {
    tipo: 'informacion-general',
    evidenciaSha256: 'f577c44e3d031592b6e4fbbe0949599a58526ab18bb61ceab41b1cf51dbeabaa',
    literal:
      'Tus ganas de aprender y una conexión a Internet son lo único que necesitas para empezar a aprender. Puedes hacer el curso que más te interese desde casa, el autobús, la playa o la universidad',
    razon: {
      es: 'Información de acceso, descripción o recomendación; no añade una barrera obligatoria al curso.',
      ca: 'Informació d’accés, descripció o recomanació; no afegeix una barrera obligatòria al curs.',
      en: 'Access information, a description or a recommendation; it does not add a mandatory barrier to the course.',
    },
  },
  '["cibervoluntarios:material:10059787295","cibervoluntarios-material-10059787295-requisito-1"]': {
    tipo: 'informacion-general',
    evidenciaSha256: 'f577c44e3d031592b6e4fbbe0949599a58526ab18bb61ceab41b1cf51dbeabaa',
    literal:
      'Tus ganas de aprender y una conexión a Internet son lo único que necesitas para empezar a aprender. Puedes hacer el curso que más te interese desde casa, el autobús, la playa o la universidad',
    razon: {
      es: 'Información de acceso, descripción o recomendación; no añade una barrera obligatoria al curso.',
      ca: 'Informació d’accés, descripció o recomanació; no afegeix una barrera obligatòria al curs.',
      en: 'Access information, a description or a recommendation; it does not add a mandatory barrier to the course.',
    },
  },
  '["cibervoluntarios:material:10059787708","cibervoluntarios-material-10059787708-requisito-1"]': {
    tipo: 'condicion',
    evidenciaSha256: '9e55efcc2f4fb2b1a868273b4acb994ebd94edb66905837289253762e289550b',
    literal: 'Ya conoces lo básico sobre desinformación y buscas dar el salto a un análisis técnico y argumentable.',
    resumen: {
      es: 'Conocer las bases de la desinformación antes de pasar al análisis técnico.',
      ca: 'Conèixer les bases de la desinformació abans de passar a l’anàlisi tècnica.',
      en: 'Know the basics of disinformation before moving on to technical analysis.',
    },
    razon: {
      es: 'Condición específica publicada; el resumen conserva su alcance.',
      ca: 'Condició específica publicada; el resum en conserva l’abast.',
      en: 'A specific published condition; the summary keeps its scope.',
    },
  },
  '["cibervoluntarios:material:10059787708","cibervoluntarios-material-10059787708-requisito-2"]': {
    tipo: 'informacion-general',
    evidenciaSha256: 'f577c44e3d031592b6e4fbbe0949599a58526ab18bb61ceab41b1cf51dbeabaa',
    literal:
      'Tus ganas de aprender y una conexión a Internet son lo único que necesitas para empezar a aprender. Puedes hacer el curso que más te interese desde casa, el autobús, la playa o la universidad',
    razon: {
      es: 'Información de acceso, descripción o recomendación; no añade una barrera obligatoria al curso.',
      ca: 'Informació d’accés, descripció o recomanació; no afegeix una barrera obligatòria al curs.',
      en: 'Access information, a description or a recommendation; it does not add a mandatory barrier to the course.',
    },
  },
});
