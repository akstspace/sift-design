const path = "/?section=ai&ai=context";
const clip = (name) => `[data-specimen="${name}"]`;
const scroll = (name) => async (page) => {
  await page.locator(clip(name)).scrollIntoViewIfNeeded();
};
const add = async (page) => {
  await page.getByRole("button", { name: "Add growing records", exact: true }).click();
};
// A click pins the card open. The card is larger than the specimen, so these shots use the window.
const pin = async (page) => {
  await page.getByRole("button", { name: "48% context used", exact: true }).click();
  await page.waitForTimeout(400);
};
const open = (name) => async (page) => {
  await page.getByRole("button", { name, exact: true }).click();
  await page.waitForTimeout(400);
};
export default [
  ...["light", "dark"].flatMap((theme) =>
    ["context", "model-selector", "open-in-chat"].map((name) => ({
      name: `ai-${name}-${theme}`,
      path,
      theme,
      clip: clip(name),
      prepare: scroll(name),
    })),
  ),
  { name: "ai-context-mobile", path, viewport: { width: 390, height: 844 }, fullPage: true },
  { name: "ai-context-mobile-dark", path, theme: "dark", viewport: { width: 390, height: 844 }, fullPage: true },
  {
    name: "ai-context-warning",
    path,
    clip: clip("context"),
    prepare: async (page) => {
      await add(page);
      await add(page);
    },
  },
  ...["light", "dark"].map((theme) => ({ name: `ai-context-details-${theme}`, path, theme, prepare: pin })),
  { name: "ai-model-selector-menu", path, prepare: open("Meadowlark 3") },
  { name: "ai-model-selector-effort", path, prepare: open("Effort Medium") },
  {
    name: "ai-model-selector-search",
    path,
    prepare: async (page) => {
      await page.getByRole("button", { name: /^Search all models/ }).click();
      await page.waitForTimeout(400);
    },
  },
  {
    name: "ai-open-in-chat-menu",
    path,
    prepare: async (page) => {
      await page.getByRole("button", { name: "Open in", exact: true }).click();
    },
    fullPage: true,
  },
  {
    name: "ai-context-value-filmstrip",
    path,
    clip: clip("context"),
    prepare: scroll("context"),
    filmstrip: { frames: [0, 60, 140, 280, 540], trigger: add },
  },
  {
    // The bar and the percentage in the pinned card move on the same spring as the ring.
    name: "ai-context-card-filmstrip",
    path,
    clip: '[data-slot="hover-card-content"]',
    prepare: pin,
    filmstrip: { frames: [0, 60, 140, 280, 540], trigger: add },
  },
  {
    name: "ai-model-selector-open",
    path,
    prepare: scroll("model-selector"),
    filmstrip: {
      frames: [0, 30, 60, 100, 160],
      trigger: async (page) => {
        await page.getByRole("button", { name: "Meadowlark 3", exact: true }).click();
      },
    },
  },
  {
    name: "ai-context-reduced",
    path,
    reduced: true,
    clip: clip("context"),
    filmstrip: { frames: [0, 80, 160], trigger: add },
  },
];
