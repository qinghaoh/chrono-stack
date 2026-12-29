import fs from 'node:fs';
import { expect, test as base } from '@playwright/test';

/** Opens the page for each test, and fails the test if the page reports an error or warning */
export const test = base.extend({
  page: async ({ page }, run) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => ['error', 'warning'].includes(message.type()) && errors.push(message.text()));
    await page.goto('/');
    await run(page);
    expect(errors).toEqual([]);
  },
});

export const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };

/** Choose one of the options that belong together, such as a language or a direction */
export const choose = (page, value) => page.locator(`input[type=radio][value="${value}"]`).check({ force: true });

// On a phone, pass 'tap' as the action. A click would leave a mouse pointer behind, which then
// hovers over whatever appears in that place.
export async function visualize(page, text, action = 'click') {
  await page.locator('#timeline-input').fill(text);
  await page.locator('.btn-primary')[action]();
}

export const openExample = (page, name, action = 'click') => page.locator('.example-card', { hasText: name })[action]();

export async function upload(page, name, content) {
  await page.locator('input[type=file]').setInputFiles({ name, mimeType: '', buffer: Buffer.from(content) });
}

/** Click a button that saves a file: { name, content } */
export async function download(page, button) {
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: button, exact: true }).click()]);
  return { name: file.suggestedFilename(), content: fs.readFileSync(await file.path()) };
}

export async function setTitle(page, title) {
  await page.locator('.timeline-title').click();
  await page.locator('.timeline-title-input').fill(title);
  await page.keyboard.press('Enter');
}

/** The names of the categories in the chart, from first to last */
export const headers = page => page.locator('.tl-header-name');

export const expectNoSidewaysScroll = async page =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

export { expect };
