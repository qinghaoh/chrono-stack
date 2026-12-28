import { readCsv } from './csv';

/**
 * Timeline data is either a CSV table (see csv.js) or text.
 * The text format depends on resolution and layering mode:
 *
 * Auto-layering (overlaps determine layers):
 * - Year: "Name:2020 - 2021"
 * - Month: "Name:2020-01 - 2021-12"
 * - Day: "Name:2020-01-15 - 2021-03-20"
 *
 * Fixed-layering (categories determine layers):
 * - Year: "Category|Name:2020 - 2021"
 * - Month: "Category|Name:2020-01 - 2021-12"
 * - Day: "Category|Name:2020-01-15 - 2021-03-20"
 */

const MS_PER_DAY = 24 * 60 * 60 * 1000;

// Label of the lane for entries without a category, when others have one
export const UNCATEGORIZED = 'Uncategorized';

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
 */
export function yearToUnit(year, resolution, monthIndex = 0) {
  if (resolution === 'month') return year * 12 + monthIndex;
  if (resolution === 'day') return toDayNumber(year, monthIndex, 1);
  return year;
}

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
 * In a table, a rename such as "邠寧{885:靜難軍}" may be on any row of its category.
 * Give every row of the category all of its renames.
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
 * Parse timeline data. Entries that can't be used are returned as problems:
 * [{ line, text, reason: 'format' | 'name' | 'dates' | 'order' }]
 */
export function parseTimelineData(input, resolution = 'year') {
  const table = readCsv(input);
  const entries = table ? shareTransitions(table) : readText(input);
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

  return { events, problems };
}

/**
 * Calculate layers for events
 * - If events have categories, use fixed layering by category
 * - Otherwise, use auto-layering based on time overlaps
 */
export function calculateLayers(events) {
  if (events.length === 0) return [];

  // Check if events have categories
  const hasCategories = events.some(e => e.category !== null);

  if (hasCategories) {
    return calculateFixedLayers(events);
  } else {
    return calculateAutoLayers(events);
  }
}

/**
 * Auto-layering: Events that overlap in time go on different layers
 */
function calculateAutoLayers(events) {
  // Sort events by start time, then by end time
  const sortedEvents = [...events].sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    return a.end - b.end;
  });

  const layers = [];

  for (const event of sortedEvents) {
    // Find the first layer where this event can fit
    let placed = false;
    for (let i = 0; i < layers.length; i++) {
      const layer = layers[i];
      const lastEvent = layer[layer.length - 1];

      // Check if there's no overlap with the last event in this layer
      if (lastEvent.end <= event.start) {
        layer.push({ ...event, layer: i });
        placed = true;
        break;
      }
    }

    // If no suitable layer found, create a new one
    if (!placed) {
      layers.push([{ ...event, layer: layers.length }]);
    }
  }

  // Flatten the layers array
  return layers.flat();
}

/**
 * Fixed-layering: Each category gets its own dedicated layer
 */
function calculateFixedLayers(events) {
  // Group events by category (raw category string with transitions)
  const categoryMap = new Map();
  const categoryOrder = [];
  const categoryParsed = new Map(); // Store parsed category info

  for (const event of events) {
    const cat = event.category || UNCATEGORIZED;
    if (!categoryMap.has(cat)) {
      categoryMap.set(cat, []);
      categoryOrder.push(cat);
      // Parse category name and transitions
      categoryParsed.set(cat, parseCategoryWithTransitions(cat));
    }
    categoryMap.get(cat).push(event);
  }

  // Assign layer index to each category and sort events within each layer
  const result = [];
  categoryOrder.forEach((category, layerIndex) => {
    const categoryEvents = categoryMap.get(category);
    const parsed = categoryParsed.get(category);

    // Sort events by start time within the category
    categoryEvents.sort((a, b) => {
      if (a.start !== b.start) return a.start - b.start;
      return a.end - b.end;
    });

    categoryEvents.forEach(event => {
      result.push({
        ...event,
        layer: layerIndex,
        layerLabel: parsed.baseName,
        layerTransitions: parsed.transitions,
      });
    });
  });

  return result;
}

/**
 * Get footnotes from events (events that have notes)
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
 * Get category labels for fixed-layering mode
 * Returns a Map of layer -> { label: string, transitions: [{year: number, name: string}] }
 */
export function getCategoryLabels(events) {
  const labels = new Map();
  for (const event of events) {
    if (event.layerLabel && !labels.has(event.layer)) {
      labels.set(event.layer, {
        label: event.layerLabel,
        transitions: event.layerTransitions || [],
      });
    }
  }
  return labels;
}

/**
 * Adjust overlapping events within the same layer
 * For each time unit, if N events include it, divide that unit into N parts
 *
 * Example: 李傀(760-760), 桑如珪(760-760), 郭子儀(760-761), 臧希讓(761-762)
 * - Year 760: shared by 3 events → each gets 1/3
 * - Year 761: shared by 2 events (郭子儀, 臧希讓) → each gets 1/2
 * - 郭子儀's visual duration = 1/3 (for 760) + 1/2 (for 761) = 5/6
 */
function adjustOverlappingEvents(events) {
  if (events.length === 0) return events;

  // Group events by layer
  const layerGroups = {};
  events.forEach(event => {
    const layer = event.layer;
    if (!layerGroups[layer]) {
      layerGroups[layer] = [];
    }
    layerGroups[layer].push(event);
  });

  const adjustedEvents = [];

  // Process each layer
  Object.values(layerGroups).forEach(layerEvents => {
    // Events that include a time unit, sorted by start time, then by duration (shorter first)
    const unitCache = new Map();
    const getEventsInUnit = (unit) => {
      if (!unitCache.has(unit)) {
        unitCache.set(unit, layerEvents
          .filter(e => Math.floor(e.start) <= unit && Math.floor(e.end) >= unit)
          .sort((a, b) => {
            if (a.start !== b.start) return a.start - b.start;
            return (a.end - a.start) - (b.end - b.start);
          }));
      }
      return unitCache.get(unit);
    };

    // Calculate visual positions: each event takes its share of its first and last unit
    const layerAdjusted = layerEvents.map(event => {
      const startUnit = Math.floor(event.start);
      const eventsInStartUnit = getEventsInUnit(startUnit);
      const visualStart = startUnit + eventsInStartUnit.indexOf(event) / eventsInStartUnit.length;

      const endUnit = Math.floor(event.end);
      const eventsInEndUnit = getEventsInUnit(endUnit);
      const visualEnd = endUnit + (eventsInEndUnit.indexOf(event) + 1) / eventsInEndUnit.length;

      return {
        ...event,
        visualStart,
        visualEnd,
      };
    });

    adjustedEvents.push(...layerAdjusted);
  });

  return adjustedEvents;
}

/**
 * Get the time range for all events (using visual positions if available)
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

/**
 * Process events: calculate layers and adjust overlapping events
 */
export function processEvents(events) {
  const layeredEvents = calculateLayers(events);
  return adjustOverlappingEvents(layeredEvents);
}
