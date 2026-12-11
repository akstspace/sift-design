const path = "/?section=ai&ai=tool";
const clip = (name) => `[data-specimen="${name}"]`;
const scope = (page, name) => page.locator(clip(name));
const press = (name, label) => async (page) => {
  await scope(page, name).scrollIntoViewIfNeeded();
  await scope(page, name).getByRole("button", { name: label, exact: true }).click();
};
// The first line in the Tool demo is the finished sensor check.
const openSensor = async (page) => scope(page, "tool").locator("[data-tool-header]").first().click();

// Closed tool details stay mounted, so a code block mounts when a result arrives.
// Its scroll fades are scroll-driven animations, which a filmstrip cannot pin to a
// time. State changes that bring a result are videos for this reason.
export default [
  ...["light", "dark"].flatMap((theme) =>
    ["tool", "compact-tool", "code-block", "snippet"].map((name) => ({
      name: `ai-${name}-${theme}`,
      path,
      theme,
      clip: clip(name),
    })),
  ),
  { name: "ai-tool-mobile", path, viewport: { width: 390, height: 844 }, fullPage: true },
  { name: "ai-tool-reduced", path, reduced: true, clip: clip("tool") },
  ...["light", "dark"].flatMap((theme) => [
    {
      name: `ai-tool-open-${theme}`,
      path,
      theme,
      clip: clip("tool"),
      prepare: async (page) => {
        await openSensor(page);
        await page.waitForTimeout(500);
      },
    },
    {
      name: `ai-tool-failed-${theme}`,
      path,
      theme,
      clip: clip("tool"),
      prepare: async (page) => {
        await press("tool", "Run with a failure")(page);
        await scope(page, "tool").getByText("I could not reach the sensor hub", { exact: false }).waitFor();
        await page.waitForTimeout(600);
      },
    },
  ]),
  {
    name: "ai-tool-denied",
    path,
    clip: clip("tool"),
    prepare: async (page) => {
      await press("tool", "Deny")(page);
      await page.waitForTimeout(900);
    },
  },
  {
    name: "ai-code-block-json",
    path,
    clip: clip("code-block"),
    prepare: async (page) => {
      await page.getByRole("combobox", { name: "Code language", exact: true }).click();
      await page.getByRole("option", { name: "JSON", exact: true }).click();
    },
  },
  {
    name: "ai-tool-expand",
    path,
    clip: clip("tool"),
    filmstrip: { trigger: openSensor, frames: [0, 60, 140, 260, 420] },
  },
  {
    name: "ai-tool-approve-motion",
    path,
    clip: clip("tool"),
    video: { trigger: press("tool", "Approve"), duration: 2800 },
  },
  {
    name: "ai-tool-failure-motion",
    path,
    clip: clip("tool"),
    video: { trigger: press("tool", "Run with a failure"), duration: 3800 },
  },
  {
    name: "ai-compact-tool-replay",
    path,
    clip: clip("compact-tool"),
    video: { trigger: press("compact-tool", "Replay tool calls"), duration: 5200 },
  },
];
