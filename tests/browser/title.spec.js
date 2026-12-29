import { download, expect, openExample, setTitle, test, upload, visualize } from './helpers';

const BODY = '甲|a:10 - 20,b:21 - 30\n乙|c:5 - 12,d:13 - 40';

const title = page => page.locator('.timeline-title');
const box = page => page.locator('.timeline-title-input');

test('comes from the data, and names the downloads', async ({ page }) => {
  await visualize(page, `# 我的圖\n${BODY}`);
  await expect(title(page)).toHaveText(/我的圖/);
  const svg = await download(page, 'Save SVG');
  expect(svg.name).toBe('我的圖.svg');
  expect(svg.content.toString()).toContain('>我的圖<');
  expect((await download(page, 'Save PNG')).name).toBe('我的圖.png');
  expect((await download(page, 'Download CSV')).name).toBe('我的圖.csv');
  const text = await download(page, 'Download Text');
  expect(text.name).toBe('我的圖.txt');
  expect(text.content.toString()).toBe(`\ufeff# 我的圖\n${BODY}\n`);
});

test('is otherwise the name of the file or the example', async ({ page }) => {
  await upload(page, 'file.txt', BODY);
  await expect(title(page)).toHaveText(/file/);
  await upload(page, 'file.txt', `# Inside\n${BODY}`);
  await expect(title(page)).toHaveText(/Inside/);
  await openExample(page, 'European Periods');
  await expect(title(page)).toHaveText(/European Periods/);
});

test('data without one has a place to add it, which is not in the image', async ({ page }) => {
  await visualize(page, BODY);
  await expect(title(page)).toHaveText(/Add a title/);
  const svg = await download(page, 'Save SVG');
  expect(svg.name).toBe('Meanwhile.svg');
  expect(svg.content.toString()).not.toMatch(/Add a title|Meanwhile|null/);
});

test('can be typed for the chart, without changing the data', async ({ page }) => {
  await visualize(page, `# 全圖\n${BODY}`);
  await setTitle(page, '改名');
  await expect(title(page)).toHaveText(/改名/);
  await expect(title(page)).toBeFocused();
  expect((await download(page, 'Save SVG')).content.toString()).toContain('>改名<');
  const text = await download(page, 'Download Text');
  expect(text.name).toBe('全圖.txt');
  expect(text.content.toString()).toContain('# 全圖\n');

  await setTitle(page, '');
  await expect(title(page)).toHaveText(/全圖/);
});

test('Esc cancels, a click elsewhere saves, and an input method keeps its Enter', async ({ page }) => {
  await visualize(page, `# 全圖\n${BODY}`);
  await title(page).click();
  await box(page).fill('丟棄');
  await page.keyboard.press('Escape');
  await expect(title(page)).toHaveText(/全圖/);

  await title(page).click();
  await box(page).fill('組字');
  await box(page).evaluate(element => element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, isComposing: true })));
  await expect(box(page)).toBeVisible();
  await page.locator('.tl-range').click();
  await expect(title(page)).toHaveText(/組字/);
});

test('a typed one lasts until the data gets another title', async ({ page }) => {
  await visualize(page, `# 全圖\n${BODY}`);
  await setTitle(page, '改名');
  await visualize(page, `# 全圖\n${BODY},e:1 - 2`);
  await expect(title(page)).toHaveText(/改名/);
  await visualize(page, `# 新圖\n${BODY}`);
  await expect(title(page)).toHaveText(/新圖/);
});
