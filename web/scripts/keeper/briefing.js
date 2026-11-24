// The full briefing of a report: 350 to 500 words that go through the whole report. With the cloud allowed and a
// connection, it is written there in one request, because a long document reads better from the larger model. Without
// them, Gemini Nano writes it on the device. Its window is short and it takes a single turn per request, so the
// briefing is written one section at a time (routing.js, reason `document-in-parts`):
//
//   1. The facts sheet is split by section (facts.js, `sheetParts`): each request carries only its section's facts.
//   2. Each section is one single-turn request with the instruction every report task uses (prompts.js), so the
//      sections join into a document of the same shape as the cloud's: short paragraphs, the conclusion first, and
//      figures as the sheet writes them (wording.js).
//   3. Each section is checked like the other report answers: no figure that is not in its facts. One that fails is
//      asked for once more. If it fails again, the section is written with the fixed text the interface gives for it,
//      without AI, and the result lists those sections, so the document is never left half written without a word.
//   4. The interface hears of each section as it starts (`onPart`), and receives each section once it is checked
//      (`onChunk`): the number of the part moves on only when the previous one is finished.
//
// The document written in the cloud is checked the same way, as a whole: it is shown as it is written only as far as
// its figures are in the sheet, and one that fails is asked for once more (runner.js, runChecked).

import { asSheet, sheetParts } from './facts.js';
import { onlyKnownFigures, reportPrompt, reportSystem } from './prompts.js';
import { ATTEMPTS, routeTask, runChecked, runRouted } from './runner.js';

/** @import { SheetParts } from './facts.js' */
/** @import { Prompt } from './prompts.js' */
/** @import { RunReason } from './routing.js' */
/** @import { Context, Off, Routed, Source } from './runner.js' */

/** @typedef {'occupation' | 'tasks' | 'market' | 'ai-at-work' | 'closing'} SectionId */
/**
 * A section of the briefing: which parts of the sheet it reads and what it asks for.
 * @typedef {{ id: SectionId, facts: (parts: SheetParts) => string[], request: string }} Section
 */
/** A section with the facts it carries. @typedef {{ id: SectionId, facts: string, request: string }} Planned */
/**
 * What the briefing needs besides the facts sheet.
 * @typedef {Object} BriefingOptions
 * @property {string} uiLanguage The language the person reads.
 * @property {unknown} [report] The report's InformeBreve: without it, the briefing cannot be split by sections.
 * @property {AbortSignal} [signal]
 * @property {(chunk: string) => void} [onChunk] Called with each new piece of text as it is written.
 * @property {(part: number, parts: number) => void} [onPart] Called as each section starts, on the device.
 * @property {(section: SectionId) => string} [fixedPart] The text, without AI, of a section that could not be written.
 */
/**
 * The briefing, with the routing reason that decided where it was written. `fixed` lists the sections written with
 * their fixed text.
 * @typedef {{ source: Source, reason: RunReason, text: string, fixed?: SectionId[] }} Briefing
 */

const LANGUAGES_READ = Object.freeze(['en', 'es']);

/** What every section is told, so that the sections read as one document and not as five answers. */
const ONE_PART =
  'This is one part of a longer briefing that other parts complete. Do not greet, do not sum up the whole report ' +
  'and do not announce what comes next. Write one or two short paragraphs, each opening with a plain phrase ' +
  'instead of a heading.';

/**
 * The sections, in the order of the cloud's briefing. The closing reads the overall score, the tasks that stay with
 * the person and what to watch, which is what one recommendation is taken from.
 * @type {readonly Section[]}
 */
export const SECTIONS = Object.freeze([
  {
    id: 'occupation',
    facts: (parts) => parts.exposure,
    request:
      'Write the opening, in 60 to 100 words. Start with the conclusion: how much generative AI reaches this work ' +
      'and what that means for the person. Then say how sure the report is, in everyday words.',
  },
  {
    id: 'tasks',
    facts: (parts) => [...parts.tasks, ...parts.leastExposed],
    request:
      "Write the part about the person's tasks, in 70 to 110 words. Go from the most to the least exposed and say " +
      'what each score means for the person. End with the tasks that stay most with them.',
  },
  {
    id: 'market',
    facts: (parts) => parts.market,
    request:
      'Write the part about the job market, in 70 to 110 words. Say what each figure means for the person, not ' +
      'only the figure.',
  },
  {
    id: 'ai-at-work',
    facts: (parts) => [...parts.usage, ...parts.context],
    request:
      'Write the part about how people use generative AI at work today, in 50 to 90 words: people like this ' +
      'person, and what AI can complete. Say when a figure is general and not about this occupation.',
  },
  {
    id: 'closing',
    facts: (parts) => [...parts.exposure, ...parts.leastExposed, ...parts.watch],
    request:
      'Close the briefing in 30 to 60 words with one single recommendation: the one thing worth looking at first, ' +
      'taken from the sheet. Do not repeat the figures.',
  },
]);

/**
 * The sections of a report's briefing that have facts to write about: a section without data is skipped, as the
 * cloud's briefing skips it.
 * @param {unknown} report the report's InformeBreve @param {string} uiLanguage @returns {Planned[]}
 */
export function briefingSections(report, uiLanguage) {
  const parts = sheetParts(report, uiLanguage);
  if (!parts) {
    return [];
  }
  return SECTIONS.flatMap(({ id, facts, request }) => {
    const lines = facts(parts);
    return lines.length ? [{ id, facts: asSheet(lines), request }] : [];
  });
}

/**
 * The single-turn request of one section.
 * @param {Planned} section @param {string} language @returns {Prompt}
 */
export function sectionPrompt({ facts, request }, language) {
  return { system: reportSystem(language), user: `FACTS\n${facts}\n\nREQUEST\n${ONE_PART} ${request}` };
}

/**
 * A section as the model wrote it, if it passes the check: some text, and no figure it did not read.
 * @param {string} text @param {string} read @returns {string | null}
 */
export function readSection(text, read) {
  const written = text.trim();
  return written && onlyKnownFigures(written, read) ? written : null;
}

/**
 * Writes one section on the route already decided, with one more attempt if the first does not pass its check.
 * @param {Context} context @param {Routed} routed @param {Planned} section @param {AbortSignal} [signal]
 * @returns {Promise<string | null>} null if no attempt passed
 */
async function writeSection(context, routed, section, signal) {
  const prompt = sectionPrompt(section, routed.decision.outputLanguage);
  if (prompt.system.length + prompt.user.length > routed.settings.deviceMaxChars) {
    return null;
  }
  const inputs = [...LANGUAGES_READ, routed.decision.outputLanguage];
  for (let attempt = 0; attempt < ATTEMPTS && !signal?.aborted; attempt += 1) {
    const outcome = await runRouted(context, { ...routed, prompt }, inputs, signal ? { signal } : {});
    const text = 'off' in outcome ? null : readSection(outcome.text, outcome.sent);
    if (text) {
      return text;
    }
  }
  return null;
}

/**
 * Writes the briefing on the device, section by section.
 * @param {Context} context @param {Routed} routed @param {BriefingOptions} options
 * @returns {Promise<Briefing | Off>}
 */
async function writeOnDevice(context, routed, { uiLanguage, report, signal, onChunk, onPart, fixedPart }) {
  const sections = briefingSections(report, uiLanguage);
  if (!sections.length) {
    // A report received from another device has no sheet to split: whole, it does not fit the device.
    return { off: 'too-long' };
  }
  /** @type {string[]} */
  const written = [];
  /** @type {SectionId[]} */
  const fixed = [];
  for (const [index, section] of sections.entries()) {
    onPart?.(index + 1, sections.length);
    const text = await writeSection(context, routed, section, signal);
    if (signal?.aborted) {
      return { off: 'failed', aborted: true };
    }
    if (!text) {
      fixed.push(section.id);
    }
    const paragraph = text ?? fixedPart?.(section.id) ?? '';
    onChunk?.(`${written.length ? '\n\n' : ''}${paragraph}`);
    written.push(paragraph);
  }
  const done = { source: /** @type {const} */ ('device'), reason: routed.decision.reason, text: written.join('\n\n') };
  return fixed.length ? { ...done, fixed } : done;
}

/**
 * The full briefing: in the cloud with permission and a connection, otherwise on the device by sections.
 * @param {Context} context @param {string} facts the facts sheet @param {BriefingOptions} options
 * @returns {Promise<Briefing | Off>}
 */
export async function writeBriefing(context, facts, options) {
  if (!facts?.trim()) {
    return { off: 'failed' };
  }
  const { uiLanguage, signal, onChunk } = options;
  const languages = { inputs: [...LANGUAGES_READ, uiLanguage], output: uiLanguage };
  /** @param {string} language */
  const build = (language) => reportPrompt('brief', facts, { language });
  try {
    const routed = await routeTask(context, { task: 'brief', build, languages });
    if ('off' in routed) {
      return routed;
    }
    if (routed.decision.reason === 'document-in-parts') {
      return await writeOnDevice(context, routed, options);
    }
    const outcome = await runChecked(context, routed, languages.inputs, { signal, onChunk });
    return 'off' in outcome
      ? outcome
      : { source: outcome.source, reason: outcome.decision.reason, text: outcome.text.trim() };
  } catch (error) {
    if (signal?.aborted) {
      return { off: 'failed', aborted: true };
    }
    console.warn('The Keeper could not write the briefing.', error);
    return { off: 'failed' };
  }
}

/**
 * Where the briefing would be written now, for the interface to say so before the person asks for it.
 * @param {Context} context @param {string} uiLanguage
 * @returns {Promise<{ route: 'cloud' | 'device' } | Off>}
 */
export async function briefingRoute(context, uiLanguage) {
  try {
    const languages = { inputs: [...LANGUAGES_READ, uiLanguage], output: uiLanguage };
    const routed = await routeTask(context, { task: 'brief', build: () => ({ system: '', user: '' }), languages });
    return 'off' in routed ? routed : { route: routed.decision.route };
  } catch {
    return { off: 'failed' };
  }
}
