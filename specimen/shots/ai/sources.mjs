const path = "/?section=ai&ai=sources";
const sources = '[data-specimen="sources"]';
const toggle = (page) => page.locator(sources).getByRole("button", { name: "Used 4 sources", exact: true });
const citation = (page) => page.getByRole("button", { name: "Citation 1, 2 sources", exact: true });
// The card grows outside the specimen, so citation shots use the whole window, not a clip.
const focusCitation = async (page) => {
  await citation(page).focus();
  await page.waitForTimeout(300);
};
const collapse = async (page) => {
  await toggle(page).click();
  await page.waitForTimeout(400);
};
export default [
  ...["light", "dark"].flatMap((theme) => [
    // The list starts open.
    { name: `sources-list-${theme}`, path, theme, clip: sources },
    { name: `sources-inline-citation-${theme}`, path, theme, prepare: focusCitation },
    { name: `sources-image-${theme}`, path, theme, clip: '[data-specimen="image"]' },
  ]),
  { name: "sources-collapsed", path, clip: sources, prepare: collapse },
  { name: "sources-mobile", path, viewport: { width: 390, height: 844 }, fullPage: true },
  {
    name: "sources-citation-mobile",
    path,
    viewport: { width: 390, height: 844 },
    prepare: async (page) => {
      // A tap keeps the card open.
      await citation(page).click();
      await page.waitForTimeout(300);
    },
  },
  {
    name: "sources-image-loading",
    path,
    clip: '[data-specimen="image"]',
    prepare: async (page) => {
      await page.getByRole("button", { name: "Generate again" }).click();
    },
  },
  {
    name: "sources-expand",
    path,
    clip: sources,
    prepare: collapse,
    filmstrip: { frames: [0, 40, 80, 140, 220, 320], trigger: (page) => toggle(page).click() },
  },
  {
    name: "sources-citation-open",
    path,
    prepare: async (page) => {
      await citation(page).scrollIntoViewIfNeeded();
    },
    filmstrip: { frames: [0, 30, 60, 100, 160], trigger: (page) => citation(page).hover() },
  },
  {
    name: "sources-citation-crossfade",
    path,
    prepare: focusCitation,
    filmstrip: {
      frames: [0, 40, 80, 140, 220],
      trigger: async (page) => {
        await page.getByRole("button", { name: "Next source" }).click();
      },
    },
  },
  {
    name: "sources-generate-reveal",
    path,
    clip: '[data-specimen="image"]',
    video: {
      duration: 1600,
      trigger: async (page) => {
        await page.getByRole("button", { name: "Generate again" }).click();
      },
    },
  },
  { name: "sources-reduced", path, reduced: true, fullPage: true, prepare: focusCitation },
];
