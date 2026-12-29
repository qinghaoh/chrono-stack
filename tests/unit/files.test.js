import { describe, expect, test } from 'vitest';
import { parseTimelineData } from '../../src/utils/timelineParser';
import { detectResolution, orderEvents, readTextFile, toCsv, toText } from '../../src/utils/timelineFiles';

const parse = (text, resolution) => parseTimelineData(text, resolution);

describe('downloads', () => {
  test('text keeps the title, categories, renames and notes', () => {
    const text = '# T, U\n甲{885:乙}|a:1 - 2{n},b:3 - 4\n丙|c:-5 - -4\n';
    const { title, events } = parse(text);
    expect(toText(events, title)).toEqual({ text, replacedCount: 0 });
  });

  test('text replaces the separators in names, and counts them', () => {
    const { events } = parse('category,name,start,end,note\nX,"a, b",1,5,c|d');
    expect(toText(events)).toEqual({ text: 'X|a， b:1 - 5{c｜d}\n', replacedCount: 2 });
  });

  test('a name that starts with # is not read back as a title', () => {
    const { events } = parse('category,name,start,end\n# A,x,1,2');
    expect(parse(toText(events).text)).toMatchObject({ title: null, events: [{ category: '# A', name: 'x' }] });
  });

  test('CSV quotes what has to be quoted', () => {
    const csv = 'category,name,start,end,note\r\nX,"a, ""b""",1,5,"two\nlines"\r\n';
    expect(toCsv(parse(csv.replaceAll('\r\n', '\n')).events)).toBe(csv);
  });

  test('entries follow the order of the categories', () => {
    const { events } = parse('A|a:1 - 2,b:2 - 3\nB|c:1 - 2\nC|d:1 - 2');
    expect(orderEvents(events, [2, 0, 1]).map(({ name }) => name)).toEqual(['d', 'a', 'b', 'c']);
    expect(orderEvents(events, null)).toBe(events);
  });
});

test('the resolution is the finest one in the dates', () => {
  expect(detectResolution(parse('a:-361 - -338').events)).toBe('year');
  expect(detectResolution(parse('a:2020 - 2021,b:2020-01 - 2020-03').events)).toBe('month');
  expect(detectResolution(parse('a:2020-01 - 2020-03,b:2020-01-05 - 2020-03-01').events)).toBe('day');
});

describe('uploads', () => {
  const bytes = (...values) => new File([new Uint8Array(values)], 'file');
  const [gbk, big5] = [bytes(0xc7, 0xd8), bytes(0xaf, 0xb3)]; // 秦

  test.each([
    ['UTF-8', new File(['秦'], 'file'), 'en', '秦', 'utf-8'],
    ['UTF-8 with a mark', bytes(0xef, 0xbb, 0xbf, 0x61), 'en', 'a', 'utf-8'],
    ['UTF-16', bytes(0xff, 0xfe, 0xe6, 0x79), 'en', '秦', 'utf-16le'],
    ['Simplified Chinese', gbk, 'zh-CN', '秦', 'gb18030'],
    ['Traditional Chinese', big5, 'zh-TW', '秦', 'big5'],
  ])('%s', async (_, file, language, text, encoding) => {
    expect(await readTextFile(file, language)).toEqual({ text, encoding });
  });

  test('line ends from any system', async () => {
    expect(await readTextFile(new File(['a\r\nb\rc\n'], 'file'), 'en')).toMatchObject({ text: 'a\nb\nc\n' });
  });

  test('other files are refused', async () => {
    expect(await readTextFile(bytes(0x50, 0x4b, 3, 4), 'en')).toEqual({ error: 'fileIsExcel' });
    expect(await readTextFile(bytes(0x89, 0x50, 0, 0, 0), 'en')).toEqual({ error: 'fileUnreadable' });
    expect(await readTextFile(new File([new Uint8Array(10 * 1024 * 1024 + 1)], 'file'), 'en')).toEqual({ error: 'fileTooLarge' });
  });
});
