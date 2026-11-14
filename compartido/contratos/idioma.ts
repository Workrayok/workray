// Los idiomas de la interfaz (castellano, catalán e inglés): el contrato que comparten la app y los dos motores. Las
// demás piezas del idioma (valores por defecto, idioma de un dato y comprobación) están en src/comun/idioma.ts, que
// reexporta estas.

/** Los idiomas que admite la API, en el orden en que se documentan: de esta lista se deriva el tipo Idioma. */
export const IDIOMAS = ['es', 'ca', 'en'] as const;

/** Un idioma de la interfaz, el que elige la persona: castellano, catalán o inglés. */
export type Idioma = (typeof IDIOMAS)[number];
