import { readCsv } from './csv';

/**
 * Timeline data is either a CSV table (see csv.js) or text, after an optional "# Title".
 * In text, an entry is "Category|Name:Start - End{Note}". Category and note are optional,
 * and dates are "2020", "2020-01" or "2020-01-15".
 */

/**
 * @typedef {'year' | 'month' | 'day'} Resolution
 * @typedef {{ line: number, text: string, reason: 'format' | 'name' | 'dates' | 'order' }} Problem
 */

/**
 * An entry of the data
 * @typedef {object} TimelineEvent
 * @property {string} name
 * @property {string | null} category as in the data, with its renames
 * @property {number} start in units of the resolution, such as months
 * @property {number} end the last unit, which is included
 * @property {string} startStr the date, such as "2020-01-15"
 * @property {string} endStr
 * @property {string | null} note
 * @property {number} [noteIndex] the number of the footnote, if there is a note
 */

/**
 * A part of an event with the same width from one time to another. `left` and `right` are
 * fractions of the category's width.
 * @typedef {{ from: number, to: number, left: number, right: number }} Segment
 */

/**
 * An event with its place in its category. For `visualStart` and `visualEnd` see shareUnits.
 * @typedef {TimelineEvent & { categoryId: number, visualStart: number, visualEnd: number, segments: Segment[] }} PlacedEvent
 */

/**
 * @typedef {object} Category
 * @property {number} id
 * @property {string | null} label null for events without a category
 * @property {{ year: number, name: string }[]} transitions its renames
 * @property {number} trackCount how many events run side by side at most
 */

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Days since 1970-01-01. Uses UTC so the local time zone can't shift a date.
 */
function toDayNumber(year, monthIndex, day) {
  const date = new Date(0);
  date.setUTCFullYear(year, monthIndex, day);
  return Math.floor(date.getTime() / MS_PER_DAY);
}

/**
 * Convert "YYYY", "YYYY-MM" or "YYYY-MM-DD" to a number of time units, or NaN if it is
 * not a real date. Parts finer than the resolution are dropped, missing ones are the first.
 */
function parseTimeValue(value, resolution) {
  const match = value.match(/^(-?\d+)(?:-(\d{1,2}))?(?:-(\d{1,2}))?$/);
  if (!match) return NaN;

  const [year, month, day] = [match[1], match[2] ?? 1, match[3] ?? 1].map(Number);
  if (month < 1 || month > 12) return NaN;
  const daysInMonth = toDayNumber(year, month, 1) - toDayNumber(year, month - 1, 1);
  if (day < 1 || day > daysInMonth) return NaN;

  if (resolution === 'month') return year * 12 + (month - 1);
  if (resolution === 'day') return toDayNumber(year, month - 1, day);
  return year;
}

/**
 * Format numeric time value back to string based on resolution
 * @param {number} value
 * @param {Resolution} resolution
 */
export function formatTimeValue(value, resolution) {
  switch (resolution) {
    case 'year':
      return Math.round(value).toString();

    case 'month': {
      const months = Math.floor(value);
      const year = Math.floor(months / 12);
      const month = months - year * 12 + 1;
      return `${year}-${month.toString().padStart(2, '0')}`;
    }

    case 'day': {
      const date = new Date(Math.floor(value) * MS_PER_DAY);
      const year = date.getUTCFullYear();
      const month = (date.getUTCMonth() + 1).toString().padStart(2, '0');
      const day = date.getUTCDate().toString().padStart(2, '0');
      return `${year}-${month}-${day}`;
    }

    default:
      return Math.round(value).toString();
  }
}

/**
 * Convert between calendar years and time units of the given resolution
 * @param {number} year
 * @param {Resolution} resolution
 */
export function yearToUnit(year, resolution, monthIndex = 0) {
  if (resolution === 'month') return year * 12 + monthIndex;
  if (resolution === 'day') return toDayNumber(year, monthIndex, 1);
  return year;
}

/**
 * @param {number} unit
 * @param {Resolution} resolution
 */
export function unitToYear(unit, resolution) {
  if (resolution === 'month') return Math.floor(unit / 12);
  if (resolution === 'day') return new Date(Math.floor(unit) * MS_PER_DAY).getUTCFullYear();
  return Math.floor(unit);
}

// "Name:Start - End" with an optional "{note}"
const DATE = String.raw`-?\d+(?:[-/]\d{1,2}){0,2}`;
const ENTRY_PATTERN = new RegExp(String.raw`^(.+):\s*(${DATE})\s*-\s*(${DATE})\s*(?:\{(.*)\})?$`);

/**
 * Split text into entries: [{ line, text, category, name, start, end, note }].
 * Fields are missing from entries that are malformed.
 */
function readText(input) {
  const splitCategory = (text) => {
    const pipeIndex = text.indexOf('|');
    return pipeIndex < 0
      ? ['', text.trim()]
      : [text.substring(0, pipeIndex).trim(), text.substring(pipeIndex + 1).trim()];
  };

  const lines = input.split('\n').map((text, i) => ({ text, line: i + 1 }));

  // Compact format: "Category|Entry1,Entry2,..." with one category per line.
  // Otherwise each entry has its own category: "Category|Entry1,Category|Entry2,..."
  const isCompactFormat = lines.some(({ text }) => {
    const parts = text.split('|');
    return parts.length === 2 && parts[1].includes(',');
  });

  return lines.flatMap(({ text, line }) => {
    const [lineCategory, content] = isCompactFormat ? splitCategory(text) : ['', text];
    return content.split(',').map(entry => entry.trim()).filter(entry => entry).map(entry => {
      const [category, body] = isCompactFormat ? [lineCategory, entry] : splitCategory(entry);
      const [, name, start, end, note] = body.match(ENTRY_PATTERN) ?? [];
      return { line, text: entry, category, name, start, end, note };
    });
  });
}

/**
 * Take a title such as "# 唐朝藩鎮" off the first line: { title, body }. The line stays blank
 * in the body, so that line numbers don't change. The space may be missing, unless the line
 * has dates, as in "#1:2020 - 2021". Excel adds quotes and empty cells to the line.
 */
function splitTitle(input) {
  const [, before, line, after] = input.match(/^(\s*)(.*)([^]*)$/);
  const [, quote, space, title] = line.match(/^("?)[#＃](\s*)(.*?)\1[\s,;]*$/) ?? [];
  if (title === undefined || (!space && /[:,;\t]\s*-?\d/.test(title))) return { title: null, body: input };
  return { title: (quote ? title.replaceAll('""', '"') : title) || null, body: before + after };
}

/**
 * A rename such as "邠寧{885:靜難軍}" may be in any line of its category. Give every entry of
 * the category all of its renames.
 */
function shareTransitions(entries) {
  const transitionsByName = new Map();
  for (const { category } of entries) {
    const { baseName, transitions } = parseCategoryWithTransitions(category);
    if (!transitionsByName.has(baseName)) transitionsByName.set(baseName, new Set());
    transitions.forEach(({ year, name }) => transitionsByName.get(baseName).add(`{${year}:${name}}`));
  }
  return entries.map(entry => {
    const { baseName } = parseCategoryWithTransitions(entry.category);
    return { ...entry, category: baseName && baseName + [...transitionsByName.get(baseName)].join('') };
  });
}

/**
 * Write dates one way: "2024/1/5" becomes "2024-01-05"
 */
function normalizeDate(value) {
  return value.replaceAll('/', '-').replace(/(?<=\d)-(?=\d(-|$))/g, '-0');
}

/**
 * Parse timeline data. The title is null if there is none, and entries that can't be used are
 * returned as problems.
 * @param {string} input
 * @param {Resolution} [resolution]
 * @returns {{ title: string | null, events: TimelineEvent[], problems: Problem[] }}
 */
export function parseTimelineData(input, resolution = 'year') {
  const { title, body } = splitTitle(input);
  const table = readCsv(body);
  const entries = shareTransitions(table ?? readText(body));
  const events = [];
  const problems = [];
  let noteIndex = 1;

  for (const { line, text, category, name, start, end, note } of entries) {
    if (!name) {
      problems.push({ line, text, reason: table ? 'name' : 'format' });
      continue;
    }

    const [startStr, endStr] = [start, end].map(normalizeDate);
    const startTime = parseTimeValue(startStr, resolution);
    const endTime = parseTimeValue(endStr, resolution);
    if (isNaN(startTime) || isNaN(endTime)) {
      problems.push({ line, text, reason: 'dates' });
    } else if (endTime < startTime) {
      problems.push({ line, text, reason: 'order' });
    } else {
      events.push({
        name: name.trim(),
        category: category || null,
        start: startTime,
        end: endTime,
        startStr,
        endStr,
        note: note?.trim() || null,
        ...(note?.trim() && { noteIndex: noteIndex++ }),
      });
    }
  }

  return { title, events, problems };
}

/**
 * Whether the data is written as a CSV table
 */
export function isTable(input) {
  return readCsv(splitTitle(input).body) !== null;
}

/**
 * Decide which part of its first and last time unit each event gets, as visualStart and
 * visualEnd. When one event ends in the unit where another starts, they share that unit
 * instead of overlapping: 房琯(758-759), 李傀(760-760), 桑如珪(760-760), 郭子儀(760-761)
 * divide the year 760 into three.
 */
function shareUnits(events) {
  const units = new Map(); // unit -> { endings, singles, startings }
  const getUnit = (unit) => {
    if (!units.has(unit)) units.set(unit, { endings: 0, singles: [], startings: 0 });
    return units.get(unit);
  };
  for (const event of events) {
    if (event.start === event.end) {
      getUnit(event.start).singles.push(event);
    } else {
      getUnit(event.start).startings = 1;
      getUnit(event.end).endings = 1;
    }
  }

  return events.map(event => {
    const first = getUnit(event.start);
    const last = getUnit(event.end);
    const firstParts = first.endings + first.singles.length + first.startings;
    const lastParts = last.endings + last.singles.length + last.startings;
    const isSingle = event.start === event.end;
    const startPart = isSingle ? first.endings + first.singles.indexOf(event) : firstParts - 1;
    const endPart = isSingle ? startPart + 1 : 1;
    return {
      ...event,
      visualStart: event.start + startPart / firstParts,
      visualEnd: event.end + endPart / lastParts,
    };
  });
}

/**
 * Place events that overlap side by side on tracks, and give each event its `segments`.
 * An event fills the whole width, except where others run next to it.
 * Expects events sorted by start time, all from one group of overlapping events.
 */
function placeSideBySide(group) {
  const trackEnds = [];
  const placed = group.map(event => {
    const free = trackEnds.findIndex(end => end <= event.start);
    const track = free < 0 ? trackEnds.length : free;
    trackEnds[track] = event.end;
    return { ...event, track };
  });
  const trackCount = trackEnds.length;

  const events = placed.map(({ track, ...event }) => {
    const { visualStart, visualEnd } = event;
    const others = placed.filter(other =>
      other.track !== track && other.visualStart < visualEnd && other.visualEnd > visualStart
    );
    const times = [...new Set([
      visualStart,
      ...others.flatMap(other => [other.visualStart, other.visualEnd]),
      visualEnd,
    ])].filter(time => time >= visualStart && time <= visualEnd).sort((a, b) => a - b);

    const segments = [];
    for (let i = 0; i < times.length - 1; i++) {
      const [from, to] = [times[i], times[i + 1]];
      const tracks = others
        .filter(other => other.visualStart < to && other.visualEnd > from)
        .map(other => other.track);
      const left = tracks.some(other => other < track) ? track / trackCount : 0;
      const right = Math.min(trackCount, ...tracks.filter(other => other > track)) / trackCount;
      const last = segments.at(-1);
      if (last?.left === left && last.right === right) last.to = to;
      else segments.push({ from, to, left, right });
    }
    return { ...event, segments };
  });

  return { events, trackCount };
}

/**
 * Lay out the events of one category
 */
function layOutCategory(categoryEvents) {
  const sorted = shareUnits([...categoryEvents].sort((a, b) => a.start - b.start || a.end - b.end));

  const groups = []; // events that overlap, directly or through others
  let groupEnd = -Infinity;
  for (const event of sorted) {
    if (event.start >= groupEnd) groups.push([]);
    groups.at(-1).push(event);
    groupEnd = Math.max(groupEnd, event.end);
  }

  const placed = groups.map(placeSideBySide);
  return {
    events: placed.flatMap(({ events }) => events),
    trackCount: Math.max(...placed.map(group => group.trackCount)),
  };
}

/**
 * Lay out all events by category. Categories are numbered by first appearance.
 * @param {TimelineEvent[]} events
 * @returns {{ events: PlacedEvent[], categories: Category[] }}
 */
export function processEvents(events) {
  const eventsByCategory = new Map();
  for (const event of events) {
    if (!eventsByCategory.has(event.category)) eventsByCategory.set(event.category, []);
    eventsByCategory.get(event.category).push(event);
  }

  const laidOut = Array.from(eventsByCategory.values(), layOutCategory);
  return {
    events: laidOut.flatMap(({ events: placed }, categoryId) => placed.map(event => ({ ...event, categoryId }))),
    categories: Array.from(eventsByCategory.keys(), (category, id) => {
      const { baseName, transitions } = parseCategoryWithTransitions(category);
      return { id, label: baseName, transitions, trackCount: laidOut[id].trackCount };
    }),
  };
}

/**
 * Get footnotes from events (events that have notes)
 * @param {TimelineEvent[]} events
 */
export function getFootnotes(events) {
  return events
    .filter(e => e.note && e.noteIndex)
    .map(e => ({
      index: e.noteIndex,
      name: e.name,
      note: e.note,
    }))
    .sort((a, b) => a.index - b.index);
}

/**
 * Parse category name with optional transitions
 * Format: "OriginalName{year:NewName}{year2:AnotherName}"
 * Returns: { baseName: string, transitions: [{year: number, name: string}] }
 */
function parseCategoryWithTransitions(categoryStr) {
  if (!categoryStr) return { baseName: null, transitions: [] };

  const transitions = [];
  let baseName = categoryStr;

  // Extract all {year:name} patterns
  const transitionPattern = /\{(-?\d+):([^}]+)\}/g;
  let match;

  while ((match = transitionPattern.exec(categoryStr)) !== null) {
    transitions.push({
      year: parseInt(match[1], 10),
      name: match[2].trim(),
    });
  }

  // Remove transition patterns from base name
  baseName = categoryStr.replace(transitionPattern, '').trim();

  // Sort transitions by year
  transitions.sort((a, b) => a.year - b.year);

  return { baseName, transitions };
}

/**
 * The name of a category without its renames, or null for entries without a category
 * @param {string | null} category
 */
export function getCategoryName(category) {
  return parseCategoryWithTransitions(category).baseName;
}

/**
 * Get the time range for all events (using visual positions if available)
 * @param {(TimelineEvent & Partial<PlacedEvent>)[]} events
 */
export function getTimeRange(events) {
  if (events.length === 0) {
    return { min: 0, max: 100 };
  }

  const starts = events.map(e => e.visualStart !== undefined ? e.visualStart : e.start);
  const ends = events.map(e => e.visualEnd !== undefined ? e.visualEnd : e.end);

  return {
    min: Math.min(...starts),
    max: Math.max(...ends),
  };
}
