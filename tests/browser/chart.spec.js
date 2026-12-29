import { choose, download, expect, headers, openExample, test, visualize } from './helpers';

// Every category is ruled by someone from 700 to 900
const DATA = ['甲', '乙', '丙', '丁'].map((category, i) =>
  `${category}|${category}一:700 - ${740 + i * 10},${category}二:${741 + i * 10} - 820,${category}三:821 - 900`).join('\n');

const range = page => page.locator('.tl-range');
const time = page => page.locator('.tl-readout-time');
const readout = page => page.locator('.tl-readout');

test.beforeEach(async ({ page }) => {
  await visualize(page, DATA);
  await choose(page, 'vertical');
  await page.locator('.timeline-container').evaluate(element => element.scrollIntoView());
  await expect(range(page)).toHaveText('700 – 900');
});

/** A point in the chart, given as fractions of its size */
async function pointAt(page, x, y, selector = '.tl-plot') {
  const box = await page.locator(selector).boundingBox();
  return [box.x + box.width * x, box.y + box.height * y];
}

async function drag(page, from, to) {
  await page.mouse.move(...from);
  await page.mouse.down();
  await page.mouse.move(...to, { steps: 4 });
  await page.mouse.up();
}

test.describe('ruler', () => {
  test('shows who ruled at the time under the pointer', async ({ page }) => {
    await expect(readout(page)).toContainText('Point at the chart');
    await page.mouse.move(...await pointAt(page, 0.5, 0.25));
    await expect(time(page)).toHaveText('750');
    await expect(readout(page).locator('strong')).toHaveText(['甲二', '乙一', '丙一', '丁一']);
    await page.mouse.move(5, 5);
    await expect(readout(page)).toContainText('Point at the chart');
  });

  test('a click pins it, and the next one releases it', async ({ page }) => {
    await page.mouse.click(...await pointAt(page, 0.5, 0.25));
    await page.mouse.move(...await pointAt(page, 0.5, 0.75));
    await expect(time(page)).toHaveText('750');
    await page.mouse.move(5, 5);
    await expect(time(page)).toHaveText('750');
    await page.mouse.click(...await pointAt(page, 0.5, 0.5));
    await page.mouse.move(...await pointAt(page, 0.5, 0.75));
    await expect(time(page)).toHaveText('850');
  });

  test('follows the keyboard', async ({ page }) => {
    const plot = page.locator('.tl-plot');
    await plot.press('Home');
    await expect(time(page)).toHaveText('700');
    await plot.press('ArrowDown');
    await plot.press('PageDown');
    await expect(time(page)).toHaveText('711');
    await expect(plot).toHaveAttribute('aria-valuetext', '711: 甲 甲一, 乙 乙一, 丙 丙一, 丁 丁一');
    await plot.press('Escape');
    await expect(readout(page)).toContainText('Point at the chart');
  });
});

test.describe('zoom', () => {
  test('Ctrl and the wheel zoom at the pointer', async ({ page }) => {
    await page.mouse.move(...await pointAt(page, 0.5, 0.25));
    await page.keyboard.down('Control');
    for (let i = 0; i < 4; i++) await page.mouse.wheel(0, -100);
    await page.keyboard.up('Control');
    await expect(range(page)).not.toHaveText('700 – 900');
    await expect(time(page)).toHaveText('750');
  });

  test('the wheel moves the view, and scrolls the page at its end', async ({ page }) => {
    await page.getByRole('button', { name: 'Zoom in' }).click();
    await expect(range(page)).toHaveText('733 – 867');
    await page.mouse.move(...await pointAt(page, 0.5, 0.5));
    const scrolled = await page.evaluate(() => window.scrollY);
    await page.mouse.wheel(0, 100);
    await expect(range(page)).not.toHaveText('733 – 867');
    expect(await page.evaluate(() => window.scrollY)).toBe(scrolled);
    await expect(async () => {
      await page.mouse.wheel(0, -300);
      expect(await page.evaluate(() => window.scrollY)).toBeLessThan(scrolled);
    }).toPass();
    await expect(range(page)).toHaveText(/^700 –/);
  });

  test('dragging moves the view without pinning', async ({ page }) => {
    await page.getByRole('button', { name: 'Zoom in' }).click();
    await drag(page, await pointAt(page, 0.5, 0.8), await pointAt(page, 0.5, 0.65));
    await expect(range(page)).toHaveText(/^75\d – 88\d$/);
    await expect(page.getByRole('button', { name: 'Unpin' })).toHaveCount(0);
  });

  test('the overview strip selects, moves and resets', async ({ page }) => {
    const strip = '.tl-overview';
    await drag(page, await pointAt(page, 0.5, 0.25, strip), await pointAt(page, 0.5, 0.5, strip));
    await expect(range(page)).toHaveText(/^(749|750|751) – (799|800|801)$/);
    await drag(page, await pointAt(page, 0.5, 0.4, strip), await pointAt(page, 0.5, 0.65, strip));
    await expect(range(page)).toHaveText(/^(799|800|801) – (849|850|851)$/);
    await page.mouse.dblclick(...await pointAt(page, 0.5, 0.1, strip));
    await expect(range(page)).toHaveText('700 – 900');
  });

  test('the ruler stays in view when it is moved by keys', async ({ page }) => {
    const plot = page.locator('.tl-plot');
    await plot.press('Home');
    for (let i = 0; i < 6; i++) await plot.press('+');
    for (let i = 0; i < 6; i++) await plot.press('PageDown');
    await expect(time(page)).toHaveText('760');
    const [from, to] = (await range(page).innerText()).split(' – ').map(Number);
    expect(from).toBeLessThanOrEqual(760);
    expect(to).toBeGreaterThanOrEqual(760);
    await plot.press('0');
    await expect(range(page)).toHaveText('700 – 900');
  });
});

test('hidden categories leave no gap', async ({ page }) => {
  await page.locator('.category-chip', { hasText: '乙' }).click();
  await expect(headers(page)).toHaveText(['甲', '丙', '丁']);
  await expect(page.locator('.tl-lane')).toHaveCount(3);
  await page.getByRole('button', { name: 'None', exact: true }).click();
  await expect(page.locator('.timeline-empty')).toHaveText(/No categories selected/);
  await page.getByRole('button', { name: 'All', exact: true }).click();
  await expect(page.locator('.timeline-event')).toHaveCount(12);
});

test('entries that overlap are next to each other', async ({ page }) => {
  await choose(page, 'horizontal');
  await visualize(page, '甲|long:1 - 40,short:15 - 25\n乙|x:1 - 20,y:20 - 40');
  const inFront = await page.locator('.timeline-event', { hasText: 'short' }).evaluate((element) => {
    const { x, y, width, height } = element.getBoundingClientRect();
    return document.elementFromPoint(x + width / 2, y + height / 2).textContent;
  });
  expect(inFront).toContain('short');
  // Only the bar that has company changes its width
  expect(await page.locator('.timeline-event').evaluateAll(bars => bars.map(bar => bar.tagName))).toEqual(['path', 'rect', 'rect', 'rect']);
});

test('without categories there are no names or controls for them', async ({ page }) => {
  await visualize(page, 'A:1 - 5,B:3 - 8,C:9 - 12');
  for (const direction of ['horizontal', 'vertical']) {
    await choose(page, direction);
    await expect(page.locator('.tl-lane')).toHaveCount(1);
    await expect(page.locator('.category-control, .tl-header')).toHaveCount(0);
    await page.locator('.tl-plot').press('Home');
    await expect(readout(page).locator('strong')).toHaveText(['A']);
    await expect(readout(page).locator('dt')).toHaveCount(0);
  }
});

test('a rename is shown in full below the name', async ({ page }) => {
  await openExample(page, 'Chinese Rulers 266–439');
  await choose(page, 'horizontal');
  const header = page.locator('.tl-header', { hasText: '西晉' });
  await expect(header).toContainText('→東晉(317)');
  expect(await header.evaluate((element) => {
    const { bottom } = element.querySelector('.tl-header-transition').getBoundingClientRect();
    return bottom - element.getBoundingClientRect().bottom;
  })).toBeLessThanOrEqual(1);
});

test('a rename is next to the name where there is no room below it', async ({ page }) => {
  await openExample(page, 'Chinese Rulers 770–221 BC');
  await choose(page, 'horizontal');
  const header = page.locator('.tl-header', { hasText: '韓氏' });
  await expect(header).toContainText('→韓國(-403)');
  const isShown = () => header.evaluate((element) => {
    const [outer, inner] = [element, element.querySelector('.tl-header-transition')].map(box => box.getBoundingClientRect());
    return {
      inside: inner.top >= outer.top && inner.bottom <= outer.bottom && inner.right <= outer.right,
      complete: element.lastElementChild.previousElementSibling.scrollWidth <= Math.ceil(inner.width),
    };
  });
  expect(await isShown()).toEqual({ inside: true, complete: true });

  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(isShown).toEqual({ inside: true, complete: false });
  expect((await download(page, 'Save SVG')).content.toString()).toMatch(/→[^<]*…</);
});

test('Chinese names run from top to bottom in narrow columns', async ({ page }) => {
  await openExample(page, 'Chinese Rulers 770–221 BC');
  await choose(page, 'auto');
  await expect(page.locator('.tl-horizontal')).toBeVisible(); // more names fit
  await choose(page, 'vertical');
  const label = page.locator('.timeline-text', { hasText: '周平王' });
  const lines = await label.locator('> tspan').evaluateAll(items => items.map(item => ({ x: item.getAttribute('x'), y: Number(item.getAttribute('y')) })));
  expect(new Set(lines.map(({ x }) => x)).size).toBe(1);
  expect(lines[1].y - lines[0].y).toBeGreaterThan(10);
  expect(lines[2].y - lines[1].y).toBeGreaterThan(10);

  // The name of the category is in the middle of its column too
  const [column, name] = await Promise.all([page.locator('.tl-header').first().boundingBox(), headers(page).first().boundingBox()]);
  expect(Math.abs(column.x + column.width / 2 - (name.x + name.width / 2))).toBeLessThan(1.5);

  const svg = (await download(page, 'Save SVG')).content.toString();
  expect(svg).toMatch(/>周<.*>平<.*>王</);

  await visualize(page, Array.from({ length: 30 }, (_, i) => `c${i}|惠帝（復位）:1 - 90`).join('\n'));
  await expect(page.locator('.timeline-text').first()).toHaveText('惠帝︵復位︶');
});

test('images hold the chart as shown', async ({ page }) => {
  await page.locator('.category-chip', { hasText: '乙' }).click();
  const svg = await download(page, 'Save SVG');
  expect(svg.name).toBe('Meanwhile.svg');
  const text = svg.content.toString();
  expect(text).toMatch(/^<svg|^<\?xml/);
  for (const name of ['甲', '丙', '丁']) expect(text).toContain(`>${name}<`);
  expect(text).not.toContain('>乙<');
  expect(text).not.toContain('×'); // the buttons that hide a category

  const png = await download(page, 'Save PNG');
  expect(png.name).toBe('Meanwhile.png');
  expect(png.content.subarray(1, 4).toString()).toBe('PNG');
  expect(png.content.length).toBeGreaterThan(10_000);
});
