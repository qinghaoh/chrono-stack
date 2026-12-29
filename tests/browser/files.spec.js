import { choose, download, expect, headers, openExample, test, upload, visualize } from './helpers';

const messages = page => page.locator('.data-messages');

test('a large chart survives a download and an upload', async ({ page }) => {
  await openExample(page, 'Tang Military Governors');
  await expect(headers(page)).toHaveCount(73);
  const csv = await download(page, 'Download CSV');
  expect(csv.name).toBe('唐朝藩鎮.csv');
  expect([...csv.content.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf]); // tells Excel that it is UTF-8

  await page.getByRole('button', { name: 'Clear', exact: true }).click();
  await expect(page.locator('.timeline-empty')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Download CSV' })).toBeDisabled();
  await upload(page, 'back.csv', csv.content);
  await expect(messages(page)).toContainText('Loaded 3,564 entries from back.csv.');
  await expect(headers(page)).toHaveCount(73);
  await expect(page.locator('.tl-header').nth(1)).toHaveAttribute('title', /→靜難軍節度使\(885\)/);
});

test('files that can’t be used change nothing', async ({ page }) => {
  await visualize(page, 'A|x:1 - 2\nB|y:1 - 2');
  for (const [name, content, message] of [
    ['book.xlsx', [0x50, 0x4b, 3, 4], 'Excel workbook'],
    ['picture.png', [0x89, 0x50, 0, 0, 0], 'not a text file'],
    ['nothing.csv', 'foo,bar\n1,2', 'nothing was changed'],
  ]) {
    await upload(page, name, content);
    await expect(messages(page)).toContainText(message);
    await expect(headers(page)).toHaveText(['A', 'B']);
  }
});

test('the resolution is chosen from the dates, and bad rows are listed', async ({ page }) => {
  await upload(page, 'days.csv', 'name,start,end\nA,2024/1/5,2024/2/3\nBad,x,2024-01-01\nB,2024-01-20,2024-03-01');
  await expect(page.getByRole('radio', { name: 'Day' })).toBeChecked();
  await expect(page.locator('.tl-range')).toHaveText('2024-01-05 – 2024-03-01');
  await expect(messages(page)).toContainText('1 entry was left out');
  await expect(messages(page)).toContainText('Line 3: Bad,x,2024-01-01 (start or end is not a date)');
});

test('Chinese files from Excel are read in the encoding of the language', async ({ page }) => {
  const file = (...name) => [...Buffer.from('category,name,start,end\n'), ...name, ...Buffer.from(',a,-361,-338')];
  await upload(page, 'gbk.csv', file(0xc7, 0xd8));
  await expect(headers(page)).toHaveText(['秦']);
  await expect(messages(page)).toContainText('GB18030');
  await choose(page, 'zh-TW');
  await upload(page, 'big5.csv', file(0xaf, 0xb3));
  await expect(headers(page)).toHaveText(['秦']);
  await expect(messages(page)).toContainText('BIG5');
});

test('downloads use the text as it is now', async ({ page }) => {
  await page.locator('#timeline-input').fill('category,name,start,end\nX,"a, b",1,5');
  expect((await download(page, 'Download Text')).content.toString()).toBe('\ufeffX|a， b:1 - 5\n');
  await expect(messages(page)).toContainText('changed to ， and ｜ in 1 place');
  await expect(headers(page)).toHaveText(['X']);
});

test('a file can be dropped anywhere', async ({ page }) => {
  const dataTransfer = await page.evaluateHandle(() => {
    const transfer = new DataTransfer();
    transfer.items.add(new File(['Q:1 - 9,R:2 - 3'], 'drop.txt'));
    return transfer;
  });
  await page.dispatchEvent('footer', 'dragover', { dataTransfer });
  await expect(page.locator('.drop-overlay')).toBeVisible();
  await page.dispatchEvent('footer', 'drop', { dataTransfer });
  await expect(page.locator('.drop-overlay')).toHaveCount(0);
  await expect(messages(page)).toContainText('Loaded 2 entries from drop.txt.');
});
