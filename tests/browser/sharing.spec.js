import { choose, expect, expectNoSidewaysScroll, headers, openExample, phone, setTitle, test, visualize } from './helpers';

test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

const OWN = '# 我的\n甲|a:1 - 9\n乙|b:2 - 9\n丙|c:3 - 9';
const LARGE = ['A', 'B'].map(name => `${name}|${Array.from({ length: 600 }, (_, i) => `${(i * 7919 % 6007).toString(36)}${i}:${i} - ${i + 1}`).join()}`).join('\n');

const share = page => page.locator('.share-trigger');
const menu = page => page.locator('.share-menu');
const input = page => page.locator('#timeline-input');
const title = page => page.locator('.timeline-title');
const undoBar = page => page.locator('.undo-bar');
const undo = page => page.getByRole('button', { name: 'Undo' });
const chip = (page, name) => page.locator('.category-chip', { hasText: name });
const saved = page => page.evaluate(() => localStorage.getItem('meanwhile-work'));

async function copyLink(page, scope = 'chart') {
  await share(page).click();
  await choose(page, scope);
  await menu(page).getByRole('button', { name: 'Copy link' }).click();
  await expect(menu(page)).toContainText('Link copied');
  await page.keyboard.press('Escape');
  await expect(menu(page)).toHaveCount(0);
  return page.evaluate(() => navigator.clipboard.readText());
}

/** Someone else, who has never been on the page unless they have a `chart` of their own */
async function openAsFriend(browser, link, chart) {
  const page = await (await browser.newContext()).newPage();
  if (chart) {
    await page.goto('/');
    await visualize(page, chart);
    await expect.poll(() => saved(page)).toContain(JSON.stringify(chart));
    await page.close();
  }
  const friend = chart ? await page.context().newPage() : page;
  await friend.goto(link);
  return friend;
}

test('a link opens the chart as it was arranged', async ({ page, browser, baseURL }) => {
  await visualize(page, OWN);
  await setTitle(page, '改名');
  await choose(page, 'horizontal');
  await page.getByRole('button', { name: 'Arrange' }).click();
  await page.getByRole('button', { name: 'Move 甲 later' }).click();
  await page.keyboard.press('Escape');
  await chip(page, '丙').click();
  await page.getByRole('button', { name: 'Save selection' }).click();
  await page.keyboard.type('兩國');
  await page.keyboard.press('Enter');
  await input(page).fill('not shown yet');

  await share(page).click();
  await expect(menu(page)).toContainText('including the hidden categories');
  await page.keyboard.press('Escape');
  const friend = await openAsFriend(browser, await copyLink(page));
  await expect(headers(friend)).toHaveText(['乙', '甲']);
  await expect(title(friend)).toHaveText(/兩國/);
  await expect(friend.locator('.subset-show[aria-current]')).toHaveText(['兩國']);
  await expect(input(friend)).toHaveValue(OWN);
  await expect(friend.locator('input[value="horizontal"]')).toBeChecked();
  await expect(undoBar(friend)).toHaveCount(0);

  // The chart is no longer in the address, so a reload keeps what was changed
  expect(friend.url()).toBe(baseURL);
  await friend.getByRole('button', { name: 'All', exact: true }).click();
  await friend.reload();
  await expect(headers(friend)).toHaveText(['乙', '甲', '丙']);
  await expect(title(friend)).toHaveText(/改名/);
});

test('a large example makes a short link', async ({ page, browser, baseURL }) => {
  await openExample(page, 'Tang Military Governors');
  await expect(headers(page)).toHaveCount(73);
  expect(await copyLink(page)).toBe(`${baseURL}#example=TangCircuits`);

  await page.getByRole('button', { name: 'None', exact: true }).click();
  await page.getByRole('button', { name: /^0 of 73/ }).click();
  for (const name of ['成德', '魏博']) await page.getByRole('checkbox', { name: new RegExp(`^${name}`) }).check();
  await page.keyboard.press('Escape');
  const link = await copyLink(page);
  expect(link.length).toBeLessThan(250);
  const friend = await openAsFriend(browser, link);
  await expect(headers(friend)).toHaveCount(2);
  await expect(friend.locator('.example-card[aria-current]')).toHaveText('Tang Military Governors');
});

test.describe('a friend’s own chart', () => {
  test('comes back with undo, after other changes too', async ({ page, browser }) => {
    await visualize(page, 'A|x:1 - 2\nB|y:1 - 2');
    await choose(page, 'horizontal');
    const friend = await openAsFriend(browser, await copyLink(page), OWN);
    await expect(headers(friend)).toHaveText(['A', 'B']);
    await expect(undoBar(friend)).toContainText('The chart from the link is shown in place of yours.');

    await visualize(friend, 'A|x:1 - 2\nB|y:1 - 2\nC|z:1 - 2');
    await friend.getByRole('button', { name: 'Add to the chart: World Leaders' }).click();
    await expect(headers(friend)).toHaveCount(6);
    await undo(friend).click();
    await expect(headers(friend)).toHaveText(['A', 'B', 'C']);
    await undo(friend).click();
    await expect(headers(friend)).toHaveText(['甲', '乙', '丙']);
    await expect(friend.locator('input[value="auto"]')).toBeChecked();
  });

  test('is still there after only looking at the link', async ({ page, browser }) => {
    await visualize(page, 'A|x:1 - 2\nB|y:1 - 2');
    const friend = await openAsFriend(browser, await copyLink(page), OWN);
    await chip(friend, 'B').click();
    await friend.reload();
    await expect(headers(friend)).toHaveText(['A']);
    await chip(friend, 'B').click();
    await friend.close();
    const later = await friend.context().newPage();
    await later.goto('/');
    await expect(headers(later)).toHaveText(['甲', '乙', '丙']);
  });

  test('isn’t offered back if it was only an example', async ({ page, browser, baseURL }) => {
    const friend = await openAsFriend(browser, baseURL);
    await openExample(friend, 'Tang Military Governors');
    await expect.poll(() => saved(friend)).toContain('exampleTangCircuits');
    await visualize(page, 'A|x:1 - 2\nB|y:1 - 2');
    const link = await copyLink(page);

    // Before the page knows the text of the example
    const later = await friend.context().newPage();
    await later.route('**/jiedushi-*.js', route => setTimeout(() => route.continue(), 1000));
    await later.goto(link, { waitUntil: 'commit' });
    await expect(headers(later)).toHaveText(['A', 'B']);
    await expect(undoBar(later)).toHaveCount(0);
    await expect(later.locator('.example-card', { hasText: 'Tang Military Governors' })).toBeVisible();
  });

  test('is replaced once the data from the link is changed', async ({ page, browser }) => {
    await visualize(page, 'A|x:1 - 2\nB|y:1 - 2');
    const friend = await openAsFriend(browser, await copyLink(page), OWN);
    await visualize(friend, 'A|x:1 - 2\nB|y:1 - 2\nC|z:1 - 2');
    await expect.poll(() => saved(friend)).toContain('C|z');
  });
});

test('a link pasted into the address of the open page works too', async ({ page }) => {
  await visualize(page, OWN);
  await page.evaluate(() => { window.location.hash = '#example=FiveDynasties'; });
  await expect(headers(page)).toHaveCount(20);
  await undo(page).click();
  await expect(headers(page)).toHaveText(['甲', '乙', '丙']);
});

test('a damaged link changes nothing', async ({ page, browser }) => {
  await visualize(page, 'A|x:1 - 2\nB|y:1 - 2');
  const link = await copyLink(page);
  for (const damaged of [link.slice(0, -5), `${link.split('#')[0]}#example=Unknown`]) {
    const friend = await openAsFriend(browser, damaged, OWN);
    await expect(friend.locator('.data-message-error')).toContainText('The chart in the link could not be opened.');
    await expect(headers(friend)).toHaveText(['甲', '乙', '丙']);
    await expect(undoBar(friend)).toHaveCount(0);
  }
});

test.describe('the menu', () => {
  test('sends nothing before a site is chosen, and every site gets the link', async ({ page, baseURL, browser }) => {
    const requests = [];
    page.on('request', request => request.url().startsWith(baseURL) || requests.push(request.url()));
    await visualize(page, OWN);
    const link = await copyLink(page);
    await share(page).click();
    await expect(menu(page)).toContainText('Anyone who has it can see the data.');
    const targets = menu(page).getByRole('link');
    await expect(targets).toHaveCount(6);
    const forFacebook = link.replace('#', '?');
    for (const target of await targets.all()) {
      const expected = (await target.innerText()) === 'Facebook' ? forFacebook : link;
      expect(await target.getAttribute('href')).toContain(encodeURIComponent(expected));
    }
    expect(await targets.filter({ hasText: /^X$/ }).getAttribute('href')).toContain(encodeURIComponent('我的 · Meanwhile'));
    expect(requests).toEqual([]);
    await expect(headers(await openAsFriend(browser, `${forFacebook}&fbclid=x`))).toHaveText(['甲', '乙', '丙']);

    await page.keyboard.press('Escape');
    await expect(menu(page)).toHaveCount(0);
  });

  test('can share only the page', async ({ page, baseURL }) => {
    await visualize(page, OWN);
    expect(await copyLink(page, 'page')).toBe(baseURL);
    await share(page).click();
    await expect(menu(page)).toContainText('without your data');
    for (const link of await menu(page).getByRole('link').all()) {
      expect(await link.getAttribute('href')).toMatch(new RegExp(`${encodeURIComponent(baseURL)}($|&)`));
    }
    await page.keyboard.press('Escape');
    await expect(share(page)).toBeFocused();

    // There is no chart to choose
    await page.getByRole('button', { name: 'Clear', exact: true }).click();
    await share(page).click();
    await expect(menu(page)).toContainText('without your data');
    await expect(menu(page).getByRole('radio')).toHaveCount(0);
  });

  test('offers the file when the link is too long', async ({ page, browser }) => {
    await visualize(page, LARGE);
    const link = await copyLink(page);
    expect(link.length).toBeGreaterThan(4000);
    await share(page).click();
    await expect(menu(page).locator('a[aria-disabled]')).toHaveCount(6);
    await expect(menu(page).locator('a[href]')).toHaveCount(0);
    await expect(menu(page)).toContainText(`With ${link.length.toLocaleString('en')} characters`);
    const [file] = await Promise.all([page.waitForEvent('download'), menu(page).getByRole('button', { name: 'Download Text' }).click()]);
    expect(file.suggestedFilename()).toBe('Meanwhile.txt');
    await expect(menu(page)).toHaveCount(0);
    await expect(input(await openAsFriend(browser, link))).toHaveValue(LARGE);
  });
});

test.describe('on a phone', () => {
  test.use(phone);

  test('the menu fits', async ({ page }) => {
    await visualize(page, LARGE, 'tap');
    for (const language of ['en', 'zh-TW']) {
      await choose(page, language);
      await share(page).tap();
      await expect(menu(page)).toBeInViewport({ ratio: 1 });
      await expectNoSidewaysScroll(page);
      await page.keyboard.press('Escape');
    }
  });
});
