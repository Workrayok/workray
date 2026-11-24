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
    'No s’envia res a Google fins que ho permets, i no s’envia res a cap servidor de Workray. En el nivell gratuït de l’API per a desenvolupadors de Gemini, el que Firebase AI Logic ofereix sense cost, Google indica que el que s’envia es pot fer servir per millorar els seus productes; la pàgina «Les teves dades» ho explica. Pots retirar aquest permís quan vulguis, amb «Retirar el permís de núvol», al costat de l’estat de {ia}. Sense {ia}, el recorregut complet es pot fer a mà.',
  'keeper.consent.allow': 'Permetre el núvol',
  'keeper.consent.decline': 'Ara no',
  'keeper.consent.recaptcha.before': 'Aquest lloc està protegit per reCAPTCHA i s’hi apliquen la ',
  'keeper.consent.recaptcha.privacy': 'Política de privadesa',
  'keeper.consent.recaptcha.between': ' i les ',
  'keeper.consent.recaptcha.terms': 'Condicions del servei',
  'keeper.consent.recaptcha.after': ' de Google.',
  'keeper.consent.data': 'Llegir «Les teves dades»: {ia} i el núvol',
  'keeper.source.device': 'En aquest dispositiu',
  'keeper.source.cloud': 'Gemini al núvol',
  'keeper.why.on-device': 'Gemini Nano és a punt en aquest navegador, així que això no ha sortit d’aquest dispositiu.',
  'keeper.why.on-device-with-cloud-net': 'Gemini Nano és a punt en aquest navegador, així que no ha calgut el núvol.',
  'keeper.why.device-to-cloud':
    'El model d’aquest dispositiu no ha pogut respondre aquesta vegada, així que ho ha fet Gemini al núvol, amb el teu permís.',
  'keeper.why.language-fallback':
    'Gemini Nano encara no escriu en català, així que això s’ha escrit en castellà en aquest dispositiu.',
  'keeper.why.language-needs-cloud':
    'Gemini Nano encara no escriu en català, així que ho ha escrit Gemini al núvol, amb el teu permís.',
  'keeper.why.long-document':
    'Un document llarg queda millor escrit al núvol, així que s’hi ha escrit, amb el teu permís.',
  'keeper.why.document-in-parts': 'Sense el núvol, aquest dispositiu ha escrit el document part per part.',
  'keeper.why.exceeds-device-window':
    'Era massa llarg per al model d’aquest dispositiu, així que l’ha llegit Gemini al núvol, amb el teu permís.',
  'keeper.why.no-device-model':
    'Aquest navegador no ofereix cap model en aquest dispositiu, així que ha respost Gemini al núvol, amb el teu permís.',
  'keeper.why.image-on-device': 'La teva foto no surt mai d’aquest dispositiu.',
  'keeper.choice.title': 'On vols que treballi {ia}?',
  'keeper.choice.lead': 'Ho pots canviar quan vulguis des de l’estat de {ia}.',
  'keeper.choice.device.who': 'Gemini Nano a Chrome · a través de Firebase AI Logic',
  'keeper.choice.device.text': 'Res del que escrius no surt d’aquest dispositiu.',
  'keeper.choice.device.use': 'Fer servir aquest dispositiu',
  'keeper.choice.device.downloadable': 'Chrome pot baixar el model en aquest dispositiu.',
  'keeper.choice.device.coming': 'Chrome està baixant el model per a aquest dispositiu.',
  'keeper.choice.device.unavailable': 'Aquest navegador no ofereix cap model en aquest dispositiu.',
  'keeper.choice.device.where': 'Disponible a Chrome en un ordinador; al mòbil, encara no.',
  'keeper.choice.device.needs':
    'Chrome demana Windows 10 o 11, macOS 13 o posterior, Linux o un Chromebook Plus, amb 22 GB lliures i 16 GB de memòria o una targeta gràfica de més de 4 GB.',
  'keeper.choice.cloud.who': 'Gemini, de Google · a través de Firebase AI Logic',
  'keeper.choice.cloud.text':
    'El que escrius sobre la teva feina només s’envia a Gemini amb el teu permís, després que Workray tregui les dades personals que reconeix.',
  'keeper.choice.cloud.use': 'Fer servir el núvol',
  'keeper.choice.cloud.meanwhile': 'El pots fer servir mentre es baixa el model.',
  'keeper.choice.cloud.offline': 'Ara no hi ha connexió.',
  'keeper.choice.cloud.unavailable': 'El núvol no està disponible aquí ara.',
  'keeper.choice.none.title': 'Sense IA',
  'keeper.choice.none.text': 'Cada pas del recorregut funciona a mà. L’informe fa servir les mateixes dades oficials.',
  'keeper.choice.none.use': 'Continuar sense IA',
  'keeper.choice.change': 'Canviar on treballa {ia}',
  'keeper.choice.status.none': '{ia} sense activar · el recorregut continua a mà',
  'keeper.understood.reading': '{ia} està llegint el que has escrit…',
  'keeper.understood.title': 'El que he entès',
  'keeper.understood.occupation': 'Ocupació',
  'keeper.understood.workplace': 'Lloc de treball',
  'keeper.understood.tasks': 'Tasques',
  'keeper.understood.engine': 'Veure els termes oficials que ha fet servir Workray',
  'keeper.understood.confirm': 'És correcte',
  'keeper.understood.rephrase': 'Ho explico d’una altra manera',
  'keeper.understood.rephrase-reply': 'Explica-m’ho una altra vegada, amb les teves paraules.',
  'keeper.question.phrasing': '{ia} està escrivint la pregunta…',
  'keeper.question.original': 'Veure la pregunta original',
  'keeper.question.answer.label': 'La teva resposta',
  'keeper.question.answer.placeholder': 'Respon amb les teves paraules o tria una opció de dalt.',
  'keeper.question.reading': '{ia} està llegint la teva resposta…',
  'keeper.question.taken': '{ia} ho ha entès com',
  'keeper.question.quoted': '«{option}»',
  'keeper.question.change': 'Canvia',
  'keeper.question.pick': 'No tinc clar quina opció vols dir. Tria la que encaixi millor.',
  'keeper.courses.ask': 'Què t’agradaria aprendre?',
  'keeper.courses.placeholder':
    'Per exemple: m’agradaria fer servir la IA per escriure les meves notes més de pressa, però només tinc les tardes.',
  'keeper.courses.send': 'Cerca cursos',
  'keeper.courses.searching': '{ia} està llegint què t’agradaria aprendre…',
  'keeper.courses.choosing': '{ia} està triant al catàleg…',
  'keeper.courses.lead': 'Aquests són els cursos del catàleg que encaixen millor amb el que demanes.',
  'keeper.courses.why': 'Per què encaixa:',
  'keeper.courses.free': 'Gratuït',
  'keeper.courses.note':
    '{ia} només proposa cursos que són al catàleg, amb les seves dades oficials. No se n’inventa mai cap.',
  'keeper.courses.found': 'Aquests cursos del catàleg coincideixen amb les teves paraules.',
  'keeper.courses.none': 'Cap curs del catàleg no encaixa amb el que demanes. Pots consultar el catàleg complet.',
  'keeper.courses.catalog': 'Mostra el catàleg complet',
  'keeper.courses.failed': 'Ara no s’ha pogut cercar al catàleg. Torna-ho a provar.',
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
  'keeper.panel.briefing.note.device': 'Sense el núvol, {ia} escriu el resum complet en aquest dispositiu, per parts.',
  'keeper.panel.briefing.off.offline':
    'El resum complet necessita connexió o el model de {ia} en aquest dispositiu, i ara no hi ha cap de les dues coses. El teu informe és complet sense el resum. Torna-ho a provar quan recuperis la connexió.',
  'keeper.panel.briefing.off.no-model':
    'Per escriure el resum complet en aquest dispositiu, primer baixa el model de {ia}. També pots permetre el núvol. El teu informe és complet sense el resum.',
  'keeper.panel.briefing.off.language':
    'El model d’aquest dispositiu no escriu en català, així que el resum complet només es pot escriure al núvol, i ara no es pot fer servir. El teu informe és complet sense el resum.',
  'keeper.panel.briefing.part': 'S’està escrivint la part {part} de {parts} en aquest dispositiu…',
  'keeper.panel.briefing.fixed':
    '{ia} no ha pogut escriure totes les parts en aquest dispositiu. Aquestes parts diuen on trobar-les al teu informe.',
  'keeper.briefing.fixed.occupation':
    'Sobre la teva ocupació: {ia} no ha pogut escriure aquesta part en aquest dispositiu. El teu informe mostra la teva exposició a la IA, amb la seva puntuació.',
  'keeper.briefing.fixed.tasks':
    'Sobre les teves tasques: {ia} no ha pogut escriure aquesta part en aquest dispositiu. El teu informe les repassa una per una, amb l’exposició de cadascuna.',
  'keeper.briefing.fixed.market':
    'Sobre el mercat laboral: {ia} no ha pogut escriure aquesta part en aquest dispositiu. El teu informe mostra les xifres, cadascuna amb la seva font.',
  'keeper.briefing.fixed.ai-at-work':
    'Sobre la IA a la feina avui: {ia} no ha pogut escriure aquesta part en aquest dispositiu. El teu informe dona aquestes xifres, cadascuna amb la seva font.',
  'keeper.briefing.fixed.closing':
    'Què cal mirar primer: {ia} no ha pogut escriure aquesta part en aquest dispositiu. El teu informe recull el que convé vigilar, amb les dates.',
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
  // A photo of a CV or a job offer, read on this device only (scripts/keeper/ui/photo.js).
  'keeper.photo.button': 'Foto del teu currículum o d’una oferta',
  'keeper.photo.ask':
    'Prefereixes ensenyar-m’ho en lloc d’explicar-m’ho? Tria una foto del teu currículum o d’una oferta de feina que estiguis mirant. La llegeixo en aquest dispositiu i la imatge no en surt mai.',
  'keeper.photo.formats': 'Llegeixo fotos JPEG i PNG de fins a {mb} MB.',
  'keeper.photo.language':
    'El model d’aquest dispositiu no escriu en català, així que escriuré en castellà el que llegeixi.',
  'keeper.photo.kind.cv': 'El meu currículum',
  'keeper.photo.kind.offer': 'Una oferta de feina',
  'keeper.photo.format':
    'Només puc llegir fotos JPEG i PNG. Un PDF o un altre tipus de fitxer no serveix: fes una foto o una captura de la pàgina i tria aquesta.',
  'keeper.photo.too-large': 'Aquesta foto ocupa més de {mb} MB. Tria’n una de més petita, o una captura de la pàgina.',
  'keeper.photo.reading.cv': 'Llegint el teu currículum en aquest dispositiu…',
  'keeper.photo.reading.offer': 'Llegint l’oferta en aquest dispositiu…',
  'keeper.photo.reading.note': 'No es puja ni es desa res. Només entra al teu recorregut el text que confirmis.',
  'keeper.photo.read.title': 'El que he llegit',
  'keeper.photo.read.left-out':
    'He intentat deixar fora el teu nom, la teva adreça, el teu telèfon i la teva data de naixement. Comprova-ho, si us plau.',
  'keeper.photo.confirm': 'És correcte',
  'keeper.photo.correct': 'Ho corregeixo',
  'keeper.photo.discard': 'Descartar-ho',
  'keeper.photo.discarded':
    'Fet, ho he descartat. Pots explicar-me la teva feina amb les teves paraules o triar una altra foto.',
  'keeper.photo.not-sent':
    'Encara no ho he pogut afegir. Espera que acabi de respondre, o escurça-ho una mica, i torna-ho a confirmar.',
  'keeper.photo.slow': 'Llegir la foto estava trigant massa en aquest dispositiu, així que ho he aturat.',
  'keeper.photo.failed':
    'No he pogut llegir aquesta foto. Prova amb una foto més nítida de la pàgina sencera, feta de cara.',
  'keeper.photo.no-model': 'Per llegir fotos cal el model de {ia} en aquest dispositiu, i aquest navegador no el té.',
  'keeper.photo.no-model.download':
    'Per llegir fotos cal el model de {ia} en aquest dispositiu. Pots descarregar-lo des de l’estat de {ia}, sota la caixa.',
  'keeper.photo.paste':
    'També pots enganxar a la caixa el text del teu currículum o de l’oferta. Segueix el mateix camí que tot el que escrius, i no s’envia cap imatge.',
  'keeper.off.too-long': 'Això és massa llarg per al model del dispositiu. Només es pot fer al núvol.',
  'keeper.off.language':
    'El model d’aquest dispositiu no escriu en català, i ara no es pot fer servir el núvol. Torna-ho a provar més tard.',
  'keeper.off.failed': '{ia} no ha pogut respondre. Torna-ho a provar.',
};
