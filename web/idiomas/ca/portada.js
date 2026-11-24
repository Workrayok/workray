// Textos de la portada (inicio.html): l’obertura sobre la foto de la primera llum i els tres blocs de sota, que
// expliquen el producte en pocs segons: com funciona, la IA híbrida (el sol és el dispositiu i el cel, el núvol) i
// els motors que porta a dins. El nom de la IA surt de {ia} (marca.ia, a keeper.js).
/** @type {Readonly<Record<string, string>>} */
export const TEXTOS_PORTADA = {
  'inicio.portada.etiqueta': 'IA híbrida · al teu dispositiu',
  'inicio.portada.lema': 'La radiografia de la teva feina en l’era de la IA.',
  'inicio.portada.intro':
    'Explica a {ia} a què et dediques. La teva història es queda al teu dispositiu, i el núvol només ajuda quan dius que sí.',
  'inicio.portada.como': 'Com funciona',
  'inicio.portada.foto':
    'Els primers raigs del sol treuen el cap per sobre de l’horitzó de la Terra, vistos des de l’Estació Espacial Internacional.',
  'inicio.como.titulo': 'Tres passos. Dades oficials. Les teves paraules.',
  'inicio.como.paso-1.titulo': 'Explica a {ia} a què et dediques',
  'inicio.como.paso-1.texto':
    'Amb les teves paraules, en català, castellà o anglès. O ensenya a {ia} una foto del teu currículum o d’una oferta.',
  'inicio.como.paso-2.titulo': 'Troba la teva ocupació oficial',
  'inicio.como.paso-2.texto':
    'Tres motors al teu dispositiu relacionen la teva feina amb la classificació oficial. {ia} et pregunta quan alguna cosa no és clara.',
  'inicio.como.paso-3.titulo': 'Rep el teu informe i un pla',
  'inicio.como.paso-3.texto':
    'Cada tasca amb la seva exposició a la IA, el mercat laboral de la teva feina i formació oficial que pots fer a continuació.',
  'inicio.hibrido.titulo': 'Híbrida per disseny.',
  'inicio.hibrido.dispositivo.quien': 'Gemini Nano a Chrome · a través de Firebase AI Logic',
  'inicio.hibrido.dispositivo.1': 'Llegir la teva història i el teu currículum',
  'inicio.hibrido.dispositivo.2': 'Fer-te preguntes i entendre les teves respostes',
  'inicio.hibrido.dispositivo.3': 'Explicar-te el teu informe i respondre les teves preguntes',
  'inicio.hibrido.dispositivo.4': 'Funciona sense connexió. Gratuït. Res no surt d’aquest dispositiu.',
  'inicio.hibrido.nube.quien': 'Només amb el teu permís · protegida per App Check',
  'inicio.hibrido.nube.1': 'Els documents llargs, com el resum complet del teu informe',
  'inicio.hibrido.nube.2': 'El català, que el model del dispositiu encara no escriu',
  'inicio.hibrido.nube.3': 'Els dispositius sense model propi, com els mòbils',
  'inicio.hibrido.nube.4': 'Workray treu les dades personals que reconeix abans d’enviar res.',
  'inicio.hibrido.franja': 'Cada resposta diu on s’ha fet: {0} o {1}. Sense {ia}, cada pas continua funcionant a mà.',
  'inicio.motores.titulo': 'Dins de Workray.',
  'inicio.motores.entrada':
    '{ia} és qui tradueix. Les decisions surten de motors deterministes que funcionen al teu navegador.',
  'inicio.motores.vectores.nombre': 'Vectors semàntics',
  'inicio.motores.vectores.texto':
    'Destil·lats d’EmbeddingGemma, de Google, i ajustats amb els textos oficials d’ESCO i de l’OIT.',
  'inicio.motores.vectores.ficha': '256 dimensions · int8 · al dispositiu',
  'inicio.motores.clasificador.nombre': 'Classificador de frases',
  'inicio.motores.clasificador.texto':
    'Llegeix com parla de debò la gent de la seva feina i vota per un grup d’ocupacions.',
  'inicio.motores.clasificador.ficha': 'regressió logística · al dispositiu',
  'inicio.motores.preguntas.nombre': 'Preguntes bayesianes',
  'inicio.motores.preguntas.texto': 'Tria la pregunta que més li diu, i {ia} la fa amb paraules senzilles.',
  'inicio.motores.preguntas.ficha': 'guany d’informació esperat',
  'inicio.motores.ia.texto': 'Gemini Nano al teu dispositiu i Gemini al núvol amb el teu permís. Un sol SDK.',
  'inicio.motores.ia.ficha': 'Firebase AI Logic · híbrida',
};
