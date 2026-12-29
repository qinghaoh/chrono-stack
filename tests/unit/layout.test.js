import { describe, expect, test } from 'vitest';
import { parseTimelineData, processEvents } from '../../src/utils/timelineParser';
import examples from '../../src/data/examples.json';
import tangCircuits from '../../src/data/jiedushi.txt?raw';

const layOut = (text, resolution) => processEvents(parseTimelineData(text, resolution).events);
const close = (a, b) => Math.abs(a - b) < 1e-9;

test('a year is shared by those who end and start in it', () => {
  const { events } = layOut('房琯:758 - 759,李傀:760 - 760,桑如珪:760 - 760,郭子儀:760 - 761');
  expect(events.map(({ name, visualStart, visualEnd }) => [name, visualStart, visualEnd])).toEqual([
    ['房琯', 758, 760],
    ['李傀', 760, 760 + 1 / 3],
    ['桑如珪', 760 + 1 / 3, 760 + 2 / 3],
    ['郭子儀', 760 + 2 / 3, 762],
  ]);
});

test('an entry is narrower only where another runs next to it', () => {
  const { events, categories } = layOut('A|long:1 - 40,short:15 - 25');
  expect(categories).toMatchObject([{ label: 'A', trackCount: 2 }]);
  expect(events.map(({ name, segments }) => [name, segments])).toEqual([
    ['long', [
      { from: 1, to: 15, left: 0, right: 1 },
      { from: 15, to: 26, left: 0, right: 0.5 },
      { from: 26, to: 41, left: 0, right: 1 },
    ]],
    ['short', [{ from: 15, to: 26, left: 0.5, right: 1 }]],
  ]);
});

/** Entries at random dates, but the same ones in every run */
function randomData(count) {
  let seed = 1;
  const random = limit => (seed = (seed * 1103515245 + 12345) % 2147483648) % limit;
  return Array.from({ length: count }, (_, i) => Array.from({ length: 2 + random(14) }, (_, k) => {
    const start = random(25);
    return `${i % 3 ? `c${random(3)}|` : ''}e${k}:${start} - ${start + (random(3) ? random(9) : 0)}`;
  }).join('\n'));
}

// Rules that hold for any data. Each returns what breaks it, so that a failure shows the entries.
const isSingle = event => event.start === event.end;
const isInside = (event, other) => isSingle(event) && other.start < event.start && event.start < other.end;
const overlapsInData = (a, b) => (a.start < b.end && b.start < a.end) || isInside(a, b) || isInside(b, a);
const overlapsOnScreen = (a, b) => a.visualStart < b.visualEnd - 1e-9 && b.visualStart < a.visualEnd - 1e-9;

const rules = {
  'stays within its first and last year': events => events.filter(({ start, end, visualStart, visualEnd }) =>
    visualStart < start || visualStart >= start + 1 || visualEnd <= end || visualEnd > end + 1),

  'has segments without gaps': events => events.filter(({ segments, visualStart, visualEnd }) =>
    segments[0].from !== visualStart || segments.at(-1).to !== visualEnd
    || segments.some(({ from, to, left, right }, i) => to <= from || right <= left || (i > 0 && from !== segments[i - 1].to))),

  'overlaps on screen exactly when it does in the data': events => events.flatMap((a, i) => events.slice(i + 1)
    .filter(b => !(a.start === b.start && a.end === b.end) && overlapsInData(a, b) !== overlapsOnScreen(a, b))
    .map(b => [a, b])),

  'fills the category together with those next to it, covering none': (events) => {
    const times = [...new Set(events.flatMap(({ segments }) => segments.flatMap(({ from, to }) => [from, to])))].sort((a, b) => a - b);
    return times.slice(1).filter((to, i) => {
      const middle = (times[i] + to) / 2;
      const sides = events.flatMap(({ segments }) => segments.filter(segment => segment.from < middle && segment.to > middle))
        .sort((a, b) => a.left - b.left);
      return sides.length > 0
        && !(sides[0].left === 0 && close(sides.at(-1).right, 1) && sides.slice(1).every(({ left }, k) => close(left, sides[k].right)));
    });
  },
};

describe('every entry', () => {
  const datasets = [
    ...Object.entries(examples).flatMap(([resolution, list]) => list.map(({ data }) => [data, resolution])),
    [tangCircuits, 'year'],
    ...randomData(400).map(text => [text, 'year']),
  ].map(([text, resolution]) => {
    const { events: parsed } = parseTimelineData(text, resolution);
    return { text, parsed, ...processEvents(parsed) };
  });

  test('is placed once', () => {
    const list = events => events.map(({ category, name, start, end }) => [category, name, start, end].join()).sort();
    for (const { text, parsed, events } of datasets) expect(list(events), text.slice(0, 500)).toEqual(list(parsed));
  });

  test.each(Object.entries(rules))('%s', (_, findBroken) => {
    for (const { text, events, categories } of datasets) {
      for (const { id } of categories) {
        expect(findBroken(events.filter(event => event.categoryId === id)), text.slice(0, 500)).toEqual([]);
      }
    }
  });
});
