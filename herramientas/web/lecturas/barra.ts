// Los textos propios de la barra de filtros y de la paginación de la Biblioteca, en los idiomas que se generan: no son
// del catálogo (datos/lecturas.json) sino de la interfaz, así que viven junto al generador (lecturas.ts).

import type { PorIdioma } from './registro.ts';

/**
 * Los textos de la barra de filtros y de la paginación, propios de la interfaz y no del catálogo: el rótulo, «Todos»,
 * el recuento del segmento a la vista (que escribe scripts/lecturas.js), «Quitar filtros», el nombre de la navegación
 * entre páginas y el de cada página («Página 2 de 3»), que también escribe el script.
 */
export const TEXTOS_DE_LA_BARRA: Record<string, PorIdioma> = {
  'biblioteca.enlace-no-disponible': { es: 'Enlace no disponible', ca: 'Enllaç no disponible' },
  'biblioteca.comprobado': { es: 'Comprobado el {fecha}', ca: 'Comprovat el {fecha}' },
  'biblioteca.enlace-incidencia': {
    es: 'En la última revisión, este enlace no respondió como se esperaba. Si no se abre, busca el documento por su título en la web de la fuente.',
    ca: 'A la darrera revisió, aquest enllaç no va respondre com s’esperava. Si no s’obre, cerca el document pel seu títol al web de la font.',
  },
  'biblioteca.comprobado-con-incidencia': {
    es: 'Comprobado el {fecha}. En la última revisión, este enlace no respondió como se esperaba. Si no se abre, busca el documento por su título en la web de la fuente.',
    ca: 'Comprovat el {fecha}. A la darrera revisió, aquest enllaç no va respondre com s’esperava. Si no s’obre, cerca el document pel seu títol al web de la font.',
  },
  'biblioteca.filtrar-por': { es: 'Filtrar por', ca: 'Filtra per' },
  'biblioteca.todos': { es: 'Todos', ca: 'Tots' },
  'biblioteca.recuento': { es: '{total} lecturas', ca: '{total} lectures' },
  'biblioteca.recuento-parcial': { es: '{vistas} de {total} lecturas', ca: '{vistas} de {total} lectures' },
  'biblioteca.quitar-filtros': { es: 'Quitar filtros', ca: 'Treure filtres' },
  'biblioteca.paginas': { es: 'Páginas', ca: 'Pàgines' },
  'biblioteca.pagina': { es: 'Página {numero} de {total}', ca: 'Pàgina {numero} de {total}' },
};
