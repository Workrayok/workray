// Textos de errores y reparación del recorrido.

/** @type {Readonly<Record<string, string>>} */
export const ERRORES_RECORRIDO = {
  'recorrido.error.actualizar':
    'Aquesta pàgina de Lightkeeper necessita actualitzar-se. Recarrega-la per continuar; en recarregar s’esborra el que has fet.',
  'recorrido.error.formato': 'No he pogut llegir les tasques. Revisa-les i torna-ho a provar.',
  'recorrido.error.contenido':
    'Lightkeeper no ha pogut fer servir aquest text. Escriu-lo d’una altra manera, explicant què fas a la feina, i torna’l a enviar.',
  'recorrido.error.cancelada': 'Petició cancel·lada.',
  'recorrido.error.generico': 'Alguna cosa ha fallat a Lightkeeper. Torna-ho a provar.',
  'recorrido.error.motor-no-coincide':
    'Cal reparar la còpia de Lightkeeper desada en aquest dispositiu. Connecta’t a Internet i prem «Reparar Lightkeeper». Les teves preferències es conservaran. Quan s’acabi la reparació, aquesta conversa tornarà a començar.',
  'recorrido.reparar': 'Reparar Lightkeeper',
  'recorrido.reparando': 'Lightkeeper s’està reparant…',
  'recorrido.reparado': 'Lightkeeper ja està reparat.',
  'recorrido.error.reparar-sin-completar':
    'No s’ha pogut reparar Lightkeeper. Comprova la connexió i torna-ho a provar.',
  'recorrido.error.reparar-no-coincide': 'No s’ha pogut reparar Lightkeeper ara. Torna-ho a provar més tard.',
  'recorrido.error.instalacion-no-coincide':
    'Lightkeeper no s’ha pogut carregar correctament en aquest dispositiu. Torna-ho a provar més tard.',
  'recorrido.error.motor-local':
    'Lightkeeper no ha pogut respondre en aquest dispositiu. Torna a carregar la pàgina i torna-ho a provar; en recarregar s’esborra el que has fet.',
  'recorrido.error.sin-conexion':
    'El teu dispositiu no té connexió a internet. Pots llegir les seccions desades i fer el recorregut si ha acabat la descàrrega per fer-lo servir sense connexió. Torna a connectar-te per completar-la si cal.',
  'recorrido.error.sin-datos': 'Lightkeeper encara no ha acabat de preparar-se. Torna-ho a provar d’aquí a un moment.',
  'recorrido.error.bloqueo': 'Lightkeeper no ha pogut preparar-se. Torna-ho a provar.',
  'recorrido.error.service-worker-no-disponible':
    'Aquest navegador no permet preparar Lightkeeper. Fes servir un navegador compatible per continuar.',
  'recorrido.error.sin-service-worker':
    'No he pogut preparar Lightkeeper en aquest navegador. Torna a carregar la pàgina per tornar-ho a provar.',
  'recorrido.error.servicio-no-disponible':
    'Lightkeeper no ha pogut respondre ara mateix. Torna-ho a provar d’aquí a uns minuts.',
  'recorrido.error.sin-limpieza':
    'No he pogut preparar el text en aquest dispositiu. Pots cercar la teva ocupació a la classificació oficial o tornar a carregar la pàgina i tornar-ho a provar. En recarregar s’esborra el que has fet.',
  'recorrido.error.tarda': 'Lightkeeper triga massa a respondre. Torna-ho a provar d’aquí a uns minuts.',
};
