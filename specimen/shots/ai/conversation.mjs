const path = "/?section=ai&ai=conversation";
const conversation = '[data-specimen="conversation"]';
const thread = `${conversation} [data-slot="conversation"]`;
const suggestion = '[data-specimen="suggestion"]';
const viewport = `${conversation} .conversation-viewport`;

const at = (selector) => async (page) => {
  await page.locator(selector).scrollIntoViewIfNeeded();
};
const press = (name) => async (page) => {
  await page.getByRole("button", { name, exact: true }).click();
};
// A real wheel turn, so the scroller reads it as the reader leaving the latest message.
const scrollUp = async (page) => {
  await page.locator(viewport).scrollIntoViewIfNeeded();
  const box = await page.locator(viewport).boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, -420);
};
// The Suggestion demo has the same chip, so look for it inside the conversation only.
const send = async (page) => {
  await page.locator(conversation).getByRole("button", { name: "Draft a handover for John", exact: true }).click();
};

export default [
  ...["light", "dark"].flatMap((theme) => [
    { name: `ai-conversation-${theme}`, path, theme, clip: conversation, prepare: at(conversation) },
    { name: `ai-suggestion-${theme}`, path, theme, clip: suggestion, prepare: at(suggestion) },
    { name: `ai-conversation-empty-${theme}`, path, theme, clip: conversation, prepare: press("Show empty state") },
    { name: `ai-conversation-jump-${theme}`, path, theme, clip: conversation, prepare: scrollUp },
  ]),
  ...[conversation, suggestion].map((clip, index) => ({
    name: `ai-${index === 0 ? "conversation" : "suggestion"}-mobile`,
    path,
    clip,
    viewport: { width: 390, height: 844 },
    prepare: at(clip),
  })),
  { name: "ai-conversation-reduced", path, clip: conversation, reduced: true, prepare: scrollUp },
  {
    // The question rises from the composer and settles near the top; the reply streams under it.
    name: "ai-conversation-send-filmstrip",
    path,
    clip: thread,
    prepare: at(conversation),
    filmstrip: { frames: [0, 60, 140, 240, 400, 900, 1600], trigger: send },
  },
  {
    name: "ai-conversation-send-reduced-filmstrip",
    path,
    clip: thread,
    reduced: true,
    prepare: at(conversation),
    filmstrip: { frames: [0, 60, 140, 400, 900], trigger: send },
  },
  {
    // The scroll button rises when the reader leaves the latest message.
    name: "ai-conversation-jump-filmstrip",
    path,
    clip: thread,
    prepare: at(conversation),
    filmstrip: { frames: [0, 40, 80, 140, 240], trigger: scrollUp },
  },
  {
    // Earlier messages load above the reader without moving the view.
    name: "ai-conversation-earlier-filmstrip",
    path,
    clip: thread,
    prepare: at(conversation),
    filmstrip: { frames: [0, 100, 300], trigger: press("Load earlier messages") },
  },
  {
    // The old turn fades first, then the new turn rises into the reserved space.
    name: "ai-suggestion-send-filmstrip",
    path,
    clip: suggestion,
    prepare: at(suggestion),
    filmstrip: {
      frames: [0, 40, 80, 140, 220, 320],
      trigger: async (page) => {
        await page
          .locator(suggestion)
          .getByRole("button", { name: "Check the watering schedule", exact: true })
          .click();
      },
    },
  },
  {
    name: "ai-conversation-exchange",
    path,
    clip: thread,
    prepare: at(conversation),
    video: { trigger: send, duration: 4200 },
  },
];
