// Textos de las preguntas, en castellano, catalán e inglés. Las opciones de jerarquía son paráfrasis en lenguaje llano
// de los títulos oficiales de la CIUO-08 (gran grupo y subgrupo principal) y están en textos-jerarquia.ts; los campos
// son los amplios de la ISCED-F 2013 que ESCO asigna a sus conocimientos; las tareas usan el texto corto de cada tarea
// de la OIT (atributos.json).

import { type PorIdioma, t } from './por-idioma.ts';
import type { TipoPregunta } from './tipos.ts';

export { CAMPOS, NIVEL1, NIVEL2 } from './textos-jerarquia.ts';

export const ENUNCIADOS: Readonly<Record<TipoPregunta, PorIdioma>> = {
  precision: t(
    '¿{palabra} de qué? Elige el área que más se parece',
    '{palabra} de què? Tria l’àmbit que s’hi assembla més',
    'What kind of {palabra}? Choose the closest area',
  ),
  nivel1: t(
    '¿Qué se parece más a tu trabajo?',
    'Què s’assembla més a la teva feina?',
    'Which of these is closest to your work?',
  ),
  nivel2: t(
    '¿Cuál de estas describe mejor tu trabajo?',
    'Quina d’aquestes descriu millor la teva feina?',
    'Which of these best describes your work?',
  ),
  nivel3: t(
    '¿En cuál de estos grupos encaja tu trabajo?',
    'En quin d’aquests grups encaixa la teva feina?',
    'Which of these groups does your work fit in?',
  ),
  tarea: t(
    '¿Esto forma parte de tu trabajo? «{tarea}»',
    'Això forma part de la teva feina? «{tarea}»',
    'Is this part of your work? “{tarea}”',
  ),
  grupo: t('¿Cuál de estos es tu trabajo?', 'Quina d’aquestes és la teva feina?', 'Which of these is your work?'),
  // En inglés, el área no se nombra: lo escrito llega al motor ya pasado al castellano y el nombre del área saldría
  // en castellano en medio de la frase. La pregunta se entiende igual con las opciones debajo.
  area: t(
    '¿Qué haces sobre todo en {area}?',
    'Què fas sobretot a {area}?',
    'Which of these is closest to what you do?',
  ),
  trato: t('¿Con qué trabajas más?', 'Amb què treballes més?', 'What do you work with most?'),
  campo: t('¿De qué tema es tu trabajo?', 'De quin àmbit és la teva feina?', 'What field is your work in?'),
  universidad: t('¿Tienes estudios universitarios?', 'Tens estudis universitaris?', 'Do you have a university degree?'),
  cuenta_propia: t(
    '¿Trabajas por tu cuenta (autónomo o autónoma)?',
    'Treballes pel teu compte (autònom o autònoma)?',
    'Are you self-employed?',
  ),
  ocupacion: t(
    '¿Cuál de estos es tu puesto?',
    'Quin d’aquests és el teu lloc de feina?',
    'Which of these is your job?',
  ),
};

/** La pregunta del área cuando el área trae su frase («en la hostelería», «amb gent gran»: AreaDeTexto.frase). */
export const ENUNCIADO_DEL_AREA_CON_FRASE: PorIdioma = t(
  '¿Qué haces sobre todo {frase}?',
  'Què fas sobretot {frase}?',
  'Which of these is closest to what you do?',
);

export const OPCIONES_FIJAS: Readonly<Record<string, PorIdioma>> = {
  si: t('Sí', 'Sí', 'Yes'),
  no: t('No', 'No', 'No'),
  otra: t('Otra cosa', 'Una altra cosa', 'Something else'),
  ninguna: t('Ninguna de estas', 'Cap d’aquestes', 'None of these'),
  no_lo_se: t('No lo sé', 'No ho sé', 'I don’t know'),
};

export const BUSCAR_YO = t('Prefiero buscarla yo', 'Prefereixo buscar-la jo', 'I’d rather look for it myself');

/** Las tres respuestas de «¿Con qué trabajas más?», en el orden de `tr` en atributos.json. */
export const TRATO: readonly (readonly [string, PorIdioma])[] = [
  [
    'personas',
    t(
      'Con personas: atender, cuidar, enseñar o convencer',
      'Amb persones: atendre, cuidar, ensenyar o convèncer',
      'With people: serving, caring, teaching or persuading',
    ),
  ],
  [
    'informacion',
    t('Con papeles, datos u ordenador', 'Amb papers, dades o ordinador', 'With paperwork, data or computers'),
  ],
  [
    'manos',
    t('Con las manos, herramientas o máquinas', 'Amb les mans, eines o màquines', 'With my hands, tools or machines'),
  ],
];

/** Palabras genéricas de rango que el buscador marca con `necesitaPrecision`. */
export const PALABRAS_GENERICAS: Readonly<Record<string, PorIdioma>> = {
  tecnico: t('técnico', 'tècnic', 'technician'),
  auxiliar: t('auxiliar', 'auxiliar', 'assistant'),
  ayudante: t('ayudante', 'ajudant', 'helper'),
  responsable: t('responsable', 'responsable', 'person in charge'),
  empleado: t('empleado', 'empleat', 'employee'),
  operario: t('operario', 'operari', 'operator'),
  especialista: t('especialista', 'especialista', 'specialist'),
  asistente: t('asistente', 'assistent', 'assistant'),
  trabajador: t('trabajador', 'treballador', 'worker'),
  profesional: t('profesional', 'professional', 'professional'),
  encargado: t('encargado', 'encarregat', 'supervisor'),
  oficial: t('oficial', 'oficial', 'tradesperson'),
  agente: t('agente', 'agent', 'agent'),
  gestor: t('gestor', 'gestor', 'administrator'),
  gerente: t('gerente', 'gerent', 'manager'),
  director: t('director', 'director', 'director'),
  jefe: t('jefe', 'cap', 'boss'),
  coordinador: t('coordinador', 'coordinador', 'coordinator'),
  supervisor: t('supervisor', 'supervisor', 'supervisor'),
  cientifico: t('científico', 'científic', 'scientist'),
  investigador: t('investigador', 'investigador', 'researcher'),
  ingeniero: t('ingeniero', 'enginyer', 'engineer'),
};

/** Textos de la propuesta («¿Tu ocupación es X?»). */
export const PROPUESTA = {
  ocupacion: t('¿Tu ocupación es «{titulo}»?', 'La teva ocupació és «{titulo}»?', 'Is your occupation “{titulo}”?'),
  grupo: t(
    '¿Tu trabajo es de este tipo: «{titulo}»?',
    'La teva feina és d’aquest tipus: «{titulo}»?',
    'Is your work of this kind: “{titulo}”?',
  ),
  si: t('Sí, es esta', 'Sí, és aquesta', 'Yes, this is it'),
  parecida: t('Se parece, pero no', 'S’hi assembla, però no', 'Close, but not quite'),
  no: t('No', 'No', 'No'),
} as const;
