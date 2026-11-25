/** @import { Apartado } from './tarjetas.js' */
/** @satisfies {Record<string, Apartado>} */
export const DATOS = {
  fuentes: {
    intro: 'muestra.demo.fuentes.intro',
    cards: [
      {
        title: 'muestra.demo.fuentes.estado-titulo',
        rows: [
          ['muestra.demo.fuentes.consultadas', 'muestra.demo.fuentes.recuento'],
          ['muestra.demo.comun.fuente-b', 'muestra.demo.fuentes.sin-respuesta'],
          ['muestra.demo.fuentes.ultima', 'muestra.demo.comun.hoy-0910'],
        ],
        actions: [
          {
            label: 'muestra.demo.fuentes.consultar',
            result: 'muestra.demo.fuentes.consulta-resultado',
          },
        ],
      },
      {
        title: 'muestra.demo.fuentes.retenidos-titulo',
        rows: [
          ['muestra.demo.fuentes.origen', 'muestra.demo.comun.fuente-b'],
          ['muestra.demo.fuentes.copia', 'muestra.demo.fuentes.copia-ayer'],
        ],
        actions: [
          {
            label: 'muestra.demo.fuentes.ver-copia',
            result: 'muestra.demo.fuentes.copia-resultado',
          },
        ],
      },
    ],
  },
  actualizaciones: {
    intro: 'muestra.demo.actualizaciones.intro',
    cards: [
      {
        title: 'muestra.demo.actualizaciones.diaria',
        rows: [
          ['muestra.demo.comun.estado', 'muestra.demo.actualizaciones.en-curso'],
          ['muestra.demo.actualizaciones.inicio', 'muestra.demo.comun.hoy-0910'],
          ['muestra.demo.actualizaciones.proxima', 'muestra.demo.actualizaciones.manana'],
        ],
        actions: [
          {
            label: 'muestra.demo.actualizaciones.actualizar',
            result: 'muestra.demo.actualizaciones.resultado',
            change: [0, 'muestra.demo.actualizaciones.terminada'],
          },
        ],
      },
      {
        title: 'muestra.demo.actualizaciones.historial',
        rows: [
          ['muestra.demo.actualizaciones.ejecucion-anterior', 'muestra.demo.actualizaciones.ayer'],
          ['muestra.demo.comun.estado', 'muestra.demo.actualizaciones.ayer-bien'],
        ],
        actions: [
          {
            label: 'muestra.demo.actualizaciones.consultar-historial',
            result: 'muestra.demo.actualizaciones.historial-resultado',
          },
        ],
      },
    ],
  },
  publicaciones: {
    intro: 'muestra.demo.publicaciones.intro',
    cards: [
      {
        title: 'muestra.demo.publicaciones.ultima',
        rows: [
          ['muestra.demo.comun.revision', 'muestra.demo.publicaciones.codigo'],
          ['muestra.demo.publicaciones.fecha', 'muestra.demo.publicaciones.hoy'],
          ['muestra.demo.publicaciones.paquete', 'muestra.demo.publicaciones.cursos'],
        ],
        actions: [
          {
            label: 'muestra.demo.publicaciones.consultar',
            result: 'muestra.demo.publicaciones.resultado',
          },
        ],
      },
      {
        title: 'muestra.demo.publicaciones.controles',
        rows: [
          ['muestra.demo.publicaciones.integridad', 'muestra.demo.publicaciones.verificada'],
          ['muestra.demo.publicaciones.pruebas', 'muestra.demo.publicaciones.superadas'],
        ],
        actions: [
          {
            label: 'muestra.demo.publicaciones.consultar-controles',
            result: 'muestra.demo.publicaciones.controles-resultado',
          },
        ],
      },
    ],
  },
  revision: {
    intro: 'muestra.demo.revision.intro',
    cards: [
      {
        title: 'muestra.demo.revision.titulo',
        rows: [
          ['muestra.demo.comun.revision', 'muestra.demo.publicaciones.codigo'],
          ['muestra.demo.revision.materia', 'muestra.demo.revision.una-materia'],
          ['muestra.demo.revision.nivel', 'muestra.demo.revision.dos-niveles'],
        ],
        actions: [
          {
            label: 'muestra.demo.revision.consultar',
            result: 'muestra.demo.revision.resultado',
          },
        ],
      },
      {
        title: 'muestra.demo.revision.incidencia',
        rows: [
          ['muestra.demo.revision.curso', 'muestra.demo.revision.curso-ia'],
          ['muestra.demo.revision.motivo', 'muestra.demo.revision.contenido'],
        ],
        actions: [
          {
            label: 'muestra.demo.revision.ver-incidencia',
            result: 'muestra.demo.revision.incidencia-resultado',
          },
        ],
      },
    ],
  },
};
