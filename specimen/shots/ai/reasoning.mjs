const path = "/?section=ai&ai=reasoning";
const reasoning = '[data-specimen="reasoning"]';
const chain = '[data-specimen="chain-of-thought"]';
const press = (name) => async (page) => {
  await page.getByRole("button", { name, exact: true }).click();
};
const at = (selector) => async (page) => {
  await page.locator(selector).scrollIntoViewIfNeeded();
};

// Both demos open on a finished reply. Reasoning is closed and says how long it took; chain of thought is open on its
// three steps. Filmstrips freeze time, so they only record motion that does not wait on an exit to finish. Streams that
// replace earlier steps are recorded as video.
export default [
  ...["light", "dark"].flatMap((theme) => [
    { name: `ai-reasoning-${theme}`, path, theme, clip: reasoning },
    { name: `ai-chain-of-thought-${theme}`, path, theme, clip: chain },
  ]),
  { name: "ai-reasoning-mobile", path, viewport: { width: 390, height: 844 }, fullPage: true },
  { name: "ai-reasoning-reduced", path, reduced: true, fullPage: true },
  {
    // Open while it streams: the title shimmers and the thought grows under the Trace rule.
    name: "ai-reasoning-streaming",
    path,
    clip: reasoning,
    prepare: async (page) => {
      await press("Stream reasoning")(page);
      await page.waitForTimeout(1800);
    },
  },
  {
    // The second step runs and shimmers; the header line stays still.
    name: "ai-chain-of-thought-streaming",
    path,
    clip: chain,
    prepare: async (page) => {
      await at(chain)(page);
      await press("Stream steps")(page);
      await page.waitForTimeout(1800);
    },
  },
  {
    // "Thinking" turns into "Thought for Ns", the answer arrives, and one second later the thought closes.
    name: "ai-reasoning-completion-motion",
    path,
    clip: reasoning,
    prepare: press("Stream reasoning"),
    filmstrip: { frames: [0, 80, 160, 1040, 1160, 1400], trigger: press("Finish reasoning") },
  },
  {
    // A person opens the finished thought: the chevron turns and the height springs open.
    name: "ai-reasoning-open-motion",
    path,
    clip: reasoning,
    filmstrip: {
      frames: [0, 60, 140, 240, 400],
      trigger: async (page) => {
        await page.locator(`${reasoning} [data-slot="trace-collapsible-trigger"]`).click();
      },
    },
  },
  {
    // The old steps leave, then each new step arrives below the last one. Only the running step shimmers.
    name: "ai-chain-step-arrival-motion",
    path,
    prepare: at(chain),
    video: { duration: 5600, trigger: press("Stream steps") },
  },
];
