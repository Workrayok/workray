// Publica el caso ficticio de informe-ejemplo.json con el cálculo local del recorrido, sin consultas de red.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Idioma } from '../../src/comun/idioma.ts';
import { esFormaDe, esRegistroDe, esTexto } from '../../src/comun/json.ts';
import { esEntrada } from '../../src/dominio/esquema-entrada.ts';
import { construirInforme } from '../../src/dominio/informe.ts';
import { construirInformeBreve } from '../../src/dominio/informe-breve.ts';
import { cargarDatos } from '../../src/plataforma/node/datos.ts';
import { renderizarInformeBreve } from '../../src/presentacion/informe-breve.ts';
import { ejecutar, orden } from '../comun/opciones.ts';

const PAGINA = new URL('../../web/informe-ejemplo.html', import.meta.url);
const CASO = new URL('./informe-ejemplo.json', import.meta.url);
const DATOS = fileURLToPath(new URL('../../datos/', import.meta.url));
const INICIO = '<main id="contenido"';
const FIN = '</main>';
/**
 * Las versiones alternativas del ejemplo, en el orden en que se publican tras el castellano, con el bloque del caso que
 * trae sus textos: cada una va en su `<template id="informe-ejemplo-<idioma>">`, inerte, y scripts/informe-ejemplo.js
 * la pone en la página al elegir su idioma.
 */
const ALTERNATIVAS = { ca: 'catalan', en: 'ingles' } as const satisfies Record<Exclude<Idioma, 'es'>, string>;
type Alternativa = keyof typeof ALTERNATIVAS;
const FIN_DE_PLANTILLA = '</template>';
const AVISO_DE_PLANTILLA = '<!-- biome-ignore format: misma salida del motor que la versión castellana -->';
const PLANTILLA_ALTERNATIVA =
  /^\s*(?:<!-- biome-ignore format:[\s\S]*?-->\s*)?<template\s+id="informe-ejemplo-(?:ca|en)"(?=[\s>])/u;
const esTraduccion = esFormaDe({ tareas: esRegistroDe(esTexto), frases: esRegistroDe(esTexto) });
const esCaso = esFormaDe({ entrada: esEntrada, catalan: esTraduccion, ingles: esTraduccion });

/** Una versión alternativa, inerte: ni encabezados ni controles duplicados en la página activa o el PDF. */
function plantilla(idioma: Alternativa, informe: string): string {
  return `\n    ${AVISO_DE_PLANTILLA}\n    <template id="informe-ejemplo-${idioma}">${informe}${FIN_DE_PLANTILLA}`;
}

/**
 * Sustituye únicamente el cuerpo generado y sus versiones alternativas; conserva íntegra la envoltura de la página.
 * Las plantillas anteriores (catalana e inglesa) se retiran antes de escribir las nuevas, así que regenerar no las
 * acumula.
 *
 * @param pagina - La página entera.
 * @param informe - El informe en castellano, el que se ve sin script.
 * @param catalan - El informe en catalán.
 * @param ingles - El informe en inglés; sin él, la página queda solo con la plantilla catalana.
 * @returns La página con el informe y sus plantillas.
 */
export function colocarInforme(pagina: string, informe: string, catalan: string, ingles?: string): string {
  const inicio = pagina.indexOf(INICIO);
  const cierre = pagina.indexOf(FIN, inicio);
  if (inicio < 0 || cierre < 0) {
    throw new Error('La página de ejemplo no contiene el main completo del informe');
  }
  let resto = pagina.slice(cierre + FIN.length);
  while (PLANTILLA_ALTERNATIVA.test(resto)) {
    const fin = /<\/template\s*>/u.exec(resto);
    if (!fin) {
      throw new Error('Una versión alternativa del ejemplo no contiene su template completo');
    }
    resto = resto.slice(fin.index + fin[0].length);
  }
  const inglesa = ingles === undefined ? '' : plantilla('en', ingles);
  return `${pagina.slice(0, inicio)}${informe}${plantilla('ca', catalan)}${inglesa}${resto}`;
}

/** El caso ficticio, validado: la entrada y, para cada versión alternativa, el texto de cada tarea. */
function leerCaso() {
  const caso: unknown = JSON.parse(readFileSync(CASO, 'utf8'));
  if (!esCaso(caso)) {
    throw new Error('El caso ficticio del informe no tiene una entrada válida');
  }
  for (const [idioma, bloque] of Object.entries(ALTERNATIVAS)) {
    const falta = caso.entrada.tareas.find((tarea) => !caso[bloque].tareas[tarea.id]?.trim());
    if (falta) {
      throw new Error(`Falta el texto de la tarea de ejemplo ${falta.id} en ${idioma}`);
    }
  }
  return caso;
}

/** La entrada ficticia se valida como cualquier entrada del motor. No admite estimaciones fuera de escala. */
export function informeDelEjemplo(idioma: Idioma = 'es'): string {
  const caso = leerCaso();
  const traduccion = idioma === 'es' ? null : caso[ALTERNATIVAS[idioma]];
  const entrada = {
    ...caso.entrada,
    tareas: caso.entrada.tareas.map((tarea) =>
      traduccion ? { ...tarea, texto: traduccion.tareas[tarea.id] ?? tarea.texto } : tarea,
    ),
  };
  const datos = cargarDatos(DATOS);
  const informe = construirInforme(entrada, datos, {
    idioma,
    formacion: null,
    frasesTraducidas: new Map(traduccion ? Object.entries(traduccion.frases) : []),
  });
  return renderizarInformeBreve(construirInformeBreve(informe, datos), informe, { ejemplo: true });
}

/** Los títulos (h1 y h2) de un informe, sin etiquetas: el castellano y sus versiones no comparten ninguno. */
function titulos(html: string): string[] {
  return [...html.matchAll(/<h([12])\b[^>]*>([\s\S]*?)<\/h\1>/gu)].map(([, , texto]) =>
    (texto ?? '').replace(/<[^>]*>/gu, ''),
  );
}

/**
 * Una versión alternativa que se publica: compuesta en su idioma, con su `lang`, sin las tareas ni las frases del
 * caso en castellano y sin un solo título del informe castellano. Si el informe todavía no sabe escribirse en ese
 * idioma, el error lo dice y no se publica nada.
 *
 * @param idioma - El idioma de la versión.
 * @param castellano - El informe en castellano, para compararlo.
 * @returns El informe en ese idioma.
 * @throws {Error} Si no se puede componer o sale (en parte) en castellano.
 */
export function versionDelEjemplo(idioma: Alternativa, castellano: string): string {
  let html: string;
  try {
    html = informeDelEjemplo(idioma);
  } catch (error) {
    throw new Error(
      `El informe todavía no se puede componer en ${idioma}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  const caso = leerCaso();
  const enCastellano = [
    ...caso.entrada.tareas.map(({ texto }) => texto),
    ...Object.keys(caso[ALTERNATIVAS[idioma]].frases),
    ...titulos(castellano),
  ].filter((texto) => html.includes(texto) || titulos(html).includes(texto));
  if (!new RegExp(`class="informe-breve" lang="${idioma}"`, 'u').test(html) || enCastellano.length) {
    throw new Error(
      `La versión ${idioma} del ejemplo sale en castellano${enCastellano.length ? `: «${enCastellano.join('», «')}»` : ''}`,
    );
  }
  return html;
}

/** Compone antes de escribir; --comprobar detecta una página atrasada sin modificarla. */
function principal(): void {
  const { values } = orden('node herramientas/web/informe-ejemplo.ts [--comprobar]').leer({
    options: { comprobar: { type: 'boolean' } },
  });
  const anterior = readFileSync(PAGINA, 'utf8');
  const es = informeDelEjemplo('es');
  const siguiente = colocarInforme(anterior, es, versionDelEjemplo('ca', es), versionDelEjemplo('en', es));
  if (values.comprobar) {
    if (anterior !== siguiente) {
      throw new Error('Informe de ejemplo desactualizado: ejecutar npm run informe:ejemplo');
    }
  } else {
    writeFileSync(PAGINA, siguiente);
  }
  console.log(
    values.comprobar ? 'Informe de ejemplo comprobado' : 'Informe de ejemplo preparado; ejecutar npm run web:preparar',
  );
}

if (import.meta.main) {
  await ejecutar(principal, 'Informe de ejemplo');
}
