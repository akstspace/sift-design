const path = "/?section=ai&ai=prompt-input";
const main = '[data-specimen="prompt-input"]';
const compact = '[data-specimen="prompt-input-compact"]';
const composer = `${main} [data-slot="prompt-input"]`;

const button = (page, name) => page.locator(main).getByRole("button", { name, exact: true });
const send = (page) => button(page, "Send message").click();
const streaming = async (page) => {
  await send(page);
  await button(page, "Stop generating").waitFor();
  await page.waitForTimeout(1300);
};
const attachRecent = async (page) => {
  await button(page, "Add attachments").click();
  await page.getByRole("menuitem", { name: "bench-4-peppers.jpg", exact: true }).click();
};
const dragFiles = async (page) => {
  const dataTransfer = await page.evaluateHandle(() => {
    const transfer = new DataTransfer();
    transfer.items.add(new File(["date,crates\n2026-11-14,6\n"], "market-crates.csv", { type: "text/csv" }));
    return transfer;
  });
  await page.dispatchEvent(`${main} form`, "dragenter", { dataTransfer });
  await page.dispatchEvent(`${main} form`, "dragover", { dataTransfer });
};

export default [
  ...["light", "dark"].flatMap((theme) => [
    { name: `ai-prompt-input-${theme}`, path, theme, clip: main },
    { name: `ai-prompt-input-compact-${theme}`, path, theme, clip: compact },
    { name: `ai-prompt-input-streaming-${theme}`, path, theme, clip: main, prepare: streaming },
    {
      name: `ai-prompt-input-error-${theme}`,
      path,
      theme,
      clip: main,
      prepare: async (page) => {
        await button(page, "Fail next send").click();
        await send(page);
        await button(page, "Retry message").waitFor();
      },
    },
    {
      name: `ai-prompt-input-menu-${theme}`,
      path,
      theme,
      viewport: { width: 1440, height: 1100 },
      prepare: (page) => button(page, "Add attachments").click(),
    },
    {
      name: `ai-prompt-input-drop-${theme}`,
      path,
      theme,
      clip: composer,
      prepare: async (page) => {
        await dragFiles(page);
        await page.waitForTimeout(300);
      },
    },
  ]),
  {
    name: "ai-prompt-input-preview",
    path,
    viewport: { width: 1440, height: 1100 },
    prepare: (page) => button(page, "Preview bench-4-peppers.jpg").focus(),
  },
  { name: "ai-prompt-input-mobile", path, viewport: { width: 390, height: 844 }, fullPage: true },
  { name: "ai-prompt-input-mobile-dark", path, theme: "dark", viewport: { width: 390, height: 844 }, fullPage: true },
  { name: "ai-prompt-input-reduced", path, reduced: true, clip: main, prepare: streaming },
  {
    name: "ai-prompt-input-send-to-stop",
    path,
    clip: composer,
    filmstrip: { frames: [0, 40, 80, 140, 220, 900, 1100], trigger: send },
  },
  {
    name: "ai-prompt-input-attachment-arrival",
    path,
    clip: composer,
    filmstrip: { frames: [0, 40, 80, 140, 220, 320], trigger: attachRecent },
  },
  {
    name: "ai-prompt-input-attachment-removal",
    path,
    clip: composer,
    filmstrip: { frames: [0, 40, 80, 140, 220], trigger: (page) => button(page, "Remove bench-4-peppers.jpg").click() },
  },
  {
    name: "ai-prompt-input-textarea-growth",
    path,
    clip: main,
    filmstrip: {
      frames: [0, 40, 80, 140, 220, 320],
      trigger: async (page) => {
        const field = page.locator(`${main} textarea`);
        await field.click();
        await field.evaluate((element) => element.setSelectionRange(element.value.length, element.value.length));
        await page.keyboard.press("Shift+Enter");
        await page.keyboard.insertText("Also, the east vents stuck again.");
      },
    },
  },
  {
    name: "ai-prompt-input-stop",
    path,
    clip: main,
    video: {
      trigger: async (page) => {
        await send(page);
        await page.waitForTimeout(1800);
        await button(page, "Stop generating").click();
      },
      duration: 3000,
    },
  },
];
