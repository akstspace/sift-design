const path = "/?section=ai&ai=message";
const message = '[data-specimen="message"]';
const answer = `${message} [data-slot="ai-message"][data-from="assistant"]`;
const shimmer = '[data-specimen="shimmer"]';
// The message example is taller than the default window.
const tall = { width: 1440, height: 1300 };

const press = (name) => async (page) => {
  await page.getByRole("button", { name, exact: true }).click();
};
const at = (selector) => async (page) => {
  await page.locator(selector).scrollIntoViewIfNeeded();
};
// The answer actions show on hover; the stills hover the answer so the footer is visible.
const hoverAnswer = async (page) => {
  await page.locator(answer).hover();
};
const running = async (page) => {
  await at(shimmer)(page);
  await press("Run the check again")(page);
};

export default [
  ...["light", "dark"].flatMap((theme) => [
    { name: `ai-message-${theme}`, path, theme, viewport: tall, clip: message, prepare: hoverAnswer },
    { name: `ai-shimmer-${theme}`, path, theme, clip: shimmer, prepare: running },
  ]),
  {
    name: "ai-message-mobile",
    path,
    viewport: { width: 390, height: 1600 },
    clip: message,
  },
  { name: "ai-shimmer-mobile", path, viewport: { width: 390, height: 844 }, clip: shimmer, prepare: running },
  { name: "ai-message-reduced", path, reduced: true, viewport: tall, clip: message, prepare: hoverAnswer },
  { name: "ai-shimmer-reduced", path, reduced: true, clip: shimmer, prepare: running },
  {
    // The old version fades out first; the new one slides in from the side it comes from.
    name: "ai-message-branch-filmstrip",
    path,
    viewport: tall,
    clip: answer,
    filmstrip: { frames: [0, 40, 80, 120, 180, 260], trigger: press("Next branch") },
  },
  {
    name: "ai-message-branch-reduced-filmstrip",
    path,
    reduced: true,
    viewport: tall,
    clip: answer,
    filmstrip: { frames: [0, 60, 120, 200], trigger: press("Next branch") },
  },
  {
    // Actions fade in on hover and on keyboard focus.
    name: "ai-message-actions-filmstrip",
    path,
    viewport: tall,
    clip: `${answer} [data-slot="ai-message-toolbar"]`,
    filmstrip: {
      frames: [0, 40, 80, 140],
      trigger: async (page) => {
        await page.locator(`${answer} [data-slot="ai-message-branch-page"]`).hover();
      },
    },
  },
  {
    name: "ai-shimmer-filmstrip",
    path,
    clip: shimmer,
    prepare: at(shimmer),
    filmstrip: { frames: [0, 300, 700, 1300, 1700, 2600], trigger: press("Run the check again") },
  },
  {
    name: "ai-message-stream",
    path,
    viewport: tall,
    clip: message,
    video: { duration: 4200, trigger: press("Replay this answer") },
  },
];
