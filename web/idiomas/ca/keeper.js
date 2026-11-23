// Textos del Keeper, la capa d'IA generativa del recorregut: el seu estat, el permís de núvol, el que ha entès, les
// tasques que proposa i el panell de l'informe.
/** @type {Readonly<Record<string, string>>} */
export const TEXTOS_KEEPER = {
  // El nom visible de la IA, provisional. Els textos el citen amb {ia} (scripts/textos.js) i les frases no li posen
  // article ni adjectius amb gènere, així que canviar-lo és editar aquest valor en els tres idiomes.
  'marca.ia': 'Workray AI',
  'keeper.status.name': 'Estat de {ia}',
  'keeper.status.device': '{ia} està a punt en aquest dispositiu',
  'keeper.status.cloud': '{ia} està a punt · Gemini al núvol',
  'keeper.status.download': 'Baixar el model per a aquest dispositiu',
  'keeper.status.downloading': 'Baixant el model per a aquest dispositiu · {percent} %',
  'keeper.status.download-failed': 'No s’ha pogut baixar el model per a aquest dispositiu. Pots tornar-ho a provar.',
  'keeper.status.allow': '{ia} sense activar · permetre el núvol',
  'keeper.status.withdraw': 'Retirar el permís de núvol',
  'keeper.consent.title': 'Permets que {ia} faci servir el núvol?',
  'keeper.consent.what':
    '{ia} treballa en aquest dispositiu quan el teu navegador ofereix un model. Quan no pot, i per als documents llargs com el resum complet, necessita el núvol. Amb el teu permís, el que escrius sobre la teva feina i els fets del teu informe sobre els quals preguntes s’envien a Gemini, de Google, a través de Firebase AI Logic.',
  'keeper.consent.clean':
    'Abans d’enviar res, Workray treu les dades personals que reconeix: correus, telèfons, documents d’identitat i similars.',
  'keeper.consent.rest':
    'No s’envia res a Google fins que ho permets, i no s’envia res a cap servidor de Workray. Pots retirar aquest permís quan vulguis, amb «Retirar el permís de núvol», al costat de l’estat de {ia}. Sense {ia}, el recorregut complet es pot fer a mà.',
  'keeper.consent.allow': 'Permetre el núvol',
  'keeper.consent.decline': 'Ara no',
  'keeper.source.device': 'En aquest dispositiu',
  'keeper.source.cloud': 'Gemini al núvol',
  'keeper.understood.reading': '{ia} està llegint el que has escrit…',
  'keeper.understood.title': 'El que he entès',
  'keeper.understood.occupation': 'Ocupació',
  'keeper.understood.workplace': 'Lloc de treball',
  'keeper.understood.tasks': 'Tasques',
  'keeper.understood.engine': 'Veure els termes oficials en castellà que rep el motor',
  'keeper.understood.confirm': 'És correcte',
  'keeper.understood.rephrase': 'Ho explico d’una altra manera',
  'keeper.understood.rephrase-reply': 'Explica-m’ho una altra vegada, amb les teves paraules.',
  'keeper.tasks.suggested': 'Proposada per {ia}',
  'keeper.tasks.marked-one': '{ia} ha marcat una tasca que vas esmentar. Conserva-la si és teva o desmarca-la.',
  'keeper.tasks.marked-many':
    '{ia} ha marcat {count} tasques que vas esmentar. Conserva les que són teves i desmarca les altres.',
  'keeper.panel.title': 'Pregunta a {ia}',
  'keeper.panel.lead':
    '{ia} explica el teu informe amb paraules planeres. Es pot equivocar: les dades de l’informe surten de fonts oficials i {ia} només les explica.',
  'keeper.panel.explain': 'Explicar el meu informe',
  'keeper.panel.briefing': 'Resum complet',
  'keeper.panel.briefing.note': 'El resum complet és un document llarg i s’escriu al núvol.',
  'keeper.panel.question.1': 'Quines de les meves tasques estan més exposades a la IA?',
  'keeper.panel.question.2': 'Com està el mercat laboral de la meva ocupació?',
  'keeper.panel.question.3': 'Què hauria de mirar primer?',
  'keeper.panel.ask.label': 'La teva pregunta sobre l’informe',
  'keeper.panel.ask.placeholder': 'Pregunta sobre el teu informe',
  'keeper.panel.ask.send': 'Preguntar',
  'keeper.panel.answers': 'Respostes de {ia}',
  'keeper.panel.thinking': '{ia} està pensant…',
  'keeper.off.no-model': 'El model de {ia} encara no és en aquest dispositiu, així que aquí no pot respondre.',
  'keeper.off.needs-consent': 'Això necessita el núvol, i {ia} no té el teu permís per fer-lo servir.',
  'keeper.off.not-configured':
    'El núvol no està configurat en aquesta còpia de Workray, així que {ia} no ho pot fer aquí.',
  'keeper.off.offline': 'No hi ha connexió, així que {ia} no arriba al núvol. Torna-ho a provar quan la recuperis.',
  'keeper.off.disabled': 'El servei de núvol de {ia} està apagat per ara. Torna-ho a provar més tard.',
  'keeper.off.too-long': 'Això és massa llarg per al model del dispositiu. Només es pot fer al núvol.',
  'keeper.off.failed': '{ia} no ha pogut respondre. Torna-ho a provar.',
};
