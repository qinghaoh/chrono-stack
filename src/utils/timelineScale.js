import { yearToUnit, unitToYear } from './timelineParser';

/**
 * Pure helpers for the timeline viewport: zooming, axis ticks and label fitting.
 * A "view" is the visible slice of time: { min, max } in time units.
 */

// Zooming stops once this few time units fill the chart
const MIN_VIEW_UNITS = 2;

// Vertical layout: keeps two or three categories from becoming huge
export const MAX_LANE_WIDTH = 240;

/**
 * Keep a view inside the full range. A null view means "fit everything".
 * Returns `full` itself when nothing is zoomed, so callers can compare by identity.
 */
export function clampView(view, full) {
  const fullSpan = full.max - full.min;
  if (!view) return full;

  const span = Math.max(view.max - view.min, Math.min(MIN_VIEW_UNITS, fullSpan));
  if (span >= fullSpan * 0.999) return full;

  const center = (view.min + view.max) / 2;
  const min = Math.min(Math.max(center - span / 2, full.min), full.max - span);
  return { min, max: min + span };
}

/**
 * Zoom by a factor (> 1 zooms in) while keeping `anchor` at the same place on screen
 */
export function zoomView(view, full, factor, anchor = (view.min + view.max) / 2) {
  const span = view.max - view.min;
  const newSpan = Math.max(span / factor, Math.min(MIN_VIEW_UNITS, full.max - full.min));
  const min = anchor - ((anchor - view.min) / span) * newSpan;
  return clampView({ min, max: min + newSpan }, full);
}

export function panView(view, full, delta) {
  if (view === full) return full;
  return clampView({ min: view.min + delta, max: view.max + delta }, full);
}

/**
 * Pan by the smallest amount that makes the whole unit visible
 */
export function revealUnit(view, full, unit) {
  if (unit < view.min) return panView(view, full, unit - view.min);
  if (unit + 1 > view.max) return panView(view, full, unit + 1 - view.max);
  return view;
}

export function clampUnit(unit, range) {
  return Math.min(Math.max(unit, Math.floor(range.min)), Math.ceil(range.max) - 1);
}

// Smallest of 1, 2, 5, 10, 20, 50, ... that is at least `minimum`
function niceStep(minimum) {
  let magnitude = 1;
  for (;;) {
    for (const base of [1, 2, 5]) {
      if (base * magnitude >= minimum) return base * magnitude;
    }
    magnitude *= 10;
  }
}

function multiplesInView(view, step, offset = 0) {
  const ticks = [];
  for (let i = Math.ceil((view.min - offset) / step); i * step + offset < view.max; i++) {
    ticks.push({ time: i * step + offset + 0, index: i }); // + 0 turns -0 into 0
  }
  return ticks;
}

/**
 * Axis ticks on round dates, at least `minGap` pixels apart. Each has a running index
 * that stays the same while panning, for the alternating scale bar.
 */
export function getTicks(view, length, resolution, minGap) {
  if (length <= 0) return [];
  const minUnits = (minGap * (view.max - view.min)) / length;

  if (resolution === 'month') {
    const step = [1, 3, 6].find(months => months >= minUnits) ?? 12 * niceStep(minUnits / 12);
    return multiplesInView(view, step);
  }

  if (resolution === 'day') {
    if (minUnits <= 1) return multiplesInView(view, 1);
    const weeks = [7, 14].find(days => days >= minUnits);
    if (weeks) return multiplesInView(view, weeks, 4); // day 4 = 1970-01-05, a Monday

    const months = [1, 3, 6].find(count => count * 28 >= minUnits);
    const yearStep = months ? 1 : niceStep(minUnits / 365);
    const firstYear = Math.floor(unitToYear(view.min, resolution) / yearStep) * yearStep;
    const ticks = [];
    for (let year = firstYear; yearToUnit(year, resolution) < view.max; year += yearStep) {
      for (let month = 0; month < 12; month += months ?? 12) {
        const time = yearToUnit(year, resolution, month);
        const index = months ? (year * 12 + month) / months : year / yearStep;
        if (time >= view.min && time < view.max) ticks.push({ time, index });
      }
    }
    return ticks;
  }

  return multiplesInView(view, niceStep(minUnits));
}

/**
 * Events that include the given time unit (both ends inclusive, as in the data)
 */
export function isActiveAt(event, unit) {
  return Math.floor(event.start) <= unit && unit <= Math.floor(event.end);
}

/**
 * Events in one lane can overlap, and later ones are drawn on top. Find the longest
 * stretch of events[index] between `from` and `to` that stays uncovered, for its label.
 * Expects events sorted by lane, then by start time.
 */
export function getUncoveredSpan(events, index, from, to) {
  const event = events[index];
  let best = [from, from];
  let cursor = from;
  for (let i = index + 1; i < events.length && cursor < to; i++) {
    const other = events[i];
    if (other.lane !== event.lane || other.start > event.visualEnd) break;
    if (Math.min(other.visualStart, to) - cursor > best[1] - best[0]) {
      best = [cursor, Math.min(other.visualStart, to)];
    }
    cursor = Math.max(cursor, other.visualEnd);
  }
  return to - cursor > best[1] - best[0] ? [cursor, to] : best;
}

const WIDE_CHARACTER = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\u3000-\u303f\uff00-\uffef]/u;

/**
 * Estimate text width in pixels
 */
export function estimateTextWidth(text, fontSize, bold = false) {
  let width = 0;
  for (const char of text) {
    width += WIDE_CHARACTER.test(char) ? fontSize : fontSize * 0.6;
  }
  return bold ? width * 1.05 : width;
}

function truncateToWidth(text, fontSize, maxWidth) {
  const chars = Array.from(text);
  while (chars.length > 1 && estimateTextWidth(`${chars.join('')}…`, fontSize, true) > maxWidth) {
    chars.pop();
  }
  return `${chars.join('')}…`;
}

function fitName(name, { startStr, endStr }, room, height) {
  const date = `(${startStr} - ${endStr})`;

  if (height >= 34 && estimateTextWidth(name, 13, true) <= room) {
    if (estimateTextWidth(date, 11) <= room) {
      return [{ name, size: 13 }, { date, size: 11 }];
    }
    const halves = [`(${startStr} -`, `${endStr})`];
    if (height >= 48 && halves.every(half => estimateTextWidth(half, 10) <= room)) {
      return [{ name, size: 13 }, ...halves.map(half => ({ date: half, size: 10 }))];
    }
  }

  if (height >= 14) {
    const nameWidth = estimateTextWidth(name, 12, true);
    if (nameWidth + 5 + estimateTextWidth(date, 10) <= room) return [{ name, date, size: 12 }];
    if (nameWidth <= room) return [{ name, size: 12 }];
  }

  if (height >= 11 && estimateTextWidth(name, 10, true) <= room) return [{ name, size: 10 }];
  return null;
}

/**
 * Pick the most detailed label that fits a bar, as lines of { name?, noteRef?, date?, size }.
 * Falls back from name and dates, to the name only, to nothing.
 */
export function fitLabel(event, width, height) {
  const room = width - 8;
  if (event.noteIndex) {
    const noteRef = ` [${event.noteIndex}]`;
    const lines = fitName(event.name + noteRef, event, room, height);
    if (lines) return [{ ...lines[0], name: event.name, noteRef }, ...lines.slice(1)];
  }

  const lines = fitName(event.name, event, room, height);
  if (lines) return lines;
  if (height >= 14 && room >= 40) return [{ name: truncateToWidth(event.name, 12, room), size: 12 }];
  return [];
}

// Reference chart length for choosing an orientation. Fixed, so that resizing the
// window never flips the chart.
const REFERENCE_LENGTH = 1000;

/**
 * Names are wide but short, so dense data is readable much sooner on a vertical time axis.
 * Go vertical when fewer than half of the names would fit horizontally without zooming.
 */
export function suggestOrientation(events, range) {
  const pixelsPerUnit = REFERENCE_LENGTH / (range.max - range.min);
  const fitting = events.filter(event =>
    (event.visualEnd - event.visualStart) * pixelsPerUnit >= estimateTextWidth(event.name, 12, true) + 8
  );
  return fitting.length < events.length / 2 ? 'vertical' : 'horizontal';
}
