import { describe, expect, test } from 'vitest';
import { addData } from '../../src/utils/addData';
import { processEvents } from '../../src/utils/timelineParser';
import { readData } from '../../src/utils/work';
import examples from '../../src/data/examples.json';

const files = import.meta.glob('/src/data/*.txt', { query: '?raw', import: 'default', eager: true });

const add = (current, other, { title = readData(current, 'year').title, otherName = 'Other', visible = null, order = null, resolution = 'year' } = {}) =>
  addData({ ...readData(current, resolution), categoryOrder: order }, readData(other, resolution), { title, otherName, visible, resolution });
const list = events => events.map(({ name, startStr, endStr, note }) => [name, startStr, endStr, note].join()).sort();
const categories = events => [...new Set(events.map(({ category }) => category))];

test('new lines go after the text, which stays as it is', () => {
  const current = '# T\n\n甲|a:1-2 , b:2 - 3\noops\n';
  const { count, data } = add(current, '# Other\n乙|c:1 - 2,d:2 - 3{n}\n丙|e:1 - 2');
  expect(count).toBe(3);
  expect(data.text).toBe('# T\n\n甲|a:1-2 , b:2 - 3\noops\n乙|c:1 - 2,d:2 - 3{n}\n丙|e:1 - 2\n');
  expect(data.title).toBe('T');
  expect(data.problems).toHaveLength(1);
});

test('a chart that is only named after its example or file keeps that name', () => {
  expect(add('A|a:1-2 , b:2 - 3', '# Other\nB|c:1 - 2', { title: 'Name' }).data).toMatchObject({ title: 'Name', text: '# Name\nA|a:1-2 , b:2 - 3\nB|c:1 - 2\n' });
  expect(add('A|a:1 - 2', '# Other\nB|c:1 - 2').data.title).toBe(null);
});

describe('data without categories', () => {
  test('gets its name as one', () => {
    expect(add('a:1 - 2,b:2 - 3', 'B|c:1 - 2', { title: 'X, Y' }).data.text).toBe('# X, Y\nX， Y|a:1 - 2,b:2 - 3\nB|c:1 - 2\n');
    expect(add('A|a:1 - 2', '# T\nc:1 - 2,d:2 - 3').data.text).toBe('A|a:1 - 2\nT|c:1 - 2,d:2 - 3\n');
    expect(add('A|a:1 - 2', 'c:1 - 2', { otherName: 'file' }).data.text).toBe('A|a:1 - 2\nfile|c:1 - 2\n');
  });

  test('has nothing new when it is added twice', () => {
    const once = add('a:1 - 2,b:2 - 3', 'c:1 - 2', { title: 'T' });
    expect(categories(once.data.events)).toEqual(['T', 'Other']);
    expect(add(once.data.text, 'c:1 - 2')).toEqual({ count: 0 });
    expect(add(once.data.text, 'a:1 - 2,b:2 - 3', { otherName: 'T' })).toEqual({ count: 0 });
  });

  test('stays without one if it has no name, or some of its entries have one', () => {
    expect(categories(add('a:1 - 2,b:2 - 3', 'B|c:1 - 2').data.events)).toEqual([null, 'B']);
    expect(categories(add('# T\nA|a:1 - 2,x:2 - 3\nb:2 - 3', 'B|c:1 - 2').data.events)).toEqual(['A', null, 'B']);
  });
});

describe('the same category', () => {
  test('becomes one, without the entries that are already there', () => {
    const { count, data } = add('甲|a:1 - 2,b:2 - 3', '甲|b:2 - 3,c:3 - 4,b:5 - 6\n乙|a:1 - 2');
    expect(count).toBe(3);
    const { categories, events } = processEvents(data.events);
    expect(categories.map(({ label }) => label)).toEqual(['甲', '乙']);
    expect(events.filter(({ categoryId }) => categoryId === 0).map(({ name }) => name)).toEqual(['a', 'b', 'c', 'b']);
  });

  test.each([
    ['the chart', '甲{5:乙}|a:1 - 9', '甲|b:9 - 12'],
    ['the added data', '甲|a:1 - 9', '甲{5:乙}|b:9 - 12'],
    ['both', '甲{5:乙}|a:1 - 9', '甲{5:乙}{7:丙}|b:9 - 12'],
  ])('has the renames of %s', (_, current, other) => {
    const { categories } = processEvents(add(current, other).data.events);
    expect(categories).toHaveLength(1);
    expect(categories[0].transitions[0]).toEqual({ year: 5, name: '乙' });
  });

  test('has nothing new when the data is added twice', () => {
    const once = add('甲|a:1 - 2', '乙{5:丙}|b:1 - 9,c:9 - 10');
    expect(add(once.data.text, '乙{5:丙}|b:1 - 9,c:9 - 10')).toEqual({ count: 0 });
  });
});

describe('the categories shown, and their order', () => {
  test('stay, and the new ones follow', () => {
    const { data, visible } = add('甲|a:1 - 2\n乙|b:1 - 2\n丙|c:1 - 2', '丁|d:1 - 2\n乙|e:2 - 3', { order: [2, 0, 1], visible: [0] });
    expect(data.categoryOrder).toEqual([2, 0, 1, 3]);
    expect(visible.toSorted()).toEqual([0, 1, 3]); // 乙 has something new
  });

  test('all of them, in the order of the data', () => {
    expect(add('甲|a:1 - 2', '乙|b:1 - 2')).toMatchObject({ visible: null, data: { categoryOrder: null } });
  });
});

describe('where new lines would change the meaning', () => {
  test('a table stays a table', () => {
    const { data } = add('# T\ncategory,name,start,end\n甲,"a, b",1,2', '乙|c:1 - 2{n}');
    expect(data).toMatchObject({ title: 'T', problems: [] });
    expect(data.text).toBe('# T\ncategory,name,start,end,note\n甲,"a, b",1,2,\n乙,c,1,2,n\n');
  });

  test('a category for each entry', () => {
    const { data } = add('甲|a:1 - 2,乙|b:3 - 4', '丙|c:1 - 2,d:3 - 4');
    expect(data.text).toBe('甲|a:1 - 2\n乙|b:3 - 4\n丙|c:1 - 2,d:3 - 4\n');
  });

  test('names with commas become a table, so that they don’t change', () => {
    const { data } = add('甲|a:1 - 2,b:2 - 3', 'category,name,start,end\n乙,"c, d",1,2');
    expect(data.events.map(({ name }) => name)).toEqual(['a', 'b', 'c, d']);
    expect(data.text).toMatch(/^category,name/);
  });

  test('names that start with #', () => {
    const { data } = add('#\n# 甲|a:1 - 2,b:2 - 3', '# T\n# 乙|c:1 - 2', { title: 'Name' });
    expect(data.title).toBe('Name');
    expect(data.events.map(({ category }) => category)).toEqual(['# 甲', '# 甲', '# 乙']);
  });
});

test('all examples can be added to each other, and nothing is lost', () => {
  const large = Object.values(files).map(text => [text, 'year']);
  const small = Object.entries(examples).flatMap(([resolution, items]) => items.map(({ data }) => [data, resolution]));
  for (const [current, resolution] of [...large, ...small]) {
    for (const [other] of [...large, ...small].filter(([text, other]) => other === resolution && text !== current)) {
      const [one, two] = [readData(current, resolution), readData(other, resolution)];
      const { data, count } = add(current, other, { resolution, title: one.title ?? 'Name' });
      expect(count).toBe(two.events.length);
      expect(data.problems).toEqual([]);
      expect(list(data.events)).toEqual(list([...one.events, ...two.events]));
      const hasCategories = events => events.some(({ category }) => category);
      expect(categories(data.events).length).toBe([one, two].reduce((sum, { events }) => sum + (hasCategories(events) ? categories(events).length : 1), 0));
      if (hasCategories(one.events)) expect(data.text).toContain(current.trimEnd());
    }
  }
});
