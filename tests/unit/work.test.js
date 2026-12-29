import { describe, expect, test } from 'vitest';
import { isFromLink, NO_SELECTION, readData, restoreWork, serializeWork } from '../../src/utils/work';

const EXAMPLES = [{ labelKey: 'first', data: 'E|e:1 - 2' }];
const DEFAULT = EXAMPLES[0].data;
const TEXT = '# T\n甲{5:乙}|a:1 - 9{n}\n丙|b:2 - 9\n丁|c:3 - 9';

const restore = json => restoreWork(json, EXAMPLES, DEFAULT);
const usual = restore(null);

const work = {
  input: `${TEXT}\n戊|d:4 - 9`, // typed, but not shown yet
  data: { ...readData(TEXT, 'month'), categoryOrder: [2, 0, 1] },
  resolution: 'month',
  orientation: 'vertical',
  theme: 'classic',
  chartTitle: 'Typed',
  source: { name: 'file.txt', text: TEXT, isLinked: false },
  selection: { visible: [0, 2], subsets: [{ id: 7, labels: ['甲', '丁'], title: null }, { id: 8, labels: [null], title: 'S' }], title: 'Unsaved' },
  exampleKey: undefined,
};

test('without anything saved, the page starts with the default data', () => {
  expect(usual).toEqual({
    input: DEFAULT, data: readData(DEFAULT, 'year'), resolution: 'year', orientation: 'auto', theme: 'atlas',
    chartTitle: null, source: null, selection: NO_SELECTION, exampleKey: undefined,
  });
});

test('everything comes back', () => {
  expect(restore(serializeWork(work))).toEqual(work);
});

test('a chart from a link counts as one until its data is changed', () => {
  const linked = { ...work, input: TEXT, source: { name: null, text: TEXT, isLinked: true } };
  expect(isFromLink(linked)).toBe(true);
  expect(restore(serializeWork(linked))).toEqual(linked);
  for (const changed of [{ ...linked, input: `${TEXT},` }, { ...linked, input: 'a:1 - 2', data: readData('a:1 - 2', 'year') }]) {
    expect(isFromLink(changed)).toBe(false);
    expect(restore(serializeWork(changed)).source).toBe(null);
  }
  expect(isFromLink(work)).toBe(false);
});

test('after clearing, only the look is kept', () => {
  const empty = { ...work, input: ' ', data: readData('', 'month') };
  expect(serializeWork(empty)).not.toContain('Typed');
  expect(restore(serializeWork(empty))).toEqual({ ...usual, data: readData(DEFAULT, 'month'), resolution: 'month', orientation: 'vertical', theme: 'classic' });
});

test('an example is shown as it is now, without what only fits the old one', () => {
  const old = 'E|e:1 - 1\nF|f:1 - 2';
  const saved = serializeWork({
    ...work, input: old, resolution: 'year', data: { ...readData(old, 'year'), categoryOrder: [1, 0] }, source: null, exampleKey: 'first',
  });
  const restored = restore(saved);
  expect(restored).toMatchObject({ input: DEFAULT, data: readData(DEFAULT, 'year'), chartTitle: 'Typed' });
  expect(restored.selection).toEqual({ ...work.selection, visible: null });
});

describe('what can’t be used is replaced by the usual', () => {
  const change = changes => JSON.stringify({ ...JSON.parse(serializeWork(work)), ...changes });

  test.each([
    ['nothing', ''], ['no JSON', '{"version":1,'], ['null', 'null'], ['a number', '3'], ['a list', '[]'], ['another version', change({ version: 99 })],
  ])('%s', (_, json) => {
    expect(restore(json)).toEqual(usual);
  });

  test('single values', () => {
    expect(restore(change({ resolution: 'week', orientation: 3, theme: null }))).toMatchObject({ resolution: 'year', orientation: 'auto', theme: 'atlas' });
    expect(restore(change({ chartTitle: { a: 1 }, fileName: 5, exampleKey: [] }))).toMatchObject({ chartTitle: null, source: null, exampleKey: undefined });
    expect(restore(change({ input: 5, text: 5 }))).toMatchObject({ input: DEFAULT, data: { text: DEFAULT, categoryOrder: null }, selection: { visible: null } });
  });

  test.each([['too short', [0, 1]], ['too long', [0, 1, 2, 3]], ['twice the same', [0, 0, 1]], ['unknown', [0, 1, 9]], ['no list', 'abc']])('an order that is %s', (_, categoryOrder) => {
    expect(restore(change({ categoryOrder })).data.categoryOrder).toBe(null);
  });

  test.each([[null], ['x'], [{ subsets: 'x', visible: 'x', title: 4 }], [{ subsets: [null, 3, {}, { id: 1 }, { id: 1, labels: 'x' }, { id: 1, labels: [{}] }] }]])('selection %j', (selection) => {
    expect(restore(change({ selection })).selection).toEqual(NO_SELECTION);
  });

  test('hidden categories that don’t exist', () => {
    expect(restore(change({ selection: { ...work.selection, visible: [1, 9, 'a'] } })).selection.visible).toEqual([1]);
  });
});
