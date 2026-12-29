import { choose, download, expect, expectNoSidewaysScroll, headers, openExample, phone, test, upload, visualize } from './helpers';

const FOUR = '甲|a:10 - 20,b:21 - 30\n乙|c:5 - 12,d:13 - 40\n丙|e:1 - 9,f:15 - 30\n丁|g:7 - 9,h:12 - 30';

const order = page => page.locator('.category-order select');
const trigger = page => page.locator('.category-picker-trigger');
const options = page => page.locator('.category-option');

test.describe('many categories', () => {
  test.beforeEach(async ({ page }) => {
    await openExample(page, 'Tang Military Governors');
    await expect(trigger(page)).toHaveText('All 73');
  });

  test('are found by name, rename or ruler', async ({ page }) => {
    await trigger(page).click();
    const search = page.locator('.category-search');
    await expect(search).toBeFocused();
    await expect(options(page)).toHaveCount(73);

    await search.fill('靜難軍');
    await expect(options(page).first()).toContainText('邠寧節度使→靜難軍節度使(885)');
    await search.fill('zzz');
    await expect(page.locator('.category-no-matches')).toHaveText('Nothing found');

    await search.fill('郭子儀');
    await expect(options(page).first()).toContainText('郭子儀 (');
    const found = await options(page).count();
    await page.getByRole('button', { name: `Show only these ${found}` }).click();
    await expect(headers(page)).toHaveCount(found);

    await search.fill('成德');
    await page.getByRole('button', { name: /^Only: 成德/ }).click();
    await expect(headers(page)).toHaveText([/^成德/]);
  });

  test('can be sorted by pinyin in the menu', async ({ page }) => {
    await trigger(page).click();
    await expect(options(page).first()).toHaveText('磧西節度使');
    await page.locator('.category-sort').click();
    await expect(options(page).first()).toHaveText('安南都護');
  });

  test('the menu works with the keyboard', async ({ page }) => {
    await trigger(page).press('Enter');
    await expect(page.locator('.category-search')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Space');
    await expect(headers(page)).toHaveCount(72);
    await page.keyboard.press('Escape');
    await expect(page.locator('.category-menu')).toHaveCount(0);
    await expect(trigger(page)).toBeFocused();
  });

  test('are removed by their tag or their column', async ({ page }) => {
    await trigger(page).click();
    await page.locator('.category-search').fill('郭子儀');
    await page.getByRole('button', { name: /^Show only these/ }).click();
    await page.mouse.click(5, 300);
    await expect(page.locator('.category-menu')).toHaveCount(0);

    const names = await headers(page).allInnerTexts();
    await page.locator('.category-tag').first().click();
    await expect(headers(page)).toHaveText(names.slice(1));
    await page.locator('.tl-header').first().hover();
    await page.locator('.tl-header-hide').first().click();
    await expect(headers(page)).toHaveText(names.slice(2));
  });
});

test.describe('order', () => {
  test.beforeEach(({ page }) => visualize(page, FOUR));

  /** Drop a category name before or after another one */
  async function move(page, from, to, after, vertical) {
    const [source, target] = [await page.locator('.tl-header').nth(from).boundingBox(), await page.locator('.tl-header').nth(to).boundingBox()];
    await page.mouse.move(source.x + source.width / 2, source.y + source.height / 2);
    await page.mouse.down();
    const part = after ? 0.8 : 0.2;
    await page.mouse.move(target.x + target.width * (vertical ? part : 0.5), target.y + target.height * (vertical ? 0.5 : part), { steps: 6 });
    await page.mouse.up();
  }

  for (const direction of ['vertical', 'horizontal']) {
    test(`changes by dragging, ${direction}`, async ({ page }) => {
      await choose(page, direction);
      await page.locator('.timeline-container').evaluate(element => element.scrollIntoView());
      await move(page, 0, 2, true, direction === 'vertical');
      await expect(headers(page)).toHaveText(['乙', '丙', '甲', '丁']);
      await move(page, 3, 0, false, direction === 'vertical');
      await expect(headers(page)).toHaveText(['丁', '乙', '丙', '甲']);
      await expect(order(page)).toHaveValue('custom');
      await expect(page.locator('[data-drop], [data-dragging]')).toHaveCount(0);

      // The entries and the downloads follow
      await page.locator('.tl-plot').press('Home');
      for (let i = 0; i < 7; i++) await page.locator('.tl-plot').press('ArrowRight');
      await expect(page.locator('.tl-readout strong')).toHaveText(['g', 'c', 'e']);
      const text = (await download(page, 'Download Text')).content.toString().replace('\ufeff', '');
      expect(text.trim().split('\n').map(line => line[0])).toEqual(['丁', '乙', '丙', '甲']);
      const csv = await download(page, 'Download CSV');
      await upload(page, 'order.csv', csv.content);
      await expect(order(page)).toHaveValue('data');
      await expect(headers(page)).toHaveText(['丁', '乙', '丙', '甲']);
    });
  }

  test('can be by start date, without changing the colors', async ({ page }) => {
    const colors = () => page.locator('.timeline-event').evaluateAll(bars =>
      Object.fromEntries(bars.map(bar => [bar.textContent.slice(0, 1), bar.getAttribute('fill')]).sort()));
    const before = await colors();
    await order(page).selectOption('start');
    await expect(headers(page)).toHaveText(['丙', '乙', '丁', '甲']);
    expect(await colors()).toEqual(before);
    await order(page).selectOption('data');
    await expect(headers(page)).toHaveText(['甲', '乙', '丙', '丁']);
  });

  test('changes with buttons, past hidden categories', async ({ page }) => {
    await page.locator('.category-chip', { hasText: '乙' }).click();
    await page.getByRole('button', { name: 'Arrange' }).click();
    const later = page.getByRole('button', { name: 'Move 甲 later' });
    await later.press('Enter');
    await expect(headers(page)).toHaveText(['丙', '甲', '丁']);
    await expect(later).toBeFocused();
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'All', exact: true }).click();
    await expect(headers(page)).toHaveText(['乙', '丙', '甲', '丁']);
  });
});

test.describe('on a phone', () => {
  test.use(phone);

  test('the menu and the order fit', async ({ page }) => {
    await visualize(page, FOUR, 'tap');
    await page.getByRole('button', { name: 'Arrange' }).tap();
    await page.getByRole('button', { name: 'Move 甲 later' }).tap();
    await expect(headers(page)).toHaveText(['乙', '甲', '丙', '丁']);
    await expectNoSidewaysScroll(page);
  });
});
