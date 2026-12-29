import { describe, expect, test } from 'vitest';
import { formatTimeValue, getFootnotes, parseTimelineData, processEvents } from '../../src/utils/timelineParser';

/** Entries as short lists, to compare at a glance: [category, name, start, end, note] */
const read = (text, resolution) => parseTimelineData(text, resolution).events
  .map(({ category, name, startStr, endStr, note }) => [category, name, startStr, endStr, note]);
const problems = (text, resolution) => parseTimelineData(text, resolution).problems
  .map(({ line, reason }) => [line, reason]);

describe('text', () => {
  test('one category per line, with years BC and notes', () => {
    expect(read('秦|孝公:-361 - -338,惠文王:-337 - -311{稱王}\n楚|威王:-339 - 5')).toEqual([
      ['秦', '孝公', '-361', '-338', null],
      ['秦', '惠文王', '-337', '-311', '稱王'],
      ['楚', '威王', '-339', '5', null],
    ]);
  });

  test('a category for each entry', () => {
    expect(read('A|x:1 - 2\nB|y:3 - 4')).toEqual([['A', 'x', '1', '2', null], ['B', 'y', '3', '4', null]]);
    expect(read('A|x:1 - 2,B|y:3 - 4')).toEqual([['A', 'x', '1', '2', null], ['B', 'y', '3', '4', null]]);
  });

  test('no categories', () => {
    expect(read('x:1 - 2,y:3 - 4')).toEqual([[null, 'x', '1', '2', null], [null, 'y', '3', '4', null]]);
  });

  test('dates without spaces around the hyphen', () => {
    expect(read('a:9-25,b:2024-01-2024-03,c:-361--338', 'month')).toEqual([
      [null, 'a', '9', '25', null],
      [null, 'b', '2024-01', '2024-03', null],
      [null, 'c', '-361', '-338', null],
    ]);
  });

  test('entries that can’t be used are reported with their line', () => {
    expect(problems('A|a:1 - 2,oops\nB|b:5 - 3,c:1 - 2')).toEqual([[1, 'format'], [2, 'order']]);
    expect(problems('a:2024-02-30 - 2024-03-01', 'day')).toEqual([[1, 'dates']]);
    expect(problems('a:2024-13 - 2025-01', 'month')).toEqual([[1, 'dates']]);
  });

  test('notes are numbered in order', () => {
    expect(getFootnotes(parseTimelineData('A|x:1 - 2{first},y:2 - 3\nB|z:1 - 2{second}').events)).toEqual([
      { index: 1, name: 'x', note: 'first' },
      { index: 2, name: 'z', note: 'second' },
    ]);
  });

  test('empty', () => {
    expect(parseTimelineData('')).toEqual({ title: null, events: [], problems: [] });
  });
});

describe('title', () => {
  test.each([
    ['text', '# 唐朝藩鎮\n甲|a:1 - 2', '唐朝藩鎮'],
    ['no space', '#唐朝藩鎮\na:1 - 2', '唐朝藩鎮'],
    ['full-width sign', '＃ 唐\na:1 - 2', '唐'],
    ['after blank lines', '\n\n# T\na:1 - 2', 'T'],
    ['with dates', '# Rome: 27 - 476\na:1 - 2', 'Rome: 27 - 476'],
    ['with separators', '# A, B | C\na:1 - 2', 'A, B | C'],
    ['CSV', '# T\ncategory,name,start,end\nx,a,1,2', 'T'],
    ['CSV from Excel', '# T,,,\ncategory,name,start,end\nx,a,1,2', 'T'],
    ['CSV from Excel, quoted', '"# A, ""B""",,,\ncategory,name,start,end\nx,a,1,2', 'A, "B"'],
    ['none', 'a:1 - 2', null],
    ['blank', '#\na:1 - 2', null],
  ])('%s', (_, text, title) => {
    const data = parseTimelineData(text);
    expect(data.title).toBe(title);
    expect(data.events).toHaveLength(1);
    expect(data.problems).toEqual([]);
  });

  test('names that start with # are not titles', () => {
    expect(parseTimelineData('#1:2020 - 2021,b:1 - 2')).toMatchObject({ title: null, events: [{ name: '#1' }, { name: 'b' }] });
    expect(parseTimelineData('#1,2020,2021\n#2,2021,2022')).toMatchObject({ title: null, events: [{ name: '#1' }, { name: '#2' }] });
  });

  test('line numbers count the title and blank lines', () => {
    expect(problems('\n\n# T\nA|a:1 - 2,bad')).toEqual([[4, 'format']]);
  });
});

describe('CSV', () => {
  test('quoted cells, other headings and a table without headings', () => {
    expect(read('Category,Name,Start Year,End Year,Notes\nA,"Henry, ""the 8th""",1509,1547,"a, b"')).toEqual([
      ['A', 'Henry, "the 8th"', '1509', '1547', 'a, b'],
    ]);
    expect(read('類別\t名稱\t開始年\t結束年\n秦\t孝公\t-361\t-338')).toEqual([['秦', '孝公', '-361', '-338', null]]);
    expect(read('name;start;end\na;1;2')).toEqual([[null, 'a', '1', '2', null]]);
    expect(read('秦,孝公,-361,-338')).toEqual([['秦', '孝公', '-361', '-338', null]]);
    expect(read('a,1,2\nb,2,3')).toEqual([[null, 'a', '1', '2', null], [null, 'b', '2', '3', null]]);
  });

  test('dates with slashes', () => {
    expect(read('name,start,end\na,2020/1/5,2020/2/3', 'day')).toEqual([[null, 'a', '2020-01-05', '2020-02-03', null]]);
  });

  test('rows that can’t be used are reported with their line', () => {
    expect(problems('category,name,start,end\nA,"two\nlines",1,2\nA,,1,2\nA,b,x,2')).toEqual([[4, 'name'], [5, 'dates']]);
  });

  test('a rename on one row counts for the whole category', () => {
    const { categories } = processEvents(parseTimelineData('category,name,start,end\nA{885:B},x,880,890\nA,y,891,900').events);
    expect(categories).toMatchObject([{ label: 'A', transitions: [{ year: 885, name: 'B' }] }]);
  });
});

test('dates are written the way they are read', () => {
  for (const [resolution, dates] of Object.entries({
    year: ['-361', '0', '2024'],
    month: ['-0001-12', '2024-01', '2024-12'],
    day: ['1969-12-31', '2024-02-29', '0099-01-01'],
  })) {
    for (const date of dates) {
      const { events: [event] } = parseTimelineData(`a:${date} - ${date}`, resolution);
      const written = formatTimeValue(event.start, resolution);
      expect(parseTimelineData(`a:${written} - ${written}`, resolution).events[0].start).toBe(event.start);
      if (!date.includes('00')) expect(written).toBe(date);
    }
  }
});
