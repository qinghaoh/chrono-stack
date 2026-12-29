import { estimateTextWidth } from './timelineScale';

/**
 * Turn the chart on the page into a standalone SVG or PNG image
 */

const SVG_NS = 'http://www.w3.org/2000/svg';
const MARGIN = 28;
const TITLE_SIZE = 26;
const SUBTITLE_SIZE = 15;

const PNG_SCALE = 2;
const MAX_PNG_SIDE = 16384; // browsers refuse larger canvases

const INHERITED_STYLES = [
  'fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'fill-opacity',
  'font-family', 'font-size', 'font-weight', 'font-variant-numeric',
];

const WIDE_CHARACTER = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;

function createElement(name, attributes, text) {
  const element = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  if (text !== undefined) element.textContent = text;
  return element;
}

/**
 * Copy the plot, with the look it gets from style sheets written into its elements
 */
function copyPlot(svg) {
  const copy = svg.cloneNode(true);
  const copies = copy.querySelectorAll('*');
  const plotStyle = getComputedStyle(svg);
  const group = createElement('g', Object.fromEntries(
    INHERITED_STYLES.map(property => [property, plotStyle.getPropertyValue(property)])
  ));

  svg.querySelectorAll('*').forEach((element, i) => {
    const target = copies[i];
    target.removeAttribute('class');
    if (element.tagName === 'title') return;
    if (element.classList.contains('tl-note-ref')) {
      target.remove(); // the footnotes themselves are not part of the image
      return;
    }

    const style = getComputedStyle(element);
    const parentStyle = getComputedStyle(element.parentNode);
    for (const property of INHERITED_STYLES) {
      const value = style.getPropertyValue(property);
      if (value !== parentStyle.getPropertyValue(property)) target.setAttribute(property, value);
    }
    if (style.opacity !== '1') target.setAttribute('opacity', style.opacity);

    // Many programs ignore the baseline setting, so shift the text itself
    if (target.hasAttribute('dominant-baseline')) {
      target.removeAttribute('dominant-baseline');
      target.setAttribute('y', centerBaseline(Number(target.getAttribute('y')), parseFloat(style.fontSize)));
    }
  });

  group.append(...copy.childNodes);
  return group;
}

function centerBaseline(center, fontSize) {
  return Math.round((center + fontSize * 0.35) * 100) / 100;
}

/**
 * Draw the text of an HTML element where the browser has laid it out
 */
function copyText(container, origin) {
  const style = getComputedStyle(container);
  const vertical = style.writingMode.startsWith('vertical');
  const bounds = container.closest('.tl-header').getBoundingClientRect();
  const { right: end } = container.getBoundingClientRect();
  const fontSize = parseFloat(style.fontSize);

  // Group the characters into lines. Upright characters in a vertical line stand alone.
  const runs = [];
  let isCut = false; // at the end of the line
  const range = document.createRange();
  for (const node of container.childNodes) {
    let offset = 0;
    for (const char of node.textContent) {
      range.setStart(node, offset);
      offset += char.length;
      range.setEnd(node, offset);
      const box = range.getBoundingClientRect();
      if (box.bottom > bounds.bottom + 1 || box.top < bounds.top - 1) continue; // cut off
      if (!vertical && box.right > end + 1) {
        isCut = true;
        continue;
      }

      const upright = vertical && WIDE_CHARACTER.test(char);
      const last = runs.at(-1);
      const sameLine = last && (vertical ? last.left === box.left : Math.abs(last.top - box.top) < 1);
      if (sameLine && !upright && !last.upright) {
        last.text += char;
        last.right = Math.max(last.right, box.right);
        last.bottom = Math.max(last.bottom, box.bottom);
      } else {
        runs.push({ text: char, upright, left: box.left, right: box.right, top: box.top, bottom: box.bottom });
      }
    }
  }

  if (isCut && runs.length > 0) runs.at(-1).text = `${runs.at(-1).text.slice(0, -1)}…`;

  return runs.map(({ text, upright, left, right, top, bottom }) => {
    const x = (left + right) / 2 - origin.left;
    const y = (top + bottom) / 2 - origin.top;
    return createElement('text', {
      x,
      y: centerBaseline(y, fontSize),
      ...(vertical && !upright && { transform: `rotate(90 ${x} ${y})` }),
      fill: style.color,
      'font-family': style.fontFamily,
      'font-size': style.fontSize,
      'font-weight': style.fontWeight,
      'text-anchor': 'middle',
    }, text.trim());
  });
}

function copyHeader(header, origin) {
  const box = header.getBoundingClientRect();
  const style = getComputedStyle(header);
  const border = parseFloat(style.borderTopWidth);
  return [
    createElement('rect', {
      x: box.left - origin.left + border / 2,
      y: box.top - origin.top + border / 2,
      width: Math.max(0, box.width - border),
      height: Math.max(0, box.height - border),
      fill: style.backgroundColor,
      ...(border > 0 && { stroke: style.borderTopColor, 'stroke-width': border }),
    }),
    ...Array.from(header.querySelectorAll('.tl-header-name, .tl-header-transition')).flatMap(text => copyText(text, origin)),
  ];
}

/**
 * Build the image from the chart inside `frame`, as currently zoomed: { svg, width, height }.
 * The title may be null.
 */
export function createChartSvg(frame, { title, subtitle }) {
  const plot = frame.querySelector('.tl-plot > svg');
  const headers = Array.from(frame.querySelectorAll('.tl-header'));
  const boxes = [plot, ...headers].map(element => element.getBoundingClientRect());
  const origin = {
    left: Math.min(...boxes.map(box => box.left)),
    top: Math.min(...boxes.map(box => box.top)),
  };
  const chartWidth = Math.max(...boxes.map(box => box.right)) - origin.left;
  const chartHeight = Math.max(...boxes.map(box => box.bottom)) - origin.top;

  const subtitleTop = MARGIN + (title ? TITLE_SIZE + 8 : 0);
  const chartTop = subtitleTop + SUBTITLE_SIZE + 20;
  const width = Math.ceil(chartWidth + 2 * MARGIN);
  const height = Math.ceil(chartTop + chartHeight + MARGIN);

  const { fontFamily } = getComputedStyle(frame);
  const rootStyle = getComputedStyle(document.documentElement);
  const svg = createElement('svg', {
    xmlns: SVG_NS,
    lang: document.documentElement.lang, // decides between Chinese and Japanese letter forms
    width,
    height,
    viewBox: `0 0 ${width} ${height}`,
    style: 'font-synthesis: none',
  });

  const chart = createElement('g', { transform: `translate(${MARGIN} ${chartTop})` });
  const plotGroup = copyPlot(plot);
  plotGroup.setAttribute('transform', `translate(${boxes[0].left - origin.left} ${boxes[0].top - origin.top})`);
  chart.append(plotGroup, ...headers.flatMap(header => copyHeader(header, origin)));

  const heading = { x: width / 2, 'text-anchor': 'middle', 'font-family': fontFamily };
  svg.append(
    createElement('rect', { width, height, fill: rootStyle.getPropertyValue('--sheet').trim() }),
    ...(title ? [createElement('text', {
      ...heading,
      y: MARGIN + TITLE_SIZE * 0.8,
      'font-size': Math.min(TITLE_SIZE, (TITLE_SIZE * chartWidth) / estimateTextWidth(title, TITLE_SIZE, true)),
      'font-weight': 700,
      fill: rootStyle.getPropertyValue('--ink').trim(),
    }, title)] : []),
    createElement('text', {
      ...heading,
      y: subtitleTop + SUBTITLE_SIZE,
      'font-size': SUBTITLE_SIZE,
      fill: rootStyle.getPropertyValue('--ink-soft').trim(),
    }, subtitle),
    chart
  );

  return { svg: new XMLSerializer().serializeToString(svg), width, height };
}

export async function renderPng({ svg, width, height }) {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();

    const scale = Math.min(PNG_SCALE, MAX_PNG_SIDE / Math.max(width, height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise(resolve => { canvas.toBlob(resolve, 'image/png'); });
    if (!blob) throw new Error('The image is too large');
    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}
