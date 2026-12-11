const path = "/?section=ai&ai=task";
const plan = '[data-specimen="plan"]';
const task = '[data-specimen="task"]';
const queue = '[data-specimen="queue"]';
const press = (name) => async (page) => {
  await page.getByRole("button", { name, exact: true }).click();
};
const at = (selector) => async (page) => {
  await page.locator(selector).scrollIntoViewIfNeeded();
};
const toggle = (selector) => async (page) => {
  await page.locator(`${selector} [data-slot="trace-collapsible-trigger"]`).first().click();
};

// The demos open on Friday's state: the plan stopped on its third step, the stock task failed, and the queue has two
// todos done with the third in progress. Filmstrips freeze time, so a stream that replaces earlier steps is recorded
// as video. A finished todo leaves its list out of the flow, so the queue filmstrip is safe.
export default [
  ...["light", "dark"].flatMap((theme) =>
    ["plan", "task", "queue"].map((name) => ({
      name: `ai-task-${name}-${theme}`,
      path,
      theme,
      clip: `[data-specimen="${name}"]`,
      prepare: at(`[data-specimen="${name}"]`),
    })),
  ),
  { name: "ai-task-mobile", path, viewport: { width: 390, height: 844 }, fullPage: true },
  { name: "ai-task-reduced", path, reduced: true, fullPage: true },
  {
    // The running step shimmers, the header stays still, and Stop sits on the header line.
    name: "ai-task-plan-streaming",
    path,
    clip: plan,
    prepare: async (page) => {
      await at(plan)(page);
      await press("Stream plan")(page);
      await page.waitForTimeout(600);
    },
  },
  {
    // The queued message opens with its actions and file.
    name: "ai-task-queue-message",
    path,
    clip: queue,
    prepare: async (page) => {
      await at(queue)(page);
      await page.locator(`${queue} [data-slot="trace-collapsible-trigger"]`).nth(2).click();
      await page.locator(`${queue} [data-slot="queue-item"]`).last().hover();
    },
  },
  {
    // The plan closes on the exit spring; the rows below follow without a jump.
    name: "ai-task-plan-close-motion",
    path,
    clip: plan,
    prepare: at(plan),
    filmstrip: { frames: [0, 40, 80, 140, 240], trigger: toggle(plan) },
  },
  {
    // The finished records task opens: the chevron turns and its two steps spring into view.
    name: "ai-task-open-motion",
    path,
    clip: task,
    prepare: at(task),
    filmstrip: { frames: [0, 60, 140, 240, 400], trigger: toggle(task) },
  },
  {
    // A todo finishes: it fades out of To do, the todos below slide up, both counts tick, and it arrives under
    // Completed.
    name: "ai-task-queue-completion-motion",
    path,
    clip: queue,
    prepare: at(queue),
    filmstrip: { frames: [0, 1380, 1440, 1520, 1640, 1900], trigger: press("Stream todos") },
  },
  {
    // Steps arrive one by one under the running task; the records task closes when it is done and the stock task
    // opens, then fails.
    name: "ai-task-streaming",
    path,
    prepare: at(task),
    video: { duration: 4800, trigger: press("Stream task") },
  },
  {
    // The plan streams from its third step to the end, then the answer arrives.
    name: "ai-task-plan-streaming-video",
    path,
    prepare: at(plan),
    video: { duration: 3200, trigger: press("Stream plan") },
  },
];
