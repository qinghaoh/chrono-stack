import { describe, expect, test } from 'vitest';
import { yearToUnit } from '../../src/utils/timelineParser';
import {
  clampView, fitLabel, getTicks, isActiveAt, panView, revealUnit, suggestOrientation, zoomView,
} from '../../src/utils/timelineScale';

const full = { min: 700, max: 900 };

describe('zooming', () => {
  test('keeps the time under the pointer in place', () => {
    const view = zoomView(full, full, 2, 750);
    expect(view).toEqual({ min: 725, max: 825 });
    expect((750 - view.min) / (view.max - view.min)).toBe((750 - full.min) / (full.max - full.min));
  });

  test('stays inside the data, and stops at two units', () => {
    expect(zoomView({ min: 700, max: 800 }, full, 0.8, 800)).toEqual({ min: 700, max: 825 });
    expect(zoomView(full, full, 1e6, 800)).toEqual({ min: 799, max: 801 });
  });

  test('everything is the full range itself', () => {
    expect(clampView(null, full)).toBe(full);
    expect(zoomView({ min: 710, max: 890 }, full, 0.5)).toBe(full);
  });
});

test('moving stops at the ends', () => {
  const view = { min: 750, max: 800 };
  expect(panView(view, full, 20)).toEqual({ min: 770, max: 820 });
  expect(panView(view, full, 500)).toEqual({ min: 850, max: 900 });
  expect(panView(full, full, 20)).toBe(full);
});

test('a year outside the view moves just into it', () => {
  const view = { min: 750, max: 800 };
  expect(revealUnit(view, full, 760)).toBe(view);
  expect(revealUnit(view, full, 810)).toEqual({ min: 761, max: 811 });
  expect(revealUnit(view, full, 740)).toEqual({ min: 740, max: 790 });
});

describe('ticks', () => {
  const times = (...args) => getTicks(...args).map(({ time }) => time);

  test('years are on round numbers, also BC', () => {
    expect(times({ min: -25, max: 25 }, 500, 'year', 100)).toEqual([-20, -10, 0, 10, 20]);
  });

  test('months start with January', () => {
    const start = yearToUnit(2020, 'month');
    expect(times({ min: start, max: start + 24 }, 400, 'month', 40)).toEqual([0, 3, 6, 9, 12, 15, 18, 21].map(month => start + month));
  });

  test('days are on Mondays or the first of a month', () => {
    const monday = yearToUnit(2024, 'day'); // 2024-01-01
    expect(times({ min: monday, max: monday + 28 }, 400, 'day', 90)).toEqual([0, 7, 14, 21].map(day => monday + day));
    expect(times({ min: monday, max: monday + 91 }, 300, 'day', 90)).toEqual([0, 31, 60].map(day => monday + day));
  });
});

test('both years of an entry count', () => {
  const event = { start: 755, end: 763 };
  expect([754, 755, 763, 764].map(year => isActiveAt(event, year))).toEqual([false, true, true, false]);
});

describe('labels', () => {
  const event = { name: '郭子儀', startStr: '760', endStr: '761' };

  test('say less when there is less room', () => {
    expect(fitLabel(event, 200, 40)).toEqual([{ name: '郭子儀', size: 13 }, { date: '(760 - 761)', size: 11 }]);
    expect(fitLabel(event, 200, 20)).toEqual([{ name: '郭子儀', date: '(760 - 761)', size: 12 }]);
    expect(fitLabel(event, 50, 20)).toEqual([{ name: '郭子儀', size: 12 }]);
    expect(fitLabel(event, 41, 12)).toEqual([{ name: '郭子儀', size: 10 }]);
    expect(fitLabel(event, 20, 20)).toEqual([]);
    expect(fitLabel(event, 200, 8)).toEqual([]);
  });

  test('cut long names, and drop the number of the note first', () => {
    expect(fitLabel({ ...event, name: '同中書門下平章事' }, 60, 20)).toEqual([{ name: '同中書…', size: 12 }]);
    expect(fitLabel({ ...event, noteIndex: 3 }, 80, 20)).toEqual([{ name: '郭子儀', noteRef: ' [3]', size: 12 }]);
    expect(fitLabel({ ...event, noteIndex: 3 }, 50, 20)).toEqual([{ name: '郭子儀', size: 12 }]);
  });
});

test('the direction depends on how many names fit', () => {
  const events = length => [0, 1, 2].map(i => ({ name: '郭子儀', visualStart: i * length, visualEnd: (i + 1) * length }));
  expect(suggestOrientation(events(20), { min: 0, max: 100 })).toBe('horizontal');
  expect(suggestOrientation(events(2), { min: 0, max: 100 })).toBe('vertical');
});
