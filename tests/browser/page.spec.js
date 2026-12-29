import { choose, expect, expectNoSidewaysScroll, headers, openExample, phone, test, visualize } from './helpers';

const LANGUAGES = ['en', 'zh-TW', 'zh-CN'];
const RESOLUTIONS = ['year', 'month', 'day'];

const cards = page => page.locator('.example-card');
const title = page => page.locator('.timeline-title');

test.describe('examples', () => {
  for (const resolution of RESOLUTIONS) {
    test(`by ${resolution} are shown without problems`, async ({ page }) => {
      await choose(page, resolution);
      if (resolution === 'year') await expect(cards(page)).toHaveCount(7); // the large ones are loaded later
      const count = await cards(page).count();
      expect(count).toBeGreaterThan(1);
      for (let i = 0; i < count; i++) {
        await cards(page).nth(i).click();
        await expect(cards(page).nth(i)).toHaveAttribute('aria-current', 'true');
        await expect(page.locator('.timeline-event').first()).toBeVisible();
        await expect(page.locator('.data-problems')).toHaveCount(0);
      }
    });
  }

  test('one that can’t be loaded is left out', async ({ page }) => {
    // The page reports the failed request, so open a second one that isn't checked for that
    const other = await page.context().newPage();
    await other.route('**/nanbeichao*', route => route.abort());
    await other.goto('/');
    await expect(cards(other)).toHaveCount(6);
    await expect(cards(other).filter({ hasText: '420–589' })).toHaveCount(0);
  });
});

test.describe('format help', () => {
  const help = page => page.locator('.format-help-trigger');
  const panel = page => page.locator('.format-help-panel');

  for (const language of LANGUAGES) {
    test(`its sample can be used as it is, ${language}`, async ({ page }) => {
      await choose(page, language);
      for (const resolution of RESOLUTIONS) {
        await choose(page, resolution);
        await help(page).click();
        const sample = await panel(page).locator('pre').innerText();
        await help(page).click();
        await page.locator('#timeline-input').fill(sample);
        await page.locator('#timeline-input').press('Control+Enter');
        await expect(title(page)).toHaveText(sample.match(/^# (.*)/)[1]);
        await expect(headers(page)).toHaveCount(2);
        await expect(page.locator('.data-problems')).toHaveCount(0);
      }
    });
  }

  test('opens with the mouse, a click or the keyboard', async ({ page }) => {
    await help(page).hover();
    await expect(panel(page)).toBeVisible();
    await page.mouse.move(1300, 600);
    await expect(panel(page)).toHaveCount(0);

    await help(page).click();
    await page.mouse.move(1300, 600);
    await expect(panel(page)).toBeVisible();
    await page.locator('h1').click();
    await expect(panel(page)).toHaveCount(0);

    await help(page).press('Enter');
    await expect(help(page)).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    await expect(panel(page)).toHaveCount(0);
  });
});

test.describe('share menu', () => {
  test.use({ permissions: ['clipboard-read', 'clipboard-write'] });
  const share = page => page.locator('.share-trigger');
  const menu = page => page.locator('.share-menu');

  test('copies and sends the address of the page, and nothing before that', async ({ page, baseURL }) => {
    const requests = [];
    page.on('request', request => request.url().startsWith(baseURL) || requests.push(request.url()));
    await share(page).click();
    await menu(page).getByRole('button', { name: 'Copy link' }).click();
    await expect(menu(page)).toContainText('Link copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(baseURL);
    for (const link of await menu(page).locator('a').all()) {
      expect(await link.getAttribute('href')).toContain(encodeURIComponent(baseURL));
    }
    expect(requests).toEqual([]);

    await page.keyboard.press('Escape');
    await expect(menu(page)).toHaveCount(0);
    await expect(share(page)).toBeFocused();
  });
});

test.describe('languages', () => {
  for (const language of ['zh-TW', 'zh-CN']) {
    test(`no English is left in ${language}`, async ({ page }) => {
      await choose(page, language);
      await page.locator('.share-trigger').click();
      const names = /English|Facebook|WhatsApp|LINE|React|Vite|CSV|PNG|SVG|Ctrl/g;
      expect((await page.locator('.share-menu').innerText()).replace(names, '')).not.toMatch(/[A-Za-z]{2,}/);
      await page.keyboard.press('Escape');
      await page.locator('.format-help-trigger').click();
      expect((await page.locator('.format-help-panel').innerText()).replace(names, '')).not.toMatch(/[A-Za-z]{2,}/);
      await page.keyboard.press('Escape');
      await page.getByRole('button', { name: '清除', exact: true }).click();
      expect((await page.locator('.app').innerText()).replace(names, '')).not.toMatch(/[A-Za-z]{2,}/);
    });
  }

  test('the choice is remembered', async ({ page }) => {
    await choose(page, 'zh-TW');
    await expect(page).toHaveTitle('共此時');
    await page.reload();
    await expect(page.locator('h1')).toHaveText('共此時');
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-TW');
  });
});

test.describe('on a phone', () => {
  test.use(phone);

  test('nothing is wider than the screen', async ({ page }) => {
    await expectNoSidewaysScroll(page);
    await openExample(page, 'Chinese Rulers 770–221 BC', 'tap');
    await expect(headers(page)).toHaveCount(31);
    await expectNoSidewaysScroll(page);
    await page.locator('.share-trigger').tap();
    await expectNoSidewaysScroll(page);
    await page.keyboard.press('Escape');
    await page.locator('.format-help-trigger').tap();
    await expect(page.locator('.format-help-panel')).toBeVisible();
    await expectNoSidewaysScroll(page);
    await visualize(page, `# ${'很長的標題'.repeat(20)}\nA|x:1 - 2\nB|y:1 - 2`, 'tap');
    await expect(headers(page)).toHaveText(['A', 'B']);
    await expectNoSidewaysScroll(page);
  });
});
