# Credits

Sift Design is built on other people's work. Thank you to everyone below.

## Third-party libraries

### Components and interface

| Library | Used for | License |
|---|---|---|
| [shadcn/ui](https://ui.shadcn.com) | The component kit in `packages/ui` is adapted from shadcn/ui (CLI 4.23.0, new-york style), and the blocks follow its blocks idea. The untouched sources are kept in `packages/ui/upstream/shadcn-4.23.0-new-york/`. | MIT |
| [cn](https://github.com/shadcn-ui/cn) | Class-name merging used by every kit component | MIT |
| [Radix UI](https://www.radix-ui.com) | Accessible primitives under most kit components | MIT |
| [Base UI](https://base-ui.com) | The primitive under the combobox | MIT |
| [ui-sdk](https://ui-sdk.dev) | The parts under the meter, segmented control and timeline (`@ui-sdk/react` and `@ui-sdk/core` 0.1.0-beta.24, by Vercel Labs). The ui-sdk skill for coding agents in `.claude/skills/ui-sdk/` comes from the same project. Used under the [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). | Apache-2.0 |
| [Motion](https://motion.dev) | Springs, layout animation and gestures | MIT |
| [Tailwind CSS](https://tailwindcss.com) | Styling | MIT |
| [Tabler Icons](https://tabler.io/icons) | Icons | MIT |
| [Sonner](https://sonner.emilkowal.ski) | Toasts | MIT |
| [Vaul](https://vaul.emilkowal.ski) | Drawer | MIT |
| [cmdk](https://cmdk.paco.me) | Command menu | MIT |
| [Embla Carousel](https://www.embla-carousel.com) | Carousel | MIT |
| [React DayPicker](https://daypicker.dev) | Calendar | MIT |
| [input-otp](https://input-otp.rodz.dev) | One-time code input | MIT |
| [React Resizable Panels](https://github.com/bvaughn/react-resizable-panels) | Resizable panels | MIT |
| [Recharts](https://recharts.org) | Charts | MIT |
| [dnd kit](https://dndkit.com) | Drag and drop in the workbench block | MIT |
| [React Hook Form](https://react-hook-form.com) and [Zod](https://zod.dev) | Forms and validation | MIT |
| [date-fns](https://date-fns.org) | Date formatting | MIT |
| [React](https://react.dev) and [Vite](https://vite.dev) | The apps and their builds | MIT |

### AI components

The AI components in `packages/ui/src/ai` are adapted from [AI Elements](https://elements.ai-sdk.dev) 1.9.1 by Vercel, used under the Apache License 2.0. They keep the upstream component names and props. The styling, motion, demos and reference documentation are new, and each component lists its changes from upstream on the [AI elements](packages/ui/docs/ai.md) page. The untouched sources and the upstream license are kept in `packages/ui/upstream/ai-elements-1.9.1/`.

| Library | Used for | License |
|---|---|---|
| [AI Elements](https://elements.ai-sdk.dev) | The source of the 49 AI components: chat, reasoning, tools, code, workflow canvas and voice | Apache-2.0 |
| [AI SDK](https://ai-sdk.dev) | Message, tool and usage types shared by the AI components | Apache-2.0 |
| [Streamdown](https://streamdown.ai) | Rendering streamed Markdown in messages and reasoning | Apache-2.0 |
| [React Flow](https://reactflow.dev) | The workflow canvas, nodes and edges | MIT |
| [use-stick-to-bottom](https://github.com/stackblitz-labs/use-stick-to-bottom) | Keeping a conversation pinned to the newest message | MIT |
| [Media Chrome](https://www.media-chrome.org) | Audio player controls | MIT |
| [react-jsx-parser](https://github.com/TroyAlford/react-jsx-parser) | Rendering generated JSX in the JSX preview | MIT |
| [nanoid](https://github.com/ai/nanoid) | Attachment IDs in the prompt input | MIT |
| [Shiki](https://shiki.style) | Highlighting code blocks and fenced code in messages | MIT |

### Website

| Library | Used for | License |
|---|---|---|
| [react-markdown](https://github.com/remarkjs/react-markdown) and [remark-gfm](https://github.com/remarkjs/remark-gfm) | Rendering the guides | MIT |
| [Shiki](https://shiki.style) | Highlighting block source | MIT |

### Fonts

| Font | License |
|---|---|
| [Albert Sans](https://github.com/usted/Albert-Sans) | SIL Open Font License 1.1 |
| [IBM Plex Sans and IBM Plex Mono](https://github.com/IBM/plex) | SIL Open Font License 1.1 |

### Capture and checks

| Tool | Used for | License |
|---|---|---|
| [Playwright](https://playwright.dev) | Screenshots, filmstrips and recordings | Apache 2.0 |
| [axe-core](https://github.com/dequelabs/axe-core) | Accessibility checks | MPL 2.0 |
| [FFmpeg](https://ffmpeg.org) and [libwebp](https://developers.google.com/speed/webp) | Encoding motion clips | LGPL 2.1+ and BSD |

## Skills used

| Skill | Used for |
|---|---|
| [Impeccable](https://impeccable.style/) by Paul Bakaus ([source](https://github.com/pbakaus/impeccable)) | Design context, the anti-pattern detector, and the critique and audit passes every block and the website went through. Install it with `npx impeccable install`; [review](docs/review.md) describes the loop. |
