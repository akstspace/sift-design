const path = "/?section=sift-motion";
const clip = "#sift-motion";
const select = (name) => async (page) =>
  page.locator(clip).getByRole("button", { name, exact: true }).click();
export default [
  ...["Loaders", "Progress", "Thinking", "Generation", "Agents", "Voice", "Completion", "Skeletons"].map(
    (family, i) => ({
      name: `sift-motion-${family.toLowerCase()}`,
      path,
      clip,
      theme: i % 2 ? "dark" : "light",
      prepare: select(family),
    }),
  ),
  {
    name: "sift-motion-mobile",
    path,
    clip,
    theme: "dark",
    viewport: { width: 390, height: 844 },
    prepare: select("Progress"),
  },
  { name: "sift-motion-reduced", path, clip, reduced: true, prepare: select("Thinking") },
  {
    name: "sift-motion-orb",
    path,
    viewport: { width: 1000, height: 800 },
    video: { trigger: select("Voice"), duration: 2200, width: 960 },
  },
];
