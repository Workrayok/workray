/** Clasificación propia de Faro para navegar, sin atribuir nivel, marca, requisitos ni correspondencia oficial. */
import { normalizar } from '../comun/texto.ts';
import { temasRevisados } from './clasificacion.ts';

export const TEMAS_CURSOS = [
  'ia',
  'digital',
  'ofimatica',
  'datos',
  'seguridad',
  'empresa',
  'oficio',
  'diseno',
  'web',
  'comunicacion',
  'empleo',
  'ciudadania',
  'educacion',
  'sistemas',
  'no-indicado',
] as const;
export type TemaCurso = (typeof TEMAS_CURSOS)[number];
/** Indicadores literales de materia en el título publicado; no clasifican a la entidad ni a la persona. */
const INDICADORES: Readonly<
  Record<'ia' | 'digital' | 'ofimatica' | 'datos' | 'seguridad' | 'empresa' | 'oficio', readonly string[]>
> = {
  ia: [
    'inteligencia artificial',
    'intel ligencia artificial',
    'artificial intelligence',
    'machine learning',
    'deep learning',
    'aprendizaje automatico',
    'aprenentatge automatic',
    'chatgpt',
    'copilot',
    'claude',
    'gemini',
    'ia',
    'ai',
  ],
  digital: [
    'competencias digitales',
    'competencies digitals',
    'digital skills',
    'alfabetizacion digital',
    'alfabetitzacio digital',
    'internet',
    'navegacion web',
    'navegacio web',
  ],
  ofimatica: [
    'ofimatica',
    'excel',
    'word',
    'powerpoint',
    'outlook',
    'hojas de calculo',
    'fulls de calcul',
    'procesador de textos',
    'processador de textos',
    'google docs',
    'google drive',
    'drive',
    'gmail',
    'google workspace',
    'microsoft 365',
    'office 365',
    'google calendar',
    'calendar',
    'google keep',
    'google forms',
    'notion',
    'trello',
    'asana',
    'clickup',
    'slack',
    'clockify',
    'proton mail',
    'correo electronico',
    'correu electronic',
    'documents de text',
    'documentos de texto',
    'tractament de la informacio escrita',
    'tractament de la informacio numerica',
  ],
  datos: [
    'programacion',
    'programacio',
    'programming',
    'python',
    'javascript',
    'sql',
    'bases de datos',
    'bases de dades',
    'analisis de datos',
    'analisi de dades',
    'data analysis',
    'power bi',
  ],
  seguridad: [
    'ciberseguridad',
    'ciberseguretat',
    'cybersecurity',
    'seguridad informatica',
    'seguretat informatica',
    'proteccion de datos',
    'proteccio de dades',
    'phishing',
  ],
  empresa: [
    'gestion empresarial',
    'gestio empresarial',
    'administracion de empresas',
    'administracio empreses',
    'emprendimiento',
    'emprenedoria',
    'marketing',
    'contabilidad',
    'comptabilitat',
    'salesforce',
    'recursos humanos',
    'recursos humans',
  ],
  oficio: [
    'farmacia',
    'enfermeria',
    'infermeria',
    'hosteleria',
    'hostaleria',
    'construccion',
    'construccio',
    'agricultura',
    'automocion',
    'automocio',
    'oficios',
    'oficis',
  ],
};
/** Cada indicador reconocido se conserva; la falta de coincidencias no demuestra una materia. */
export function temasDelCurso(tituloPublicado: string): readonly TemaCurso[] {
  const revisados = temasRevisados(tituloPublicado);
  if (revisados) {
    return revisados;
  }
  const titulo = ` ${normalizar(tituloPublicado)} `;
  const temas = Object.entries(INDICADORES).flatMap(([tema, indicadores]) =>
    indicadores.some((indicador) => titulo.includes(` ${indicador} `)) ? [tema as TemaCurso] : [],
  );
  return temas.length > 0 ? temas : ['no-indicado'];
}
