import { choose, download, expect, headers, openExample, setTitle, test, visualize } from './helpers';

const FIVE = '# 五國\n甲|a:1 - 9\n乙|b:2 - 9\n丙|c:3 - 9\n丁|d:4 - 9\n戊|e:5 - 9';

const saveButton = page => page.getByRole('button', { name: 'Save selection' });
const saved = page => page.locator('.subset-show');
const current = page => page.locator('.subset-show[aria-current]');
const nameBox = page => page.locator('.subset-input');
const title = page => page.locator('.timeline-title');

async function select(page, names) {
  await page.getByRole('button', { name: 'None', exact: true }).click();
  for (const name of names) await page.locator('.category-chip').getByText(name, { exact: true }).click();
}

/** Select categories and save them, with a name or the one they get by themselves */
async function save(page, names, name = '') {
  await select(page, names);
  await saveButton(page).click();
  await page.keyboard.type(name);
  await page.keyboard.press('Enter');
}

test.beforeEach(({ page }) => visualize(page, FIVE));

test('are saved and shown again', async ({ page }) => {
  await expect(saveButton(page)).toHaveCount(0);
  await save(page, ['甲', '乙']);
  await expect(current(page)).toHaveText(['甲, 乙']);
  await expect(saveButton(page)).toHaveCount(0);
  await save(page, ['丙', '丁', '戊'], '三國');
  await expect(saved(page)).toHaveText(['甲, 乙', '三國']);

  await saved(page).first().click();
  await expect(headers(page)).toHaveText(['甲', '乙']);
  await expect(title(page)).toHaveText(/五國/);
  await saved(page).last().click();
  await expect(headers(page)).toHaveText(['丙', '丁', '戊']);
  await expect(title(page)).toHaveText(/三國/);
  expect((await download(page, 'Save SVG')).name).toBe('三國.svg');

  await select(page, ['乙', '甲']); // the same ones, by hand
  await expect(current(page)).toHaveText(['甲, 乙']);
});

test('a title belongs to the selection it is typed for', async ({ page }) => {
  await save(page, ['甲', '乙']);
  await setTitle(page, '二國');
  await expect(saved(page)).toHaveText(['二國']);
  await page.getByRole('button', { name: 'All', exact: true }).click();
  await expect(title(page)).toHaveText(/五國/);

  await select(page, ['丙', '丁']);
  await setTitle(page, '丙丁');
  await saveButton(page).click();
  await page.keyboard.press('Enter');
  await expect(saved(page)).toHaveText(['二國', '丙丁']);
});

test('are renamed and removed', async ({ page }) => {
  await save(page, ['甲', '乙'], '一');
  await save(page, ['丙', '丁'], '二');
  await page.getByRole('button', { name: 'Rename 二' }).click();
  await expect(nameBox(page)).toHaveValue('二');
  await page.keyboard.type('新');
  await page.keyboard.press('Enter');
  await expect(saved(page)).toHaveText(['一', '新']);
  await expect(saved(page).last()).toBeFocused();
  await expect(title(page)).toHaveText(/新/);

  await page.getByRole('button', { name: 'Rename 新' }).click();
  await page.keyboard.type('x');
  await page.keyboard.press('Escape');
  await expect(saved(page)).toHaveText(['一', '新']);

  await page.getByRole('button', { name: 'Rename 一' }).click();
  await page.keyboard.press('Backspace');
  await page.keyboard.press('Enter');
  await expect(saved(page)).toHaveText(['甲, 乙', '新']);

  await page.getByRole('button', { name: 'Remove 甲, 乙' }).click();
  await expect(saved(page)).toHaveText(['新']);
});

test('a click saves the name in the text box, and still counts', async ({ page }) => {
  await save(page, ['甲', '乙'], '一');
  await save(page, ['丙', '丁'], '二');
  await saved(page).first().click();
  await expect(current(page)).toHaveText(['一']);
  await page.getByRole('button', { name: 'Rename 一' }).click();
  await page.keyboard.type('新');
  // Closing the box moves this button away from the mouse, if it closes too soon
  const button = await saved(page).last().boundingBox();
  await page.mouse.click(button.x + button.width / 2, button.y + button.height / 2, { delay: 50 });
  await expect(nameBox(page)).toHaveCount(0);
  await expect(saved(page)).toHaveText(['新', '二']);
  const moved = button.x - (await saved(page).last().boundingBox()).x;
  expect(Math.abs(moved)).toBeGreaterThan(button.width); // or this test would prove nothing
  await expect(current(page)).toHaveText(['二']);
});

test('last while the data is edited, but not for other data', async ({ page }) => {
  await save(page, ['甲', '乙']);
  await save(page, ['丙', '丁'], '二');
  await visualize(page, FIVE.replace('甲|a:1 - 9\n', '新|x:1 - 9\n'));
  await expect(saved(page)).toHaveText(['乙', '二']);
  await saved(page).last().click();
  await expect(headers(page)).toHaveText(['丙', '丁']);
  await openExample(page, 'World Leaders');
  await expect(headers(page)).toHaveText(['USA', 'France', 'UK']);
  await expect(page.locator('.subsets')).toHaveCount(0);
});

test('keep the pinned time', async ({ page }) => {
  await save(page, ['甲', '乙']);
  await save(page, ['丙', '丁']);
  await page.locator('.tl-plot').press('End');
  await expect(page.locator('.tl-readout-time')).toHaveText('9');
  await saved(page).first().click();
  await expect(page.locator('.tl-readout-time')).toHaveText('9');
  await expect(page.locator('.tl-readout strong')).toHaveText(['a', 'b']);
});

test('are named in the language of the page', async ({ page }) => {
  await visualize(page, 'A|x:1 - 2\ny:1 - 2\nC|z:1 - 2');
  await save(page, ['Uncategorized', 'C']);
  await expect(saved(page)).toHaveText(['Uncategorized, C']);
  await choose(page, 'zh-TW');
  await expect(saved(page)).toHaveText(['未分類、C']);
});
