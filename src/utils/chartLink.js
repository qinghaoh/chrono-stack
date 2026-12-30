import { getCategoryName } from './timelineParser';
import { readData, toWork } from './work';

/**
 * Links that open a chart, which is packed into the address after the #. Browsers don't send
 * that part to the website.
 *
 * People keep links for years, so old ones must stay readable: examples keep their keys, and a
 * format that is no longer the same needs another name than `chart`.
 */

/** @import { Work } from './work' */

const MAX_SIZE = 5_000_000; // bytes. A damaged or malicious link could unpack to far more.
const EXAMPLE_PREFIX = 'example'; // of all keys of examples

const transform = (data, stream) => new Response(new Blob([data]).stream().pipeThrough(stream));

async function pack(text) {
  const bytes = new Uint8Array(await transform(text, new CompressionStream('deflate')).arrayBuffer());
  return btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join(''))
    .replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

// Fails if any part of the text is missing or was changed
function unpack(packed) {
  const bytes = Uint8Array.from(atob(packed.replaceAll('-', '+').replaceAll('_', '/')), char => char.charCodeAt(0));
  let size = 0;
  const limit = new TransformStream({
    transform(chunk, controller) {
      size += chunk.length;
      if (size > MAX_SIZE) controller.error(new Error('The chart is too large'));
      else controller.enqueue(chunk);
    },
  });
  return new Response(transform(bytes, new DecompressionStream('deflate')).body.pipeThrough(limit)).text();
}

// The names of the categories by id. Links use them, because the ids change when an example does.
const getLabels = events => [...new Set(events.map(event => event.category))].map(getCategoryName);

/**
 * The part of the address after the # for the chart as it is shown. An example is only
 * mentioned by its key, however large it is.
 * @param {Work} work
 */
export async function writeChartLink({ data, resolution, orientation, chartTitle, source, selection, exampleKey }) {
  const labels = getLabels(data.events);
  const toLabels = ids => ids?.map(id => labels[id]);

  // Whatever is as usual is left out
  const chart = {
    ...(exampleKey ? { example: exampleKey } : { text: data.text, fileName: (source?.text === data.text && source.name) || undefined }),
    resolution: resolution === 'year' ? undefined : resolution,
    orientation: orientation === 'auto' ? undefined : orientation,
    title: chartTitle ?? undefined,
    order: toLabels(data.categoryOrder),
    visible: toLabels(selection.visible),
    subsets: selection.subsets.length > 0 ? selection.subsets.map(({ labels, title }) => ({ labels, title: title ?? undefined })) : undefined,
    selectionTitle: selection.title ?? undefined,
  };
  const isPlainExample = exampleKey && Object.values(chart).filter(value => value !== undefined).length === 1;
  return isPlainExample ? `example=${exampleKey.slice(EXAMPLE_PREFIX.length)}` : `chart=${await pack(JSON.stringify(chart))}`;
}

/**
 * The parameters of a link in the address of the page, or undefined if there are none. They may
 * also be after a ?, for sites that leave out what is after the #.
 */
export const findChartLink = ({ hash, search }) => (
  [hash, search].map(part => new URLSearchParams(part.slice(1))).find(params => params.has('chart') || params.has('example'))
);

/**
 * Turn the parameters of a link back into the work it was made of. `loadExample` gets the text
 * of an example by its key. Fails if there is no chart to show. Links come from other people,
 * so nothing in them can be relied on.
 * @param {URLSearchParams} params
 * @param {(key: string) => string | undefined | Promise<string | undefined>} loadExample
 * @returns {Promise<Work>}
 */
export async function openChartLink(params, loadExample) {
  const chart = params.has('chart') ? JSON.parse(await unpack(params.get('chart'))) : { example: EXAMPLE_PREFIX + params.get('example') };
  const text = chart.example ? await loadExample(chart.example) : chart.text;
  if (typeof text !== 'string') throw new Error('The link has no data');

  const labels = getLabels(readData(text, chart.resolution ?? 'year').events);
  if (labels.length === 0) throw new Error('The link has no entries');
  const toIds = names => (Array.isArray(names) ? names.map(name => labels.indexOf(name)).filter(id => id >= 0) : null);
  const order = toIds(chart.order);
  const visible = toIds(chart.visible);

  const { input, data, resolution, orientation, chartTitle, source, selection } = toWork({
    input: text,
    resolution: chart.resolution,
    orientation: chart.orientation,
    chartTitle: chart.title,
    fileName: chart.fileName,
    isLinked: true,
    categoryOrder: order && [...new Set([...order, ...labels.keys()])], // with those that are new in an example
    selection: {
      visible: visible?.length === 0 && chart.visible.length > 0 ? null : visible,
      subsets: Array.isArray(chart.subsets) ? chart.subsets.map((subset, i) => ({ ...subset, id: i + 1 })) : [],
      title: chart.selectionTitle,
    },
  });
  return { input, data, resolution, orientation, chartTitle, source, selection };
}
