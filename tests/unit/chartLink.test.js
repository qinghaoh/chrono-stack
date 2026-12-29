import { describe, expect, test } from 'vitest';
import { findChartLink, openChartLink, writeChartLink } from '../../src/utils/chartLink';
import { NO_SELECTION, readData } from '../../src/utils/work';
import examples from '../../src/data/examples.json';

const TEXT = '# T\n甲{5:乙}|a:1 - 9{n}\n丙|b:2 - 9\nc:3 - 9,oops'; // the last one has no category

const work = {
  input: TEXT,
  data: { ...readData(TEXT, 'month'), categoryOrder: [2, 0, 1] },
  resolution: 'month',
  orientation: 'vertical',
  chartTitle: 'Typed + 100%',
  source: { name: 'file.txt', text: TEXT, isLinked: true },
  selection: { visible: [0, 2], subsets: [{ id: 1, labels: ['甲', null], title: null }, { id: 2, labels: ['丙'], title: 'S' }], title: 'Unsaved' },
};
const plain = text => ({
  input: text, data: readData(text, 'year'), resolution: 'year', orientation: 'auto', chartTitle: null, source: null, selection: NO_SELECTION,
});

const open = (link, loadExample = () => undefined, part = '#') => (
  openChartLink(findChartLink({ hash: '', search: '', [part === '#' ? 'hash' : 'search']: part + link }), loadExample)
);

/** A link with these contents, however wrong they are */
async function pack(contents) {
  const stream = new Blob([typeof contents === 'string' ? contents : JSON.stringify(contents)]).stream().pipeThrough(new CompressionStream('deflate'));
  return `chart=${Buffer.from(await new Response(stream).arrayBuffer()).toString('base64url')}`;
}

test('a link opens the same chart', async () => {
  const link = await writeChartLink({ ...work, theme: 'classic' });
  expect(link).toMatch(/^chart=[\w-]+$/); // nothing that apps could take for the end of the link
  expect(await open(link)).toEqual(work);
  expect(await open(`${link}&fbclid=x`, undefined, '?')).toEqual(work);
});

test('text that isn’t shown yet stays out', async () => {
  expect((await open(await writeChartLink({ ...work, input: 'secret' }))).input).toBe(TEXT);
});

test('a chart that is as usual', async () => {
  const linked = { name: null, text: 'a:1 - 2', isLinked: true };
  expect(await open(await writeChartLink(plain('a:1 - 2')))).toEqual({ ...plain('a:1 - 2'), source: linked });
});

test('there is nothing to open in other addresses', () => {
  for (const hash of ['', '#', '#top', '#charts=1']) expect(findChartLink({ hash, search: '?x=1' })).toBe(undefined);
});

describe('examples', () => {
  const key = 'exampleX';
  const text = '甲|a:1 - 2\n乙|b:1 - 2\n丙|c:1 - 2';
  const load = async asked => (asked === key ? text : undefined);

  test('are only mentioned', async () => {
    const link = await writeChartLink({ ...plain(text), exampleKey: key });
    expect(link).toBe('example=X');
    expect((await open(link, load)).data).toEqual(readData(text, 'year'));
  });

  test('keep what was arranged when they have changed', async () => {
    const link = await writeChartLink({
      ...plain(text), exampleKey: key, data: { ...readData(text, 'year'), categoryOrder: [2, 1, 0] }, selection: { ...NO_SELECTION, visible: [1, 2] },
    });
    const { data, selection } = await open(link, () => '新|n:1 - 2\n丙|c:1 - 2\n乙{5:丁}|b:1 - 9');
    expect(data.categoryOrder).toEqual([1, 2, 0]); // 丙, 乙, and then what is new
    expect(selection.visible).toEqual([1, 2]);
  });

  test('show everything when none of the categories are left', async () => {
    const link = await writeChartLink({ ...plain(text), exampleKey: key, selection: { ...NO_SELECTION, visible: [0] } });
    expect((await open(link, () => '新|n:1 - 2')).selection.visible).toBe(null);
  });

  test('can’t be opened when they don’t exist, or can’t be loaded', async () => {
    await expect(open('example=Y', load)).rejects.toThrow();
    await expect(open('example=X', () => Promise.reject(new Error('offline')))).rejects.toThrow('offline');
  });

  test('all keys start the same, because links leave that out', () => {
    for (const { labelKey } of Object.values(examples).flat()) expect(labelKey).toMatch(/^example[A-Z]/);
  });
});

describe('a link that is damaged or made up', () => {
  test('is refused if any part is missing or changed', async () => {
    const link = await writeChartLink(work);
    for (const length of [0, 1, 2, 10, link.length - 7]) await expect(open(link.slice(0, 6 + length))).rejects.toThrow();
    for (const i of [8, 30, link.length - 3]) {
      await expect(open(link.slice(0, i) + (link[i] === 'A' ? 'B' : 'A') + link.slice(i + 1))).rejects.toThrow();
    }
    await expect(open('chart=%E7%94%B2')).rejects.toThrow();
  });

  test.each([[null], [3], ['no JSON'], [[]], [{}], [{ text: 5 }], [{ text: '' }], [{ text: 'no entries' }]])('has no chart: %j', async (contents) => {
    await expect(open(await pack(contents))).rejects.toThrow();
  });

  test('only loses what can’t be used', async () => {
    const wrong = {
      text: 'A|a:1 - 2\nB|b:1 - 2', resolution: {}, orientation: 'up', title: {}, fileName: 4, order: [{}, 'B', 'B', 'C'], visible: 'A', selectionTitle: [],
      subsets: [null, 3, { labels: 'A' }, { labels: [{}] }, { labels: ['B'], title: {}, id: {}, other: 1 }],
    };
    const { data, ...rest } = await open(await pack(wrong));
    expect(data.categoryOrder).toEqual([1, 0]);
    expect(rest).toMatchObject({ resolution: 'year', orientation: 'auto', chartTitle: null, source: { name: null } });
    expect(rest.selection).toEqual({ visible: null, subsets: [{ id: 5, labels: ['B'], title: null }], title: null });
  });

  test('can’t unpack to something huge', async () => {
    const link = await pack(JSON.stringify({ text: `A|a:1 - 2{${'x'.repeat(6_000_000)}}` }));
    expect(link.length).toBeLessThan(10_000);
    await expect(open(link)).rejects.toThrow('too large');
  });
});
