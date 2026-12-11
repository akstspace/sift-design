const path = "/?section=ai&ai=confirmation";
const scope = (name) => (page) => page.locator(`[data-specimen="${name}"]`);
const click = (name, label) => async (page) => {
  await scope(name)(page).scrollIntoViewIfNeeded();
  await scope(name)(page).getByRole("button", { name: label, exact: true }).click();
};
const chooseBench = async (page) => {
  await scope("question")(page).scrollIntoViewIfNeeded();
  await scope("question")(page)
    .getByRole("radio", { name: /^Bench 4/ })
    .check();
};

export default [
  ...["light", "dark"].flatMap((theme) =>
    ["confirmation", "question", "checkpoint"].map((name) => ({
      name: `${name}-${theme}`,
      path,
      theme,
      clip: `[data-specimen="${name}"]`,
    })),
  ),
  ...["confirmation", "question", "checkpoint"].map((name) => ({
    name: `${name}-mobile`,
    path,
    viewport: { width: 390, height: 844 },
    clip: `[data-specimen="${name}"]`,
  })),
  ...["light", "dark"].flatMap((theme) => [
    {
      name: `confirmation-accepted-${theme}`,
      path,
      theme,
      clip: '[data-specimen="confirmation"]',
      prepare: async (page) => {
        await click("confirmation", "Approve")(page);
        await page.getByText("Jane Doe approved sending the order confirmation").waitFor();
      },
    },
    {
      name: `confirmation-rejected-${theme}`,
      path,
      theme,
      clip: '[data-specimen="confirmation"]',
      prepare: async (page) => {
        await click("confirmation", "Deny")(page);
        await page.getByText("Jane Doe denied sending the order confirmation").waitFor();
      },
    },
  ]),
  {
    name: "question-selected",
    path,
    clip: '[data-specimen="question"]',
    prepare: chooseBench,
  },
  {
    name: "question-multiple",
    path,
    clip: '[data-specimen="question"]',
    prepare: async (page) => {
      await click("question", "Allow several benches")(page);
      await scope("question")(page)
        .getByRole("checkbox", { name: /^Bench 2/ })
        .check();
      await scope("question")(page)
        .getByRole("checkbox", { name: /^Bench 6/ })
        .check();
    },
  },
  {
    name: "question-submitted",
    path,
    clip: '[data-specimen="question"]',
    prepare: async (page) => {
      await chooseBench(page);
      await click("question", "Send answer")(page);
      await scope("question")(page).getByRole("button", { name: "Change answer" }).waitFor();
    },
  },
  {
    name: "checkpoint-restored",
    path,
    clip: '[data-specimen="checkpoint"]',
    prepare: async (page) => {
      await click("checkpoint", "Restore to lavender on bench 4")(page);
      await scope("checkpoint")(page).getByRole("button", { name: "Replay conversation" }).waitFor();
    },
  },
  {
    name: "confirmation-decision-filmstrip",
    path,
    clip: '[data-specimen="confirmation"]',
    filmstrip: { frames: [0, 40, 80, 140, 220, 360], trigger: click("confirmation", "Approve") },
  },
  {
    name: "question-submit-filmstrip",
    path,
    clip: '[data-specimen="question"]',
    prepare: chooseBench,
    filmstrip: { frames: [0, 40, 80, 140, 220, 360], trigger: click("question", "Send answer") },
  },
  {
    name: "checkpoint-restore-filmstrip",
    path,
    clip: '[data-specimen="checkpoint"]',
    filmstrip: {
      frames: [0, 40, 80, 140, 220, 360, 520],
      trigger: click("checkpoint", "Restore to lavender on bench 4"),
    },
  },
  {
    name: "confirmation-decision-reduced",
    path,
    reduced: true,
    clip: '[data-specimen="confirmation"]',
    filmstrip: { frames: [0, 40, 80, 140, 220], trigger: click("confirmation", "Deny") },
  },
  {
    name: "checkpoint-restore-reduced",
    path,
    reduced: true,
    clip: '[data-specimen="checkpoint"]',
    filmstrip: { frames: [0, 40, 80, 140, 220], trigger: click("checkpoint", "Restore to lavender on bench 4") },
  },
];
