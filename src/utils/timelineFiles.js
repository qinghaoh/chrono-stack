import { CSV_COLUMNS, writeCsv } from './csv';

/**
 * Reading uploaded data files and writing downloads. Everything stays in the browser.
 */

/** @import { Resolution, TimelineEvent } from './timelineParser' */

const MAX_FILE_SIZE = 10 * 1024 * 1024;

function decode(buffer, encoding) {
  try {
    return new TextDecoder(encoding, { fatal: true }).decode(buffer);
  } catch {
    return null;
  }
}

/**
 * Read a text file as { text, encoding }, or { error } with a translation key.
 * Excel saves plain CSV in the encoding of the system, so files that are not Unicode are
 * tried as Chinese, in the encoding that goes with the language of the page first.
 * @param {File} file
 * @param {string} language
 * @returns {Promise<{ text?: string, encoding?: string, error?: string }>}
 */
export async function readTextFile(file, language) {
  if (file.size > MAX_FILE_SIZE) return { error: 'fileTooLarge' };

  let buffer;
  try {
    buffer = await file.arrayBuffer();
  } catch {
    return { error: 'fileUnreadable' }; // a folder, or a file that is gone or locked
  }

  const [first, second] = new Uint8Array(buffer);
  const isExcel = (first === 0x50 && second === 0x4b) || (first === 0xd0 && second === 0xcf);
  if (isExcel) return { error: 'fileIsExcel' };

  let encodings = language === 'zh-TW' ? ['utf-8', 'big5', 'gb18030'] : ['utf-8', 'gb18030', 'big5'];
  if (first === 0xff && second === 0xfe) encodings = ['utf-16le'];
  if (first === 0xfe && second === 0xff) encodings = ['utf-16be'];

  for (const encoding of encodings) {
    const text = decode(buffer, encoding);
    if (text?.includes('\0')) break;
    if (text !== null) return { text: text.replace(/\r\n?/g, '\n'), encoding };
  }
  return { error: 'fileUnreadable' };
}

/**
 * The finest resolution used by the dates of the events
 * @param {TimelineEvent[]} events
 * @returns {Resolution}
 */
export function detectResolution(events) {
  const parts = events.flatMap(({ startStr, endStr }) => [startStr, endStr])
    .map(date => date.replace(/^-/, '').split('-').length);
  return /** @type {Resolution[]} */ (['year', 'month', 'day'])[parts.reduce((max, count) => Math.max(max, count), 1) - 1];
}

/**
 * Group events by category in the given order of category ids, which number the categories
 * by first appearance
 * @param {TimelineEvent[]} events
 * @param {number[] | null} categoryOrder
 */
export function orderEvents(events, categoryOrder) {
  if (!categoryOrder) return events;
  const categories = [...new Set(events.map(event => event.category))];
  const places = new Map(categoryOrder.map((id, place) => [categories[id], place]));
  return [...events].sort((a, b) => places.get(a.category) - places.get(b.category));
}

/** @param {TimelineEvent[]} events */
export function toCsv(events) {
  const rows = events.map(event => [
    event.category ?? '', event.name, event.startStr, event.endStr, event.note ?? '',
  ]);
  return writeCsv([CSV_COLUMNS, ...rows]);
}

/**
 * Write events in the text format, one category per line. Commas and vertical bars
 * separate entries there, so inside names and notes they become their full-width forms.
 * @param {TimelineEvent[]} events
 * @param {string | null} [title]
 */
export function toText(events, title = null) {
  let replacedCount = 0;
  const clean = (value) => {
    const cleaned = value.replaceAll(',', '，').replaceAll('|', '｜').replace(/\s*\n\s*/g, ' ');
    if (cleaned !== value) replacedCount++;
    return cleaned;
  };

  const entriesByCategory = new Map();
  for (const { category, name, startStr, endStr, note } of events) {
    if (!entriesByCategory.has(category)) entriesByCategory.set(category, []);
    entriesByCategory.get(category).push(
      `${clean(name)}:${startStr} - ${endStr}${note ? `{${clean(note)}}` : ''}`
    );
  }

  const lines = Array.from(entriesByCategory, ([category, entries]) =>
    `${category === null ? '' : `${clean(category)}|`}${entries.join(',')}\n`
  );
  const body = lines.join('');
  // A blank title keeps a name that starts with # from being read as one
  const titleLine = title || body.startsWith('#') ? `# ${title ?? ''}\n` : '';
  return { text: titleLine + body, replacedCount };
}

export function saveFile(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name.replace(/[\\/:*?"<>|]/g, '-');
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/**
 * The mark at the start tells Excel that the file is UTF-8, so that Chinese shows correctly
 */
export function saveText(name, text, type) {
  saveFile(name, `\ufeff${text}`, `${type};charset=utf-8`);
}
