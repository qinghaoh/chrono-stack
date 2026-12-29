import { choose, expect, expectNoSidewaysScroll, headers, openExample, phone, setTitle, test, upload, visualize } from './helpers';

const OWN = '# 我的\n甲|a:1 - 9\n乙|b:2 - 9\n丙|c:3 - 9';

const input = page => page.locator('#timeline-input');
const title = page => page.locator('.timeline-title');
const undoBar = page => page.locator('.undo-bar');
const undo = page => page.getByRole('button', { name: 'Undo' });
const clear = page => page.getByRole('button', { name: 'Clear', exact: true });
const chip = (page, name) => page.locator('.category-chip', { hasText: name });

/** A title, an order, a hidden category and a saved selection */
async function arrange(page) {
  await visualize(page, OWN);
  await setTitle(page, '改名');
  await page.getByRole('button', { name: 'Arrange' }).click();
  await page.getByRole('button', { name: 'Move 甲 later' }).click();
  await page.keyboard.press('Escape');
  await chip(page, '丙').click();
  await page.getByRole('button', { name: 'Save selection' }).click();
  await page.keyboard.type('兩國');
  await page.keyboard.press('Enter');
  await expectArranged(page);
}

async function expectArranged(page) {
  await expect(input(page)).toHaveValue(OWN);
  await expect(headers(page)).toHaveText(['乙', '甲']);
  await expect(page.locator('.subset-show[aria-current]')).toHaveText(['兩國']);
  await expect(title(page)).toHaveText(/兩國/);
  await page.getByRole('button', { name: 'All', exact: true }).click();
  await expect(headers(page)).toHaveText(['乙', '甲', '丙']);
  await expect(title(page)).toHaveText(/改名/);
  await page.locator('.subset-show').click();
}

const expectSaved = (page, text) =>
  expect.poll(() => page.evaluate(() => localStorage.getItem('meanwhile-work'))).toContain(text);

test.describe('reload', () => {
  test('brings everything back', async ({ page }) => {
    await arrange(page);
    await choose(page, 'horizontal');
    await choose(page, 'classic');
    await page.reload();
    await expectArranged(page);
    await expect(page.locator('input[value="horizontal"]')).toBeChecked();
    await expect(page.locator('input[value="classic"]')).toBeChecked();
    await expect(undoBar(page)).toHaveCount(0);
  });

  test('keeps text that isn’t shown yet, and the name of a file', async ({ page }) => {
    await upload(page, 'team.csv', 'name,start,end\nA,2024/1/5,2024/2/3');
    await expect(title(page)).toHaveText(/team/);
    await input(page).fill('typed');
    await page.reload(); // right away
    await expect(input(page)).toHaveValue('typed');
    await expect(title(page)).toHaveText(/team/);
    await expect(page.locator('.tl-range')).toHaveText('2024-01-05 – 2024-02-03');
  });

  test('after clearing starts with the usual example', async ({ page }) => {
    await visualize(page, OWN);
    await clear(page).click();
    await page.reload();
    await expect(headers(page)).toHaveText(['USA', 'France', 'UK']);
  });

  test('each tab keeps its own chart, and a new one starts with the latest', async ({ page }) => {
    await visualize(page, 'A|x:1 - 2\nB|y:1 - 2');
    await expectSaved(page, 'A|x');
    const other = await page.context().newPage();
    await other.goto('/');
    await expect(headers(other)).toHaveText(['A', 'B']);
    await visualize(other, 'C|x:1 - 2\nD|y:1 - 2');
    await other.close();

    await page.reload();
    await expect(headers(page)).toHaveText(['A', 'B']);
    const third = await page.context().newPage();
    await third.goto('/');
    await expect(headers(third)).toHaveText(['C', 'D']);
  });

  test('shows an example as it is now', async ({ page }) => {
    await page.evaluate(() => sessionStorage.setItem('meanwhile-work', JSON.stringify({
      version: 1, input: '# 南北朝君主\n宋|old:1 - 2\n齊|old:1 - 2', exampleKey: 'exampleSouthernNorthern',
      selection: { visible: [0], subsets: [{ id: 1, labels: ['宋', '齊'], title: null }], title: null },
    })));
    await page.reload();
    await expect(headers(page)).toHaveCount(11);
    await expect(input(page)).toHaveValue(/武帝劉裕:420 - 422/);
    await expect(page.locator('.example-card[aria-current]')).toHaveText('Chinese Rulers 420–589');
    await page.locator('.subset-show').click();
    await expect(headers(page)).toHaveText(['宋', '齊']);
  });

  /** The page is usable, and starts with the usual example */
  async function expectUsable(page) {
    await expect(headers(page)).toHaveText(['USA', 'France', 'UK']);
    await choose(page, 'zh-TW');
    await expect(page.locator('h1')).toHaveText('共此時');
    await visualize(page, OWN);
    await expect(headers(page)).toHaveText(['甲', '乙', '丙']);
  }

  test('starts afresh when what was saved is damaged', async ({ page }) => {
    await page.evaluate(() => sessionStorage.setItem('meanwhile-work', '{"version":1,"resolution":"x","categoryOrder":[9],"input":4}'));
    await page.reload();
    await expectUsable(page);
  });

  test('starts afresh when the storage is full', async ({ page }) => {
    await visualize(page, 'A|x:1 - 2\nB|y:1 - 2');
    await expectSaved(page, 'A|x');
    await page.evaluate(() => {
      Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); };
    });
    await visualize(page, OWN);
    await page.reload(); // neither the new data nor the outdated one
    await expectUsable(page);
  });

  test('starts afresh when the storage is turned off', async ({ page }) => {
    await page.addInitScript(() => {
      for (const name of ['localStorage', 'sessionStorage']) {
        Object.defineProperty(window, name, { get: () => { throw new DOMException('off', 'SecurityError'); } });
      }
    });
    await page.reload();
    await expectUsable(page);
  });
});

test.describe('undo', () => {
  test('brings back what clearing, an example or a file replaced', async ({ page }) => {
    await arrange(page);
    await clear(page).click();
    await expect(input(page)).toHaveValue('');
    await expect(undoBar(page)).toContainText('Your data was cleared.');
    await undo(page).click();
    await expectArranged(page);
    await expect(undoBar(page)).toHaveCount(0);

    await openExample(page, 'Room Bookings');
    await expect(page.getByRole('radio', { name: 'Day' })).toBeChecked();
    await undo(page).click();
    await expect(page.getByRole('radio', { name: 'Year' })).toBeChecked();
    await expectArranged(page);

    await openExample(page, 'European Periods');
    await expect(undoBar(page)).toBeInViewport();
    await expect(undoBar(page)).toContainText('Your data was replaced.');
    await undo(page).click();
    await expectArranged(page);

    await upload(page, 'days.csv', 'name,start,end\nA,2024/1/5,2024/2/3');
    await expect(page.getByRole('radio', { name: 'Day' })).toBeChecked();
    await undo(page).click();
    await expect(page.getByRole('radio', { name: 'Year' })).toBeChecked();
    await expectArranged(page);
  });

  test('isn’t offered when there is nothing to lose', async ({ page }) => {
    for (const name of ['European Periods', 'Tang Military Governors', 'Chinese Rulers 420–589']) await openExample(page, name);
    await expect(headers(page)).toHaveCount(11);
    await clear(page).click();
    await expect(input(page)).toHaveValue('');
    await expect(undoBar(page)).toHaveCount(0);
  });

  test('stays while looking at examples, until there is other data', async ({ page }) => {
    await visualize(page, OWN);
    await clear(page).click();
    await clear(page).click();
    await openExample(page, 'European Periods');
    await openExample(page, 'World Leaders');
    await expect(undoBar(page)).toBeVisible();
    await visualize(page, 'A|x:1 - 2');
    await expect(undoBar(page)).toHaveCount(0);
  });

  test('can be undone, when something was typed in between', async ({ page }) => {
    await visualize(page, OWN);
    await clear(page).click();
    await input(page).fill('new');
    await undo(page).click();
    await expect(input(page)).toHaveValue(OWN);
    await undo(page).click();
    await expect(input(page)).toHaveValue('new');
  });

  test('can be closed, and works with the keyboard', async ({ page }) => {
    await visualize(page, OWN);
    await clear(page).click();
    await undoBar(page).getByRole('button', { name: 'Close' }).click();
    await expect(undoBar(page)).toHaveCount(0);
    await visualize(page, OWN);
    await clear(page).click();
    await undo(page).press('Enter');
    await expect(headers(page)).toHaveText(['甲', '乙', '丙']);
    await expect(input(page)).toBeFocused();
  });
});

test.describe('on a phone', () => {
  test.use(phone);

  test('the undo bar fits', async ({ page }) => {
    await visualize(page, OWN, 'tap');
    await openExample(page, 'European Periods', 'tap');
    await expect(undoBar(page)).toBeInViewport({ ratio: 1 });
    await expectNoSidewaysScroll(page);
    await undo(page).tap();
    await expect(headers(page)).toHaveText(['甲', '乙', '丙']);
  });
});
