// How the facts sheet (facts.js) writes what the sources publish in their own language. The brief report carries
// some fields as text already composed in Spanish: periods ("12 meses a junio de 2026", "enero-septiembre de 2026"),
// month names, survey wording and the official names of groups and sectors. Handed to a model as they are, those
// words leak into an answer in another language, half translated. So, before the sheet is written:
//
//   - Dates and periods are parsed and written again in the person's language with the product's own date and number
//     tables (fechas.js and cifras.js), the same ones the web and the printed report use, so the Keeper never writes a
//     date or a figure differently from the page next to it. Spanish and Catalan month names are both recognized.
//   - Official names that exist only in Spanish or Catalan are kept exactly as published, in double quotes, and the
//     sheet says they are official names. The model is told to copy quoted text literally (prompts.js).
//   - Wording the sheet cannot parse is never passed bare: it is quoted as the source's own wording.

import { cifra } from '../cifras.js';
import { fechaLarga, mesYAnio, nombresDeLosMeses, partesDelDia } from '../fechas.js';

/** @import { IdiomaFecha } from '../fechas.js' */

/** The languages the sheet is written in: those of the interface. Any other falls back to English. */
const LANGUAGES = Object.freeze(['es', 'ca', 'en']);
/** Month names as the Spanish and Catalan sources write them, January first (from fechas.js). */
const SOURCE_MONTHS = Object.freeze([nombresDeLosMeses('es'), nombresDeLosMeses('ca')]);
const MONTHS_PER_YEAR = 12;
/** The digits of the year and of the month in a day written as YYYY-MM-DD, the form the date tables read. */
const YEAR_DIGITS = 4;
const MONTH_DIGITS = 2;
/** "junio de 2026", "juny de 2026", "d'abril de 2026", "de juny del 2026". */
const MONTH_YEAR = /^(?:de |d['’])?(\p{L}+) (?:de|del) (\d{4})$/u;
/** "enero-septiembre de 2026", "de gener a setembre de 2026". */
const MONTH_RANGE = /^(?:de )?(\p{L}+) ?(?:-|–|a) ?(?:d['’])?(\p{L}+) (?:de|del) (\d{4})$/u;
/** "12 meses a junio de 2026", "12 mesos fins al juny de 2026". */
const TWELVE_MONTHS_TO = /^12 (?:meses|mesos) (?:fins a l['’]|fins al|fins a|hasta|a)\s?(.+)$/u;
/** A quarter: "2026T2" (labor force survey) or "2026-T1" (business survey). */
const QUARTER = /^(\d{4})-?T([1-4])$/u;
/** A day: "2026-11-14". */
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/u;
/** A year, or a span of years as the sources label them: "2021", "2020-21", "2022-2025". */
const YEARS = /^\d{4}(?:[-–]\d{2,4})?$/u;

/** How each language names a quarter. The date tables have no quarter form, so these few are written here. */
const QUARTER_NAMES = Object.freeze({
  en: (/** @type {number} */ quarter, /** @type {number} */ year) => `Q${quarter} ${year}`,
  es: (/** @type {number} */ quarter, /** @type {number} */ year) => `${quarter}.º trimestre de ${year}`,
  ca: (/** @type {number} */ quarter, /** @type {number} */ year) =>
    `${quarter}${['r', 'n', 'r', 't'][quarter - 1]} trimestre del ${year}`,
});
/**
 * What joins the first month of a range to the last one of the same year: English spaces the dash ("January –
 * September 2026"); Spanish and Catalan close it up ("enero–septiembre de 2026").
 */
const RANGE_DASH = Object.freeze({ en: ' – ', es: '–', ca: '–' });

/**
 * A month of a year: its ordinal goes from 1 (January) to 12.
 * @typedef {{ year: number, ordinal: number }} Month
 */

/**
 * Writes the dates and periods of the sources in one language.
 * @typedef {Object} Wording
 * @property {IdiomaFecha} language The language the sheet is written in.
 * @property {(text: string | null | undefined) => string} period A period or a date of a source, in that language.
 * @property {(month: string) => string} twelveMonthsTo The twelve months that end in a month of a source
 *   ("junio de 2026" gives "July 2025 – June 2026" in English).
 * @property {(year: number, month: number) => string} twelveMonthsEndingIn The twelve months that end in a month given
 *   by its numbers (2026 and 6 give "July 2025 – June 2026" in English).
 * @property {(value: number | string | null | undefined) => string} count A whole number of people or euros, grouped
 *   the way that language writes it ("11788" gives "11,788" in English and "11.788" in Spanish), so the model copies it
 *   ready to read; what is not a number is written as it comes, and nothing as an empty text.
 */

/**
 * The month (1 to 12) of a Spanish or Catalan month name, or 0.
 * @param {string | undefined} name @returns {number}
 */
function monthNumber(name) {
  const lower = String(name ?? '').toLowerCase();
  for (const months of SOURCE_MONTHS) {
    const index = months.indexOf(lower);
    if (index >= 0) {
      return index + 1;
    }
  }
  return 0;
}

/**
 * The month `back` months before a month (0 gives the same month).
 * @param {Month} month @param {number} back @returns {Month}
 */
function monthsBefore({ year, ordinal }, back) {
  const count = year * MONTHS_PER_YEAR + (ordinal - 1) - back;
  return { year: Math.floor(count / MONTHS_PER_YEAR), ordinal: (count % MONTHS_PER_YEAR) + 1 };
}

/**
 * The first day of a month, as the date tables read it.
 * @param {Month} month
 */
function firstDay({ year, ordinal }) {
  return partesDelDia(`${String(year).padStart(YEAR_DIGITS, '0')}-${String(ordinal).padStart(MONTH_DIGITS, '0')}-01`);
}

/**
 * One of the interface languages for a BCP 47 tag ("en-GB" is English), or English.
 * @param {string} language @returns {IdiomaFecha}
 */
function sheetLanguage(language) {
  const base = String(language ?? '')
    .toLowerCase()
    .split('-')[0];
  return /** @type {IdiomaFecha} */ (LANGUAGES.find((known) => known === base) ?? 'en');
}

/**
 * Text kept exactly as the source wrote it, in double quotes (a double quote inside it becomes a single one, so the
 * quotes always close where the text ends). `what` says what it is, for example "official Spanish name".
 * @param {string} text @param {string} [what] @returns {string}
 */
export function verbatim(text, what) {
  const quoted = `"${oneLine(text).replaceAll('"', "'")}"`;
  return what ? `${quoted} (${what})` : quoted;
}

/**
 * The months a period covers, or its quarter, or null if it is not one of the forms the sources use.
 * @param {string} text @returns {{ from: Month, to: Month } | { quarter: number, year: number } | null}
 */
function parsePeriod(text) {
  const twelve = TWELVE_MONTHS_TO.exec(text);
  const single = MONTH_YEAR.exec(twelve ? (twelve[1] ?? '') : text);
  if (single) {
    const to = { year: Number(single[2]), ordinal: monthNumber(single[1]) };
    if (!to.ordinal) {
      return null;
    }
    return { from: twelve ? monthsBefore(to, MONTHS_PER_YEAR - 1) : to, to };
  }
  const range = twelve ? null : MONTH_RANGE.exec(text);
  if (range && monthNumber(range[1]) && monthNumber(range[2])) {
    const year = Number(range[3]);
    return { from: { year, ordinal: monthNumber(range[1]) }, to: { year, ordinal: monthNumber(range[2]) } };
  }
  const quarter = QUARTER.exec(text);
  return quarter ? { quarter: Number(quarter[2]), year: Number(quarter[1]) } : null;
}

/**
 * A span of months in one language: one month ("September 2026"), months of one year ("January – September 2026") or
 * of two ("July 2025 – June 2026").
 * @param {Month} from @param {Month} to @param {IdiomaFecha} language @returns {string}
 */
function monthSpan(from, to, language) {
  const last = mesYAnio(firstDay(to), language);
  if (from.year === to.year && from.ordinal === to.ordinal) {
    return last;
  }
  if (from.year === to.year) {
    return `${nombresDeLosMeses(language)[from.ordinal - 1]}${RANGE_DASH[language]}${last}`;
  }
  return `${mesYAnio(firstDay(from), language)} – ${last}`;
}

/**
 * The wording of the sources in `language`, the language of the interface the person reads.
 * @param {string} language @returns {Wording}
 */
export function wordingFor(language) {
  const tag = sheetLanguage(language);
  /** @param {string | null | undefined} value */
  const period = (value) => {
    const text = oneLine(value);
    if (!text || YEARS.test(text)) {
      return text;
    }
    if (ISO_DAY.test(text)) {
      return fechaLarga(partesDelDia(text), tag);
    }
    const parsed = parsePeriod(text);
    if (!parsed) {
      return verbatim(text, "the source's wording");
    }
    if ('quarter' in parsed) {
      return QUARTER_NAMES[tag](parsed.quarter, parsed.year);
    }
    return monthSpan(parsed.from, parsed.to, tag);
  };
  /** @param {string} month */
  const twelveMonthsTo = (month) => {
    const text = oneLine(month);
    return MONTH_YEAR.test(text) ? period(`12 meses a ${text}`) : verbatim(text, "the source's wording");
  };
  /** @param {number} year @param {number} month */
  const twelveMonthsEndingIn = (year, month) =>
    monthSpan(monthsBefore({ year, ordinal: month }, MONTHS_PER_YEAR - 1), { year, ordinal: month }, tag);
  /** @param {number | string | null | undefined} value */
  const count = (value) => {
    // Number(null) and Number('') are 0: a missing value must not read as zero people.
    if (value === null || value === undefined || value === '') {
      return '';
    }
    const number = typeof value === 'number' ? value : Number(value);
    return Number.isFinite(number) ? cifra(number, 0, tag) : oneLine(String(value ?? ''));
  };
  return { language: tag, period, twelveMonthsTo, twelveMonthsEndingIn, count };
}

/**
 * A value as one line of text.
 * @param {unknown} value @returns {string}
 */
function oneLine(value) {
  return String(value ?? '')
    .replace(/\s+/g, ' ')
    .trim();
}
