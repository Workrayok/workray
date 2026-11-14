// Textos del Keeper, la capa d'IA generativa del recorregut: el seu estat, el permís de núvol, el que ha entès, les
// tasques que proposa i el panell de l'informe.
/** @type {Readonly<Record<string, string>>} */
export const TEXTOS_KEEPER = {
  'keeper.status.name': 'Estat del Keeper',
  'keeper.status.device': 'El Keeper està a punt en aquest dispositiu',
  'keeper.status.cloud': 'El Keeper està a punt · Gemini al núvol',
  'keeper.status.download': 'Baixar el model per a aquest dispositiu',
  'keeper.status.downloading': 'Baixant el model per a aquest dispositiu · {percent} %',
  'keeper.status.download-failed': 'No s’ha pogut baixar el model per a aquest dispositiu. Pots tornar-ho a provar.',
  'keeper.status.allow': 'El Keeper està apagat · permetre el núvol',
  'keeper.status.withdraw': 'Retirar el permís de núvol',
  'keeper.consent.title': 'Permets que el Keeper faci servir el núvol?',
  'keeper.consent.what':
    'El Keeper treballa en aquest dispositiu quan el teu navegador ofereix un model. Quan no pot, i per als documents llargs com el resum complet, necessita el núvol. Amb el teu permís, el que escrius sobre la teva feina i els fets del teu informe sobre els quals preguntes s’envien a Gemini, de Google, a través de Firebase AI Logic.',
  'keeper.consent.clean':
    'Abans d’enviar res, Lightkeeper treu les dades personals que reconeix: correus, telèfons, documents d’identitat i similars.',
  'keeper.consent.rest':
    'No s’envia res a Google fins que ho permets, i no s’envia res a cap servidor de Lightkeeper. Pots retirar aquest permís quan vulguis, amb «Retirar el permís de núvol», al costat de l’estat del Keeper. Sense el Keeper, el recorregut complet es pot fer a mà.',
  'keeper.consent.allow': 'Permetre el núvol',
  'keeper.consent.decline': 'Ara no',
  'keeper.source.device': 'En aquest dispositiu',
  'keeper.source.cloud': 'Gemini al núvol',
  'keeper.understood.reading': 'El Keeper està llegint el que has escrit…',
  'keeper.understood.title': 'El que he entès',
  'keeper.understood.occupation': 'Ocupació',
  'keeper.understood.workplace': 'Lloc de treball',
  'keeper.understood.tasks': 'Tasques',
  'keeper.understood.engine': 'Veure els termes oficials en castellà que rep el motor',
  'keeper.understood.confirm': 'És correcte',
  'keeper.understood.rephrase': 'Ho explico d’una altra manera',
  'keeper.understood.rephrase-reply': 'Explica-m’ho una altra vegada, amb les teves paraules.',
  'keeper.tasks.suggested': 'Proposada pel Keeper',
  'keeper.tasks.marked-one': 'El Keeper ha marcat una tasca que vas esmentar. Conserva-la si és teva o desmarca-la.',
  'keeper.tasks.marked-many':
    'El Keeper ha marcat {count} tasques que vas esmentar. Conserva les que són teves i desmarca les altres.',
  'keeper.panel.title': 'Pregunta al Keeper',
  'keeper.panel.lead':
    'El Keeper explica el teu informe amb paraules planeres. Es pot equivocar: les dades de l’informe surten de fonts oficials i el Keeper només les explica.',
  'keeper.panel.explain': 'Explicar el meu informe',
  'keeper.panel.briefing': 'Resum complet',
  'keeper.panel.briefing.note': 'El resum complet és un document llarg i s’escriu al núvol.',
  'keeper.panel.question.1': 'Quines de les meves tasques estan més exposades a la IA?',
  'keeper.panel.question.2': 'Com està el mercat laboral de la meva ocupació?',
  'keeper.panel.question.3': 'Què hauria de mirar primer?',
  'keeper.panel.ask.label': 'La teva pregunta sobre l’informe',
  'keeper.panel.ask.placeholder': 'Pregunta sobre el teu informe',
  'keeper.panel.ask.send': 'Preguntar',
  'keeper.panel.answers': 'Respostes del Keeper',
  'keeper.panel.thinking': 'El Keeper està pensant…',
  'keeper.off.no-model': 'El model del Keeper encara no és en aquest dispositiu, així que aquí no pot respondre.',
  'keeper.off.needs-consent': 'Això necessita el núvol, i el Keeper no té el teu permís per fer-lo servir.',
  'keeper.off.not-configured':
    'El núvol no està configurat en aquesta còpia de Lightkeeper, així que el Keeper no ho pot fer aquí.',
  'keeper.off.offline':
    'No hi ha connexió, així que el Keeper no arriba al núvol. Torna-ho a provar quan la recuperis.',
  'keeper.off.disabled': 'El servei de núvol del Keeper està apagat per ara. Torna-ho a provar més tard.',
  'keeper.off.too-long': 'Això és massa llarg per al model del dispositiu. Només es pot fer al núvol.',
  'keeper.off.failed': 'El Keeper no ha pogut respondre. Torna-ho a provar.',
};
