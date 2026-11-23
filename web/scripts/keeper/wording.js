// How the facts sheet (facts.js) writes what the sources publish in their own language. The brief report carries
// some fields as text already composed in Spanish: periods ("12 meses a junio de 2026", "enero-septiembre de 2026"),
// month names, survey wording and the official names of groups and sectors. Handed to a model as they are, those
// words leak into an answer in another language, half translated. So, before the sheet is written:
//
//   - Dates and periods are parsed and written again in the person's language with Intl.DateTimeFormat. Spanish and
//     Catalan month names are both recognized.
//   - Official names that exist only in Spanish or Catalan are kept exactly as published, in double quotes, and the
//     sheet says they are official names. The model is told to copy quoted text literally (prompts.js).
//   - Wording the sheet cannot parse is never passed bare: it is quoted as the source's own wording.

/** Month names as the Spanish and Catalan sources write them, January first. */
const MONTHS = Object.freeze({
  es: Object.freeze([
    'enero',
    'febrero',
    'marzo',
    'abril',
    'mayo',
    'junio',
    'julio',
    'agosto',
    'septiembre',
    'octubre',
    'noviembre',
    'diciembre',
  ]),
  ca: Object.freeze([
    'gener',
    'febrer',
    'març',
    'abril',
    'maig',
    'juny',
    'juliol',
    'agost',
    'setembre',
    'octubre',
    'novembre',
    'desembre',
  ]),
});
const MONTHS_PER_YEAR = 12;
/** "junio de 2026", "juny de 2026", "d'abril de 2026", "de juny del 2026". */
const MONTH_YEAR = /^(?:de |d['’])?(\p{L}+) (?:de|del) (\d{4})$/u;
/** "enero-septiembre de 2026", "de gener a setembre de 2026". */
const MONTH_RANGE = /^(?:de )?(\p{L}+) ?(?:-|–|a) ?(?:d['’])?(\p{L}+) (?:de|del) (\d{4})$/u;
/** "12 meses a junio de 2026", "12 mesos fins al juny de 2026". */
const TWELVE_MONTHS_TO = /^12 (?:meses|mesos) (?:fins a l['’]|fins al|fins a|hasta|a)\s?(.+)$/u;
/** A quarter: "2026T2" (labor force survey) or "2026-T1" (business survey). */
const QUARTER = /^(\d{4})-?T([1-4])$/u;
/** A day: "2026-11-14". */
const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/u;
/** A year, or a span of years as the sources label them: "2021", "2020-21", "2022-2025". */
const YEARS = /^\d{4}(?:[-–]\d{2,4})?$/u;

/** How each language names a quarter. Intl has no quarter format, so these few are written here. */
const QUARTER_NAMES = Object.freeze({
  en: (/** @type {number} */ quarter, /** @type {number} */ year) => `Q${quarter} ${year}`,
  es: (/** @type {number} */ quarter, /** @type {number} */ year) => `${quarter}.º trimestre de ${year}`,
  ca: (/** @type {number} */ quarter, /** @type {number} */ year) =>
    `${quarter}${['r', 'n', 'r', 't'][quarter - 1]} trimestre del ${year}`,
});

/**
 * Writes the dates and periods of the sources in one language.
 * @typedef {Object} Wording
 * @property {string} language The BCP 47 tag the sheet is written for.
 * @property {(text: string | null | undefined) => string} period A period or a date of a source, in that language.
 * @property {(month: string) => string} twelveMonthsTo The twelve months that end in a month of a source
 *   ("junio de 2026" gives "July 2025 – June 2026" in English).
 * @property {(value: number | string) => string} count A whole number of people or euros, grouped the way that
 *   language writes it ("11788" gives "11,788" in English and "11.788" in Spanish), so the model copies it ready to read.
 */

/**
 * The month (0 to 11) of a Spanish or Catalan month name, or -1.
 * @param {string | undefined} name @returns {number}
 */
function monthIndex(name) {
  const lower = String(name ?? '').toLowerCase();
  const spanish = MONTHS.es.indexOf(lower);
  return spanish >= 0 ? spanish : MONTHS.ca.indexOf(lower);
}

/**
 * The first day of a month, as a UTC date (the formats below use UTC, so the day never shifts).
 * @param {number} year @param {number} month 0 to 11 @returns {Date}
 */
function monthStart(year, month) {
  return new Date(Date.UTC(year, month, 1));
}

/**
 * A language Intl knows, or English.
 * @param {string} language @returns {string}
 */
function knownLanguage(language) {
  try {
    return Intl.DateTimeFormat.supportedLocalesOf([language]).length ? language : 'en';
  } catch {
    return 'en';
  }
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
 * The months and years a period covers, or null if it is not one of the forms the sources use.
 * @param {string} text @returns {{ from: Date, to: Date } | { quarter: number, year: number } | null}
 */
function parsePeriod(text) {
  const twelve = TWELVE_MONTHS_TO.exec(text);
  const single = MONTH_YEAR.exec(twelve ? (twelve[1] ?? '') : text);
  if (single) {
    const month = monthIndex(single[1]);
    const year = Number(single[2]);
    if (month < 0) {
      return null;
    }
    const to = monthStart(year, month);
    return { from: twelve ? monthStart(year, month - MONTHS_PER_YEAR + 1) : to, to };
  }
  const range = twelve ? null : MONTH_RANGE.exec(text);
  if (range && monthIndex(range[1]) >= 0 && monthIndex(range[2]) >= 0) {
    const year = Number(range[3]);
    return { from: monthStart(year, monthIndex(range[1])), to: monthStart(year, monthIndex(range[2])) };
  }
  const quarter = QUARTER.exec(text);
  return quarter ? { quarter: Number(quarter[2]), year: Number(quarter[1]) } : null;
}

/**
 * The wording of the sources in `language`, the language of the interface the person reads.
 * @param {string} language @returns {Wording}
 */
export function wordingFor(language) {
  const tag = knownLanguage(language);
  const months = new Intl.DateTimeFormat(tag, { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const days = new Intl.DateTimeFormat(tag, { dateStyle: 'long', timeZone: 'UTC' });
  const quarterName = QUARTER_NAMES[/** @type {keyof typeof QUARTER_NAMES} */ (tag.slice(0, 2))] ?? QUARTER_NAMES.en;
  /** @param {string | null | undefined} value */
  const period = (value) => {
    const text = oneLine(value);
    if (!text || YEARS.test(text)) {
      return text;
    }
    const [, year, month, date] = ISO_DAY.exec(text) ?? [];
    if (year) {
      return plainSpaces(days.format(new Date(Date.UTC(Number(year), Number(month) - 1, Number(date)))));
    }
    const parsed = parsePeriod(text);
    if (!parsed) {
      return verbatim(text, "the source's wording");
    }
    if ('quarter' in parsed) {
      return quarterName(parsed.quarter, parsed.year);
    }
    return parsed.from.getTime() === parsed.to.getTime()
      ? plainSpaces(months.format(parsed.to))
      : plainSpaces(months.formatRange(parsed.from, parsed.to));
  };
  /** @param {string} month */
  const twelveMonthsTo = (month) => {
    const text = oneLine(month);
    return MONTH_YEAR.test(text) ? period(`12 meses a ${text}`) : verbatim(text, "the source's wording");
  };
  const integers = new Intl.NumberFormat(tag, { maximumFractionDigits: 0 });
  /** @param {number | string} value */
  const count = (value) => {
    const number = typeof value === 'number' ? value : Number(value);
    return Number.isFinite(number) ? plainSpaces(integers.format(number)) : oneLine(String(value ?? ''));
  };
  return { language: tag, period, twelveMonthsTo, count };
}

/**
 * Intl separates the parts of a date with thin and no-break spaces; the sheet is plain text with ordinary ones.
 * @param {string} text @returns {string}
 */
function plainSpaces(text) {
  return text.replace(/[\u00a0\u2009\u202f]/gu, ' ');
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
