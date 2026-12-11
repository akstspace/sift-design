const path = "/?section=ai&ai=commit";
const commit = '[data-specimen="commit"]';
const packages = '[data-specimen="package-info"]';
const toggle = (page) => page.locator(`${commit} [data-slot="trace-collapsible-trigger"]`).first().click();
const openFile = (page) => page.locator(`${commit} [data-slot="commit-file"]`).first().click();

export default [
  ...["light", "dark"].flatMap((theme) => [
    { name: `ai-commit-${theme}`, path, theme, clip: commit },
    { name: `ai-commit-collapsed-${theme}`, path, theme, clip: commit, prepare: toggle },
    {
      name: `ai-commit-diff-${theme}`,
      path,
      theme,
      prepare: async (page) => {
        await openFile(page);
        await page.waitForTimeout(600);
      },
    },
    { name: `ai-package-info-${theme}`, path, theme, clip: packages },
  ]),
  { name: "ai-commit-mobile", path, viewport: { width: 390, height: 844 }, clip: commit },
  { name: "ai-package-info-mobile", path, viewport: { width: 390, height: 844 }, clip: packages },
  { name: "ai-commit-reduced", path, reduced: true, clip: commit },
  {
    name: "ai-commit-expand",
    path,
    clip: commit,
    prepare: async (page) => {
      await toggle(page);
      await page.waitForTimeout(650);
    },
    filmstrip: { trigger: toggle, frames: [0, 40, 80, 140, 220, 320, 480] },
  },
  {
    name: "ai-package-info-apply",
    path,
    clip: packages,
    filmstrip: {
      trigger: async (page) => {
        await page.getByRole("switch", { name: "Apply @larkspur/sensors", exact: true }).click();
      },
      frames: [0, 60, 140, 280, 500],
    },
  },
];
