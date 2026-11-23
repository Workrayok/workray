// Textos de «Qué es Lightkeeper» y del enlace al informe.
/** @type {Readonly<Record<string, string>>} */
export const TEXTOS_FARO = {
  'que-es-faro.titulo': 'Què és Lightkeeper · Lightkeeper',
  'que-es-faro.descripcion':
    'Què és Lightkeeper, com funciona i què n’obtens: una eina d’orientació professional que llegeix les teves tasques a la llum de les dades oficials sobre la IA i et mostra la formació oficial relacionada amb la teva ocupació. Sense compte, i Lightkeeper no desa el que escrius.',
  'que-es-faro.antetitulo': 'Lightkeeper · Orientació professional davant la IA',
  'que-es-faro.intro':
    'Lightkeeper llegeix la teva feina tasca a tasca, a la llum de les dades oficials: què pot canviar amb la intel·ligència artificial, què continua depenent de tu i quina formació oficial es relaciona amb la teva ocupació. Sense compte i sense tecnicismes.',
  'que-es-faro.etapas.rotulo': 'Què és Lightkeeper · {numero} de {total}',
  'que-es-faro.etapas.paso': '{numero} de {total} · {nombre}',
  'que-es-faro.etapa.1': 'Què és Lightkeeper',
  'que-es-faro.etapa.2': 'Com funciona',
  'que-es-faro.etapa.3': 'La teva privadesa',
  'que-es-faro.etapa.4': 'Connectivitat',
  'que-es-faro.referencia.1':
    'OIT, Classificació Internacional Uniforme d’Ocupacions (CIUO-08), amb els títols en castellà de l’INE.',
  'que-es-faro.referencia.2': 'Comissió Europea. {0}.',
  'que-es-faro.referencia.3':
    'OIT, índex d’exposició a la IA generativa per tasques (2025). Referències completes a {0}.',
  'que-es-faro.referencia.4':
    'INE, Cens de Població 2021; Idescat; Observatori del Treball (Generalitat de Catalunya); Observatori Dona, Empresa i Economia i Cambra de Comerç de Barcelona (2026).',
  'que-es-faro.referencia.5':
    'SEPE; Servei Públic d’Ocupació de Catalunya; Consorci per a la Formació Contínua; Agència FP.CAT.',
  'que-es-faro.siguiente': 'Explica a Lightkeeper a què et dediques',
  'que-es-faro.enlace.informe': 'Com llegir l’informe',
  'que-es-faro.nuevo.que': 'Una eina per entendre la teva feina',
  'que-es-faro.nuevo.descripcion':
    'Lightkeeper t’ajuda a explorar com pot influir la intel·ligència artificial en les tasques de la teva ocupació i quina formació et pot ajudar. És una eina d’orientació: no avalua les persones ni decideix per tu.',
  'que-es-faro.nuevo.limite': 'Els resultats descriuen possibilitats, no prediuen el teu futur.',
  'que-es-faro.nuevo.funciona': 'De les teves tasques al teu informe',
  'que-es-faro.nuevo.pasos':
    'Explica a Lightkeeper a què et dediques, confirma l’ocupació que més s’hi ajusta i tria o afegeix les teves tasques. Indica quant de temps dediques a cadascuna.',
  'que-es-faro.nuevo.resultados':
    'Rebràs un informe sobre les teves tasques i el context de la teva ocupació, que pots llegir o desar en PDF. També pots preparar un full de ruta amb formació, segons les teves preferències i l’oferta disponible.',
  'que-es-faro.nuevo.fuentes':
    'Lightkeeper combina les teves respostes amb classificacions i dades publicades per organismes com l’OIT, la Comissió Europea i fonts d’ocupació i formació. L’informe distingeix dades publicades i estimacions i n’identifica les fonts.',
  'que-es-faro.nuevo.keeper':
    'El Keeper és la IA generativa de Lightkeeper. Converteix les teves paraules en els termes de les classificacions oficials, proposa quines tasques oficials has esmentat i explica el teu informe amb paraules planeres. Es pot equivocar: el motor continua decidint, les dades surten de fonts oficials i tu confirmes cada pas. Sense el Keeper, pots fer el recorregut complet a mà.',
  'que-es-faro.nuevo.privacidad': 'La teva privadesa',
  'que-es-faro.nuevo.local':
    'Els motors i les dades de Lightkeeper funcionen en aquest dispositiu. El que escrius no s’envia a cap servidor de Lightkeeper, i no hi ha comptes. El recorregut es manté a la pàgina oberta i s’esborra en tancar-la o en començar de nou.',
  'que-es-faro.nuevo.keeper-dispositivo':
    'Quan el teu navegador ofereix un model al dispositiu (Chrome amb Gemini Nano), el Keeper treballa en aquest dispositiu i no en surt res.',
  'que-es-faro.nuevo.keeper-nube':
    'Quan el dispositiu no pot, el Keeper queda apagat fins que li permets fer servir el núvol. Amb el teu permís, el text s’envia a Gemini, de Google, a través de Firebase AI Logic, després que Lightkeeper n’hagi tret les dades personals que reconeix, com ara correus, telèfons i documents d’identitat. El resum complet del teu informe és un document llarg i s’escriu sempre al núvol, amb aquest mateix permís.',
  'que-es-faro.nuevo.keeper-control':
    'Cada resposta del Keeper diu on s’ha fet: «En aquest dispositiu» o «Gemini al núvol». Pots retirar el permís quan vulguis, al costat de l’estat del Keeper. El que fa Google amb el text que rep s’explica a {0}.',
  'que-es-faro.nuevo.guardado':
    'El navegador pot desar les teves preferències, una clau aleatòria, si has permès que el Keeper faci servir el núvol i una còpia de pàgines i dades públiques per funcionar sense connexió. Els documents que descarreguis queden on tu els desis.',
  'que-es-faro.nuevo.cuidado': 'Evita escriure noms, dades de salut o informació d’altres persones.',
  'que-es-faro.nuevo.conectividad': 'Connectivitat',
  'que-es-faro.nuevo.conectar':
    'Quan el servei estigui actiu i sigui accessible per al teu assistent, pots connectar Lightkeeper per consultar dades públiques sobre ocupacions, formació i ocupació laboral. La disponibilitat depèn del teu compte i de la configuració del servei.',
  'que-es-faro.nuevo.chatgpt':
    'A ChatGPT al web, obre Connectors, prem + i tria afegir un servidor MCP personalitzat. Posa-li un nom, enganxa-hi l’adreça i revisa la connexió.',
  'que-es-faro.nuevo.claude':
    'A Claude, obre Personalitza i Connectors. Afegeix un connector personalitzat, posa-li un nom, enganxa-hi l’adreça i revisa la connexió.',
  'que-es-faro.nuevo.uso':
    'En una conversa, selecciona el connector i demana la informació que necessitis. Si el servei està apagat o no se’n pot comprovar l’estat, torna-ho a provar més tard.',
  'que-es-faro.nuevo.proveedor':
    'Consulta els passos oficials de {0} i {1}; les opcions poden canviar segons el compte.',
  'comun.menu.salir': 'Sortir',
  'comun.menu.salir-error': 'No s’ha pogut tancar la sessió. Torna-ho a provar.',
  'comun.menu.recorrido.real': 'Recorregut actiu: real',
  'comun.menu.recorrido.consultando': 'Comprovant el recorregut…',
  'comun.menu.recorrido.no-disponible': 'No es pot comprovar el recorregut. Torna-ho a provar amb connexió.',
};
