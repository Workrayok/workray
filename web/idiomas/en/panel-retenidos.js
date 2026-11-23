/** Held changes from the daily update, read-only: what was held, how much and since when. */
export const TEXTOS_RETENIDOS = {
  'panel.retenidos.titulo': 'Held changes',
  'panel.retenidos.intro':
    'When an update brings much less data than what is published, Lightkeeper does not publish it: it keeps what people already see and waits for someone to review it.',
  'panel.retenidos.archivo': 'Data file {archivo}',
  'panel.retenidos.perdida.entradas': 'There were {antes} published entries and this update brings {despues}.',
  'panel.retenidos.perdida.cursos-soc': 'There were {antes} published SOC courses and this update brings {despues}.',
  'panel.retenidos.desde': 'It was first held {fecha}.',
  'panel.retenidos.ultima': 'The latest update checked it again {fecha}.',
  'panel.retenidos.grupo': 'Along with this file, these are also kept: {archivos}.',
  'panel.retenidos.conserva': 'What is published is kept until someone reviews it.',
  'panel.retenidos.aceptado':
    'Someone accepted this change {fecha}. It will be published with the next update, as long as it does not bring less data than what was accepted.',
  'panel.retenidos.soc.titulo': 'SOC course offer',
  'panel.retenidos.soc.cifras': 'The latest query brought {oferta} courses and the published offer has {copia}.',
  'panel.retenidos.soc.consultado': 'It was queried {fecha}.',
  'panel.retenidos.soc.conserva': 'The published offer is kept until someone reviews the new one.',
  'panel.retenidos.paquete.titulo': 'Data files',
  'panel.retenidos.paquete.ilegible':
    'It was not possible to read whether there are held data files. Check the status again later; if this notice remains, review the latest update.',
  'panel.retenidos.soc.ilegible':
    'It was not possible to read whether the SOC course offer is waiting for a review. Check the status again later; if this notice remains, review the latest update.',
};
