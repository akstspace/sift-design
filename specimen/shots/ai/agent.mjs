const path = "/?section=ai&ai=agent";
const clip = (name) => `[data-specimen="${name}"]`;
const scope = (page, name) => page.locator(clip(name));
const press = (name, label) => async (page) => {
  await scope(page, name).scrollIntoViewIfNeeded();
  await scope(page, name).getByRole("button", { name: label, exact: true }).click();
};
const toggleRun = async (page) => scope(page, "agent").locator("[data-agent-header]").click();
// Sandbox and JSX preview stream when the page opens. Wait for them to finish.
const settle = async (page) => page.waitForTimeout(2100);

// Nested tool calls mount code blocks, and their scroll fades cannot be pinned
// in a filmstrip. Runs are videos; open and close motion are filmstrips.
export default [
  ...["light", "dark"].flatMap((theme) =>
    ["agent", "agent-tools", "sandbox", "jsx-preview"].map((name) => ({
      name: `ai-${name}-${theme}`,
      path,
      theme,
      clip: clip(name),
      prepare: settle,
    })),
  ),
  { name: "ai-agent-mobile", path, viewport: { width: 390, height: 844 }, fullPage: true, prepare: settle },
  { name: "ai-agent-reduced", path, reduced: true, fullPage: true, prepare: settle },
  {
    name: "ai-agent-running",
    path,
    clip: clip("agent"),
    prepare: async (page) => {
      await press("agent", "Run")(page);
      await page.waitForTimeout(2000);
    },
  },
  ...["light", "dark"].flatMap((theme) => [
    {
      name: `ai-agent-failed-${theme}`,
      path,
      theme,
      clip: clip("agent"),
      prepare: async (page) => {
        await press("agent", "Run with a failure")(page);
        await scope(page, "agent").getByText("Market prep stopped because", { exact: false }).waitFor();
        await toggleRun(page);
        await scope(page, "agent").locator('[data-tool-state="output-error"]').click();
        await page.waitForTimeout(600);
      },
    },
  ]),
  {
    name: "ai-agent-collapse",
    path,
    clip: clip("agent"),
    prepare: settle,
    filmstrip: { trigger: toggleRun, frames: [0, 60, 140, 260, 420] },
  },
  {
    name: "ai-agent-tools-switch",
    path,
    clip: clip("agent-tools"),
    prepare: settle,
    filmstrip: {
      trigger: async (page) => scope(page, "agent-tools").locator("[data-agent-tool-trigger]").nth(1).click(),
      frames: [0, 60, 140, 260, 420],
    },
  },
  {
    name: "ai-agent-run",
    path,
    clip: clip("agent"),
    prepare: settle,
    video: { trigger: press("agent", "Run"), duration: 6600 },
  },
  {
    name: "ai-jsx-preview-stream",
    path,
    clip: clip("jsx-preview"),
    prepare: async (page) => page.locator(clip("jsx-preview")).scrollIntoViewIfNeeded(),
    video: {
      trigger: async (page) => page.getByRole("button", { name: "Replay JSX", exact: true }).click(),
      duration: 3200,
    },
  },
  {
    name: "ai-sandbox-tabs",
    path,
    clip: clip("sandbox"),
    prepare: async (page) => {
      await settle(page);
      await page.locator(clip("sandbox")).scrollIntoViewIfNeeded();
    },
    filmstrip: {
      trigger: async (page) => page.getByRole("tab", { name: "Code", exact: true }).click(),
      frames: [0, 60, 140, 260, 420],
    },
  },
];
