import {
  choose,
  expect,
  expectNoSidewaysScroll,
  headers,
  openExample,
  phone,
  setTitle,
  test,
  visualize,
} from "./helpers";

const OWN = "# 我的\n甲|a:1 - 9\n乙|b:2 - 9\n丙|c:3 - 9";

const input = (page) => page.locator("#timeline-input");
const title = (page) => page.locator(".timeline-title");
const undoBar = (page) => page.locator(".undo-bar");
const undo = (page) => page.getByRole("button", { name: "Undo" });
const addButton = (page, name) =>
  page.getByRole("button", { name: `Add to the chart: ${name}` });

async function addFile(page, name, content) {
  const [chooser] = await Promise.all([
    page.waitForEvent("filechooser"),
    page.getByRole("button", { name: "Add File" }).click(),
  ]);
  await chooser.setFiles({ name, mimeType: "", buffer: Buffer.from(content) });
}

test("an example is added next to the chart, and can be taken out again", async ({
  page,
}) => {
  await openExample(page, "European Periods");
  await expect(addButton(page, "European Periods")).toHaveCount(0); // it is the chart
  await addButton(page, "Chinese Rulers 420–589").click();
  await expect(headers(page)).toHaveCount(12);
  await expect(headers(page).first()).toHaveText("European Periods");
  await expect(headers(page).nth(1)).toHaveText("宋");
  await expect(title(page)).toHaveText(/European Periods/);
  await expect(input(page)).toHaveValue(
    /^# European Periods\nEuropean Periods\|Renaissance[^]*\n宋\|武帝劉裕:420 - 422/,
  );
  await expect(undoBar(page)).toContainText(
    "Added 71 entries from Chinese Rulers 420–589.",
  );

  await addButton(page, "Chinese Rulers 420–589").click();
  await expect(undoBar(page)).toContainText(
    "Everything from Chinese Rulers 420–589 is already in the chart.",
  );
  await expect(headers(page)).toHaveCount(12);

  await undo(page).click();
  await expect(headers(page)).toHaveCount(0);
  await expect(page.locator(".example-card[aria-current]")).toHaveText(
    "European Periods",
  );
  await expect(undoBar(page)).toHaveCount(0);
});

test("a file is added, and what can’t be used is reported", async ({
  page,
}) => {
  await visualize(page, OWN);
  await addFile(
    page,
    "more.csv",
    "category,name,start,end\n乙,b,2,9\n丁,d,4,9\n丁,x,?,9",
  );
  await expect(headers(page)).toHaveText(["甲", "乙", "丙", "丁"]);
  await expect(input(page)).toHaveValue(`${OWN}\n丁|d:4 - 9\n`);
  await expect(undoBar(page)).toContainText(
    "Added 1 entry from more.csv. 1 was already there.",
  );
  await expect(page.locator(".data-messages")).toContainText(
    "1 entry of more.csv could not be used: line 4",
  );

  await addFile(page, "book.xlsx", [0x50, 0x4b, 3, 4]);
  await expect(page.locator(".data-messages")).toContainText("Excel workbook");
  await expect(headers(page)).toHaveCount(4);

  // The other button still replaces everything
  const [chooser] = await Promise.all([
    page.waitForEvent("filechooser"),
    page.getByRole("button", { name: "Upload File" }).click(),
  ]);
  await chooser.setFiles({
    name: "other.txt",
    mimeType: "",
    buffer: Buffer.from("E|e:1 - 2\nF|f:1 - 2"),
  });
  await expect(headers(page)).toHaveText(["E", "F"]);
});

test("what was arranged stays, also after a reload", async ({ page }) => {
  await visualize(page, OWN);
  await setTitle(page, "改名");
  await page.getByRole("button", { name: "Arrange" }).click();
  await page.getByRole("button", { name: "Move 甲 later" }).click();
  await page.keyboard.press("Escape");
  await page.locator(".category-chip", { hasText: "丙" }).click();
  await page.getByRole("button", { name: "Save selection" }).click();
  await page.keyboard.press("Enter");

  await addFile(page, "more.txt", "丁|d:4 - 9");
  const expectAdded = async () => {
    await expect(headers(page)).toHaveText(["乙", "甲", "丁"]);
    await expect(page.locator(".subset-show")).toHaveText(["乙, 甲"]);
    await expect(page.locator(".subset-show[aria-current]")).toHaveCount(0);
  };
  await expectAdded();
  await page.reload();
  await expectAdded();
  await page.getByRole("button", { name: "All", exact: true }).click();
  await expect(headers(page)).toHaveText(["乙", "甲", "丙", "丁"]);
  await expect(title(page)).toHaveText(/改名/);
});

test("undo brings back later changes too, when it takes them away", async ({
  page,
}) => {
  await visualize(page, OWN);
  await addFile(page, "more.txt", "丁|d:4 - 9");
  await setTitle(page, "四個");
  await undo(page).click();
  await expect(headers(page)).toHaveText(["甲", "乙", "丙"]);
  await expect(title(page)).toHaveText(/我的/);
  await undo(page).click();
  await expect(headers(page)).toHaveText(["甲", "乙", "丙", "丁"]);
  await expect(title(page)).toHaveText(/四個/);
});

test("text that isn’t shown yet counts", async ({ page }) => {
  await visualize(page, OWN);
  await input(page).fill("E|e:1 - 2\nF|f:1 - 2");
  await addFile(page, "more.txt", "G|g:1 - 2");
  await expect(headers(page)).toHaveText(["E", "F", "G"]);
});

test("needs something to add to", async ({ page }) => {
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await expect(page.getByRole("button", { name: "Add File" })).toBeDisabled();
  await expect(page.locator(".example-add")).toHaveCount(0);
});

test.describe("on a phone", () => {
  test.use(phone);

  test("the buttons and the message fit", async ({ page }) => {
    await choose(page, "zh-TW");
    await page
      .getByRole("button", { name: "加入圖表：兩晉五胡十六國君主" })
      .tap();
    await expect(undoBar(page)).toContainText(
      "已加入「兩晉五胡十六國君主」的 133 筆資料。",
    );
    await expect(undoBar(page)).toBeInViewport({ ratio: 1 });
    await expectNoSidewaysScroll(page);
  });
});
