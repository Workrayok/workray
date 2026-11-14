// The facts sheet: the compact, plain-text digest of a report that the Keeper is allowed to talk about. The report's
// figures come from official sources and are computed by the engine with fixed rules; the model never sees anything
// else and is told to use nothing else (prompts.js). Keeping the sheet small (about 1,500 tokens at most) is what
// lets Gemini Nano explain a report inside its 9,216-token window.
//
// Labels are in English, like the instructions. Names stay as the sources publish them (Spanish or Catalan). A
// section without data is left out rather than written as "unknown", so the model has nothing to guess from.

/** @import { InformeBreve, TareaBreve, Direccion } from '../../../src/dominio/tipos-informe-breve.ts' */

/** About 1,500 tokens. Lines are added in order of importance until the sheet is full; a line is never cut. */
const MAX_FACTS_CHARS = 6000;
const MAX_TASKS = 12;
const MAX_NAME_CHARS = 120;
const MAX_SECTORS = 4;

const TIME = Object.freeze({ mucho: 'a lot of time', algo: 'some time', poco: 'little time' });
const LEVEL = Object.freeze({ alta: 'high', media: 'medium', baja: 'low', alto: 'high', medio: 'medium', bajo: 'low' });
const TREND = Object.freeze({
  sube: 'up',
  baja: 'down',
  estable: 'stable',
  'sin-dato': 'no earlier figure to compare',
});
const CONFIDENCE_REASON = Object.freeze({
  modelos: 'the published methods agree',
  'margen-ancho': 'the range is wide',
  'tareas-sin-nota': 'some tasks have no score',
  metodos: 'the published methods disagree',
});
const PROFILE = Object.freeze({
  mujeres: 'women',
  menores30: 'under 30',
  mayores55: '55 or older',
  universitarios: 'university graduates',
});
const SIGNAL = Object.freeze({
  empresas: 'AI use by companies',
  personas: 'AI use by people at work',
  'ofertas-ia': 'job offers that ask for AI skills',
  normas: 'AI regulation',
});

/**
 * A number as the sheet writes it: whole when it is whole, otherwise with one decimal.
 * @param {number} value @returns {string}
 */
function number(value) {
  return String(Math.round(value * 10) / 10);
}

/**
 * A change over a year: "+3.2% (up)". Empty if the source does not publish it.
 * @param {number | null | undefined} change @param {Direccion} [trend] @returns {string}
 */
function yearlyChange(change, trend) {
  if (typeof change !== 'number') {
    return '';
  }
  const direction = trend ? ` (${TREND[trend]})` : '';
  return `, change over a year ${change > 0 ? '+' : ''}${number(change)}%${direction}`;
}

/** @param {string} name @returns {string} */
function short(name) {
  return name.replace(/\s+/g, ' ').trim().slice(0, MAX_NAME_CHARS);
}

/**
 * One task: its name, the time the person spends on it and its exposure score.
 * @param {TareaBreve} task @returns {string}
 */
function taskLine({ nombre, tiempo, valor, franja }) {
  const score =
    valor === null ? 'no exposure score' : `exposure ${number(valor)} of 100${franja ? ` (${LEVEL[franja]})` : ''}`;
  return `- ${short(nombre)} | ${TIME[tiempo]} | ${score}`;
}

/**
 * The occupation and its exposure to generative AI.
 * @param {InformeBreve} report @returns {string[]}
 */
function exposureLines({ ocupacion, exposicion, fecha, datosHasta }) {
  const codes = [
    `ISCO-08 ${ocupacion.isco08}`,
    ...(ocupacion.cno4.length ? [`CNO-11 ${ocupacion.cno4.join(', ')}`] : []),
  ];
  const lines = [
    `Occupation: ${short(ocupacion.titulo)} (${codes.join('; ')}).`,
    `Report date: ${fecha}.${datosHasta ? ` Most recent data: ${datosHasta}.` : ''}`,
  ];
  if (exposicion) {
    const { valor, minimo, maximo, nivel, confianza, motivo, metodos, conNota, sinNota } = exposicion;
    lines.push(
      `Exposure to generative AI (ILO scores of this person's tasks, weighted by the time spent on each): ` +
        `${number(valor)} of 100, range ${number(minimo)} to ${number(maximo)}, level ${LEVEL[nivel]}. ` +
        `Confidence: ${LEVEL[confianza]} (${CONFIDENCE_REASON[motivo]}). ` +
        `Tasks with a score: ${conNota}; without: ${sinNota}.`,
    );
    if (metodos) {
      lines.push(
        `Published methods that place the occupation in the same third as the ILO (${LEVEL[metodos.tercio]}): ` +
          `${metodos.coinciden} of ${metodos.total}.`,
      );
    }
  }
  return lines;
}

/**
 * The person's tasks and the least exposed ones.
 * @param {InformeBreve} report @returns {string[]}
 */
function taskLines({ tareas, menosExpuestas }) {
  const lines = [];
  if (tareas.length) {
    lines.push("This person's tasks (name | time spent | exposure):", ...tareas.slice(0, MAX_TASKS).map(taskLine));
  }
  if (menosExpuestas.length) {
    lines.push(`Least exposed tasks: ${menosExpuestas.map(({ nombre }) => short(nombre)).join('; ')}.`);
  }
  return lines;
}

/**
 * How generative AI is used at work today: by people like this one, and what it can complete.
 * @param {InformeBreve} report @returns {string[]}
 */
function usageLines({ uso, capacidad }) {
  const lines = [];
  if (uso) {
    const group = uso.grupo ?? (uso.granGrupo ? `major group ${uso.granGrupo}` : 'their group');
    lines.push(
      `People who say they use generative AI for work (INE survey, ${uso.anio}, ` +
        `${uso.ambito === 'cataluna' ? 'Catalonia' : 'Spain'}, ${short(group)}): ${uso.deCada100} of every 100 ` +
        `(interval ${number(uso.intervalo[0])} to ${number(uso.intervalo[1])}). Confidence: ${LEVEL[uso.confianza]}.`,
    );
  }
  lines.push(
    `What AI completes today in long computer tasks (general figure, the same for every occupation, ` +
      `${capacidad.anio}): ${capacidad.deCada100} of every 100 tasks that take a person about ` +
      `${number(capacidad.horasPersona)} hours.`,
  );
  return lines;
}

/**
 * Hiring: people hired, hired against job seekers, and the share of job offers.
 * @param {InformeBreve['mercado']} market @returns {string[]}
 */
function hiringLines({ contratacion, comparacionContratacionDemanda: comparison, ofertas }) {
  const lines = [];
  if (contratacion) {
    const period = contratacion.hasta ? `12 months to ${contratacion.hasta}` : 'last 12 months';
    const change = yearlyChange(contratacion.variacion, contratacion.direccion);
    lines.push(`- People hired (${period}): ${contratacion.personas}${change}.`);
  }
  if (comparison) {
    lines.push(
      `- People hired and registered job seekers (${comparison.periodo}): ${comparison.personasContratadas} hired, ` +
        `${comparison.personasDemandantes} job seekers, ${number(comparison.contratadasPorDemandante)} hired per ` +
        'job seeker. They are different groups of people: this is not a chance of finding work.',
    );
  }
  if (ofertas) {
    const level = ofertas.nivel === 'grupo' && ofertas.grupo ? ` (figure for the group ${short(ofertas.grupo)})` : '';
    lines.push(
      `- Share of public employment service job offers (${ofertas.periodo}): ${number(ofertas.pct)} of every 100` +
        `${level}, trend ${TREND[ofertas.direccion]}.`,
    );
  }
  return lines;
}

/**
 * Employment and earnings of the occupation's group.
 * @param {InformeBreve['mercado']} market @returns {string[]}
 */
function employmentLines({ empleo, salario }) {
  const lines = [];
  if (empleo) {
    const source = empleo.fuente === 'epa' ? 'labor force survey' : 'census';
    const group = empleo.grupo ? short(empleo.grupo) : `major group ${empleo.codigo}`;
    const change = yearlyChange(empleo.variacion, empleo.direccion);
    lines.push(`- Employed people (${source}, ${empleo.hasta}, ${group}): ${empleo.personas}${change}.`);
  }
  if (salario) {
    const gap = salario.brecha === null ? '' : ` Women earn ${number(salario.brecha)}% less than men.`;
    lines.push(
      `- Average yearly earnings (Spain, ${salario.anio}, ${short(salario.grupo)}): ${salario.euros} euros` +
        `${yearlyChange(salario.variacion, salario.direccion)} since ${salario.anioAnterior}.${gap}`,
    );
  }
  return lines;
}

/**
 * Contracts over the years, where they are signed, and who works in the occupation.
 * @param {InformeBreve['mercado']} market @returns {string[]}
 */
function peopleAndPlaceLines({ anual, comarcas, perfil }) {
  const lines = [];
  if (anual) {
    const years = anual.etiquetas.flatMap((label, index) =>
      anual.publicado[index] ? [`${label}: ${anual.valores[index]}`] : [],
    );
    lines.push(`- Contracts per 12-month period: ${years.join('; ')}.`);
  }
  if (comarcas) {
    const first = comarcas.primeras.map(({ nombre, deCada100 }) => `${nombre} ${number(deCada100)}`);
    const rest = `the other ${comarcas.resto.comarcas} counties ${number(comarcas.resto.deCada100)}`;
    lines.push(`- Where contracts are signed, of every 100: ${first.join('; ')}; ${rest}.`);
  }
  if (perfil) {
    const rows = perfil.filas.map(
      ({ dato, grupo, conjunto }) => `${PROFILE[dato]} ${number(grupo)}% (all occupations ${number(conjunto)}%)`,
    );
    const relief = perfil.relevo
      ? ` For every 10 people under 30 there are ${number(perfil.relevo.grupo)} aged 55 or older ` +
        `(all occupations ${number(perfil.relevo.conjunto)}).`
      : '';
    lines.push(`- Who works in it (${perfil.cuando.join(', ')}): ${rows.join('; ')}.${relief}`);
  }
  return lines;
}

/**
 * The job market of the occupation in Catalonia (earnings are for Spain).
 * @param {InformeBreve['mercado']} market @returns {string[]}
 */
function marketLines(market) {
  const lines = [...hiringLines(market), ...employmentLines(market), ...peopleAndPlaceLines(market)];
  return lines.length ? ['Job market in Catalonia:', ...lines] : [];
}

/**
 * The general context: companies, sectors and what to watch.
 * @param {InformeBreve} report @returns {string[]}
 */
function contextLines({ empresas, sectores, senales }) {
  const lines = [];
  if (typeof empresas?.cataluna.total === 'number') {
    lines.push(
      `Companies in Catalonia (INE business survey, ${empresas.encuesta.periodo}; a general figure, not about this ` +
        `occupation): ${number(empresas.cataluna.total)}%. Measure: ${short(empresas.encuesta.medida)}.`,
    );
  }
  if (sectores?.sectores.length) {
    const sectors = sectores.sectores
      .slice(0, MAX_SECTORS)
      .map(({ nombre, porcentaje }) => `${short(nombre)} ${number(porcentaje)}%`);
    lines.push(`Sectors where the occupation's group works (census, ${sectores.periodo}): ${sectors.join('; ')}.`);
  }
  if (senales.length) {
    const signals = senales.map(({ clave, proxima }) => `${SIGNAL[clave]}${proxima ? ` (next date: ${proxima})` : ''}`);
    lines.push(`What to watch: ${signals.join('; ')}.`);
  }
  return lines;
}

/**
 * Whether a value has the shape of a brief report, as far as the sheet reads it.
 * @param {unknown} value @returns {value is InformeBreve}
 */
function isReport(value) {
  const report = /** @type {Partial<InformeBreve> | null} */ (typeof value === 'object' ? value : null);
  return (
    typeof report?.ocupacion?.titulo === 'string' &&
    Array.isArray(report.ocupacion.cno4) &&
    Array.isArray(report.tareas) &&
    Array.isArray(report.menosExpuestas) &&
    Array.isArray(report.senales) &&
    typeof report.capacidad === 'object' &&
    typeof report.mercado === 'object' &&
    report.mercado !== null
  );
}

/**
 * The facts sheet of a report: every fact the Keeper may use, and nothing else.
 * @param {unknown} brief the report's `InformeBreve` (src/dominio/tipos-informe-breve.ts)
 * @returns {string} the sheet; empty if `brief` is not a report
 */
export function factsFromReport(brief) {
  if (!isReport(brief)) {
    return '';
  }
  /** @type {string[]} */
  let lines;
  try {
    lines = [
      ...exposureLines(brief),
      ...taskLines(brief),
      ...usageLines(brief),
      ...marketLines(brief.mercado),
      ...contextLines(brief),
    ];
  } catch {
    // The report arrives from the engine untyped. One that does not have the expected shape gives no sheet, and
    // without a sheet the Keeper declines to explain: better silent than explaining half-read facts.
    return '';
  }
  let size = 0;
  return lines
    .filter((line) => {
      size += line.length + 1;
      return size <= MAX_FACTS_CHARS;
    })
    .join('\n');
}
