import { describe, expect, test } from 'vitest';
import { translations } from '../../src/i18n/translations';
import { parseTimelineData } from '../../src/utils/timelineParser';
import { detectResolution, toCsv, toText } from '../../src/utils/timelineFiles';
import examples from '../../src/data/examples.json';

const files = import.meta.glob('/src/data/*.txt', { query: '?raw', import: 'default', eager: true });

/** Without the number of the note, which depends on the order of the lines */
const entries = events => events.map(event => ({ ...event, noteIndex: undefined }));

describe('examples', () => {
  const all = [
    ...Object.entries(files).map(([path, text]) => [path.split('/').at(-1), text, 'year']),
    ...Object.entries(examples).flatMap(([resolution, list]) => list.map(({ labelKey, data }) => [labelKey, data, resolution])),
  ];

  test.each(all)('%s', (_, text, resolution) => {
    const { title, events, problems } = parseTimelineData(text, resolution);
    expect(problems).toEqual([]);
    expect(events.length).toBeGreaterThan(0);
    expect(detectResolution(events)).toBe(resolution);

    const fromCsv = parseTimelineData(toCsv(events).replaceAll('\r\n', '\n'), resolution);
    expect(entries(fromCsv.events)).toEqual(entries(events));
    const fromText = parseTimelineData(toText(events, title).text, resolution);
    expect(fromText.title).toBe(title);
    expect(new Set(entries(fromText.events).map(event => JSON.stringify(event)))).toEqual(new Set(entries(events).map(event => JSON.stringify(event))));
  });

  test.each(Object.entries(files))('%s has a title', (_, text) => {
    expect(parseTimelineData(text).title).toBeTruthy();
  });
});

describe('translations', () => {
  /** The kind of each text, also of those inside. Lists may differ in length. */
  const getShape = (value) => {
    if (Array.isArray(value)) return 'list';
    if (typeof value !== 'object') return typeof value;
    return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, getShape(inner)]));
  };
  const { en, ...others } = translations;

  const needed = getShape(en);
  delete needed.poemTranslation; // the poem is in Chinese
  test.each(Object.entries(others))('%s has every text', (_, texts) => {
    expect(getShape(texts)).toEqual(needed);
  });
});
