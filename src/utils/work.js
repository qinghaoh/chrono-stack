import { THEMES } from '../components/themes';
import { parseTimelineData } from './timelineParser';

/**
 * What the user is working on, and how to keep it as text:
 * { input, data, resolution, orientation, theme, chartTitle, uploaded, selection }.
 * `input` is in the text box, and `data` is what the chart shows.
 */

const VERSION = 1; // of the saved format. Anything saved in another one is ignored.

/**
 * How the chart uses its categories: { visible, subsets, title }
 * - visible: ids of the categories shown, or null for all of them
 * - subsets: selections saved by the user, [{ id, labels, title }]. They refer to categories
 *   by label, because the ids change when the data is edited.
 * - title: typed for a selection that isn't saved
 */
export const NO_SELECTION = { visible: null, subsets: [], title: null };

// categoryOrder: ids of the categories as arranged by the user, or null for the order of the data
export const readData = (text, resolution) => ({ text, ...parseTimelineData(text, resolution), categoryOrder: null });

/**
 * `exampleKey` tells which example is in the text box, if it is one
 */
export function serializeWork({ input, data, resolution, orientation, theme, chartTitle, uploaded, selection, exampleKey }) {
  const isEmpty = !input.trim() && !data.text.trim();
  return JSON.stringify({
    version: VERSION,
    resolution,
    orientation,
    theme,
    ...(!isEmpty && {
      input,
      text: data.text === input ? undefined : data.text,
      exampleKey,
      categoryOrder: data.categoryOrder,
      chartTitle,
      fileName: uploaded?.text === data.text ? uploaded.name : undefined,
      selection,
    }),
  });
}

function parseSaved(json) {
  try {
    const saved = JSON.parse(json);
    return saved?.version === VERSION ? saved : {};
  } catch {
    return {};
  }
}

const isString = value => typeof value === 'string';
const toTitle = value => (isString(value) && value ? value : null);

/**
 * Turn saved text back into work. Whatever is missing or can't be used gets its usual value,
 * because a page that fails on what it saved would fail again on every reload.
 */
export function restoreWork(json, examples, defaultText) {
  const saved = parseSaved(json);
  const choose = (value, options) => (options.includes(value) ? value : options[0]);
  const resolution = choose(saved.resolution, ['year', 'month', 'day']);

  // An example may have changed since it was saved
  const example = examples.find(({ labelKey }) => labelKey === saved.exampleKey);
  const input = example?.data ?? (isString(saved.input) ? saved.input : defaultText);
  const data = readData(isString(saved.text) ? saved.text : input, resolution);

  // Ids of categories are only good for the text they were saved with
  const isSameText = data.text === (saved.text ?? saved.input);
  const ids = [...new Set(data.events.map(event => event.category))].map((_, id) => id);
  const toIds = value => (isSameText && Array.isArray(value) ? ids.filter(id => value.includes(id)) : null);
  const order = saved.categoryOrder;
  const isOrder = toIds(order)?.length === ids.length && order.length === ids.length;

  const { visible, subsets, title } = saved.selection ?? {};
  return {
    input,
    data: { ...data, categoryOrder: isOrder ? order : null },
    resolution,
    orientation: choose(saved.orientation, ['auto', 'horizontal', 'vertical']),
    theme: choose(saved.theme, Object.keys(THEMES)),
    chartTitle: toTitle(saved.chartTitle),
    uploaded: isString(saved.fileName) ? { name: saved.fileName, text: data.text } : null,
    selection: {
      visible: toIds(visible),
      subsets: Array.isArray(subsets)
        ? subsets.filter(subset => subset?.id && Array.isArray(subset.labels)).map(subset => ({ ...subset, title: toTitle(subset.title) }))
        : [],
      title: toTitle(title),
    },
    exampleKey: isString(saved.exampleKey) ? saved.exampleKey : undefined,
  };
}
