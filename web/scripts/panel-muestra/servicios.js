/** @import { Apartado } from './tarjetas.js' */
const FILA_BIBLIOTECA = 4;

/** @satisfies {Record<string, Apartado>} */
export const SERVICIOS = {
  salud: {
    intro: 'muestra.demo.salud.intro',
    cards: [
      {
        title: 'muestra.demo.salud.fuentes.title',
        rows: [
          ['muestra.demo.salud.fuentes.consultas', 'muestra.demo.salud.fuentes.consultas-value'],
          ['muestra.demo.salud.fuentes.fuente-b', 'muestra.demo.salud.fuentes.fuente-b-value'],
          ['muestra.demo.salud.fuentes.momento', 'muestra.demo.salud.fuentes.momento-value'],
        ],
        actions: [{ label: 'muestra.demo.salud.fuentes.leer', result: 'muestra.demo.salud.fuentes.leer-result' }],
      },
      {
        title: 'muestra.demo.salud.actualizacion.title',
        rows: [
          ['muestra.demo.servicios.estado', 'muestra.demo.salud.actualizacion.estado-value'],
          ['muestra.demo.salud.actualizacion.proxima', 'muestra.demo.salud.actualizacion.proxima-value'],
        ],
        actions: [
          { label: 'muestra.demo.salud.actualizacion.leer', result: 'muestra.demo.salud.actualizacion.leer-result' },
        ],
      },
      {
        title: 'muestra.demo.salud.publicacion.title',
        rows: [
          ['muestra.demo.salud.publicacion.revision', 'muestra.demo.salud.publicacion.revision-value'],
          ['muestra.demo.salud.publicacion.cursos', 'muestra.demo.salud.publicacion.cursos-value'],
        ],
        actions: [
          { label: 'muestra.demo.salud.publicacion.leer', result: 'muestra.demo.salud.publicacion.leer-result' },
        ],
      },
    ],
  },
  secciones: {
    intro: 'muestra.demo.secciones.intro',
    cards: [
      {
        title: 'muestra.demo.secciones.paginas.title',
        rows: [
          ['muestra.demo.secciones.ia', 'muestra.demo.secciones.visible'],
          ['muestra.demo.secciones.workray', 'muestra.demo.secciones.visible'],
          ['muestra.demo.secciones.recorrido', 'muestra.demo.secciones.visible'],
          ['muestra.demo.secciones.cursos', 'muestra.demo.secciones.visible'],
          ['muestra.demo.secciones.biblioteca', 'muestra.demo.secciones.visible'],
          ['muestra.demo.secciones.datos', 'muestra.demo.secciones.visible'],
          ['muestra.demo.secciones.comprobar', 'muestra.demo.secciones.visible'],
        ],
        actions: [
          {
            label: 'muestra.demo.secciones.ocultar',
            result: 'muestra.demo.secciones.ocultar-result',
            change: [FILA_BIBLIOTECA, 'muestra.demo.secciones.oculta'],
          },
          {
            label: 'muestra.demo.secciones.restaurar',
            result: 'muestra.demo.secciones.restaurar-result',
            change: [FILA_BIBLIOTECA, 'muestra.demo.secciones.visible'],
          },
        ],
      },
    ],
  },
  conectividad: {
    intro: 'muestra.demo.conectividad.intro',
    cards: [
      {
        title: 'muestra.demo.conectividad.api.title',
        rows: [
          ['muestra.demo.servicios.estado', 'muestra.demo.conectividad.desactivada'],
          ['muestra.demo.conectividad.uso', 'muestra.demo.conectividad.api.uso-value'],
        ],
        actions: [
          {
            label: 'muestra.demo.conectividad.api.prever',
            result: 'muestra.demo.conectividad.api.prever-result',
            change: [0, 'muestra.demo.conectividad.activada'],
          },
          {
            label: 'muestra.demo.conectividad.api.restaurar',
            result: 'muestra.demo.conectividad.api.restaurar-result',
            change: [0, 'muestra.demo.conectividad.desactivada'],
          },
        ],
      },
      {
        title: 'muestra.demo.conectividad.mcp.title',
        rows: [
          ['muestra.demo.servicios.estado', 'muestra.demo.conectividad.desactivada'],
          ['muestra.demo.conectividad.uso', 'muestra.demo.conectividad.mcp.uso-value'],
        ],
        actions: [{ label: 'muestra.demo.conectividad.mcp.leer', result: 'muestra.demo.conectividad.mcp.leer-result' }],
      },
      {
        title: 'muestra.demo.conectividad.a2a.title',
        rows: [
          ['muestra.demo.servicios.estado', 'muestra.demo.conectividad.desactivada'],
          ['muestra.demo.conectividad.uso', 'muestra.demo.conectividad.a2a.uso-value'],
        ],
        actions: [{ label: 'muestra.demo.conectividad.a2a.leer', result: 'muestra.demo.conectividad.a2a.leer-result' }],
      },
    ],
  },
  instituciones: {
    intro: 'muestra.demo.instituciones.intro',
    cards: [
      {
        title: 'muestra.demo.instituciones.a',
        rows: [
          ['muestra.demo.servicios.estado', 'muestra.demo.instituciones.activa'],
          ['muestra.demo.instituciones.clave', 'muestra.demo.claves.a1'],
          ['muestra.demo.instituciones.conexion', 'muestra.demo.instituciones.a.conexion-value'],
        ],
        actions: [{ label: 'muestra.demo.instituciones.a.leer', result: 'muestra.demo.instituciones.a.leer-result' }],
      },
      {
        title: 'muestra.demo.instituciones.b',
        rows: [
          ['muestra.demo.servicios.estado', 'muestra.demo.instituciones.activa'],
          ['muestra.demo.instituciones.clave', 'muestra.demo.claves.b1'],
          ['muestra.demo.instituciones.conexion', 'muestra.demo.instituciones.sin-conexion'],
        ],
        actions: [{ label: 'muestra.demo.instituciones.b.leer', result: 'muestra.demo.instituciones.b.leer-result' }],
      },
      {
        title: 'muestra.demo.instituciones.c',
        rows: [
          ['muestra.demo.servicios.estado', 'muestra.demo.instituciones.pendiente'],
          ['muestra.demo.instituciones.vigencia', 'muestra.demo.instituciones.vigencia-value'],
          ['muestra.demo.instituciones.clave', 'muestra.demo.instituciones.sin-clave'],
        ],
        actions: [
          { label: 'muestra.demo.instituciones.c.prever', result: 'muestra.demo.instituciones.c.prever-result' },
        ],
      },
    ],
  },
  claves: {
    intro: 'muestra.demo.claves.intro',
    cards: [
      {
        title: 'muestra.demo.claves.a1',
        rows: [
          ['muestra.demo.claves.institucion', 'muestra.demo.instituciones.a'],
          ['muestra.demo.servicios.estado', 'muestra.demo.claves.activa'],
          ['muestra.demo.claves.alcance', 'muestra.demo.claves.alcance-value'],
        ],
        actions: [
          {
            label: 'muestra.demo.claves.retirar',
            result: 'muestra.demo.claves.retirar-result',
            change: [1, 'muestra.demo.claves.retirada'],
          },
          {
            label: 'muestra.demo.claves.restaurar',
            result: 'muestra.demo.claves.restaurar-result',
            change: [1, 'muestra.demo.claves.activa'],
          },
        ],
      },
      {
        title: 'muestra.demo.claves.b1',
        rows: [
          ['muestra.demo.claves.institucion', 'muestra.demo.instituciones.b'],
          ['muestra.demo.servicios.estado', 'muestra.demo.claves.activa'],
          ['muestra.demo.claves.ultimo-uso', 'muestra.demo.claves.sin-uso'],
        ],
        actions: [{ label: 'muestra.demo.claves.renovar', result: 'muestra.demo.claves.renovar-result' }],
      },
    ],
  },
  avisos: {
    intro: 'muestra.demo.avisos.intro',
    cards: [
      {
        title: 'muestra.demo.avisos.correo.title',
        rows: [
          ['muestra.demo.avisos.destino', 'muestra.demo.avisos.destino-value'],
          ['muestra.demo.servicios.estado', 'muestra.demo.avisos.pendiente'],
        ],
        actions: [
          {
            label: 'muestra.demo.avisos.prever',
            result: 'muestra.demo.avisos.prever-result',
            change: [1, 'muestra.demo.avisos.verificado'],
          },
          {
            label: 'muestra.demo.avisos.restaurar',
            result: 'muestra.demo.avisos.restaurar-result',
            change: [1, 'muestra.demo.avisos.pendiente'],
          },
        ],
      },
      {
        title: 'muestra.demo.avisos.entrega.title',
        rows: [
          ['muestra.demo.avisos.cuando', 'muestra.demo.avisos.cuando-value'],
          ['muestra.demo.avisos.ultima', 'muestra.demo.avisos.sin-envios'],
        ],
        actions: [{ label: 'muestra.demo.avisos.leer', result: 'muestra.demo.avisos.leer-result' }],
      },
    ],
  },
  encuesta: {
    intro: 'muestra.demo.encuesta.intro',
    cards: [
      {
        title: 'muestra.demo.encuesta.piloto.title',
        rows: [
          ['muestra.demo.servicios.estado', 'muestra.demo.encuesta.abierta'],
          ['muestra.demo.encuesta.respuestas', 'muestra.demo.encuesta.respuestas-value'],
          ['muestra.demo.encuesta.resultados', 'muestra.demo.encuesta.resultados-value'],
        ],
        actions: [
          {
            label: 'muestra.demo.encuesta.cerrar',
            result: 'muestra.demo.encuesta.cerrar-result',
            change: [0, 'muestra.demo.encuesta.cerrada'],
          },
          {
            label: 'muestra.demo.encuesta.restaurar',
            result: 'muestra.demo.encuesta.restaurar-result',
            change: [0, 'muestra.demo.encuesta.abierta'],
          },
        ],
      },
      {
        title: 'muestra.demo.encuesta.lote.title',
        rows: [
          ['muestra.demo.encuesta.lote.entidad', 'muestra.demo.instituciones.b'],
          ['muestra.demo.encuesta.lote.publico', 'muestra.demo.encuesta.lote.publico-value'],
          ['muestra.demo.encuesta.lote.enlaces', 'muestra.demo.encuesta.lote.enlaces-value'],
        ],
        actions: [{ label: 'muestra.demo.encuesta.lote.prever', result: 'muestra.demo.encuesta.lote.prever-result' }],
      },
    ],
  },
};
