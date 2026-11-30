/** @import { Apartado } from './tarjetas.js' */
/** @satisfies {Record<string, Apartado>} */
export const DATOS = {
  fuentes: {
    intro: 'muestra.caso.fuentes.intro',
    cards: [
      {
        title: 'muestra.caso.fuentes.estado-titulo',
        rows: [
          ['muestra.caso.fuentes.consultadas', 'muestra.caso.fuentes.recuento'],
          ['muestra.caso.comun.fuente-b', 'muestra.caso.fuentes.sin-respuesta'],
          ['muestra.caso.fuentes.ultima', 'muestra.caso.comun.hoy-0910'],
        ],
        actions: [
          {
            label: 'muestra.caso.fuentes.consultar',
            result: 'muestra.caso.fuentes.consulta-resultado',
          },
        ],
      },
      {
        title: 'muestra.caso.fuentes.retenidos-titulo',
        rows: [
          ['muestra.caso.fuentes.origen', 'muestra.caso.comun.fuente-b'],
          ['muestra.caso.fuentes.copia', 'muestra.caso.fuentes.copia-ayer'],
        ],
        actions: [
          {
            label: 'muestra.caso.fuentes.ver-copia',
            result: 'muestra.caso.fuentes.copia-resultado',
          },
        ],
      },
    ],
  },
  actualizaciones: {
    intro: 'muestra.caso.actualizaciones.intro',
    cards: [
      {
        title: 'muestra.caso.actualizaciones.diaria',
        rows: [
          ['muestra.caso.comun.estado', 'muestra.caso.actualizaciones.en-curso'],
          ['muestra.caso.actualizaciones.inicio', 'muestra.caso.comun.hoy-0910'],
          ['muestra.caso.actualizaciones.proxima', 'muestra.caso.actualizaciones.manana'],
        ],
        actions: [
          {
            label: 'muestra.caso.actualizaciones.actualizar',
            result: 'muestra.caso.actualizaciones.resultado',
            change: [0, 'muestra.caso.actualizaciones.terminada'],
          },
        ],
      },
      {
        title: 'muestra.caso.actualizaciones.historial',
        rows: [
          ['muestra.caso.actualizaciones.ejecucion-anterior', 'muestra.caso.actualizaciones.ayer'],
          ['muestra.caso.comun.estado', 'muestra.caso.actualizaciones.ayer-bien'],
        ],
        actions: [
          {
            label: 'muestra.caso.actualizaciones.consultar-historial',
            result: 'muestra.caso.actualizaciones.historial-resultado',
          },
        ],
      },
    ],
  },
  publicaciones: {
    intro: 'muestra.caso.publicaciones.intro',
    cards: [
      {
        title: 'muestra.caso.publicaciones.ultima',
        rows: [
          ['muestra.caso.comun.revision', 'muestra.caso.publicaciones.codigo'],
          ['muestra.caso.publicaciones.fecha', 'muestra.caso.publicaciones.hoy'],
          ['muestra.caso.publicaciones.paquete', 'muestra.caso.publicaciones.cursos'],
        ],
        actions: [
          {
            label: 'muestra.caso.publicaciones.consultar',
            result: 'muestra.caso.publicaciones.resultado',
          },
        ],
      },
      {
        title: 'muestra.caso.publicaciones.controles',
        rows: [
          ['muestra.caso.publicaciones.integridad', 'muestra.caso.publicaciones.verificada'],
          ['muestra.caso.publicaciones.pruebas', 'muestra.caso.publicaciones.superadas'],
        ],
        actions: [
          {
            label: 'muestra.caso.publicaciones.consultar-controles',
            result: 'muestra.caso.publicaciones.controles-resultado',
          },
        ],
      },
    ],
  },
  revision: {
    intro: 'muestra.caso.revision.intro',
    cards: [
      {
        title: 'muestra.caso.revision.titulo',
        rows: [
          ['muestra.caso.comun.revision', 'muestra.caso.publicaciones.codigo'],
          ['muestra.caso.revision.materia', 'muestra.caso.revision.una-materia'],
          ['muestra.caso.revision.nivel', 'muestra.caso.revision.dos-niveles'],
        ],
        actions: [
          {
            label: 'muestra.caso.revision.consultar',
            result: 'muestra.caso.revision.resultado',
          },
        ],
      },
      {
        title: 'muestra.caso.revision.incidencia',
        rows: [
          ['muestra.caso.revision.curso', 'muestra.caso.revision.curso-ia'],
          ['muestra.caso.revision.motivo', 'muestra.caso.revision.contenido'],
        ],
        actions: [
          {
            label: 'muestra.caso.revision.ver-incidencia',
            result: 'muestra.caso.revision.incidencia-resultado',
          },
        ],
      },
    ],
  },
};
