import { TEXTOS_ACTIVACION } from './en/activacion.js';
import { TEXTOS_CATALOGO_CURSOS } from './en/catalogo-cursos.js';
import { TEXTOS_CONECTIVIDAD } from './en/conectividad.js';
import { TEXTOS_FORMACION } from './en/formacion.js';
import { TEXTOS_PANEL } from './en/panel.js';
import { TEXTOS_PANEL_ACTIVACION } from './en/panel-activacion.js';
import { TEXTOS_VIGILANTE } from './en/panel-vigilante.js';
// Los textos de Workray en inglés (ortografía americana), traducidos con IA a partir del castellano.
// Tiene exactamente las mismas claves que es.js y los mismos marcadores: {nombre} es un valor que pone el script y
// {0}, {1}… son los elementos que el HTML tiene dentro (un enlace, un icono), que pueden cambiar de orden pero no
// desaparecer. Los nombres oficiales que solo existen en castellano o catalán se conservan en su idioma original.
// Cada texto va entero en su línea, aunque pase de 120 caracteres, como en es.js.

import { TEXTOS_CREDITOS } from './en/creditos.js';
import { TEXTOS_CREDITOS_DATOS_GLOBALES } from './en/creditos-datos-globales.js';
import { TEXTOS_DATOS_GLOBALES } from './en/datos-globales.js';
import { TEXTOS_ENCUESTA } from './en/encuesta.js';
import { TEXTOS_FARO } from './en/faro.js';
import { TEXTOS_GUIA_IA } from './en/guia-ia.js';
import { TEXTOS_INSTALACION } from './en/instalacion.js';
import { TEXTOS_KEEPER } from './en/keeper.js';
import { TEXTOS_LECTURAS } from './en/lecturas.js';
import { TEXTOS_PAGINAS } from './en/paginas.js';
import { TEXTOS_PANEL_MUESTRA } from './en/panel-muestra.js';
import { TEXTOS_PORTADA } from './en/portada.js';
import { TEXTOS_RECORRIDO } from './en/recorrido.js';
import { TEXTOS_SECCIONES } from './en/secciones.js';

/**
 * Los textos de Workray en inglés, con las mismas claves y marcadores que el castellano (es.js).
 *
 * @type {Readonly<Record<string, string>>}
 */
export default {
  ...TEXTOS_FORMACION,
  ...TEXTOS_CONECTIVIDAD,
  ...TEXTOS_ACTIVACION,
  ...TEXTOS_PANEL,
  ...TEXTOS_PANEL_ACTIVACION,
  ...TEXTOS_VIGILANTE,
  ...TEXTOS_CATALOGO_CURSOS,
  ...TEXTOS_PAGINAS,
  ...TEXTOS_PORTADA,
  ...TEXTOS_PANEL_MUESTRA,
  ...TEXTOS_SECCIONES,
  ...TEXTOS_FARO,
  ...TEXTOS_GUIA_IA,
  ...TEXTOS_CREDITOS,
  ...TEXTOS_CREDITOS_DATOS_GLOBALES,
  ...TEXTOS_DATOS_GLOBALES,
  ...TEXTOS_INSTALACION,
  ...TEXTOS_RECORRIDO,
  ...TEXTOS_LECTURAS,
  ...TEXTOS_KEEPER,
  ...TEXTOS_ENCUESTA,
};
