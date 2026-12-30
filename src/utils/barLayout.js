import { getTimeRange } from './timelineParser';
import { fitLabel, getLaneHeight, getLaneWidthLimit } from './timelineScale';

/**
 * Where the bars of the chart and their labels go, in pixels
 */

/**
 * @import { Category, PlacedEvent, Segment } from './timelineParser'
 * @import { LabelLine, View } from './timelineScale'
 */

/**
 * An event in the lane of the chart that shows its category. `key` and `colorIndex` stay the
 * same while categories are hidden or moved.
 * @typedef {PlacedEvent & { lane: number, key?: number, colorIndex?: number }} ChartEvent
 */

/**
 * @typedef {object} Bar
 * @property {ChartEvent} event
 * @property {number} x
 * @property {number} y
 * @property {number} width
 * @property {number} height
 * @property {string | null} outline the path of its shape, or null for a simple rectangle
 * @property {LabelLine[]} lines its label, which has no lines if nothing fits
 * @property {number} [labelX] the center of the label
 * @property {number} [labelY]
 */

const STACKING_LANE = 64; // below this, a name of four characters doesn't fit across the column
const MIN_WIDENING = 6; // pixels for which a bar has to stay wider to be drawn that way

/** @param {number} laneSize */
export const getLaneGap = laneSize => (laneSize < 24 ? 2 : 6);

/**
 * Turn "along the time axis / across the lanes" into x and y
 * @param {number} along
 * @param {number} across
 * @param {number} length
 * @param {number} breadth
 * @param {boolean} vertical
 */
export function toBox(along, across, length, breadth, vertical) {
  return vertical
    ? { x: across, y: along, width: breadth, height: length }
    : { x: along, y: across, width: length, height: breadth };
}

/**
 * Leave out stretches where a bar would widen for only a few pixels. `segments` are in
 * pixels, along the time axis and across it.
 * @param {Segment[]} segments
 */
function dropSlivers(segments) {
  const simplified = [];
  segments.forEach((segment, i) => {
    const narrower = segment.to - segment.from < MIN_WIDENING && [segments[i - 1], segments[i + 1]].find(neighbor =>
      neighbor && neighbor.left >= segment.left && neighbor.right <= segment.right
    );
    const { left, right } = narrower || segment;
    const last = simplified.at(-1);
    if (last?.left === left && last.right === right) last.to = segment.to;
    else simplified.push({ ...segment, left, right });
  });
  return simplified;
}

/**
 * Put the label where it can say the most: in one segment of the bar, or in the part that
 * several segments in a row have in common
 * @param {ChartEvent} event
 * @param {Segment[]} segments
 * @param {boolean} vertical
 * @param {'first' | 'instead' | false} stacking
 */
function placeLabel(event, segments, vertical, stacking) {
  /** @type {Pick<Bar, 'lines' | 'labelX' | 'labelY'> & { score: number, area: number }} */
  let best = { lines: [], score: 0, area: 0 };
  for (let i = 0; i < segments.length; i++) {
    let { left, right } = segments[i];
    for (let j = i; j < segments.length; j++) {
      left = Math.max(left, segments[j].left);
      right = Math.min(right, segments[j].right);
      if (right <= left) break;

      const { from } = segments[i];
      const { to } = segments[j];
      const { x, y, width, height } = toBox(from, left, to - from, right - left, vertical);
      const lines = fitLabel(event, width, height, stacking);
      const score = lines.reduce((sum, { name = '', noteRef = '', date = '', size }) =>
        sum + (name.length + noteRef.length + date.length) * size, 0);
      const area = width * height;
      if (score > best.score || (score === best.score && area > best.area)) {
        best = { lines, score, area, labelX: x + width / 2, labelY: y + height / 2 };
      }
    }
  }
  return best;
}

/**
 * The outline of a bar that is narrower where others run next to it. `segments` are in
 * pixels, along the time axis and across it.
 * @param {Segment[]} segments
 * @param {boolean} vertical
 */
function getOutline(segments, vertical) {
  // The gap before a neighbor belongs to this bar, so step aside that much earlier
  const getStep = (i, side, isNarrower) => {
    const { from, to } = segments[i];
    return isNarrower(segments[i + 1][side], segments[i][side]) ? Math.max(from, to - 1) : to;
  };
  const right = [];
  const left = [];
  segments.forEach((segment, i) => {
    const isLast = i === segments.length - 1;
    right.push([segment.right, i === 0 ? segment.from : right.at(-1)[1]]);
    right.push([segment.right, isLast ? segment.to : getStep(i, 'right', (next, now) => next < now)]);
    left.push([segment.left, i === 0 ? segment.from : left.at(-1)[1]]);
    left.push([segment.left, isLast ? segment.to : getStep(i, 'left', (next, now) => next > now)]);
  });
  const points = [...right, ...left.reverse()].map(([across, along]) => (vertical ? [across, along] : [along, across]));
  return `M${points.map(point => point.map(value => Math.round(value * 100) / 100).join(' ')).join('L')}Z`;
}

/**
 * Lay out the `events` in the `view`. `timeLength` is how long the time axis is, and the lanes
 * start at `lanesOffset`.
 * @param {ChartEvent[]} events
 * @param {View} view
 * @param {{ timeLength: number, laneSize: number, lanesOffset?: number, vertical: boolean }} layout
 * @returns {Bar[]}
 */
export function layOutBars(events, view, { timeLength, laneSize, lanesOffset = 0, vertical }) {
  const scale = timeLength / (view.max - view.min);
  const breadth = laneSize - getLaneGap(laneSize);
  if (scale <= 0 || breadth <= 0) return [];
  const stacking = vertical ? (laneSize < STACKING_LANE ? 'first' : 'instead') : false;

  return events.flatMap((event) => {
    const segments = dropSlivers(event.segments
      .filter(({ from, to }) => from < view.max && to > view.min)
      .map(({ from, to, left, right }) => ({
        from: (Math.max(from, view.min) - view.min) * scale,
        to: (Math.min(to, view.max) - view.min) * scale,
        left: lanesOffset + event.lane * laneSize + left * breadth,
        right: lanesOffset + event.lane * laneSize + right * breadth - (right < 1 && breadth > 8 ? 1 : 0),
      })));
    if (segments.length === 0) return [];

    const start = segments[0].from;
    const length = segments.at(-1).to - start;
    const drawnLength = Math.max(1, length > 4 ? length - 1 : length); // 1px gap between neighbors
    segments.at(-1).to = Math.max(segments.at(-1).from, start + drawnLength);
    const left = Math.min(...segments.map(segment => segment.left));
    const right = Math.max(...segments.map(segment => segment.right));

    return [{
      event,
      ...toBox(start, left, drawnLength, right - left, vertical),
      outline: segments.length > 1 ? getOutline(segments, vertical) : null,
      ...placeLabel(event, segments, vertical, stacking),
    }];
  });
}

// The plot in a window of 1440 x 900 pixels. Fixed, so that resizing the window never flips the
// chart.
const REFERENCE = { width: 1150, height: 750, lanesWidth: 930 };
const MAX_HEIGHT = 1000; // about one screen

/** @param {Bar[]} bars */
const countNames = bars => bars.filter(({ event, lines }) => lines.map(line => line.name ?? '').join('') === event.name).length;

/**
 * The direction of the time axis that shows more names before zooming. A horizontal one makes
 * the chart taller with each category, so it has to fit in about one screen. When no names fit
 * either way, a vertical one shows them sooner.
 * @param {PlacedEvent[]} events
 * @param {Category[]} categories
 */
export function suggestOrientation(events, categories) {
  const laneHeight = getLaneHeight(categories);
  if (laneHeight * categories.length > MAX_HEIGHT) return 'vertical';

  const range = getTimeRange(events);
  const placed = events.map(event => ({ ...event, lane: event.categoryId }));
  const laneWidth = Math.min(getLaneWidthLimit(categories), REFERENCE.lanesWidth / categories.length);
  const horizontal = countNames(layOutBars(placed, range, { timeLength: REFERENCE.width, laneSize: laneHeight, vertical: false }));
  const vertical = countNames(layOutBars(placed, range, { timeLength: REFERENCE.height, laneSize: laneWidth, vertical: true }));
  return horizontal > 0 && horizontal >= vertical ? 'horizontal' : 'vertical';
}
