const path = "/?section=ai&ai=terminal";
const clip = (name) => `[data-specimen="${name}"]`;
const button = (name) => (page) => page.getByRole("button", { name, exact: true }).click();
const stackTrigger = (page) =>
  page
    .locator(`${clip("stack-trace")} [data-slot="trace-collapsible-trigger"]`)
    .first()
    .click();
const failingSuite = (page) =>
  page
    .locator(`${clip("test-results")} [data-slot="test-suite-name"]`)
    .filter({ hasText: "tests/zone-4-schedule.test.ts" })
    .click();

export default [
  ...["light", "dark"].flatMap((theme) => [
    ...["terminal", "stack-trace", "test-results"].map((name) => ({
      name: `ai-${name}-${theme}`,
      path,
      theme,
      clip: clip(name),
      viewport: { width: 1100, height: 1000 },
    })),
    {
      name: `ai-terminal-mobile-${theme}`,
      path,
      theme,
      viewport: { width: 390, height: 844 },
      fullPage: true,
    },
  ]),
  {
    name: "ai-terminal-failed-run",
    path,
    clip: clip("terminal"),
    prepare: async (page) => {
      await button("Run with an overlap")(page);
      await page.waitForTimeout(2400);
    },
  },
  {
    name: "ai-terminal-streaming",
    path,
    clip: clip("terminal"),
    video: { trigger: button("Run with an overlap"), duration: 2600 },
  },
  {
    name: "ai-stack-trace-disclosure",
    path,
    clip: clip("stack-trace"),
    filmstrip: { frames: [0, 40, 80, 140, 220, 320, 480], trigger: stackTrigger },
  },
  {
    name: "ai-test-results-run",
    path,
    clip: clip("test-results"),
    video: { trigger: button("Run the tests again"), duration: 3600 },
  },
  {
    name: "ai-test-suite-disclosure",
    path,
    clip: clip("test-results"),
    filmstrip: { frames: [0, 40, 80, 140, 220, 320, 480], trigger: failingSuite },
  },
  {
    name: "ai-terminal-reduced-motion",
    path,
    reduced: true,
    clip: clip("terminal"),
    prepare: async (page) => {
      await button("Run the check")(page);
      await page.waitForTimeout(2400);
    },
  },
];
