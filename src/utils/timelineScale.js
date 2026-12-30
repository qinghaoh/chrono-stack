import { yearToUnit, unitToYear } from './timelineParser';

/**
 * Pure helpers for the timeline viewport: zooming, axis ticks and label fitting
 */

/** @import { Category, Resolution, TimelineEvent } from './timelineParser' */

/**
 * The visible slice of time, or all of it, in time units
 * @typedef {{ min: number, max: number }} View
 */

/**
 * A line of a label. With `isStacked`, the name has one character on each line.
 * @typedef {{ name?: string, noteRef?: string, date?: string, size: number, isStacked?: boolean }} LabelLine
 */

// Zooming stops once this few time units fill the chart
const MIN_VIEW_UNITS = 2;

// The most that a lane needs across the time axis, and how much more for each further
// event that runs next to the first
const MAX_LANE_WIDTH = 240;
const EXTRA_LANE_WIDTH = 140;
const MAX_LANE_HEIGHT = 64;
const EXTRA_LANE_HEIGHT = 44;
const MIN_BAR_HEIGHT = 30;

/** @param {Pick<Category, 'trackCount'>[]} lanes */
const getTrackCount = lanes => Math.max(...lanes.map(lane => lane.trackCount));

/**
 * Vertical layout: keeps two or three categories from becoming huge
 * @param {Pick<Category, 'trackCount'>[]} lanes
 */
export function getLaneWidthLimit(lanes) {
  return MAX_LANE_WIDTH + EXTRA_LANE_WIDTH * (getTrackCount(lanes) - 1);
}

/**
 * Horizontal layout: lanes share a comfortable height, and make the chart taller where
 * events overlap a lot
 * @param {Pick<Category, 'trackCount'>[]} lanes
 */
export function getLaneHeight(lanes) {
  const trackCount = getTrackCount(lanes);
  const roomForTracks = Math.min(MIN_BAR_HEIGHT * trackCount, 920 / lanes.length);
  const limit = MAX_LANE_HEIGHT + EXTRA_LANE_HEIGHT * (trackCount - 1);
  return Math.min(limit, Math.max(MIN_BAR_HEIGHT, roomForTracks, 460 / lanes.length));
}

/**
 * Keep a view inside the full range. A null view means "fit everything".
 * Returns `full` itself when nothing is zoomed, so callers can compare by identity.
 * @param {View | null} view
 * @param {View} full
 * @returns {View}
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
 * @param {View} view
 * @param {View} full
 * @param {number} factor
 */
export function zoomView(view, full, factor, anchor = (view.min + view.max) / 2) {
  const span = view.max - view.min;
  const newSpan = Math.max(span / factor, Math.min(MIN_VIEW_UNITS, full.max - full.min));
  const min = anchor - ((anchor - view.min) / span) * newSpan;
  return clampView({ min, max: min + newSpan }, full);
}

/**
 * @param {View} view
 * @param {View} full
 * @param {number} delta
 */
export function panView(view, full, delta) {
  if (view === full) return full;
  return clampView({ min: view.min + delta, max: view.max + delta }, full);
}

/**
 * Pan by the smallest amount that makes the whole unit visible
 * @param {View} view
 * @param {View} full
 * @param {number} unit
 */
export function revealUnit(view, full, unit) {
  if (unit < view.min) return panView(view, full, unit - view.min);
  if (unit + 1 > view.max) return panView(view, full, unit + 1 - view.max);
  return view;
}

/**
 * @param {number} unit
 * @param {View} range
 */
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
 * @param {View} view
 * @param {number} length in pixels
 * @param {Resolution} resolution
 * @param {number} minGap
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
 * @param {Pick<TimelineEvent, 'start' | 'end'>} event
 * @param {number} unit
 */
export function isActiveAt(event, unit) {
  return Math.floor(event.start) <= unit && unit <= Math.floor(event.end);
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

// Names that can be written from top to bottom, as in old books
const UPRIGHT_NAME = /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}（）]{2,}$/u;
export const STACKED_LINE_HEIGHT = 1.1;

function fitStackedName(name, width, height) {
  if (!UPRIGHT_NAME.test(name)) return null;
  const chars = Array.from(name);
  const size = [13, 12, 10].find(size => size + 3 <= width && chars.length * size * STACKED_LINE_HEIGHT + 4 <= height);
  return size ? chars.map(char => ({ name: char, size, isStacked: true })) : null;
}

/**
 * Pick the most detailed label that fits a bar. Falls back from name and dates, to the name
 * only, to nothing. With `stacking`, a name may have one character on each line: 'first', or
 * 'instead' of one that doesn't fit.
 * @param {Pick<TimelineEvent, 'name' | 'startStr' | 'endStr' | 'noteIndex'>} event
 * @param {number} width
 * @param {number} height
 * @param {'first' | 'instead' | false} [stacking]
 * @returns {LabelLine[]}
 */
export function fitLabel(event, width, height, stacking) {
  const room = width - 8;
  const stacked = stacking && fitStackedName(event.name, width, height);
  if (stacked && stacking === 'first') return stacked;

  if (event.noteIndex) {
    const noteRef = ` [${event.noteIndex}]`;
    const lines = fitName(event.name + noteRef, event, room, height);
    if (lines) return [{ ...lines[0], name: event.name, noteRef }, ...lines.slice(1)];
  }

  const lines = fitName(event.name, event, room, height);
  if (lines) return lines;
  if (stacked) return stacked;
  if (height >= 14 && room >= 40) return [{ name: truncateToWidth(event.name, 12, room), size: 12 }];
  return [];
}
