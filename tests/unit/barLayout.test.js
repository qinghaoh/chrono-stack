import { describe, expect, test } from 'vitest';
import { layOutBars, suggestOrientation } from '../../src/utils/barLayout';
import { parseTimelineData, processEvents } from '../../src/utils/timelineParser';

const files = import.meta.glob('/src/data/*.txt', { query: '?raw', import: 'default', eager: true });

const layOut = text => processEvents(parseTimelineData(text).events);
const suggest = (text) => {
  const { events, categories } = layOut(text);
  return suggestOrientation(events, categories);
};
/** Rulers with these years each, one after the other, in several categories */
const rulers = (name, years, count, categories) => Array.from({ length: categories }, (_, i) => (
  `c${i}|${Array.from({ length: count }, (_, k) => `${name}:${1 + k * years} - ${(k + 1) * years}`).join()}`
)).join('\n');

describe('bars', () => {
  const draw = (text, vertical, view = { min: 0, max: 100 }) => (
    layOutBars(layOut(text).events.map(event => ({ ...event, lane: event.categoryId })), view, { timeLength: 1000, laneSize: 46, lanesOffset: 10, vertical })
  );

  test('run along the time axis', () => {
    expect(draw('A|a:10 - 19\nB|b:20 - 39', false)).toMatchObject([
      { x: 100, y: 10, width: 99, height: 40, labelX: 149.5, labelY: 30 },
      { x: 200, y: 56, width: 199, height: 40 },
    ]);
    expect(draw('A|a:10 - 19\nB|b:20 - 39', true)).toMatchObject([
      { x: 10, y: 100, width: 40, height: 99, labelX: 30, labelY: 149.5 },
      { x: 56, y: 200, width: 40, height: 199 },
    ]);
  });

  test('end with the view, and are left out beyond it', () => {
    expect(draw('A|a:10 - 19,b:20 - 39,c:40 - 49', false, { min: 25, max: 35 }).map(({ event, x, width }) => [event.name, x, width])).toEqual([['b', 0, 999]]);
  });

  test('in narrow columns have names from top to bottom, even those that would fit across', () => {
    const getLines = laneSize => layOutBars(layOut('A|李雄:1 - 90').events.map(event => ({ ...event, lane: 0 })), { min: 0, max: 100 }, { timeLength: 1000, laneSize, vertical: true })[0].lines;
    expect(getLines(63).map(({ name }) => name)).toEqual(['李', '雄']);
    expect(getLines(64)[0].name).toBe('李雄');
  });

  test('have an outline only where others run next to them', () => {
    expect(draw('A|long:1 - 40,short:15 - 25', false).map(({ outline }) => outline?.[0] ?? null)).toEqual(['M', null]);
  });
});

describe('the direction', () => {
  test('is the one in which more names fit', () => {
    expect(suggest(rulers('郭子儀', 20, 5, 3))).toBe('horizontal'); // all of them, both ways
    expect(suggest(rulers('Alexander the Great', 10, 12, 4))).toBe('vertical'); // wide, but not high
    expect(suggest(rulers('Alexander the Great', 20, 4, 20))).toBe('horizontal'); // too wide for so many columns
  });

  test('is vertical when no names fit either way, because they do sooner while zooming', () => {
    expect(suggest(rulers('郭子儀', 1, 900, 3))).toBe('vertical');
  });

  test('is vertical when the chart would be much taller than the screen', () => {
    expect(suggest(rulers('Alexander the Great', 20, 4, 33))).toBe('horizontal');
    expect(suggest(rulers('Alexander the Great', 20, 4, 34))).toBe('vertical');
  });

  test.each([
    ['chunqiu-zhanguo', 'horizontal'], ['shiliuguo', 'vertical'], ['nanbeichao', 'vertical'], ['jiedushi', 'vertical'], ['wudai-shiguo', 'horizontal'],
  ])('of %s', (name, direction) => {
    expect(suggest(files[`/src/data/${name}.txt`])).toBe(direction);
  });
});
