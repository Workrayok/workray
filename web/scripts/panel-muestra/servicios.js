/** @import { Apartado } from './tarjetas.js' */
const FILA_BIBLIOTECA = 4;

/** @satisfies {Record<string, Apartado>} */
export const SERVICIOS = {
  salud: {
    intro: 'muestra.caso.salud.intro',
    cards: [
      {
        title: 'muestra.caso.salud.fuentes.title',
        rows: [
          ['muestra.caso.salud.fuentes.consultas', 'muestra.caso.salud.fuentes.consultas-value'],
          ['muestra.caso.salud.fuentes.fuente-b', 'muestra.caso.salud.fuentes.fuente-b-value'],
          ['muestra.caso.salud.fuentes.momento', 'muestra.caso.salud.fuentes.momento-value'],
        ],
        actions: [{ label: 'muestra.caso.salud.fuentes.leer', result: 'muestra.caso.salud.fuentes.leer-result' }],
      },
      {
        title: 'muestra.caso.salud.actualizacion.title',
        rows: [
          ['muestra.caso.servicios.estado', 'muestra.caso.salud.actualizacion.estado-value'],
          ['muestra.caso.salud.actualizacion.proxima', 'muestra.caso.salud.actualizacion.proxima-value'],
        ],
        actions: [
          { label: 'muestra.caso.salud.actualizacion.leer', result: 'muestra.caso.salud.actualizacion.leer-result' },
        ],
      },
      {
        title: 'muestra.caso.salud.publicacion.title',
        rows: [
          ['muestra.caso.salud.publicacion.revision', 'muestra.caso.salud.publicacion.revision-value'],
          ['muestra.caso.salud.publicacion.cursos', 'muestra.caso.salud.publicacion.cursos-value'],
        ],
        actions: [
          { label: 'muestra.caso.salud.publicacion.leer', result: 'muestra.caso.salud.publicacion.leer-result' },
        ],
      },
    ],
  },
  secciones: {
    intro: 'muestra.caso.secciones.intro',
    cards: [
      {
        title: 'muestra.caso.secciones.paginas.title',
        rows: [
          ['muestra.caso.secciones.ia', 'muestra.caso.secciones.visible'],
          ['muestra.caso.secciones.workray', 'muestra.caso.secciones.visible'],
          ['muestra.caso.secciones.recorrido', 'muestra.caso.secciones.visible'],
          ['muestra.caso.secciones.cursos', 'muestra.caso.secciones.visible'],
          ['muestra.caso.secciones.biblioteca', 'muestra.caso.secciones.visible'],
          ['muestra.caso.secciones.datos', 'muestra.caso.secciones.visible'],
          ['muestra.caso.secciones.comprobar', 'muestra.caso.secciones.visible'],
        ],
        actions: [
          {
            label: 'muestra.caso.secciones.ocultar',
            result: 'muestra.caso.secciones.ocultar-result',
            change: [FILA_BIBLIOTECA, 'muestra.caso.secciones.oculta'],
          },
          {
            label: 'muestra.caso.secciones.restaurar',
            result: 'muestra.caso.secciones.restaurar-result',
            change: [FILA_BIBLIOTECA, 'muestra.caso.secciones.visible'],
          },
        ],
      },
    ],
  },
  conectividad: {
    intro: 'muestra.caso.conectividad.intro',
    cards: [
      {
        title: 'muestra.caso.conectividad.api.title',
        rows: [
          ['muestra.caso.servicios.estado', 'muestra.caso.conectividad.desactivada'],
          ['muestra.caso.conectividad.uso', 'muestra.caso.conectividad.api.uso-value'],
        ],
        actions: [
          {
            label: 'muestra.caso.conectividad.api.prever',
            result: 'muestra.caso.conectividad.api.prever-result',
            change: [0, 'muestra.caso.conectividad.activada'],
          },
          {
            label: 'muestra.caso.conectividad.api.restaurar',
            result: 'muestra.caso.conectividad.api.restaurar-result',
            change: [0, 'muestra.caso.conectividad.desactivada'],
          },
        ],
      },
      {
        title: 'muestra.caso.conectividad.mcp.title',
        rows: [
          ['muestra.caso.servicios.estado', 'muestra.caso.conectividad.desactivada'],
          ['muestra.caso.conectividad.uso', 'muestra.caso.conectividad.mcp.uso-value'],
        ],
        actions: [{ label: 'muestra.caso.conectividad.mcp.leer', result: 'muestra.caso.conectividad.mcp.leer-result' }],
      },
      {
        title: 'muestra.caso.conectividad.a2a.title',
        rows: [
          ['muestra.caso.servicios.estado', 'muestra.caso.conectividad.desactivada'],
          ['muestra.caso.conectividad.uso', 'muestra.caso.conectividad.a2a.uso-value'],
        ],
        actions: [{ label: 'muestra.caso.conectividad.a2a.leer', result: 'muestra.caso.conectividad.a2a.leer-result' }],
      },
    ],
  },
  instituciones: {
    intro: 'muestra.caso.instituciones.intro',
    cards: [
      {
        title: 'muestra.caso.instituciones.a',
        rows: [
          ['muestra.caso.servicios.estado', 'muestra.caso.instituciones.activa'],
          ['muestra.caso.instituciones.clave', 'muestra.caso.claves.a1'],
          ['muestra.caso.instituciones.conexion', 'muestra.caso.instituciones.a.conexion-value'],
        ],
        actions: [{ label: 'muestra.caso.instituciones.a.leer', result: 'muestra.caso.instituciones.a.leer-result' }],
      },
      {
        title: 'muestra.caso.instituciones.b',
        rows: [
          ['muestra.caso.servicios.estado', 'muestra.caso.instituciones.activa'],
          ['muestra.caso.instituciones.clave', 'muestra.caso.claves.b1'],
          ['muestra.caso.instituciones.conexion', 'muestra.caso.instituciones.sin-conexion'],
        ],
        actions: [{ label: 'muestra.caso.instituciones.b.leer', result: 'muestra.caso.instituciones.b.leer-result' }],
      },
      {
        title: 'muestra.caso.instituciones.c',
        rows: [
          ['muestra.caso.servicios.estado', 'muestra.caso.instituciones.pendiente'],
          ['muestra.caso.instituciones.vigencia', 'muestra.caso.instituciones.vigencia-value'],
          ['muestra.caso.instituciones.clave', 'muestra.caso.instituciones.sin-clave'],
        ],
        actions: [
          { label: 'muestra.caso.instituciones.c.prever', result: 'muestra.caso.instituciones.c.prever-result' },
        ],
      },
    ],
  },
  claves: {
    intro: 'muestra.caso.claves.intro',
    cards: [
      {
        title: 'muestra.caso.claves.a1',
        rows: [
          ['muestra.caso.claves.institucion', 'muestra.caso.instituciones.a'],
          ['muestra.caso.servicios.estado', 'muestra.caso.claves.activa'],
          ['muestra.caso.claves.alcance', 'muestra.caso.claves.alcance-value'],
        ],
        actions: [
          {
            label: 'muestra.caso.claves.retirar',
            result: 'muestra.caso.claves.retirar-result',
            change: [1, 'muestra.caso.claves.retirada'],
          },
          {
            label: 'muestra.caso.claves.restaurar',
            result: 'muestra.caso.claves.restaurar-result',
            change: [1, 'muestra.caso.claves.activa'],
          },
        ],
      },
      {
        title: 'muestra.caso.claves.b1',
        rows: [
          ['muestra.caso.claves.institucion', 'muestra.caso.instituciones.b'],
          ['muestra.caso.servicios.estado', 'muestra.caso.claves.activa'],
          ['muestra.caso.claves.ultimo-uso', 'muestra.caso.claves.sin-uso'],
        ],
        actions: [{ label: 'muestra.caso.claves.renovar', result: 'muestra.caso.claves.renovar-result' }],
      },
    ],
  },
  avisos: {
    intro: 'muestra.caso.avisos.intro',
    cards: [
      {
        title: 'muestra.caso.avisos.correo.title',
        rows: [
          ['muestra.caso.avisos.destino', 'muestra.caso.avisos.destino-value'],
          ['muestra.caso.servicios.estado', 'muestra.caso.avisos.pendiente'],
        ],
        actions: [
          {
            label: 'muestra.caso.avisos.prever',
            result: 'muestra.caso.avisos.prever-result',
            change: [1, 'muestra.caso.avisos.verificado'],
          },
          {
            label: 'muestra.caso.avisos.restaurar',
            result: 'muestra.caso.avisos.restaurar-result',
            change: [1, 'muestra.caso.avisos.pendiente'],
          },
        ],
      },
      {
        title: 'muestra.caso.avisos.entrega.title',
        rows: [
          ['muestra.caso.avisos.cuando', 'muestra.caso.avisos.cuando-value'],
          ['muestra.caso.avisos.ultima', 'muestra.caso.avisos.sin-envios'],
        ],
        actions: [{ label: 'muestra.caso.avisos.leer', result: 'muestra.caso.avisos.leer-result' }],
      },
    ],
  },
  encuesta: {
    intro: 'muestra.caso.encuesta.intro',
    cards: [
      {
        title: 'muestra.caso.encuesta.piloto.title',
        rows: [
          ['muestra.caso.servicios.estado', 'muestra.caso.encuesta.abierta'],
          ['muestra.caso.encuesta.respuestas', 'muestra.caso.encuesta.respuestas-value'],
          ['muestra.caso.encuesta.resultados', 'muestra.caso.encuesta.resultados-value'],
        ],
        actions: [
          {
            label: 'muestra.caso.encuesta.cerrar',
            result: 'muestra.caso.encuesta.cerrar-result',
            change: [0, 'muestra.caso.encuesta.cerrada'],
          },
          {
            label: 'muestra.caso.encuesta.restaurar',
            result: 'muestra.caso.encuesta.restaurar-result',
            change: [0, 'muestra.caso.encuesta.abierta'],
          },
        ],
      },
      {
        title: 'muestra.caso.encuesta.lote.title',
        rows: [
          ['muestra.caso.encuesta.lote.entidad', 'muestra.caso.instituciones.b'],
          ['muestra.caso.encuesta.lote.publico', 'muestra.caso.encuesta.lote.publico-value'],
          ['muestra.caso.encuesta.lote.enlaces', 'muestra.caso.encuesta.lote.enlaces-value'],
        ],
        actions: [{ label: 'muestra.caso.encuesta.lote.prever', result: 'muestra.caso.encuesta.lote.prever-result' }],
      },
    ],
  },
};
