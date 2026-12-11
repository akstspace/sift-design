# AI elements

The AI components cover chat, reasoning, tool calls, code and developer output, workflow canvases, and voice. They follow shadcn/ui [AI Elements](https://ui.shadcn.com/docs/ai-elements): patterns for agent interfaces built from the kit `Trace`, `CodeBlock`, `MessageScroller`, `Message`, `Bubble`, `Attachment` and `Questionnaire` components. Each component keeps the names and props of the earlier [AI SDK Elements](https://elements.ai-sdk.dev) 1.9.1 version, so code written against either reference keeps working. The styling, motion, demos, and documentation follow Sift Design. Each section ends with its changes from upstream and a link to the upstream reference.

Twenty-six components are rebuilt on the shadcn/ui parts, as the shadcn/ui migration guide describes. shadcn/ui did not rebuild 23 elements, such as the workflow canvas, the voice components, the artifact and the web preview. The kit keeps its Sift versions of those, adapted from AI SDK Elements, and their sections say so. Six components are kit additions with no upstream: the assistant dock, slash menu, conversation notice, action card, agent review, and activity log. They cover an assistant that works inside a product.

Load them after the kit theme. `ai.css` adds the AI component motion and points Tailwind at the AI sources:

```css
@import "tailwindcss";
@import "@sift-design/ui/theme.css";
@import "@sift-design/ui/ai.css";
```

Import each component from `@sift-design/ui/ai/<component-name>`, for example `@sift-design/ui/ai/message`. The components use types from the `ai` package (`UIMessage`, `ToolUIPart`, `FileUIPart`), but they do not call a model. Connect them to your own transport, such as the AI SDK `useChat` hook. The live examples run on a local mock and never send a request.

Use only the parts your product needs. A support inbox may need messages, attachments, and sources; a coding tool may need tools, terminals, and commits. The fictional Fernbrook Greenhouse content in the examples is not a required feature set.

## Shared conventions

- **Chat pills.** A person's message is an end-aligned pill: fully rounded on one line, a 20px radius when it wraps, and at most 80% of the row. Assistant replies are plain prose with no bubble. Suggestions, attachment references, file chips, and toolbar toggles are pills too.
- **Streaming.** Streamed text appears as it arrives, without a per-word animation. Containers grow with a spring instead of jumping. A shimmer, caret, ring, or moving edge marker shows only while the work is real, and stops on the next frame after it ends. Under reduced motion these signals become static or opacity-only.
- **Steps.** Reasoning, tool calls, sources, plans, tasks, queues, subagents, commits, terminals, stack traces, and test runs are lines in the kit [`Trace`](display.md#trace): an icon, a title, an optional mono description, and a status. A running line shimmers only while the work runs.
- **Disclosure.** A step that opens uses `TraceCollapsible`, built on the kit `Collapsible`: it opens on `spring.smooth` and closes on the shorter `spring.exit`. Do not animate the height a second time inside it. Status labels cross-fade in **140ms** and leave in **80ms**.
- **Code.** Tool input and output, terminal output, stack frames, failing tests, and fenced code in messages render in the kit [`CodeBlock`](display.md#code-block), at `size="sm"` inside a Trace. All highlighting uses one shared highlighter and the kit `--code-*` colors.
- **Copy.** Copy actions in the AI components use `CopyStateIcon` from `@sift-design/ui/ai/copy-icon`. The check pops in on `spring.lively`, the return to the copy icon settles on `spring.snappy`, and the old icon leaves on `spring.exit`. The kit `CodeBlockCopyButton` has its own swap on `spring.snappy`. Nothing animates on first render.
- **Status.** Running, done, failed, and denied states use an icon and a word, never color alone. Danger is for failures; a major version or a context limit uses the warning color.
- **Honest numbers.** Durations, token counts, percentages, hashes, and versions use mono type with tabular figures. A counter that changes, such as the context percentage, counts on the same spring as its graphic.
- **No remote assets.** Logos, favicons, avatars, and the assistant persona are drawn locally. Streamdown plugins for math, diagrams, and code highlighting are opt-in through the `plugins` prop; fenced code in messages uses the kit `CodeBlock`.
- **Fictional models.** Examples use the invented providers Meadowlark, Quarry, and Tidewater. Supply your own model list and pricing.

The shared spring values are listed under [Shared animation settings](display.md#shared-animation-settings).

## Composed chat

**When:** Combine conversation parts when an assistant needs text, record lookups, sources, and approval in one view.

**Structure:** Keep the assistant header above `Conversation`. Put each answer inside `Message`. Pin `PromptInput` below the scroll region. Use `MessageBranch` to retain regenerated answers. Render reasoning, tools, citations, and confirmation from message parts.

**Props:** `Message.from` sets the speaker. `MessageResponse.children` receives streamed Markdown. `ToolHeader.state` follows the tool part. `Confirmation` receives `state` and `approval`. `PromptInputSubmit.status` controls its status icon. Set its button type and stop handler explicitly.

**Motion:** The composition adds no decorative motion. Child components use their own tokens. The local script streams reasoning for 1.2 seconds, then changes tool states over 1.1 seconds. Text streams over 4.3 seconds. Email approval pauses the script until a person responds.

**Reduced motion:** Text still streams. The conversation uses instant scroll updates. Child components remove decorative travel under the reduced-motion preference.

**Accessibility:** Name the conversation, textarea, model select, and icon buttons. Announce phase changes in a polite status region. Do not announce every text chunk. Keep the composer outside the scrolling conversation. Label approval with its consequence. Make wide Markdown tables keyboard-focusable through the renderer's `components.table` override.

**Changes from upstream:** This example uses local message snapshots and fictional models. It makes no model requests. Attachments remain local; their contents are not analysed. Email approval records a simulated decision and never sends email. Source links show fictional records; this demo disables external navigation. Context tokens are estimates.

```tsx
import { Conversation, ConversationContent, ConversationScrollButton } from "@sift-design/ui/ai/conversation";
import { Message, MessageContent, MessageResponse } from "@sift-design/ui/ai/message";
import { PromptInput, PromptInputTextarea, PromptInputSubmit } from "@sift-design/ui/ai/prompt-input";

function LocalChat({ messages, streaming, submit, stop }) {
  return (
    <section className="flex h-[640px] flex-col">
      <Conversation aria-label="Chat messages" aria-live="off">
        <ConversationContent>
          {messages.map((message) => (
            <Message key={message.id} from={message.role}>
              <MessageContent>
                {message.parts
                  .filter((part) => part.type === "text")
                  .map((part, i) => (
                    <MessageResponse key={i}>{part.text}</MessageResponse>
                  ))}
              </MessageContent>
            </Message>
          ))}
        </ConversationContent>
        <ConversationScrollButton aria-label="Scroll to latest message" />
      </Conversation>
      <PromptInput onSubmit={submit}>
        <PromptInputTextarea aria-label="Message the assistant" disabled={streaming} />
        <PromptInputSubmit
          status={streaming ? "streaming" : "ready"}
          type={streaming ? "button" : "submit"}
          aria-label={streaming ? "Stop response" : "Send message"}
          onClick={streaming ? stop : undefined}
        />
      </PromptInput>
    </section>
  );
}
```

Upstream reference: [shadcn/ui AI Elements Chat](https://ui.shadcn.com/docs/ai-elements/radix/chat).

## Conversation

**When:** show a message thread that follows the reply while the reader is at the latest message, and keeps their place when they scroll back.

**Structure:** `Conversation` sets up the kit Message Scroller with auto-scroll. `ConversationContent` renders its scrolling viewport and the message list. Wrap each message in `MessageScrollerItem` from `@sift-design/ui/message-scroller`, with a stable `messageId`. Set `scrollAnchor` on the person's messages. `ConversationScrollButton` sits after the content, inside `Conversation`. Put `ConversationEmptyState` inside the content when there are no messages. `ConversationDownload` defaults to a top-right icon button. Use `className="static"` to place it in a separate toolbar.

**Props:** `Conversation` accepts div props, `children` (a node, or a function that receives the context), and `contextRef`. `initial={false}` opens the thread at its first message. Any other value opens it at the latest message. `resize`, `damping`, `stiffness`, `mass`, `targetScrollTop`, and `instance` are kept so older code compiles. They have no effect, because the Message Scroller owns scrolling. `aria-label`, `aria-labelledby`, and the `aria-live` family set on `Conversation` are moved to the viewport and the message list.

`ConversationContext` holds `isAtBottom`, `escapedFromLock`, `scrollToBottom(animation?)`, `stopScroll()`, `scrollRef`, and `contentRef`. `ConversationAnimation` is `"instant"`, `"smooth"`, or a spring object. A spring object scrolls smoothly. `ConversationContent` accepts div props for the message list and `scrollClassName` for the viewport. `ConversationEmptyState` accepts `title`, `description`, `icon`, or custom `children`. `ConversationScrollButton` accepts kit button props. Its defaults are `variant="outline"`, `size="icon-sm"`, and `aria-label="Scroll to latest message"`. Call `event.preventDefault()` in its `onClick` to cancel the jump.

`ConversationDownload` accepts `messages`, `filename` (default `conversation.md`), and `formatMessage(message, index)`. `messagesToMarkdown(messages, formatMessage?)` returns the same transcript without a download. The options form `{ formatMessage }` also works. The default format prefixes each message with `**Role:** `, joins its text parts, and puts two newlines between messages. Tool payloads and reasoning are left out.

**Motion:** while the reader is at the latest message, the thread follows a growing reply on every frame. A wheel, touch, or navigation key that moves away from the end stops following. New text then does not move the view. When a person sends a message with `scrollAnchor`, the scroller settles that message near the top, with **64px** of the previous message still visible. The reply streams under it. Earlier messages added above the view do not move it.

The scroll button rises on `spring.snappy` with a **140ms** linear fade (`duration.quick`). It leaves on `spring.exit` with an **80ms** fade (`duration.instant`, `leave`). It stays mounted, so a quick scroll back and forth reverses it mid-way. A click scrolls smoothly when the latest message is up to **3** screens away, and jumps at once from further away.

**Reduced motion:** the button only fades. Every jump to the latest message is instant.

**Accessibility:** the viewport is a named, focusable region (default name "Conversation"), with an inset focus ring. The message list has `role="log"` and announces additions politely. Set `aria-live="off"` when a separate status line reports progress, so each streamed word is not read out. The scroll button is inert while hidden. After a jump, focus moves to the viewport, because the button disappears. Use stable keys so existing messages do not mount again.

**Changes from upstream:**

- Built on the kit Message Scroller, as in the Chat pattern. `use-stick-to-bottom` is no longer used.
- Every earlier export and prop is kept. The stick-to-bottom tuning props are accepted and ignored.
- A render-prop child and `contextRef` receive a working context built on the scroller.
- Accessible names and live settings given to `Conversation` reach the region and the log.
- The scroll button chooses smooth or instant by distance, and moves focus to the thread after the jump.
- `ConversationEmptyState`, `ConversationDownload`, and `messagesToMarkdown` are unchanged. Downloads use a local Blob and release the URL after one second.
- Add a reply as a new item after the person's message. Do not swap one item for another at the same count. The scroller treats an equal count as a reorder and returns to the first anchor.

```tsx
import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@sift-design/ui/ai/conversation";
import { Message, MessageContent, MessageResponse } from "@sift-design/ui/ai/message";
import { MessageScrollerItem } from "@sift-design/ui/message-scroller";

type Line = { id: string; role: "user" | "assistant"; text: string };

function PropagationThread({ lines, streamingId }: { lines: Line[]; streamingId?: string }) {
  return (
    <Conversation className="h-96 flex-none" aria-label="Propagation house conversation">
      <ConversationContent>
        {lines.length ? (
          lines.map((line) => (
            <MessageScrollerItem key={line.id} messageId={line.id} scrollAnchor={line.role === "user"}>
              <Message from={line.role}>
                <MessageContent>
                  {line.role === "user" ? (
                    line.text
                  ) : (
                    <MessageResponse isAnimating={line.id === streamingId}>{line.text}</MessageResponse>
                  )}
                </MessageContent>
              </Message>
            </MessageScrollerItem>
          ))
        ) : (
          <ConversationEmptyState title="No messages yet" description="Ask about the propagation house." />
        )}
      </ConversationContent>
      <ConversationScrollButton />
    </Conversation>
  );
}
```

Upstream reference: [shadcn/ui AI Elements Chat](https://ui.shadcn.com/docs/ai-elements/radix/chat).

## Suggestion

**When:** offer short prompts that a person can send in one press, above the composer. Use the label as the message, as it is written. For a request with consequences, fill the draft instead, so the person can review it.

**Structure:** `Suggestions` renders one row that scrolls sideways when the prompts do not fit. Put `Suggestion` buttons inside it. Each button shows its `suggestion` text, unless `children` gives a custom label.

**Props:** `Suggestions` accepts div props. Its default name is "Suggested messages". Set `aria-label` to describe the set. `Suggestion` requires `suggestion`, and `onClick(suggestion)` receives that string. It accepts the other kit button props, such as `variant`, `size`, and `disabled`. Defaults are `variant="outline"`, `size="sm"`, and `type="button"`.

**Motion:** a pill gives under the press: it scales to **0.97** on `spring.press`, through the kit button. The edge that has more to show fades out over **24px**. The fade follows the scroll position, over the first and last **48px** of travel. Browsers without scroll-driven animations show no fade. The row has no entrance.

**Reduced motion:** the press scale is removed. Color and focus feedback stay. The edge fade is static masking that follows the scroll, so it stays.

**Accessibility:** the row is a named group of real buttons, and each button is in the tab order. The Left and Right arrow keys also move between enabled suggestions, and Home and End go to the first and last. Arrow keys follow the reading direction in right-to-left layouts. A focused pill scrolls clear of the fade. The row keeps **4px** of room around the pills so focus rings are not clipped. The scrollbar is hidden; touch, trackpad, and keyboard still scroll the row.

**Changes from upstream:**

- Follows the Suggestion pattern: a div row with outline, small, non-shrinking Buttons instead of a ScrollArea. `SuggestionsProps` is now div props.
- The kit has no `scroll-fade-x` or `scrollbar-none` utility, so the row adds its own scroll-driven fade and hides its scrollbar.
- Adds arrow-key, Home, and End movement inside the row, and a default group name.
- Pills are fully round, with **13px** labels. The callback signature and every export are kept.

```tsx
import { Suggestion, Suggestions } from "@sift-design/ui/ai/suggestion";

const prompts = ["Show the inspection notes", "Draft a handover for John", "Check the watering schedule"];

function GreenhouseSuggestions({ busy, send }: { busy: boolean; send: (text: string) => void }) {
  return (
    <Suggestions aria-label="Greenhouse questions">
      {prompts.map((prompt) => (
        <Suggestion key={prompt} suggestion={prompt} disabled={busy} onClick={send} />
      ))}
    </Suggestions>
  );
}
```

Upstream reference: [shadcn/ui AI Elements Suggestion](https://ui.shadcn.com/docs/ai-elements/radix/suggestion).

## Message

**When:** show one turn of a conversation. The person's message sits in a bubble at the end side. The assistant's answer is plain prose at full width.

**Structure:** `Message from` renders the kit Message and passes the role down. `MessageContent` renders the kit message body. For the person, it wraps the children in a muted `Bubble`. Use `MessageResponse` inside the content for streamed Markdown. `MessageAttachments` holds `MessageAttachment` chips above the person's bubble. `MessageToolbar` holds `MessageActions` (the kit message footer) with `MessageAction` buttons, and an optional branch selector. For answer versions, put one answer per child in `MessageBranchContent`, and `MessageBranchPrevious`, `MessageBranchPage`, and `MessageBranchNext` in `MessageBranchSelector`. Wrap both in `MessageBranch`.

**Props:** `Message.from` takes the message role. `MessageAction` accepts button props plus `label` and `tooltip`. `label` becomes the accessible name. An icon button shows `tooltip`, or else its `label`, in a tooltip. Defaults are `variant="ghost"` and `size="icon-sm"`. `MessageBranch` accepts `defaultBranch` (default `0`) and `onBranchChange(index)`. Navigation wraps from the last answer to the first. `MessageBranchSelector` accepts `ButtonGroup` props and an optional `from`. `MessageAttachment` takes a file part as `data` and an optional `onRemove`, which adds a named remove button.

`MessageResponse` accepts all Streamdown props. Set `isAnimating` only while text arrives. `controls` and `animated` default to `false`. Fenced code renders with the kit `CodeBlock`, with a language label and a copy button. The copy button stays disabled until the closing fence arrives. `lineNumbers`, the `noLineNumbers` fence flag, and `codeBlockMaxHeight` (default **400px**) apply to it. The application owns streaming, copy feedback, retry, and feedback state.

**Motion:** messages do not use layout projection. Inside a scrolling thread it would replay every scroll correction as movement. Add an arrival motion in the thread, around the message, as the Conversation example does.

While `isAnimating` is true, the answer's frame grows to each new line on `spring.smooth` (**280ms** visual duration, no bounce), so a thread that follows it glides. The frame clips only while it moves. A cleared or restarted answer snaps to its new height. Streamed words have no entrance of their own.

Actions are quiet until the reader reaches for them. With a mouse or trackpad, they fade in over **140ms** (linear) on hover or keyboard focus, and fade out over **80ms**. On touch screens they stay visible and work with one tap.

Changing the answer version fades the old answer out over **80ms** while it moves **10px** away on `spring.exit`. The new answer waits for that fade, then slides **14px** in from the side it comes from on `spring.smooth`, with a **140ms** fade. The frame moves to the new height on the same springs. A second press during a switch turns the answers around from where they are. All answers stay mounted, so local state survives a switch.

**Reduced motion:** the answer frame does not animate its height. Version changes are fades only: **80ms** out, then **140ms** in. The fading answer is clipped to the new height. The action reveal is a fade already.

**Accessibility:** give icon actions a `label`, `tooltip`, or `aria-label`. Feedback toggles should set `aria-pressed`. Hidden actions stay in the tab order and appear on focus. Branch buttons are named "Previous branch" and "Next branch". The page count is mono, and it announces changes politely. Inactive answers are inert and hidden from assistive technology. Attachment remove buttons are named after the file. Long file names truncate and show in full on hover. Report a finished answer in one status line, not word by word.

**Changes from upstream:**

- Built on the kit Message, Bubble, message footer, and Tooltip, as in the Message pattern. Every earlier export and prop is kept.
- The person's bubble is a pill: **20px** radius, **8px 16px** padding, **14px** text. Attachments sit above it as chips.
- Actions reveal on hover and focus, and stay visible on touch. Upstream always shows them.
- `MessageAction` keeps one tooltip provider per action, so it works without a provider higher up.
- Branch switching, the streaming height glide, and the attachments are kit additions. Upstream keeps branches and the toolbar unchanged.
- Fenced code uses the kit `CodeBlock` with a copy button. Explicit `code`, `mermaid`, or renderer plugins, `controls`, and `startLine` fence metadata use the Streamdown renderer instead. Consumer `components` always win.
- The `cjk`, `code`, `math`, and `mermaid` plugins are opt-in, so no extra packages or remote assets load by default.
- `streamdown/styles.css` loads through the message stylesheet. Load `@sift-design/ui/ai.css` after the kit theme.

```tsx
import {
  Message,
  MessageAction,
  MessageActions,
  MessageBranch,
  MessageBranchContent,
  MessageBranchNext,
  MessageBranchPage,
  MessageBranchPrevious,
  MessageBranchSelector,
  MessageContent,
  MessageResponse,
  MessageToolbar,
} from "@sift-design/ui/ai/message";
import { IconCopy, IconRefresh } from "@tabler/icons-react";

function PropagationAnswer({ streaming, onRetry }: { streaming: boolean; onRetry: () => void }) {
  return (
    <>
      <Message from="user">
        <MessageContent>What should we check in the propagation house today?</MessageContent>
      </Message>
      <Message from="assistant">
        <MessageBranch>
          <MessageBranchContent>
            <MessageResponse key="misting" isAnimating={streaming}>
              {"### Start with the misting nozzles\n\nRecord the temperature after **15 minutes**."}
            </MessageResponse>
            <MessageResponse key="vents">{"### Check airflow first\n\nAsk John Smith to open the roof vents."}</MessageResponse>
          </MessageBranchContent>
          <MessageToolbar>
            <MessageActions>
              <MessageAction label="Copy answer">
                <IconCopy aria-hidden />
              </MessageAction>
              <MessageAction label="Retry answer" onClick={onRetry}>
                <IconRefresh aria-hidden />
              </MessageAction>
            </MessageActions>
            <MessageBranchSelector>
              <MessageBranchPrevious />
              <MessageBranchPage />
              <MessageBranchNext />
            </MessageBranchSelector>
          </MessageToolbar>
        </MessageBranch>
      </Message>
    </>
  );
}
```

Upstream reference: [shadcn/ui AI Elements Message](https://ui.shadcn.com/docs/ai-elements/radix/message).

## Shimmer

**When:** show that work is running, on a short status label such as "Reading 3 propagation notes…". Remove the shimmer when the work ends. Do not use it on idle text.

**Structure:** `Shimmer` renders its text with the shared `shimmer` utility class. It renders a paragraph by default. Put it in a status region, such as a `Marker` with `role="status"`, when the change needs an announcement.

**Props:** `children` is the label string. `as` selects the element or component; the default is `"p"`. A custom component must pass on `className` and `style`. `className` adds classes, including the utility's own modifiers, such as `shimmer-reverse` or `shimmer-color-*`. `duration` sets one sweep in seconds, with a **0.1s** minimum. `spread` sets the band width in pixels per character of the label. Leave `duration` and `spread` out to use the utility defaults: a **2s** sweep and a band of `calc(3ch + 40px)`.

**Motion:** a highlight band sweeps across the text in a linear loop. The highlight comes from the text color, so it works on muted and strong text in light and dark themes. It loops only while the component is mounted. The element stays the same while its text changes, so the sweep does not restart. There is no entrance or exit.

**Reduced motion:** the sweep stops and the label shows as plain text in its own color. Forced-colors mode also shows plain text.

**Accessibility:** the label carries the meaning; the highlight adds none. Put the status role on a parent, and announce the step changes, not every frame. Give the base color full text contrast. In a light theme the band fades part of the label for a moment.

**Changes from upstream:**

- A typed React wrapper over the shared `shimmer` utility. `Shimmer` and `TextShimmerProps` are kept.
- `duration` and `spread` no longer have their own defaults. Without them, the utility defaults apply.
- Default text is **14px** muted ink. Pass `className` to change it.
- The component is memoized.

```tsx
import { Shimmer } from "@sift-design/ui/ai/shimmer";
import { Marker, MarkerContent } from "@sift-design/ui/marker";

function ClimateCheckStatus({ step }: { step: string | null }) {
  return (
    <Marker role="status" className="text-[13px]">
      <MarkerContent>
        {step ? (
          <Shimmer as="span" className="text-[13px]">
            {step}
          </Shimmer>
        ) : (
          "Checked 3 notes. Bench 4 runs warm."
        )}
      </MarkerContent>
    </Marker>
  );
}
```

Upstream reference: [shadcn/ui shimmer utility](https://ui.shadcn.com/docs/utils/shimmer).

## Prompt input

**When:** Take a message for an assistant, with optional files, a model choice and tools. Use the compact layout beside a task or in a small panel.

**Structure:** `PromptInput` is a form around one kit `InputGroup`. Inside it, put `PromptInputAttachments` (a function that returns `PromptInputAttachment` for each file), then `PromptInputBody` with `PromptInputTextarea`, then `PromptInputFooter`. The footer holds `PromptInputTools` and `PromptInputSubmit`. `PromptInputHeader` is a `block-start` addon for other controls above the text.

`PromptInputAttachment` renders the kit `Attachment` at `size="sm"`: a thumbnail or file icon, the file name and a remove button. A preview trigger covers the chip. It opens `PromptInputHoverCard` with the image, the name and the media type.

The action menu exports `PromptInputActionMenu`, `PromptInputActionMenuTrigger`, `PromptInputActionMenuContent` and `PromptInputActionMenuItem`. Two ready items attach files: `PromptInputActionAddAttachments` opens the file dialog. `PromptInputActionAddScreenshot` captures one frame through browser screen sharing and attaches it as a PNG file. It stops every capture track after the capture. Cancel or denied permission adds no file.

`PromptInputSelect` and its trigger, content, item and value parts wrap the kit `Select`. `PromptInputButton` is a toolbar button with an optional tooltip. `PromptInputSpeechButton` uses browser speech recognition when it is available. The command parts wrap the kit `Command`. The tab parts are layout sections, not interactive tabs.

`PromptInputProvider` lifts the text and the files out of the form. `usePromptInputController` returns `textInput` and `attachments`. `useProviderAttachments` needs the provider. `usePromptInputAttachments` works inside the form or the provider. `usePromptInputReferencedSources` keeps form-local `SourceDocumentUIPart` references. `LocalReferencedSourcesContext` and `ReferencedSourcesContext` are exported for custom parts.

**Props:**

- `PromptInput`: `onSubmit(message, event)` is required. `PromptInputMessage` is `{ text, files }`, with `FileUIPart` files. `accept`, `multiple`, `maxFiles` and `maxFileSize` (bytes) limit files inside the form. `onError` receives `accept`, `max_files` or `max_file_size`. `globalDrop` accepts drops anywhere on the page (default `false`). `syncHiddenInput` only resets an empty file input, as upstream.
- Submission turns blob URLs into data URLs. A sync return or a resolved promise clears the files, the references and the provider text. A thrown error or a rejected promise keeps them, so the person can try again. Uncontrolled text resets before `onSubmit`, as upstream.
- `PromptInputTextarea`: native textarea props. Enter sends. Shift + Enter adds a line. Enter does nothing while the submit button shows `submitted` or `streaming`, so the next draft stays. Backspace in an empty field removes the last file. Pasted files attach. Your `onKeyDown` runs first; call `preventDefault()` to skip the built-in keys.
- `PromptInputSubmit`: `status` is `ready`, `submitted`, `streaming` or `error`. The icon is an arrow, a spinner, a stop square or a retry arrow. The name is "Send message", "Sending message", "Stop generating" or "Retry message". With `onStop`, `submitted` and `streaming` make it a plain button that calls `onStop` in place of `onClick`. Your own `type`, `aria-label` and `children` override the defaults.
- `PromptInputButton`: `tooltip` takes text or `{ content, shortcut?, side? }`. The shortcut is set in mono. Put the kit `TooltipProvider` around the page. `aria-pressed` turns the button into a toggle pill.
- `PromptInputActionMenuTrigger`: an outline round 32px button with a plus icon. Its default name is "Add attachments".

**Motion:**

- The textarea and the attachment row sit in frames that spring to their content height. Growth uses `spring.smooth` (280 ms visual, no bounce). Shrinking uses `spring.exit` (160 ms). The content takes its size at once, so text never reflows during the motion. The toolbar glides with the frame. The first measurement applies without motion, so nothing moves on load.
- A new file arrives with `arrivalMotion`: a 6 px drop and 0.98 scale on `spring.smooth`. A removed file exits on `spring.exit` with a 120 ms `leave` fade. Neighbors slide to their new place with `reflowTransition`. A file ID is stable, so re-renders never replay an entrance.
- The submit icons share one cell. The new icon scales from 0.5 on `spring.snappy` (200 ms, bounce 0.12) with a 100 ms fade. The old icon scales down on `spring.exit` with an 80 ms `leave` fade. A reversal mid-swap turns around from the current state.
- The spinner turns (900 ms a turn) only while the status is `submitted`.
- The drop state fades in over `--dur-quick` (140 ms) and out over `--dur-instant` (80 ms). It stays mounted, so a drag that leaves halfway fades back from where it is.
- The focus ring uses the kit input group transition (`--dur-quick`). The action menu, the model select and the file preview grow from their trigger with the kit overlay motion.

**Reduced motion:** Files fade in over 140 ms and out over 60 ms, with no travel or scale. The frames follow the content height with no motion. Neighbors move at once. The submit icons cross-fade over 140 ms in and 80 ms out. The spinner is still. The drop state keeps its fades. Menus fade only.

**Accessibility:** The whole composer shows the kit 2 px focus ring while the textarea has focus. Every icon button has a name that says the action. The submit name changes with the status. Each file is a named group with "Preview <name>" and "Remove <name>" buttons. The preview opens on hover, focus or tap. The file picker and the action menu are the keyboard path for drag and drop. A polite status announces the drop state. Give the textarea a specific `aria-label`, and link hints and errors with `aria-describedby`. Announce request states (sending, generating, stopped, complete) in your app.

**Changes from upstream:**

- Keeps every AI SDK Elements export and prop, with the kit extras: the provider, all hooks, the screenshot action, referenced sources, the speech button, the select, hover card, tab and command parts.
- The composer is a 12 px surface with the `--control-line` border and the kit focus ring, not the 8 px input group.
- Text is 14 px with a 1.5 line height. The field grows to `max-h-48` inside a spring frame, so the composer and the toolbar never jump.
- Attachment chips use an 8 px radius and a 13 px name. A preview trigger covers each chip and opens the file preview on hover, focus or tap.
- The error status shows a retry icon on the primary color, not a red button. Say what failed in a sentence near the composer.
- Enter does not send while a reply is generating. The draft stays.
- Adds a calm drop state, attachment arrival and removal motion, and a spring icon swap on the submit button.
- The model control stays a kit `Select` (`PromptInputSelect`), not the pattern's dropdown menu with radio items. Its trigger is a 32 px outline pill, the same height as its neighbors.
- A pressed toolbar toggle uses the accent wash.
- Browsers without CSS `field-sizing` size the field from its content in script, with the same frame motion.

```tsx
import { useState } from "react";
import {
  PromptInput,
  PromptInputActionAddAttachments,
  PromptInputActionMenu,
  PromptInputActionMenuContent,
  PromptInputActionMenuTrigger,
  PromptInputAttachment,
  PromptInputAttachments,
  PromptInputBody,
  PromptInputFooter,
  PromptInputSelect,
  PromptInputSelectContent,
  PromptInputSelectItem,
  PromptInputSelectTrigger,
  PromptInputSelectValue,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools,
  type PromptInputMessage,
} from "@sift-design/ui/ai/prompt-input";

const models = ["Meadowlark 3", "Quarry Swift", "Tidewater 2"];

export function BenchComposer({
  status,
  onSend,
  onStop,
}: {
  status: "ready" | "submitted" | "streaming" | "error";
  onSend: (message: PromptInputMessage, model: string) => void;
  onStop: () => void;
}) {
  const [model, setModel] = useState(models[0]);

  return (
    <PromptInput multiple maxFiles={4} onSubmit={(message) => onSend(message, model)}>
      <PromptInputAttachments>{(file) => <PromptInputAttachment data={file} />}</PromptInputAttachments>
      <PromptInputBody>
        <PromptInputTextarea aria-label="Message to the Larkspur assistant" placeholder="Ask about a bench" />
      </PromptInputBody>
      <PromptInputFooter>
        <PromptInputTools>
          <PromptInputActionMenu>
            <PromptInputActionMenuTrigger />
            <PromptInputActionMenuContent>
              <PromptInputActionAddAttachments />
            </PromptInputActionMenuContent>
          </PromptInputActionMenu>
        </PromptInputTools>
        <div className="flex items-center gap-1.5">
          <PromptInputSelect value={model} onValueChange={setModel}>
            <PromptInputSelectTrigger aria-label={`Model: ${model}`}>
              <PromptInputSelectValue />
            </PromptInputSelectTrigger>
            <PromptInputSelectContent>
              {models.map((name) => (
                <PromptInputSelectItem key={name} value={name}>
                  {name}
                </PromptInputSelectItem>
              ))}
            </PromptInputSelectContent>
          </PromptInputSelect>
          <PromptInputSubmit status={status} onStop={onStop} />
        </div>
      </PromptInputFooter>
    </PromptInput>
  );
}
```

Upstream reference: [shadcn/ui AI Elements Prompt Input](https://ui.shadcn.com/docs/ai-elements/radix/prompt-input).

## Context

**When:** Show how much of a model's context window a conversation uses. A token is a unit of text that the model reads or writes.

**Structure:** `Context` is a kit `HoverCard`. It wraps `ContextTrigger` and `ContextContent`. The content contains `ContextContentHeader`, `ContextContentBody` and `ContextContentFooter`. Put `ContextInputUsage`, `ContextOutputUsage`, `ContextReasoningUsage` and `ContextCacheUsage` inside the body.

**Props:** `usedTokens` and `maxTokens` set the meter. `usage` takes the AI SDK `LanguageModelUsage` fields and the earlier flat `reasoningTokens` and `cachedInputTokens` fields. `modelId` takes any string and does not load prices. `pricing={{ input, output, cachedInput?, reasoning? }}` sets US dollars per million tokens. Cached input uses the input rate by default, and reasoning uses the output rate. Cached and reasoning counts are part of the input and output totals, so the estimated total does not count them twice. A row with no count is hidden. A row with a zero count stays. Without `pricing`, costs are hidden. `open`, `defaultOpen` and `onOpenChange` on the root control the card. Pass `children` to `ContextTrigger` to use your own trigger. All content parts accept custom children.

**Motion:** The default trigger is a kit outline button with a ring and the percentage. When usage changes, the ring, the trigger percentage, the card percentage and the kit `Progress` bar move together. They use `spring.smooth` (280ms visual duration, no bounce) when usage grows and `spring.exit` (160ms) when it drops. While the percentage counts, it keeps the number of decimals of its final value, so its width holds still. It comes to rest on the exact value. The card uses the kit hover card motion: it grows from the trigger on `spring.snappy` with a 140ms fade and leaves on `spring.exit` with an 80ms fade. It opens after 150ms of hover and closes 100ms after the pointer leaves.

**Reduced motion:** The ring, the numbers and the bar change at once. The card fades without scale or travel.

**Accessibility:** The trigger is a real button with expanded state. Its name starts with its visible text, for example "48% context used". A custom `aria-label` that leaves the percentage out gets it in front. Hover and focus preview the card. A click or tap keeps it open until a second press, Escape or a press outside. Escape returns focus to the trigger. The bar is named "Context used". All counts, percentages and costs use mono tabular figures. Costs show four decimals, so the column lines up. At 90% the trigger, the bar and the status change to the warning color, and the status reads "Near the limit" with a warning icon. Below 90% it reads "Space available". The meter stays between zero and the maximum.

**Changes from upstream:**

- The trigger adds a usage ring next to the percentage.
- The header shows exact counts, the bar and a status with an icon.
- Optional usage rows and costs from `pricing`. No model price lookup and no `tokenlens` dependency.
- A click or tap keeps the card open, so it works on touch screens.
- The numbers and the bar move on a spring when usage changes.

```tsx
import {
  Context,
  ContextTrigger,
  ContextContent,
  ContextContentHeader,
  ContextContentBody,
  ContextInputUsage,
  ContextOutputUsage,
  ContextContentFooter,
} from "@sift-design/ui/ai/context";

<Context
  usedTokens={61440}
  maxTokens={128000}
  usage={{ inputTokens: 50381, outputTokens: 11059 }}
  pricing={{ input: 1.625, output: 8 }}
>
  <ContextTrigger />
  <ContextContent align="end">
    <ContextContentHeader />
    <ContextContentBody>
      <ContextInputUsage />
      <ContextOutputUsage />
    </ContextContentBody>
    <ContextContentFooter />
  </ContextContent>
</Context>;
```

Upstream reference: [shadcn/ui AI Elements Context](https://ui.shadcn.com/docs/ai-elements/radix/context).

## Model selector

**When:** Let people choose the model and how hard it thinks, from the composer. Use one menu for the model and a second menu for the effort. Use the search dialog when there are many models.

**Structure:** `ModelSelector` wraps `ModelSelectorTrigger` and `ModelSelectorContent`. By default it is a kit `DropdownMenu`. The content contains `ModelSelectorList`, a radio group. Put `ModelSelectorItem` radio items in `ModelSelectorGroup`, which shows its `heading` as a menu label. Use `ModelSelectorLogo`, `ModelSelectorName` and `ModelSelectorShortcut` inside items. `ModelSelectorSeparator` divides groups. `ModelSelectorLogoGroup` stacks marks. A selector that contains `ModelSelectorInput` or `ModelSelectorEmpty` becomes the searchable kit `Dialog` with a `Command` list, as before. `ModelSelectorDialog` is the command dialog root.

**Props:** `ModelSelectorList` takes `value` and `onValueChange` for the selected model. `ModelSelectorItem` takes `value`, `keywords`, `disabled` and `onSelect(value)`. `ModelSelector.searchable` forces the dialog (`true`) or the menu (`false`). Root `open`, `defaultOpen` and `onOpenChange` work in both. In the menu, `ModelSelectorContent` takes the dropdown content props, such as `align`, and `title` names the menu. In the dialog, `title` defaults to "Choose a model", and `showCloseButton` and `onOpenAutoFocus` pass to the dialog content. `ModelSelectorLogo.provider` takes any string; its first letter makes a local monogram. `ModelSelectorShortcut` shows a shortcut; the caller registers the key handler.

**Motion:** Each menu uses the kit dropdown motion. It grows from its trigger on `spring.snappy` (200ms visual duration) from 0.94 scale, with a 140ms fade. It leaves on `spring.exit` (160ms) with an 80ms fade. A choice updates the trigger at once while the menu leaves. A second press during the entrance turns it around. The search dialog uses the kit dialog motion: `spring.smooth` (280ms) from an 8px rise, with an 80ms exit fade. Result highlights change in 80ms.

**Reduced motion:** Menus and the dialog fade without scale or travel. Result highlights change at once.

**Accessibility:** Triggers are real buttons with expanded state. Each menu is a radio group, so the current choice is announced as checked. Arrow keys move through items. Enter or a click picks one and closes the menu, and focus returns to the trigger. Group headings label their groups. A string `title` names the menu. The search dialog has a title and a description, and its input needs an accessible name. In the dialog, the selected model shows a check and `aria-current`. Separators in the dialog are decoration only, so the list holds only groups and options. Monograms are decorative; keep the provider or model name next to them.

**Changes from upstream:**

- Keeps the earlier search dialog. A selector with `ModelSelectorInput` or `ModelSelectorEmpty` renders it, so earlier code keeps working.
- Local generated monograms replace remote provider logos.
- `ModelSelectorItem.onSelect` still receives the item value.
- Group headings render as menu labels, and separators sit between groups.
- Examples use fictional models and providers.

```tsx
import { useState } from "react";
import {
  ModelSelector,
  ModelSelectorTrigger,
  ModelSelectorContent,
  ModelSelectorList,
  ModelSelectorGroup,
  ModelSelectorItem,
  ModelSelectorLogo,
  ModelSelectorName,
} from "@sift-design/ui/ai/model-selector";
import { Button } from "@sift-design/ui/button";

function ModelMenu() {
  const [model, setModel] = useState("meadowlark-3");
  return (
    <ModelSelector>
      <ModelSelectorTrigger asChild>
        <Button variant="ghost" size="sm">
          Meadowlark 3
        </Button>
      </ModelSelectorTrigger>
      <ModelSelectorContent align="start">
        <ModelSelectorList value={model} onValueChange={setModel}>
          <ModelSelectorGroup heading="Meadowlark">
            <ModelSelectorItem value="meadowlark-3">
              <ModelSelectorLogo provider="Meadowlark" />
              <ModelSelectorName>Meadowlark 3</ModelSelectorName>
            </ModelSelectorItem>
            <ModelSelectorItem value="meadowlark-3-mini">
              <ModelSelectorLogo provider="Meadowlark" />
              <ModelSelectorName>Meadowlark 3 Mini</ModelSelectorName>
            </ModelSelectorItem>
          </ModelSelectorGroup>
        </ModelSelectorList>
      </ModelSelectorContent>
    </ModelSelector>
  );
}
```

Add a second `ModelSelector` with "Low", "Medium" and "High" effort items, next to the model menu.

Upstream reference: [shadcn/ui AI Elements Model Selector](https://ui.shadcn.com/docs/ai-elements/radix/model-selector).

## Open in chat

**When:** Send a question to a destination selected by the person. No request occurs before a destination link opens.

**Structure:** `OpenIn` provides the query. `OpenInTrigger` opens `OpenInContent`. Use `OpenInLabel` and `OpenInSeparator` to organize `OpenInDestination` links. `OpenInItem` remains available for custom actions.

**Props:** Root `query` is the text passed to every destination. `OpenInDestination` requires `title` and `href(query)`. It accepts `icon`, `disabled`, `onSelect`, and `target`. The default target is `_blank`. Links include `noopener noreferrer`. Encode query parameters with `URLSearchParams`. Use `OpenInTrigger` children for a custom button. Content supports alignment and placement props.

**Motion:** The menu inherits `spring.snappy`: 200ms visual duration with 0.12 bounce. Exit uses `spring.exit`: 160ms visual duration with no bounce. Opacity uses 140ms entry and 80ms exit fades. The menu grows from its trigger. It does not animate individual items.

**Reduced motion:** Entry and exit use brief fades without travel or scale.

**Accessibility:** The trigger is a real button with menu state. Arrow keys navigate items. Enter activates the selected link. Escape dismisses the menu and restores focus. New-tab links announce that behavior. Destination icons are decorative. Disabled destinations have no URL.

**Changes from upstream:**

- Provider-specific destination exports are removed.
- `OpenInDestination` replaces those exports with a caller-defined title, URL builder, and optional icon.
- The shared root, trigger, content, label, separator, and item exports remain available.
- No remote logos, predefined services, or network requests are included. Hard-coded destination URLs and vendor marks remain excluded after the upstream refresh.
- Query provider values retain upstream memoization.

```tsx
import { IconBook2, IconFileText } from "@tabler/icons-react";
import {
  OpenIn,
  OpenInTrigger,
  OpenInContent,
  OpenInLabel,
  OpenInSeparator,
  OpenInDestination,
} from "@sift-design/ui/ai/open-in-chat";

<OpenIn query="Which seedlings need less water?">
  <OpenInTrigger />
  <OpenInContent>
    <OpenInLabel>Continue with this question</OpenInLabel>
    <OpenInSeparator />
    <OpenInDestination
      title="Larkspur Notes"
      href={(query) => `https://larkspur.example/notes?${new URLSearchParams({ q: query })}`}
      icon={<IconFileText />}
    />
    <OpenInDestination
      title="Fernbrook Wiki"
      href={(query) => `https://larkspur.example/wiki?${new URLSearchParams({ q: query })}`}
      icon={<IconBook2 />}
    />
  </OpenInContent>
</OpenIn>;
```

Upstream reference: [AI SDK Elements Open in chat](https://elements.ai-sdk.dev/components/open-in-chat). shadcn/ui did not rebuild this element.

## Attachments

**When:** Show files and source documents attached to a message or a prompt: as previews, as compact references in a line, or as detailed rows.

**Structure:** `Attachments` sets the variant and holds the items. Each keyed `Attachment` is a kit `Attachment` (`@sift-design/ui/attachment`). Inside it, `AttachmentPreview` renders the kit `AttachmentMedia`, `AttachmentInfo` the kit title and description, and `AttachmentRemove` a kit `AttachmentAction`. To preview a file, wrap a kit `AttachmentTrigger` in `AttachmentHoverCard` and `AttachmentHoverCardTrigger`, and put the details in `AttachmentHoverCardContent`. `AttachmentEmpty` shows when there are no files.

**Props:** `Attachments.variant` is `grid` (the default, vertical cards), `inline` (28px pills) or `list` (full-width rows). `Attachment.data` takes an AI SDK file part or source-document part with a stable `id`. `Attachment.onRemove` shows the remove button. `AttachmentInfo.showMediaType` adds the media type in mono. `AttachmentPreview.fallbackIcon` replaces the default icon. `AttachmentRemove.label` sets the button name; it defaults to "Remove". `AttachmentHoverCard` opens and closes with no delay by default. `getMediaCategory` and `getAttachmentLabel` help with custom layouts. `useAttachmentsContext` and `useAttachmentContext` read the current variant and file.

**Motion:** A new item arrives with `arrivalMotion`: `spring.smooth` (280ms visual duration, no bounce), from a 6px rise and 0.98 scale. A removed item leaves faster: `spring.exit` (160ms) with a 120ms fade. The items after it close the gap with `reflowTransition` (`spring.smooth`). The container's height follows its content on the same spring, so the content below moves with the items and nothing is clipped. Items that are already present do not replay their arrival. The empty state waits for the last items to fade, then fades in over 140ms.

**Reduced motion:** Items fade in over 140ms and out over 60ms. Reflow and height changes are immediate.

**Accessibility:** Each attachment is a group named by its file name. Give each remove button a file-specific `label`, such as "Remove Market list.txt". Remove buttons are always visible and at least 24px square. Put hover card triggers on real buttons, such as the kit `AttachmentTrigger` with a name like "Preview Herb bench.svg". Keep essential details outside the hover card. Images use the file name as alternative text. Use stable keys so that only new files arrive.

**Changes from upstream:**

- Adds a data API for AI SDK file and source-document parts, with grid, inline and list variants on the kit Attachment.
- Adds arrival, exit, reflow and container height motion.
- Inline references are pills with a round media mark and a round remove button.
- Adds `AttachmentEmpty` and the hover card parts for file details.

```tsx
import {
  Attachments,
  Attachment,
  AttachmentPreview,
  AttachmentInfo,
  AttachmentRemove,
} from "@sift-design/ui/ai/attachments";

<Attachments variant="list">
  {files.map((file) => (
    <Attachment key={file.id} data={file} onRemove={() => remove(file.id)}>
      <AttachmentPreview />
      <AttachmentInfo showMediaType />
      <AttachmentRemove label={`Remove ${file.filename}`} />
    </Attachment>
  ))}
</Attachments>;
```

Upstream reference: [shadcn/ui Attachment](https://ui.shadcn.com/docs/components/radix/attachment).

## Artifact

**When:** Present generated work with separate review, copy, download and close actions.

**Structure:** `Artifact` contains `ArtifactHeader` and `ArtifactContent`. The header groups `ArtifactTitle`, `ArtifactDescription` and `ArtifactActions`. Use `ArtifactAction` for named actions and `ArtifactClose` for dismissal.

**Props:** All parts retain native element or button props. `Artifact.open`: optional visibility state, default `true`. Keep the root mounted when using this prop. `ArtifactAction.icon`: an icon component. `ArtifactAction.label`: accessible name. `ArtifactAction.tooltip`: optional tooltip. Action callbacks remain application-owned.

**Motion:** `sheetMotion` moves the panel from its trailing edge on `spring.smooth`, 280ms visual duration, with a 140ms fade. Closing uses `spring.exit`, 160ms visual duration, with a 160ms fade. Initial static content does not animate. Closing content becomes inert immediately. The presence boundary supports interrupted open and close actions.

**Reduced motion:** The panel uses a 120ms entrance fade and an 80ms exit fade. Translation and scale are removed.

**Accessibility:** Label the panel with `aria-label` or `aria-labelledby`. Give each icon action a label or tooltip. The close button includes a name and tooltip. This is a nonmodal panel. The application must return focus to its opener after dismissal. Use a dialog when focus trapping is required.

**Changes from upstream:**

- Uses the kit icon set and panel surfaces.
- Adds optional `open` state with retained exit motion.
- Adds a close tooltip and inert exit state.
- Copy and download remain explicit callbacks, not hidden side effects.

```tsx
import {
  Artifact,
  ArtifactHeader,
  ArtifactTitle,
  ArtifactActions,
  ArtifactAction,
  ArtifactClose,
  ArtifactContent,
} from "@sift-design/ui/ai/artifact";
import { IconCopy } from "@tabler/icons-react";

<Artifact open={open} aria-label="Crate checklist">
  <ArtifactHeader>
    <ArtifactTitle>Crate checklist</ArtifactTitle>
    <ArtifactActions>
      <ArtifactAction icon={IconCopy} label="Copy checklist" tooltip="Copy checklist" onClick={copy} />
      <ArtifactClose onClick={closeAndRestoreFocus} />
    </ArtifactActions>
  </ArtifactHeader>
  <ArtifactContent>{checklist}</ArtifactContent>
</Artifact>;
```

Upstream reference: [AI SDK Elements Artifact](https://elements.ai-sdk.dev/components/artifact). shadcn/ui did not rebuild this element.

## Web preview

**When:** Review a generated page without leaving the surrounding workspace.

**Structure:** `WebPreview` owns the address and console state. Its context and address callback are memoized. `WebPreviewNavigation` groups navigation buttons and `WebPreviewUrl`. The address field synchronizes external navigation before the next render commits. `WebPreviewBody` renders an iframe. `WebPreviewConsole` provides a disclosure with timestamped entries.

**Props:** `WebPreview.defaultUrl`: initial address. `WebPreview.url`: optional controlled address. `WebPreview.onUrlChange`: submitted-address callback. `WebPreviewNavigationButton.tooltip`: tooltip and default accessible name. `WebPreviewUrl` retains input props and commits on Enter. `WebPreviewBody` retains iframe props, including `srcDoc`, `src`, `title`, `sandbox` and `ref`; `loading` supplies optional status content. `WebPreviewConsole.logs`: entries with `level`, `message` and a `Date` timestamp. An optional `id` preserves identity when trimming old entries. Without an `id`, timestamp, level and message form the key. Supply unique IDs for otherwise identical entries. Levels are `log`, `warn` and `error`.

**Motion:** The console uses the kit measured disclosure: `spring.smooth`, 280ms visual duration, on opening; `spring.exit`, 160ms, on closing. Content fades for 140ms in and 80ms out. Its chevron uses `--spring-snappy`. New console entries use `arrivalMotion` and position layout with `reflowTransition`. Existing entries retain their identity during appends. The browser frame is static.

**Reduced motion:** Console height changes instantly. Chevron rotation has no transition. New entries fade for 140ms without translation or scale.

**Accessibility:** Address input and navigation buttons have accessible names. Give the iframe a specific title. The console uses a polite log region. Severity appears as text, not only color. The disclosure exposes expanded state and makes closed content inert.

**Changes from upstream:**

- Uses semantic colors, the kit icon set and disclosure motion.
- Adds optional controlled `url` for application-owned history.
- `srcDoc` takes priority over the context address.
- Input changes update internal text and call the supplied handler.
- Adds named navigation buttons and a live console with arrival motion.
- The specimen uses three local HTML pages, not external pages. It validates message sources before accepting preview events.

```tsx
import {
  WebPreview,
  WebPreviewNavigation,
  WebPreviewUrl,
  WebPreviewBody,
  WebPreviewConsole,
} from "@sift-design/ui/ai/web-preview";

<WebPreview defaultUrl="https://larkspur.example/market" onUrlChange={selectLocalPage}>
  <WebPreviewNavigation>
    <WebPreviewUrl />
  </WebPreviewNavigation>
  <WebPreviewBody srcDoc={localHtml} sandbox="allow-scripts" title="Market page preview" />
  <WebPreviewConsole logs={logs} />
</WebPreview>;
```

Use `srcDoc` for self-contained previews. Restrict the sandbox to required capabilities. Validate `postMessage` sources and payloads before adding console entries. History, message collection and reload actions remain application-owned.

Upstream reference: [AI SDK Elements Web preview](https://elements.ai-sdk.dev/components/web-preview). shadcn/ui did not rebuild this element.

## Reasoning

**When:** Show the agent's thinking for one reply on one Trace line. It opens while the thinking streams and closes after. Keep the answer outside it. Use Chain of thought for separate steps.

**Structure:** `Reasoning` is a Trace with one TraceCollapsible. `ReasoningTrigger` is the line: a brain icon, then "Thinking" or "Thought for 4s". `ReasoningContent` renders a Markdown string with Streamdown behind the Trace rule. `useReasoning()` gives custom parts `isStreaming`, `isOpen`, `setIsOpen` and `duration`.

**Props:**

- `Reasoning`: `isStreaming`, `open`, `defaultOpen`, `onOpenChange` and `duration` (seconds).
- While `isStreaming` is true, the thinking opens. `defaultOpen={false}` stops this.
- When `isStreaming` turns false, the line measures the time and closes 1 s later.
- If the person opens or closes it during a cycle, it stays as they left it. The next cycle starts again from automatic.
- `duration` replaces the measured time, for replies loaded from history.
- `ReasoningTrigger`: `getThinkingMessage(isStreaming, duration)` replaces the words. Children replace the whole line. With `asChild`, the child is the trigger.
- `ReasoningContent`: a Markdown string. `plugins` passes Streamdown plugins. None are on by default.

**Motion:** While the thinking streams, the title shimmers. The shimmer stops when the stream ends. The words cross-fade: the new words fade in over 140 ms, and the old words fade out over 80 ms. The body opens on `spring.smooth` and grows with each new line. One second after the stream ends, the body closes on `spring.exit`. The chevron turns on the snappy spring. Before the first text arrives, the line has no chevron and the open body takes no space. When the text arrives, the chevron fades in over 140 ms.

**Reduced motion:** The height and the chevron change at once. The words cross-fade, and the chevron fades in. Shimmer follows its own reduced-motion rule.

**Accessibility:** The line is a button with `aria-expanded`. It is disabled until the first text arrives. The words are a polite live region, so "Thinking" and "Thought for 4 seconds" are read once each. The time shows as mono "4s", and screen readers get "4 seconds". A closed body is inert. Icons are hidden from screen readers.

**Changes from upstream:**

- The shadcn pattern is a Trace line with a TraceCollapsible. This version keeps the AI SDK Elements exports and props on that pattern.
- The automatic open, close and time measure are built in. In the pattern, the app does this work.
- The person's choice wins until the next stream. Each new stream opens the line again.
- The words cross-fade. Under 1 s reads "<1s". Mono figures show the time.
- The line has no chevron and cannot open until there is text.
- Streamdown gets `isAnimating` while the text streams. Code, math, diagram and CJK plugins are opt-in through `plugins`.
- `asChild` on `Reasoning` and `ReasoningContent` is ignored, because the Trace parts own their elements.
- Data slots: `reasoning` on the root. The line and the body use the Trace slots. `reasoning-trigger` stays only on an `asChild` trigger.

```tsx
import { Reasoning, ReasoningContent, ReasoningTrigger } from "@sift-design/ui/ai/reasoning";

<Reasoning isStreaming={part.state === "streaming"}>
  <ReasoningTrigger />
  <ReasoningContent>{part.text}</ReasoningContent>
</Reasoning>;
```

Upstream reference: [shadcn/ui AI Elements Reasoning](https://ui.shadcn.com/docs/ai-elements/radix/reasoning).

## Chain of thought

**When:** Show the steps an agent takes under one summary line, such as "Checked zone 4 in 3 steps". Use Reasoning for one block of thinking text, and Task for work grouped into tasks.

**Structure:** `ChainOfThought` is a Trace with one TraceCollapsible. `ChainOfThoughtHeader` is the summary line. `ChainOfThoughtContent` holds the steps behind the Trace rule. Each `ChainOfThoughtStep` is a Trace line with a status icon, a label and an optional mono description. Step children sit under the line: `ChainOfThoughtSearchResults` with `ChainOfThoughtSearchResult` pills, or `ChainOfThoughtImage` with an optional caption.

**Props:**

- `ChainOfThought`: `open`, `defaultOpen`, `onOpenChange`, and the kit addition `isStreaming`.
- While `isStreaming` is true, the steps open and the summary line can shimmer. One second after it turns false, the steps close. If the person opens or closes them during a stream, they stay as the person left them.
- Leave out `isStreaming` to control the open state yourself.
- `ChainOfThoughtHeader`: the words of the summary line. Use "Checking" while it runs and "Checked" after. With `asChild`, the child is the trigger.
- `ChainOfThoughtStep`: `label`, `description`, `icon` and `status`.

| `status` | Icon | Screen reader word | Line |
| --- | --- | --- | --- |
| `complete` | Checked circle | done | plain |
| `active` | Dotted circle | in progress | shimmers while the chain streams |
| `pending` | Circle | not started | dimmed icon |
| `error` (kit addition) | Crossed circle | failed | danger color |

- Give each step a stable key, so new steps arrive and earlier steps stay still.

**Motion:** A step added after the first render arrives below the last one with `arrivalMotion`: it fades in, drops 6 px and scales from 0.98 on `spring.smooth`. Earlier steps never replay it. When a step changes status, the new icon pops in on `spring.snappy` and the old one leaves on `spring.exit`. Step children that appear later fade in over 140 ms, and the steps below slide down on `spring.smooth`. Only one line shimmers at a time. With the steps open, the running step shimmers. With the steps closed, the summary line shimmers for it. All shimmer stops when `isStreaming` turns false. The body opens on `spring.smooth` and closes on `spring.exit`.

**Reduced motion:** Steps fade in over 140 ms with no travel or scale. Icons cross-fade. Heights change at once.

**Accessibility:** The summary line is a button with `aria-expanded`. Its words are a polite live region. Each step says its status in words, such as "Read the misting log, done", so status is not only an icon or a color. A closed body is inert.

**Changes from upstream:**

- The shadcn pattern is a TraceCollapsible with Trace lines. This version keeps the AI SDK Elements exports and props on that pattern.
- Added `isStreaming`, with the same automatic open and close as Reasoning.
- Added the `error` step status.
- Status icons and words come from the status. A custom `icon` stays when the status changes.
- One focus of shimmer: the running step, or the summary line when the steps are closed.
- New steps arrive with `arrivalMotion`. Later step children fade in.
- Search results are secondary pills with normal weight.
- `asChild` on the root and the content is ignored, because the Trace parts own their elements.
- Data slots: `chain-of-thought` on the root and `chain-of-thought-step` on each step. The header and the content use the Trace slots. `chain-of-thought-header` stays only on an `asChild` trigger.

```tsx
import {
  ChainOfThought,
  ChainOfThoughtContent,
  ChainOfThoughtHeader,
  ChainOfThoughtSearchResult,
  ChainOfThoughtSearchResults,
  ChainOfThoughtStep,
} from "@sift-design/ui/ai/chain-of-thought";

<ChainOfThought isStreaming={isStreaming}>
  <ChainOfThoughtHeader>{isStreaming ? "Checking zone 4" : "Checked zone 4 in 2 steps"}</ChainOfThoughtHeader>
  <ChainOfThoughtContent>
    <ChainOfThoughtStep key="log" label="Read the misting log" description="48 rows" status="complete" />
    <ChainOfThoughtStep key="faults" label="Searching the controller faults" status="active">
      <ChainOfThoughtSearchResults>
        <ChainOfThoughtSearchResult>controller-faults.log</ChainOfThoughtSearchResult>
      </ChainOfThoughtSearchResults>
    </ChainOfThoughtStep>
  </ChainOfThoughtContent>
</ChainOfThought>;
```

Upstream reference: [shadcn/ui AI Elements Chain of Thought](https://ui.shadcn.com/docs/ai-elements/radix/chain-of-thought).

## Tool

**When:** Show one tool call in a reply: what ran, its status, its input and its result. Use `variant="compact"` in transcripts with many calls. Ask for approval with an `Item` under the line, not inside it.

**Structure:** `Tool` is a Trace with one collapsible line. `ToolHeader` is the line. `ToolContent` holds `ToolInput` and `ToolOutput`, each in a small kit Code Block with a copy button. `ToolTail` shows the last lines of a running command under a closed line. `ToolStatusMark` is a status icon for rows that are not Trace lines. `ToolIconSwap` and `ToolReflow` are the motion parts of the header, for custom lines.

**Props:**

- `Tool`: kit Collapsible props (`open`, `defaultOpen`, `onOpenChange`) and `variant` (`"card"` or `"compact"`). Compact has tighter gaps and shorter code blocks.
- `ToolHeader`: `type` and `state` from the part, and `toolName` for dynamic tools. `icon` names the action and shows once the call is done. `durationMs` shows after the call ends, from 1 s. `approval` takes the part's approval, so a denied answer reads "Denied".
- A tool name or `target` reads as a sentence that carries the status:

| Part state | Line | Icon |
| --- | --- | --- |
| `input-streaming` | Preparing …, shimmer | Spinner |
| `input-available` | Running …, shimmer | Spinner |
| `approval-requested` | Needs approval to run … | Lock, warning color |
| `approval-responded` | Running … if approved, Denied … if not | Spinner or ban |
| `output-available` | Ran … | Your `icon` |
| `output-error` | Failed to run …, danger color | Alert |
| `output-denied` | Denied … | Ban |

- A `title`, or a `verb` with a `target`, keeps your words. Pass words for the state: "Reading" while it runs, "Read" after. Other states add a word: "Failed", "Denied" or "Needs approval".
- When the chat stops while a call still runs, pass `state="output-error"`.
- `ToolInput`: `input`, shown as JSON. `ToolOutput`: `output` and `errorText`. An element renders as it is, a string with ANSI codes as terminal colors, and other values as JSON. With neither, it renders nothing.
- `getStatusBadge(state)` and `formatToolDuration(ms)` stay for other parts, such as Sandbox.

**Motion:** Details open and close on the kit Collapsible spring. The icon swaps in place: the new one scales in on `spring.snappy`, the old one leaves on `spring.exit`. A changed word fades in over 140 ms, and the slot springs to its new width, so the rest of the line slides. The title shimmers and the spinner turns only while input streams or the call runs.

**Reduced motion:** Widths snap. Icons cross-fade and new words fade in. The spinner stops, and details change height at once.

**Accessibility:** The line is a real button with `aria-expanded`. A polite live region reads each status as one sentence, such as "Failed to run check_sensor_hub". Failures have an icon and words, not only color. Code regions scroll with the keyboard. Copy buttons have names such as "Copy parameters". Closed details are inert.

**Changes from upstream:** The pattern is the same Trace line and small Code Block. Added: `variant`, `verb`, `target`, `durationMs`, `approval`, `ToolTail`, `ToolStatusMark`, `ToolIconSwap` and `ToolReflow`. Input and output have a labeled header and a copy button. An error shows in a destructive Code Block. Approval has its own line words, and the Item under the line asks the question.

```tsx
import { Tool, ToolContent, ToolHeader, ToolInput, ToolOutput } from "@sift-design/ui/ai/tool";
import { IconTemperature } from "@tabler/icons-react";

<Tool>
  <ToolHeader type={part.type} state={part.state} icon={IconTemperature} durationMs={1200} />
  <ToolContent>
    <ToolInput input={part.input} />
    <ToolOutput output={part.output} errorText={part.errorText} />
  </ToolContent>
</Tool>;
```

Upstream reference: [shadcn/ui AI Elements Tool](https://ui.shadcn.com/docs/ai-elements/radix/tool).

## Code block

**When:** Show code or structured output from the assistant, with copy. For code that you write, use the kit Code Block (`@sift-design/ui/code-block`).

**Structure:** `CodeBlock` takes the source and renders the kit Code Block. Put a `CodeBlockHeader` inside it, with `CodeBlockTitle`, `CodeBlockFilename`, `CodeBlockLanguage` and `CodeBlockActions`. Actions can hold `CodeBlockCopyButton` and the `CodeBlockLanguageSelector` parts.

**Props:**

- `CodeBlock`: `code`, `language` and `showLineNumbers`.
- `CodeBlockCopyButton`: `onCopy`, `onError` and `timeout`. It is an icon button. Children add visible words.
- `CodeBlockLanguageSelector` parts take the kit Select props.
- `highlightCode(code, language, callback?)` returns tokens from the kit's shared highlighter. `highlightCode(code, language, true)` returns HTML. `useCodeClipboard` and `CodeCopyFeedback` serve inline code, such as Snippet.
- Languages: bash, css, diff, html, javascript, json, jsx, markdown, python, sql, tsx, typescript and yaml. Other languages show as plain text.

**Motion:** Text shows at once. It takes its colors when the language loads. The copy icon swaps to a check and back.

**Reduced motion:** The copy icon cross-fades.

**Accessibility:** The source is a keyboard-scrollable region named for its language, such as "json code". The copy button is named "Copy code", and a status message says when the code is copied. Line numbers are not read.

**Changes from upstream:** The kit Code Block draws the frame, header, scroll fades and line numbers. The shared highlighter colors the code, so the wrapper has no highlighter of its own. The earlier `code` and `language` props, the language selector and the copy callbacks stay. The copy button is icon-only by default. `CodeBlock` no longer sets `content-visibility`, so a block inside a disclosure measures its height correctly.

```tsx
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockCopyButton,
  CodeBlockFilename,
  CodeBlockHeader,
} from "@sift-design/ui/ai/code-block";

<CodeBlock code={'{ "bench": 4, "moisture": 23 }'} language="json">
  <CodeBlockHeader>
    <CodeBlockFilename>bench-4.json</CodeBlockFilename>
    <CodeBlockActions>
      <CodeBlockCopyButton />
    </CodeBlockActions>
  </CodeBlockHeader>
</CodeBlock>;
```

Upstream reference: [shadcn/ui Code Block](https://ui.shadcn.com/docs/components/radix/code-block).

## Snippet

**When:** Provide a short command that people can select or copy without running it. Use Code block for multiline source.

**Structure:** `Snippet` → optional `SnippetAddon` with `SnippetText`, `SnippetInput`, and an end addon containing `SnippetCopyButton`. Use `$` as a decorative shell prefix. The prefix is not part of copied text.

**Props:** `Snippet` requires `code` and accepts the kit `InputGroup` props. `SnippetInput` is read-only and uses the context code. It accepts input props except `value` and `readOnly`. `SnippetAddon` supports `align`. `SnippetCopyButton` accepts input-group button props, `onCopy`, `onError`, and `timeout` (2000ms).

**Motion:** The copy icon swaps in place through the shared `CopyStateIcon`: the check pops in on `spring.lively`, the return to the copy icon settles on `spring.snappy`, and the old icon leaves on `spring.exit` with an 80ms fade. Nothing animates on first render. The input and prefix do not move. Success or failure feedback resets after `timeout`. Repeated copies of unchanged source do not repeat the clipboard write during success feedback.

**Reduced motion:** Short opacity feedback remains. There is no travel, scale, or activity loop.

**Accessibility:** The input has a default accessible name of Command. Set a specific `aria-label` when several snippets appear together. The command stays selectable with the keyboard. The copy button announces success or failure. Mark decorative prefixes with `aria-hidden="true"`.

**Changes from upstream:**

- Uses the kit input group, semantic colors, and local icons.
- Adds a default input name and explicit clipboard failure feedback.
- Shares copy behavior with Code block, including timer cleanup.

```tsx
import { Snippet, SnippetAddon, SnippetCopyButton, SnippetInput, SnippetText } from "@sift-design/ui/ai/snippet";

<Snippet code="npx larkspur sync --bench 4">
  <SnippetAddon>
    <SnippetText aria-hidden="true">$</SnippetText>
  </SnippetAddon>
  <SnippetInput aria-label="Sync bench 4 command" />
  <SnippetAddon align="inline-end">
    <SnippetCopyButton />
  </SnippetAddon>
</Snippet>;
```

Upstream reference: [AI SDK Elements Snippet](https://elements.ai-sdk.dev/components/snippet). shadcn/ui did not rebuild this element.

## Sources

**When:** Show the links used to prepare an answer. Keep the list closed until the reader needs it.

**Structure:** `Sources` is a kit `Trace` with a `TraceCollapsible`. It contains `SourcesTrigger` and `SourcesContent`. Put one `Source` link inside the content for each reference.

**Props:** `SourcesTrigger.count` is required. The default summary reads "Used 4 sources". Pass `children` to write your own summary, or `asChild` to supply your own trigger element. `Sources` accepts `open`, `defaultOpen` and `onOpenChange`, plus native div props. `Source` accepts native anchor props. Its title is `children`, then `title`, then the link's hostname. Links open in a new tab by default; set `target` to change that.

**Motion:** The list opens on the Trace collapsible. The kit disclosure measures the list height. Opening uses `spring.smooth` (280ms visual duration, no bounce) with a `duration.quick` (140ms) fade. Closing uses `spring.exit` (160ms) with a `duration.instant` (80ms) fade. The chevron turns on the matching CSS spring. A press during the motion turns it around from where it is. The list's margins stay inside the measured body, so the height does not jump when the motion starts or ends.

**Reduced motion:** The height changes at once. The short fade remains. The chevron changes direction without a turn.

**Accessibility:** The trigger is a native button with expanded state. Closed links are inert. Each link ends with "(opens in a new tab)" for screen readers when it opens a new tab. The count uses mono tabular figures. Give each source a meaningful title.

**Changes from upstream:**

- `Sources` also takes `open`, `defaultOpen` and `onOpenChange`, so the list can start open or be controlled.
- The trigger count uses mono tabular figures.
- `SourcesTrigger` keeps `asChild` and custom `children` from the earlier API.
- The title falls back to the hostname when a source has no title.
- Each link ends with a small arrow that marks it as external.

```tsx
import { Sources, SourcesTrigger, SourcesContent, Source } from "@sift-design/ui/ai/sources";

<Sources>
  <SourcesTrigger count={2} />
  <SourcesContent>
    <Source href="https://larkspur.example/guides/lavender-winter" title="Lavender winter care" />
    <Source href="https://fernbrook.example/notes/cold-frames" title="Cold-frame ventilation" />
  </SourcesContent>
</Sources>;
```

Upstream reference: [shadcn/ui AI Elements Sources](https://ui.shadcn.com/docs/ai-elements/radix/sources).

## Inline citation

**When:** Connect a short statement to its sources. Let the reader check a source without leaving the sentence.

**Structure:** `InlineCitation` wraps `InlineCitationText` and `InlineCitationCard`. The card is a kit `HoverCard`. It contains `InlineCitationCardTrigger`, a kit `Button`, and `InlineCitationCardBody`. For several sources, put `InlineCitationCarousel` in the body, with its header, index, previous and next buttons, and content. Put `InlineCitationSource` and `InlineCitationQuote` inside each carousel item.

**Props:** `InlineCitationCard` keeps the hover card props, including `open`, `defaultOpen` and `onOpenChange`. `InlineCitationCardTrigger.sources` takes the source URLs. Set `number` to show a numbered citation. Without it, the trigger shows the first hostname and a muted "+N" for the other sources. `children` replace the label. `variant` keeps the earlier badge values; `outline`, `ghost` and `link` map to the same button variants, and every other value maps to `secondary`. `InlineCitationSource` takes `title`, `url` and `description`. Carousel options, plugins, orientation and `setApi` stay available.

**Motion:** The card uses the kit hover card motion. It grows from its trigger: `spring.snappy` (200ms visual duration) from 0.94 scale, with a 140ms fade. It leaves on `spring.exit` (160ms) with an 80ms fade. Hover opens it at once; the pointer leaving closes it after 120ms. A new hover during the exit turns it around. Sources in the carousel cross-fade: 140ms in, 80ms out. The cited text takes a tint over 140ms while its card is open.

**Reduced motion:** The card fades without scale or travel. Sources cross-fade in 80ms.

**Accessibility:** The trigger is a real button with `aria-haspopup="dialog"` and expanded state. Hover and keyboard focus preview the card. A click, tap or Enter keeps it open. A second click or tap closes it. Tab moves from the trigger into the card, through its links and enabled buttons, and then on to the next control. Escape closes the card and returns focus to the trigger. A press or focus outside closes it. The card is a dialog named "Citation sources". The index announces the current source. Hidden slides are inert. The trigger is 18px tall, so it does not change the line height; an invisible margin makes the target 30px tall. Its default name is "Citation 1, 2 sources" or "larkspur.example, 1 source". The name always starts with the visible label: a custom `aria-label` that leaves it out gets it in front. Links end with "(opens in a new tab)" for screen readers.

**Changes from upstream:**

- Adds numbered citations. The hostname label stays as the fallback.
- Focus and click also open the card, because hover alone does not work on touch screens or with a keyboard.
- A citation stays on the line of the word before it.
- The card shows the title, a short description and the address in mono with an arrow.
- Keeps the carousel parts, with a cross-fade instead of a slide, and disabled first and last buttons.
- Uses the kit icon set. There are no remote requests.

```tsx
import {
  InlineCitation,
  InlineCitationText,
  InlineCitationCard,
  InlineCitationCardTrigger,
  InlineCitationCardBody,
  InlineCitationSource,
} from "@sift-design/ui/ai/inline-citation";

<InlineCitation>
  <InlineCitationText>Water only when the top of the mix is dry.</InlineCitationText>
  <InlineCitationCard>
    <InlineCitationCardTrigger sources={["https://larkspur.example/guides/lavender-winter"]} number={1} />
    <InlineCitationCardBody className="w-72 p-4">
      <InlineCitationSource
        title="Lavender winter care"
        url="https://larkspur.example/guides/lavender-winter"
        description="Care notes for lavender in pots at Fernbrook Greenhouse."
      />
    </InlineCitationCardBody>
  </InlineCitationCard>
</InlineCitation>;
```

Upstream reference: [shadcn/ui AI Elements Inline Citation](https://ui.shadcn.com/docs/ai-elements/radix/inline-citation).

## Image

**When:** display a generated image already held in memory. Use a loading state while the generation request is active.

**Structure:** `Image` renders a native image with a data URL. With `loading`, it renders a stable, text-labelled placeholder instead.

**Props:** accepts `Experimental_GeneratedImage`: `base64`, `uint8Array`, and `mediaType`. The rendered data URL uses `base64` and `mediaType`. Supply `className` for sizing. Added `loading` defaults to `false`. Always supply `alt` for meaningful images. The type keeps upstream's optional `alt` for compatibility. Use `alt=""` only when the image is decorative.

**Motion:** the image fades in with `duration.quick` (140ms linear). There is no blur, scale, or travel. Existing mounted images do not replay the fade on ordinary re-renders. Keep image dimensions stable when switching between loading and completed states.

**Reduced motion:** retains the short opacity-only reveal. The loading placeholder is static.

**Accessibility:** describe the information in the image, not the generation process. The placeholder uses a polite status announcement. Keep a visible explanation when an illustration is not a construction plan. Do not put essential instructions only inside an image.

**Changes from upstream:**

- Adds a static loading placeholder and a short opacity reveal.
- Uses semantic placeholder colors and a responsive image layout.
- Keeps the generated-image input type and data URL behavior. No remote image request is made.

```tsx
import { Image } from "@sift-design/ui/ai/image";
import type { Experimental_GeneratedImage } from "ai";

function BenchImage({ image, pending }: { image: Experimental_GeneratedImage; pending: boolean }) {
  return (
    <Image
      {...image}
      loading={pending}
      alt="Raised herb bench with a slatted top and three lavender pots."
      className="w-full max-w-[560px]"
    />
  );
}
```

Upstream reference: [AI SDK Elements Image](https://elements.ai-sdk.dev/components/image). shadcn/ui did not rebuild this element.

## Task

**When:** Show the steps an agent takes, as it takes them, grouped into tasks such as "Finding the zone 4 valve records". Use Plan for steps chosen before the work starts.

**Structure:** `Task` is a Trace with one TraceCollapsible. Several tasks stack in a column. `TaskTrigger` is the line that opens the task. `TaskContent` holds the steps behind the Trace rule, in a Trace. Each `TaskItem` is a Trace line with an optional icon. `TaskItemFile` is a mono pill for a file name inside a step.

**Props:**

- `Task`: kit Collapsible props. `defaultOpen` is `true`.
- `TaskTrigger`: `title`, plus the kit additions `status` and `icon`. Children, or `asChild`, make the child the trigger, as before.
- `TaskItem`: the kit additions `status` and `icon`.
- `TaskStatus` (kit addition) is `"running"`, `"done"` or `"error"`. Leave it out when the state is not known.

| `status` | Trigger icon | Line |
| --- | --- | --- |
| none | `icon`, or a search icon | plain |
| `running` | `icon`, or a dotted circle | shimmers |
| `done` | `icon`, or a checked circle | plain |
| `error` | Crossed circle | danger color |

- Write each title in the tense of its status: "Finding" while it runs, "Found" after, "Failed to find" on an error.
- Give each step a stable key, so new steps arrive and earlier steps stay still.

**Motion:** A step added after the first render arrives below the last one with `arrivalMotion`: it fades in, drops 6 px and scales from 0.98 on `spring.smooth`. Earlier steps never replay it. When the status changes, the new icon pops in on `spring.snappy` and the old one leaves on `spring.exit`. Only one line shimmers at a time: when the task is open and a step runs, that step shimmers and the task line stays still. When the task is closed, its line shimmers for it. The task opens on `spring.smooth` and closes on `spring.exit`.

**Reduced motion:** Steps fade in over 140 ms with no travel or scale. Icons cross-fade. Heights change at once.

**Accessibility:** The line is a button with `aria-expanded`. Its title is a polite live region, so "Found the zone 4 valve records" is read when the task ends. A failure has an icon and words, not only color. A closed body is inert.

**Changes from upstream:**

- The shadcn pattern is a TraceCollapsible with Trace lines. This version keeps the AI SDK Elements exports and props on that pattern.
- Added `TaskStatus`, and `status` and `icon` on `TaskTrigger` and `TaskItem`.
- One focus of shimmer: the running step, or the task line when the task is closed.
- New steps arrive with `arrivalMotion`. Status icons pop in.
- File names are mono pills.
- `asChild` on `Task` and `TaskContent` is ignored, because the Trace parts own their elements.
- Data slots: `task` on the root and `task-item` on each step. The line and the content use the Trace slots. `task-trigger` stays on a custom trigger.

```tsx
import { Task, TaskContent, TaskItem, TaskItemFile, TaskTrigger } from "@sift-design/ui/ai/task";
import { IconFileText, IconSearch } from "@tabler/icons-react";

<Task>
  <TaskTrigger
    title={running ? "Finding the zone 4 valve records" : "Found the zone 4 valve records"}
    status={running ? "running" : "done"}
  />
  <TaskContent>
    <TaskItem key="search" icon={IconSearch} status="done">
      Searched the maintenance log for zone 4
    </TaskItem>
    <TaskItem key="read" icon={IconFileText} status={running ? "running" : "done"}>
      {running ? "Reading" : "Read"} <TaskItemFile>valve-schedule.csv</TaskItemFile>
    </TaskItem>
  </TaskContent>
</Task>;
```

Upstream reference: [shadcn/ui AI Elements Task](https://ui.shadcn.com/docs/ai-elements/radix/task).

## Plan

**When:** Show the steps an agent chose before it started, and how far it got. Use Task for steps that appear as the agent takes them.

**Structure:** `Plan` is a Trace with one TraceCollapsible. `PlanHeader` is a row: the Trace line that opens the plan, then any `PlanAction`. The line holds a route icon, `PlanTitle` and `PlanDescription`. `PlanContent` holds the steps behind the Trace rule, in a Trace. Put each step in a `TraceLine` from `@sift-design/ui/trace`. A short paragraph can come first. `PlanFooter` is a row of actions under the plan.

**Props:**

- `Plan`: `isStreaming`, plus kit Collapsible props (`open`, `defaultOpen`, `onOpenChange`).
- While `isStreaming` is true, the line shimmers and the root has `aria-busy`. Set it to false the moment the work stops.
- `PlanTitle` and `PlanDescription` take a string. Use the description for progress, such as "2 of 4 done".
- `PlanAction`: controls such as Stop. They sit at the end of the header row, outside the button that opens the plan.
- `PlanTrigger`: renders its children only. The whole line opens the plan, so it needs no separate trigger.
- For each step, set the `TraceLine` status: `"running"` on the current step while the plan streams, and `"pending"` on steps not started. Pair each status with an icon and a word for screen readers.

**Motion:** The plan opens on `spring.smooth` and closes on `spring.exit`. The chevron turns on the snappy spring. Only one line shimmers at a time: when the plan is open and a step runs, that step shimmers and the header line stays still. When the plan is closed, the header shimmers for it. The shimmer stops when `isStreaming` turns false. An extra-small button in `PlanAction` fits the header line, so a control can come and go without a jump.

**Reduced motion:** The height and the chevron change at once. Shimmer follows its own reduced-motion rule.

**Accessibility:** The line is a button with `aria-expanded`. Actions are separate buttons, never inside the line. A closed body is inert. The demo gives each step a word, such as "in progress", next to its icon.

**Changes from upstream:**

- The shadcn pattern is a TraceCollapsible with Trace lines. This version keeps the AI SDK Elements exports and props on that pattern.
- The card frame is gone. `PlanHeader`, `PlanContent` and `PlanFooter` render Trace parts and rows. Their props stay typed as the card parts.
- `PlanAction` children move out of the line, so no button sits inside a button.
- `PlanTrigger` renders only its children.
- One focus of shimmer: the running step, or the header when the plan is closed.
- Progress uses mono figures.
- `asChild` on `Plan` is ignored, because the Trace parts own their elements.
- Data slots: `plan`, `plan-header`, `plan-action` and `plan-footer`. The line, title, description and content use the Trace slots.

```tsx
import { Plan, PlanAction, PlanContent, PlanDescription, PlanHeader, PlanTitle } from "@sift-design/ui/ai/plan";
import { Button } from "@sift-design/ui/button";
import { TraceIcon, TraceLine, TraceTitle } from "@sift-design/ui/trace";
import { IconCircle, IconCircleCheck, IconCircleDot } from "@tabler/icons-react";

<Plan isStreaming={isStreaming} defaultOpen>
  <PlanHeader>
    <PlanTitle>Repair the zone 4 valve</PlanTitle>
    <PlanDescription>1 of 3 done</PlanDescription>
    <PlanAction>
      <Button variant="ghost" size="xs" onClick={stop}>
        Stop
      </Button>
    </PlanAction>
  </PlanHeader>
  <PlanContent>
    <TraceLine>
      <TraceIcon>
        <IconCircleCheck />
      </TraceIcon>
      <TraceTitle>Pause the zone 4 misting schedule</TraceTitle>
    </TraceLine>
    <TraceLine status={isStreaming ? "running" : undefined}>
      <TraceIcon>
        <IconCircleDot />
      </TraceIcon>
      <TraceTitle>Find a spare valve</TraceTitle>
    </TraceLine>
    <TraceLine status="pending">
      <TraceIcon>
        <IconCircle />
      </TraceIcon>
      <TraceTitle>Book John Smith for Thursday</TraceTitle>
    </TraceLine>
  </PlanContent>
</Plan>;
```

Upstream reference: [shadcn/ui AI Elements Plan](https://ui.shadcn.com/docs/ai-elements/radix/plan).

## Queue

**When:** Show the agent's todo list, split into what is left and what is done. A section can also hold queued messages that wait to be sent.

**Structure:** `Queue` is a Trace. Each `QueueSection` is a TraceCollapsible: `QueueSectionTrigger` holds `QueueSectionLabel`, such as "2 to do", and `QueueSectionContent` holds a `QueueList`. `QueueList` is a Trace with list semantics. Each `QueueItem` is a list item with a Trace line: `QueueItemIndicator` (the icon), `QueueItemContent` (the text), `QueueItemDescription` (a mono fact) and `QueueItemActions` with `QueueItemAction` buttons. `QueueItemAttachment` with `QueueItemFile` or `QueueItemImage` sits under the line.

**Props:**

- `QueueSection`: kit Collapsible props. `defaultOpen` is `true`.
- `QueueSectionLabel`: `label`, `count` and `icon`. The count is mono.
- `QueueItem`: the kit addition `status`, the Trace line status. Set `"running"` on the todo in progress only while the agent streams.
- `QueueItemIndicator`: `completed`, or the kit addition `status`. Children replace the icon, for example a message icon.

| Todo `status` | Section | Icon | Screen reader word | `QueueItem` status |
| --- | --- | --- | --- | --- |
| `pending` | To do | Circle | To do | none |
| `in_progress` (kit addition) | To do | Dotted circle | In progress | `"running"` while the agent streams |
| `completed` | Completed | Checked circle | Completed | none |

- `QueueItemContent`: `completed` draws the kit strike-through across the text.
- `QueueItemAction`: Button props except `variant` and `size`. Give each one a name, such as "Remove: Add the new mint price".
- `QueueList`: keeps the ScrollArea props for old code, but the list now grows with its todos. Give it an `aria-label`, and give each item a stable key.
- `QueueTodo`, `QueueMessage` and `QueueMessagePart` stay as exported interfaces.

**Motion:** A todo that moves from To do to Completed leaves one list and arrives in the other. The leaving todo stays where it was, out of the flow, and fades out over 140 ms. The todos under it slide up on `spring.smooth`. The new todo arrives with `arrivalMotion` and the Completed section grows on `spring.smooth`. Both counts tick: the new number rises in when the count grows and drops in when it shrinks. A new status icon pops in on `spring.snappy`. Only the running todo shimmers, and only while the agent streams. Sections open on `spring.smooth` and close on `spring.exit`. Actions fade in over 140 ms on hover or focus.

**Reduced motion:** Todos fade in over 140 ms and out over 60 ms with no travel. The other todos move at once. Counts and icons cross-fade. Heights change at once.

**Accessibility:** The list has list semantics, and each todo is a list item. Each todo says its status in words before its text, such as "In progress: Charge the card reader". The count is read as a number. Actions show on hover and on keyboard focus, and always on touch screens. A closed section is inert.

**Changes from upstream:**

- The shadcn pattern is Trace sections with Trace lines. This version keeps the AI SDK Elements exports and props on that pattern.
- The ScrollArea and its 192 px height limit are gone.
- Added `in_progress` to `QueueTodo`, `status` on `QueueItem` and `QueueItemIndicator`, and icon children on `QueueItemIndicator`.
- Each status has an icon and a word. Counts are mono and tick.
- Todos arrive with `arrivalMotion`. A leaving todo is pinned in place by the list, not by Motion's `popLayout`, because `popLayout` adds the page scroll to its measure and can place the todo far from where it was.
- `completed` on `QueueItemContent` draws the kit strike-through. Descriptions keep their color.
- File names are mono pills. Actions show on focus and on touch screens.
- `asChild` on the list, section and content is ignored, because the Trace parts own their elements.
- Data slots: `queue`, `queue-list`, `queue-count`, `queue-item`, `queue-item-actions`, `queue-item-action`, `queue-item-attachment`, `queue-item-image` and `queue-item-file`. The section, trigger, label, indicator, content and description use the Trace slots.

```tsx
import {
  Queue,
  QueueItem,
  QueueItemContent,
  QueueItemDescription,
  QueueItemIndicator,
  QueueList,
  QueueSection,
  QueueSectionContent,
  QueueSectionLabel,
  QueueSectionTrigger,
} from "@sift-design/ui/ai/queue";
import { IconList } from "@tabler/icons-react";

<Queue>
  <QueueSection>
    <QueueSectionTrigger>
      <QueueSectionLabel count={todos.length} label="to do" icon={<IconList />} />
    </QueueSectionTrigger>
    <QueueSectionContent>
      <QueueList aria-label="To do">
        {todos.map((todo) => (
          <QueueItem key={todo.id} status={isStreaming && todo.status === "in_progress" ? "running" : undefined}>
            <QueueItemIndicator status={todo.status} />
            <QueueItemContent>{todo.title}</QueueItemContent>
            {todo.description && <QueueItemDescription>{todo.description}</QueueItemDescription>}
          </QueueItem>
        ))}
      </QueueList>
    </QueueSectionContent>
  </QueueSection>
</Queue>;
```

Upstream reference: [shadcn/ui AI Elements Queue](https://ui.shadcn.com/docs/ai-elements/radix/queue).

## Confirmation

**When:** ask the person before a tool does something that matters, such as sending an email or deleting files. Keep the answer in the same place, so the thread shows who decided what.

**Structure:** `Confirmation` renders an outline Item (`size="sm"`) in its own ItemGroup, because a kit Item is a list item. Inside is one body row. Put an optional `ItemMedia` first, then `ConfirmationTitle` (ItemContent and ItemTitle), then `ConfirmationActions` (ItemActions) with `ConfirmationAction` buttons. Wrap any part in `ConfirmationRequest`, `ConfirmationAccepted` or `ConfirmationRejected` to show it only in that state. The title, the media and the actions share a row and wrap on narrow screens. Other request content, such as a recipient line, takes a full row of its own.

**Props:** `state` is `ToolUIPart["state"]` from the `ai` package. `approval` is `{ id, approved?, reason? }`. Nothing renders without an approval or while the state is `input-streaming` or `input-available`. `ConfirmationRequest` and `ConfirmationActions` show while the state is `approval-requested`. `ConfirmationAccepted` and `ConfirmationRejected` show once the state is `approval-responded`, `output-denied` or `output-available`. `variant` takes the Alert tones (`good`, `warning`, `destructive`) and tints the box. `ConfirmationAction` takes Button props and defaults to `size="sm"` and `type="button"`. Use `variant="outline"` for Deny. The other parts take the props of the elements they render.

**Motion:** when the person answers, the request swaps for its outcome in place. The old content fades out over **80ms** on `leave`. The outcome fades in over **140ms** after a **60ms** delay and rises 4px on **spring.smooth** (280ms, no overshoot). The box height moves between the two on spring.smooth when it grows and on **spring.exit** (160ms) when it shrinks, so the border never jumps. The motion is interruptible: asking again during the swap turns it around from the current height. Nothing moves on first render.

**Reduced motion:** the content cross-fades in place: 140ms in, 80ms out. There is no rise and no height motion.

**Accessibility:** the box is a polite status, so the outcome is read when it appears. The actions are real buttons with visible focus. Name the action in the buttons ("Approve", "Keep draft") and name the person and the action in the outcome ("Jane Doe approved sending the order confirmation to Hollins Florist."). The actions leave with the request, so move focus to a control that stays. The app owns the approval and the tool call. An approval alone does not mean that the tool ran.

**Changes from upstream:**

- The shadcn pattern is a plain Item and becomes a Tool line after the answer. The kit keeps the state parts and shows the outcome in the same box.
- The swap fades in place and moves the box height. Upstream has no motion.
- The box is a polite live status, and the `variant` prop tints it with the Alert tones.
- Extra request content takes its own row below the title. The actions stay right-aligned.

```tsx
import { ItemMedia } from "@sift-design/ui/item";
import {
  Confirmation,
  ConfirmationAccepted,
  ConfirmationAction,
  ConfirmationActions,
  ConfirmationRejected,
  ConfirmationRequest,
  ConfirmationTitle,
} from "@sift-design/ui/ai/confirmation";
import { IconMail } from "@tabler/icons-react";

<Confirmation
  approval={{ id: "order-1048", approved }}
  state={approved === undefined ? "approval-requested" : "approval-responded"}
>
  <ConfirmationRequest>
    <ItemMedia variant="icon">
      <IconMail aria-hidden="true" />
    </ItemMedia>
  </ConfirmationRequest>
  <ConfirmationTitle>
    <ConfirmationRequest>Send the order confirmation to Hollins Florist?</ConfirmationRequest>
    <ConfirmationAccepted>Jane Doe approved sending the order confirmation to Hollins Florist.</ConfirmationAccepted>
    <ConfirmationRejected>Jane Doe denied sending the order confirmation. No email was sent.</ConfirmationRejected>
  </ConfirmationTitle>
  <ConfirmationActions>
    <ConfirmationAction variant="outline" onClick={() => setApproved(false)}>
      Deny
    </ConfirmationAction>
    <ConfirmationAction onClick={() => setApproved(true)}>Approve</ConfirmationAction>
  </ConfirmationActions>
</Confirmation>;
```

Upstream reference: [shadcn/ui AI Elements Confirmation](https://ui.shadcn.com/docs/ai-elements/radix/confirmation).

## Question

**When:** the assistant needs one answer before it goes on: a choice, several choices, a written answer or a mix. Use Questionnaire for several questions in a row.

**Structure:** `Question` is a one-question kit Questionnaire in a bordered box: a `form` with a single item (a `fieldset`). Inside it, put `QuestionPrompt` and an optional `QuestionDescription`, then `QuestionOptions` → `QuestionOption`, an optional `QuestionInput`, and `QuestionActions` → `QuestionSubmit`. Options are Questionnaire choice rows: 8px radius, a `--control-line` border, and a radio or checkbox mark that fills with the accent. Add `QuestionnaireChoiceDescription` from `@sift-design/ui/questionnaire` inside an option for a second line. Give the input a visible label. After a successful send, the form swaps for a short summary with a "Change answer" button.

**Props:** `selectionMode` is `"single"` (default) or `"multiple"`. `value` and `defaultValue` are `{ selectedValues: readonly string[]; text: string }`, and `onValueChange` gets the whole value. `onSubmit(response, event)` gets `{ selectedValues, text? }` with the text trimmed. It can return a promise. `disabled` turns off every control. `submitted` and `onSubmittedChange` control the summary, and `summary` sets its content or renders it from the response. By default the summary joins the chosen values and the text. `QuestionOption` takes `value` and the Button props it had before. `variant`, `size`, `asChild` and `loading` are accepted and ignored, because an option is now a choice row. `QuestionInput` takes Textarea props except `value` and `defaultValue`. `QuestionSubmit` takes Button props and stays disabled until there is an answer.

**Motion:** a chosen mark fills over 140ms while its check scales from 0.55 and draws in on **spring.snappy**, as in the kit checkbox. On send, the form fades out over **80ms** on `leave` and the summary fades in over **140ms** after a **60ms** delay. The box height moves between them on **spring.smooth** (280ms, no overshoot) when it grows and on **spring.exit** (160ms) when it shrinks, so nothing below jumps. "Change answer" runs the same swap back.

**Reduced motion:** the swap is a cross-fade in place with no height motion. The check appears with a fade and does not scale.

**Accessibility:** the prompt names the fieldset. Single choice is a native radio group with one tab stop, so the arrow keys move between options. Several choices are native checkboxes. A second click on the chosen option in single mode clears it. Enter on a chosen option sends the answer, and Command or Control with Enter sends it from anywhere, the text field included. An empty answer cannot be sent. While a send is pending, the controls are off. A failed send keeps the answer and shows an alert. The summary is a status, and focus moves to "Change answer". "Change answer" brings the form back and focuses the chosen option.

**Changes from upstream:**

- Built on the kit Questionnaire for one question. There is no progress and no Previous, Skip or Next.
- Question keeps its own value, so the written text counts as an answer next to the choices.
- Adds the summary after a send, "Change answer", a pending state and a send error.
- A second click clears the chosen option in single mode. Command or Control with Enter sends from the text field.
- Options are choice rows instead of pill buttons, so the earlier sliding highlight is gone.

```tsx
import {
  Question,
  QuestionActions,
  QuestionDescription,
  QuestionInput,
  QuestionOption,
  QuestionOptions,
  QuestionPrompt,
  QuestionSubmit,
} from "@sift-design/ui/ai/question";
import { QuestionnaireChoiceDescription } from "@sift-design/ui/questionnaire";

<Question onSubmit={(response) => saveBench(response)}>
  <div>
    <QuestionPrompt>Which bench should the lavender go on?</QuestionPrompt>
    <QuestionDescription>Choose one bench, or write another place below.</QuestionDescription>
  </div>
  <QuestionOptions>
    <QuestionOption value="Bench 4">
      Bench 4
      <QuestionnaireChoiceDescription>Full sun, next to the peppers</QuestionnaireChoiceDescription>
    </QuestionOption>
    <QuestionOption value="Bench 6">
      Bench 6
      <QuestionnaireChoiceDescription>Near collection</QuestionnaireChoiceDescription>
    </QuestionOption>
  </QuestionOptions>
  <label htmlFor="bench-note">Another place or a note</label>
  <QuestionInput id="bench-note" />
  <QuestionActions>
    <QuestionSubmit>Send answer</QuestionSubmit>
  </QuestionActions>
</Question>;
```

Upstream reference: [shadcn/ui Questionnaire](https://ui.shadcn.com/docs/components/radix/questionnaire).

## Checkpoint

**When:** mark a turn that the conversation can return to. Put it after that turn. Restore keeps the turn and removes every message after it.

**Structure:** `Checkpoint` renders a separator Marker: a line on each side and centered MarkerContent. Put an optional `CheckpointIcon`, a short label and `CheckpointTrigger` inside it. The icon is a MarkerIcon with a bookmark by default. The trigger is a small outline Button. The app owns the restore: it removes the later messages and announces the result.

**Props:** `Checkpoint` takes div props. `CheckpointIcon` takes Tabler icon props, or `children` for another icon. `CheckpointTrigger` takes Button props and an optional `tooltip`. It defaults to `variant="outline"`, `size="xs"`, `type="button"` and the label "Restore". A tooltip needs the kit `TooltipProvider` above it.

**Motion:** the marker itself does not move. The trigger has the kit button press feedback. In the demo, restore fades the later messages out over **80ms** on `leave` while their height closes on **spring.exit** (160ms, no overshoot), so the space closes in one movement. Replay brings them back on **spring.smooth** (280ms) with a 140ms fade. A replay during the exit turns the height around from where it is.

**Reduced motion:** the later messages fade out over 80ms and the space closes at once. There is no height motion.

**Accessibility:** the trigger is a real button. Give it a name that says what it restores, for example `aria-label="Restore to lavender on bench 4"`, and keep the visible label short. Say what restore removes in the tooltip or nearby text. The tooltip opens on hover and on keyboard focus. After a restore, announce the result in a status line and move focus to a control that stays. A restored checkpoint has nothing after it, so disable its trigger until there is. Ask for a confirmation first if a restore discards work that cannot come back.

**Changes from upstream:**

- Adds `CheckpointIcon` with a bookmark icon and custom icon children.
- `CheckpointTrigger` adds an optional tooltip and defaults its label to "Restore".
- The marker content can wrap on narrow screens, and the lines keep a flexible width.

```tsx
import { Checkpoint, CheckpointIcon, CheckpointTrigger } from "@sift-design/ui/ai/checkpoint";
import { TooltipProvider } from "@sift-design/ui/tooltip";

<TooltipProvider>
  <Checkpoint>
    <CheckpointIcon />
    <span>Lavender on bench 4</span>
    <CheckpointTrigger
      aria-label="Restore to lavender on bench 4"
      tooltip="Keeps this turn and removes the two later messages."
      disabled={restored}
      onClick={restore}
    >
      Restore
    </CheckpointTrigger>
  </Checkpoint>
</TooltipProvider>;
```

Upstream reference: [shadcn/ui AI Elements Checkpoint](https://ui.shadcn.com/docs/ai-elements/radix/checkpoint).

## Assistant dock

**When:** Open an assistant from anywhere in an app. Use it when the assistant is a companion to the page, not a separate page. A pill sits in the bottom corner. It changes shape into a chat panel.

**Structure:** `AssistantDock` → `AssistantDockTrigger` + `AssistantDockPanel`. Put `AssistantDockHeader` (with a title and `AssistantDockClose`) and your conversation parts inside the panel. The trigger shows only while the dock is closed. The panel shows only while it is open. `useAssistantDock()` returns `{ open, setOpen }` inside the dock.

**Props:** `AssistantDock` takes `open`, `defaultOpen`, and `onOpenChange`. `shortcut` toggles the dock. The default is `"mod+j"`, where `mod` is Command or Control. Pass `""` to turn it off. `shortcutLabel` sets the key hint on the pill. The default is a short form such as `⌘J`. Pass `"Ctrl J"` where the Control key applies. `position="fixed"` pins the dock to the window. `position="relative"` fills the nearest positioned parent, for a bounded frame. `AssistantDockTrigger` takes `state` (`"idle"`, `"working"`, `"unread"`, or `"question"`), `labels` (text for each state), and `icon`. `AssistantDockPanel` takes `aria-label`. The default is "Assistant". All parts accept `className` and their element props.

**Motion:** The pill and the panel share one surface through a `layoutId`. The surface moves and resizes on `spring.smooth` (0.28s visual duration, no bounce) in both directions, so a reversal turns around from where it is. The radius goes from 21px (half the 42px pill height) to 20px. A 999px radius would make the growing surface an ellipse. The surface hands over its color in 80ms: the panel starts in the pill's color and the pill starts in the panel's color, so the change reads as one surface. The panel content fades in over 200ms after an 80ms delay. It fades out in `duration.instant` (80ms). The pill content fades in over 180ms after a 100ms delay. It fades out in 60ms. When `state` changes, the new label rises 8px on `spring.smooth` with a `duration.quick` (140ms) fade. The old label leaves upward on `spring.exit` (0.16s) with an 80ms fade. The pill width follows on the same layout spring. The signal dot pulses (1.6s opacity loop) only in the `working` state. A leaving pill or panel is inert until the morph settles.

**Reduced motion:** The shared layout is off. The pill and the panel swap with an opacity fade only: 140ms in and 80ms out. State labels cross-fade without travel. The working dot is static.

**Accessibility:** The pill is a button. Its name is the state text plus "Open chat" and the key hint. It has `aria-keyshortcuts`. The key hint is drawn with CSS, so the visible text matches the accessible name. The panel is a named `section` (a region landmark). The shortcut does nothing while an element with `role="dialog"` or `role="alertdialog"` is open. Escape closes the panel when focus is in it or on the page body. Escape is ignored when another handler prevented it, for example a slash menu. Opening moves focus to the element with `data-autofocus`, else the first text field, else the panel. A panel that is open on first render does not take focus. On touch screens it does not take focus, so the keyboard does not cover the conversation. Closing returns focus to the pill.

**Origin:** A kit component with no upstream.

```tsx
import {
  AssistantDock,
  AssistantDockClose,
  AssistantDockHeader,
  AssistantDockPanel,
  AssistantDockTrigger,
} from "@sift-design/ui/ai/assistant-dock";

<AssistantDock>
  <AssistantDockTrigger state={running ? "working" : "idle"} labels={{ idle: "Ask Larkspur" }} />
  <AssistantDockPanel aria-label="Larkspur assistant">
    <AssistantDockHeader>
      <h2 className="text-[14px] font-semibold">Larkspur assistant</h2>
      <AssistantDockClose />
    </AssistantDockHeader>
    <Conversation>{/* messages */}</Conversation>
    <PromptInput onSubmit={send}>{/* composer */}</PromptInput>
  </AssistantDockPanel>
</AssistantDock>;
```

## Slash menu

**When:** Offer commands in a composer. The menu shows only while the draft is one word that starts with "/" and has no space. For other pickers, use `PromptInputCommand` or the kit `Command`.

**Structure:** `useSlashCommands()` connects a textarea to a command list. Put `SlashMenu` and the composer in one element with `position: relative`. The menu sits on the composer's top edge. Map `matches` to `SlashMenuItem`.

**Props:** `useSlashCommands({ commands, value, onPick, limit, label })` takes the commands (`{ name, description }`), the current draft, and a pick handler. Set the draft in `onPick`, for example to `"/summarize "`. `limit` is 8 by default. `label` names the list. The default is "Commands". The hook returns `open`, `matches`, `activeIndex`, `setActiveIndex`, `pick`, `close`, `textareaProps`, `menuProps`, and `getItemProps(index)`. Spread `textareaProps` on the textarea. If the textarea has its own `onKeyDown`, call both. `SlashMenu` takes `open` and list props. `SlashMenuItem` takes `name`, `description`, `active`, `onSelect`, and `onActivate`.

**Motion:** The menu rises from the composer edge: 6px on `spring.smooth` (0.28s) with a `duration.quick` (140ms) fade. It leaves 4px down on `spring.exit` (0.16s) with an 80ms fade. When the matches change, the menu height springs to the new list height on `spring.smooth`. The active highlight moves between rows on `selectionSpring` through a shared `layoutId`. It has an inline 8px radius, and the list is `isolate`.

**Reduced motion:** The menu fades in 140ms and out in 80ms, with no travel. Height and highlight changes are immediate.

**Accessibility:** The list is a `listbox` and the rows are `option` elements. Focus stays in the textarea. The textarea gets `aria-autocomplete="list"`, plus `aria-controls` and `aria-activedescendant` while the menu is open. The textarea has no `combobox` role, because that role is not allowed on a textarea. ArrowDown and ArrowUp move and wrap. Tab or Enter picks. Enter sends instead when the draft already is the full active command. Escape closes the menu and prevents the event, so an open dock stays open. A click or tap picks a row without taking focus from the textarea. The active row scrolls into view. This works with `PromptInputTextarea`, which runs your `onKeyDown` first and skips its own submit when the event is prevented.

**Origin:** A kit component with no upstream.

```tsx
import { SlashMenu, SlashMenuItem, useSlashCommands } from "@sift-design/ui/ai/slash-menu";

const [draft, setDraft] = useState("");
const slash = useSlashCommands({ commands, value: draft, onPick: (c) => setDraft(`/${c.name} `) });

<div className="relative">
  <SlashMenu {...slash.menuProps}>
    {slash.matches.map((c, i) => (
      <SlashMenuItem key={c.name} {...slash.getItemProps(i)} />
    ))}
  </SlashMenu>
  <PromptInput onSubmit={send}>
    <PromptInputTextarea value={draft} onChange={(e) => setDraft(e.currentTarget.value)} {...slash.textareaProps} />
  </PromptInput>
</div>;
```

## Conversation notice

**When:** Show a line in a conversation that is not a message. Examples are a new conversation, a limit that is near, or a reply that failed. Use the Tool or Confirmation parts for tool calls and approvals.

**Structure:** `ConversationNotice` holds an icon and the text. Put `ConversationNoticeDetail` inside it, after the text, to keep the exact provider message.

**Props:** `ConversationNotice` takes `tone`: `"info"` (default), `"warning"`, or `"error"`. `icon` replaces the tone icon. `ConversationNoticeDetail` takes the kit `Collapsible` props (`open`, `defaultOpen`, `onOpenChange`) and `label`. The default label is "Details". Its children show in mono type. Both parts accept `className` and their element props.

**Motion:** The notice itself does not animate. Let the conversation handle its arrival. The details use the kit disclosure. Height opens on `spring.smooth` (0.28s) and closes on `spring.exit` (0.16s). Opacity enters in 140ms and exits in 80ms. The chevron turns 90° with `--spring-smooth-duration` and `--spring-smooth`.

**Reduced motion:** The details height and the chevron change at once. The short fade stays.

**Accessibility:** Error notices use `role="alert"`. Info and warning notices have no role, because the conversation log already announces new content. Pass `role` to change this. Each tone has its own icon, so color is not the only signal. Info and warning text is muted; the warning color is on the icon only. Error text uses the danger color on a light danger tint. The icon is hidden from assistive technology. The details trigger is a button with expanded state.

**Origin:** A kit component with no upstream.

```tsx
import { ConversationNotice, ConversationNoticeDetail } from "@sift-design/ui/ai/notice";

<ConversationNotice>Started a new conversation. Earlier messages are not sent.</ConversationNotice>
<ConversationNotice tone="error">
  The assistant could not reply. Try again in a minute.
  <ConversationNoticeDetail>429 Too Many Requests: rate limit reached. Retry after 60 seconds.</ConversationNoticeDetail>
</ConversationNotice>;
```

## Action card

**When:** Show what an assistant did to records in an app. Use it for a create, update, move, comment, merge or delete. Use the `"read"` emphasis for a search or a lookup that changed nothing.

**Structure:** `ActionCard` → `ActionCardHeader`, then body parts, then `ActionCardDetails`. The body parts are `ActionCardRecords` (with `ActionCardRecord` children), `ActionCardChanges`, `ActionCardQuote`, `ActionCardError` and `ActionCardLink`. Body parts indent 22px, so they line up with the verb. In a `"read"` card, the header is one row button. Put `ActionCardRecords` inside `ActionCardDetails`. `ActionCardStatusMark` and `useActionCard()` are also exported.

**Props:** `ActionCard` takes `status` (`"running"`, `"done"` or `"error"`, default `"done"`) and `emphasis` (`"change"` or `"read"`, default `"change"`). It also accepts the kit `Collapsible` props `open`, `defaultOpen` and `onOpenChange`. `ActionCardHeader` takes `icon`, `verb`, an optional `detail`, `detailsToggle` (default `true`) and `detailsLabel` (default "Call and output"). `ActionCardRecords` takes `limit`. The default limit is 12 in a `"read"` card, and the rest show as "and N more". `ActionCardRecord` takes `icon`, `title`, `done`, `status`, `statusColor` (any CSS color), `state`, `onOpen` and `openLabel`. With `onOpen` the record is a button. Without it, the record is static. `ActionCardChanges` takes `changes`, an array of short phrases. `ActionCardLink` defaults to the text "Open in history". `ActionCardDetails` takes optional `call` and `output` strings and shows them as code. All parts accept their element props.

**Motion:** While the action runs, the verb shimmers with the kit `Shimmer`, and a spinner turns once every 700ms. The spinner stops when the status changes. Records, changes, quotes, errors and links wait while the action runs. When it ends, each part opens its height on `spring.smooth` (0.28s) and lifts 4px into place. The status mark swaps in place: the new icon pops in from a scale of 0.8 on `spring.snappy` (0.2s). The old icon leaves on `spring.exit` (0.16s) with an 80ms fade. On an error, the action icon swaps to a warning icon in the same way. The details open on `spring.smooth` and close on `spring.exit`, through the kit `Collapsible`. The chevron turns 90° on `--spring-smooth`. When a record's `done` changes, the kit strike draws across its title or pulls back. A card that is already done on first render does not animate.

**Reduced motion:** The shimmer becomes static muted text. The spinner stops. Heights change at once, and only a 140ms fade remains. Icon swaps cross-fade without scale.

**Accessibility:** The card is a `section` named by its verb. The status has a polite `role="status"` with the words "Running", "Done" or "Failed". The details toggle is a button with an accessible name and expanded state. A record button reads "Open", then its visible text. Body parts are inert while the action runs. `ActionCardError` uses `role="alert"`.

**Origin:** A kit component with no upstream.

```tsx
import {
  ActionCard,
  ActionCardChanges,
  ActionCardDetails,
  ActionCardHeader,
  ActionCardRecord,
  ActionCardRecords,
} from "@sift-design/ui/ai/action-card";
import { IconArrowsMove, IconSeedling } from "@tabler/icons-react";

<ActionCard status={running ? "running" : "done"}>
  <ActionCardHeader icon={<IconArrowsMove />} verb="Moved 3 seed trays to Germinating" />
  <ActionCardRecords>
    {trays.map((tray) => (
      <ActionCardRecord
        key={tray.id}
        icon={<IconSeedling />}
        title={tray.title}
        status="Germinating"
        statusColor="var(--cat-6)"
        onOpen={() => openRecord(tray.id)}
      />
    ))}
  </ActionCardRecords>
  <ActionCardChanges changes={["Moved to Germinating", "Heat mat on"]} />
  <ActionCardDetails call={call} output={output} />
</ActionCard>;
```

## Agent review

**When:** Mark a record that an assistant or automation changed and a person has not reviewed. Show one line in the record that says who changed what, so the person can accept or undo it.

**Structure:** `AgentBadge` is a small "AI" mark for a list row or a title. `AgentReview` is one quiet line: the mark, "who" plus "what" plus an optional reason, an undo slot and a "Looks good" button.

**Props:** `AgentBadge` takes `label`, the text for screen readers and the tooltip. `children` replaces the visible "AI". `AgentReview` takes `actor`, `change`, an optional `reason` and an optional `undo` node. It takes `onReviewed`, which can return a promise. While the promise runs, the button shows a busy state. If it rejects, the line shows the error message. `open` (default `true`) keeps the line on screen. Set it to `false` after a review or an undo. `reviewLabel` defaults to "Looks good". `badgeLabel` names the mark in the line. Put space below the line with a margin in `className`, so the space collapses with the line.

**Motion:** When `open` turns false, the line collapses its height on `spring.exit` (0.16s) and fades in 140ms. Content below moves up with it. A line that opens later grows on `spring.smooth` (0.28s). Inside a kit `Collapsible`, the line only fades, in 80ms, and the disclosure closes the space in one motion. This prevents the disclosure from trailing behind the line. A line that is open on first render does not animate. An error opens its own height on `spring.smooth`. `AgentBadge` enters from a scale of 0.8 on `spring.snappy`. Inside `AnimatePresence`, it leaves to a scale of 0.8 on `spring.exit` with a 140ms fade.

**Reduced motion:** The height changes at once after an 80ms fade. The badge only fades.

**Accessibility:** The badge has visible "AI" text that is hidden from screen readers, and a full sentence in `sr-only` text. The review button is a real button with `aria-busy` while it runs. Errors use `role="alert"`. Give the undo control an accessible name, such as "Undo this change".

**Origin:** A kit component with no upstream.

```tsx
import { AgentBadge, AgentReview } from "@sift-design/ui/ai/agent-review";
import { AnimatePresence } from "motion/react";

<AnimatePresence initial={false}>
  {record.unreviewed && (
    <AgentBadge key="ai" label="The assistant changed the status. Open the record to review it." />
  )}
</AnimatePresence>;

<AgentReview
  open={record.unreviewed}
  className="mb-4"
  actor="The assistant"
  change="moved this to Germinating"
  reason="John Smith reported shoots in 8 of 12 cells this morning."
  undo={<UndoButton />}
  onReviewed={() => markReviewed(record.id)}
/>;
```

## Activity log

**When:** Show a record's history, newest first. Show who changed it, what changed and why. Include comments, changes from people, and changes from an assistant, an automation or an agent.

**Structure:** `ActivityLog` is an `ol`. Each `ActivityEntry` is an `li` with an avatar, the actor name, a summary or a neutral "Comment" pill, a `<time>`, change pills, a reason or a comment note, and an optional undo slot. `ActivityAvatar` and `formatActivityTime(at, now)` are also exported.

**Props:** `ActivityEntry` takes `actor` and `actorKind`. `actorKind` is `"person"` (an initial), `"assistant"` (a sparkle mark), `"automation"` (a clock) or `"agent"` (a robot). The default is `"person"`. `at` is a date or an ISO string. It becomes the `dateTime` of the `<time>` element. `timeLabel` replaces the visible time, and `now` fixes the clock for relative times. `changes` is an array of short phrases. `maxChanges` (default 6) limits the pills, and the rest show as "+N more". `reason` shows under the pills. `comment` makes the entry a comment and shows the text in a note. `undo` takes a control. Give each entry a stable `key`. `formatActivityTime` returns "Just now", "12 min ago", "Today, 21:57", "Yesterday, 09:10" or "3 Nov, 21:57".

**Motion:** Entries on first render do not animate. A new entry opens its height on `reflowTransition` (`spring.smooth`, 0.28s), so older entries move down with it and the list grows without a jump. Its content arrives with `arrivalMotion`: from 6px above at a scale of 0.98, on `spring.smooth`. A removed entry fades and scales to 0.98 in 140ms, then its height closes on `spring.exit` (0.16s). The time and the undo control share one slot, so every time lines up on the right edge. On a pointer device, the time fades out and the undo control fades in over 140ms when the entry is hovered or focused. On a touch screen, both show side by side.

**Reduced motion:** Heights change at once. The new entry fades in over 140ms with no travel or scale.

**Accessibility:** The list has the name "Activity". Pass `aria-label` to name the record. Each time is a `<time>` element with a full date and time in its `title`. Change pills are a list named "Changes". On touch screens, the undo control is always visible. With the keyboard, it shows when it has focus. Give it an accessible name.

**Origin:** A kit component with no upstream.

```tsx
import { ActivityEntry, ActivityLog } from "@sift-design/ui/ai/activity-log";

<ActivityLog aria-label="Bench 4 irrigation activity">
  {history.map((entry) => (
    <ActivityEntry
      key={entry.id}
      actor={entry.actor}
      actorKind={entry.actorKind}
      at={entry.at}
      changes={entry.changes}
      reason={entry.reason}
      comment={entry.comment}
    />
  ))}
</ActivityLog>;
```

## Agent

**When:** Show work the assistant hands to a subagent, as one line in the reply. Open it for the task, the tool calls and the result. Also use it to list the tools a subagent may call, with their schemas.

**Structure:** `Agent` is a Trace with one collapsible line. `AgentHeader` is the line. `AgentContent` holds `AgentInstructions`, `AgentTools` and `AgentOutput`. Put the run's tool calls inside `AgentTools` as compact `Tool` parts, or list tool definitions with `AgentTool`.

**Props:**

- `Agent`: `open`, `defaultOpen` and `onOpenChange`.
- `AgentHeader`: `name` and `model` (a Badge). `state` and `preliminary` come from the subagent's tool part. `durationMs` shows after the run ends. `summary` shows under the closed line while the run is active, such as the current step and "2/4".

| Part state | Line |
| --- | --- |
| None | Ran … |
| `input-streaming`, `input-available`, or `preliminary` output | Running …, shimmer, spinner |
| `approval-requested` | Needs approval to run …, lock in warning color |
| `output-available` | Ran …, robot icon |
| `output-error` | Failed to run …, danger color, alert icon |
| `output-denied` | Denied …, ban icon |

- `AgentInstructions`: the task as a string.
- `AgentTools`: kit Accordion props. It honors `type`, `value`, `defaultValue`, `onValueChange`, `collapsible`, `disabled`, `orientation` and `dir`.
- `AgentTool`: `tool` (an AI SDK tool) and `value`. It opens to the input schema. It follows the `AgentTools` state.
- `AgentOutput`: `schema`, a TypeScript type as a string.

**Motion:** Details open on the kit Collapsible spring. The summary line grows in on `spring.smooth` and leaves on `spring.exit` when the run ends or opens. The prefix ("Running" to "Ran") fades in and the line slides to its new width. The shimmer and spinner run only while the subagent is active.

**Reduced motion:** Heights and widths change at once. Words and icons keep short fades. The spinner stops.

**Accessibility:** Lines are real buttons with `aria-expanded`. A polite live region reads the run status, and the summary is a polite live region while it shows. In `AgentTools`, the arrow keys, Home and End move between tools. A single, non-collapsible list marks its open tool `aria-disabled`. Schemas are keyboard-scrollable code regions with named copy buttons.

**Changes from upstream:** This is the Subagent pattern under the earlier Agent names. Added: run state, `preliminary`, `durationMs`, `summary`, and open state on `Agent`. `AgentTools` keeps the accordion props of the earlier API and honors them. `AgentTool` opens to its schema in a small Code Block.

```tsx
import { Agent, AgentContent, AgentHeader, AgentInstructions, AgentTools } from "@sift-design/ui/ai/agent";

<Agent>
  <AgentHeader
    name="Market prep"
    model="Quarry Swift"
    state={part.state}
    preliminary={part.preliminary}
    summary="Counting stock on the retail benches 2/4"
  />
  <AgentContent>
    <AgentInstructions>Check the Saturday orders against the stock on the retail benches.</AgentInstructions>
    <AgentTools type="multiple">{nestedToolCalls}</AgentTools>
  </AgentContent>
</Agent>;
```

Upstream reference: [shadcn/ui AI Elements Subagent](https://ui.shadcn.com/docs/ai-elements/radix/subagent).

## Sandbox

**When:** Show code, output, and files for a tool run. The component displays state; it does not execute code.

**Structure:** `Sandbox` → `SandboxHeader` + `SandboxContent` → `SandboxTabs`. Place `SandboxTabsList` inside `SandboxTabsBar`. Pair each `SandboxTabsTrigger` with a `SandboxTabContent` using the same `value`.

**Props:** `Sandbox` accepts collapsible props and opens by default. `SandboxHeader` takes `title`, required `state: ToolUIPart["state"]`, and `className`. `SandboxTabs` accepts controlled `value` and `onValueChange`, or `defaultValue`. Tab parts retain kit props. Status labels come from the shared tool status badge.

**Motion:** Disclosure uses `spring.smooth` (0.28 seconds) in and `spring.exit` (0.16 seconds) out. Opacity uses `duration.quick` (140ms) in and `duration.instant` (80ms) out. The tab indicator uses `selectionSpring` (stiffness 700, damping 48, mass 0.6). Panels enter by 6px with `spring.smooth` and leave by 4px with `spring.exit`. The chevron uses matching CSS spring curves.

**Reduced motion:** Disclosure height changes immediately. The indicator does not travel. Panels retain short fades without horizontal movement. The chevron stays still.

**Accessibility:** The header is a button with expanded state and a visible focus ring. Tool status changes use a polite live region. Tabs retain arrow-key navigation and panel relationships. Give the tab list a descriptive accessible name.

**Changes from upstream:**

- Uses the kit line tabs with their shared selection motion.
- Removes duplicate entrance animations from the disclosure content.
- Uses semantic colors, local icons, and a fallback title.

```tsx
import {
  Sandbox,
  SandboxHeader,
  SandboxContent,
  SandboxTabs,
  SandboxTabsBar,
  SandboxTabsList,
  SandboxTabsTrigger,
  SandboxTabContent,
} from "@sift-design/ui/ai/sandbox";

<Sandbox>
  <SandboxHeader title="bench-report.ts" state="output-available" />
  <SandboxContent>
    <SandboxTabs defaultValue="output">
      <SandboxTabsBar>
        <SandboxTabsList aria-label="Bench report views">
          <SandboxTabsTrigger value="output">Output</SandboxTabsTrigger>
          <SandboxTabsTrigger value="files">Files</SandboxTabsTrigger>
        </SandboxTabsList>
      </SandboxTabsBar>
      <SandboxTabContent value="output">180 pots remain.</SandboxTabContent>
      <SandboxTabContent value="files">bench-report.ts</SandboxTabContent>
    </SandboxTabs>
  </SandboxContent>
</Sandbox>;
```

Upstream reference: [AI SDK Elements Sandbox](https://elements.ai-sdk.dev/components/sandbox). shadcn/ui did not rebuild this element.

## JSX preview

**When:** Preview trusted JSX text during streaming. JSX is a syntax for describing interface elements. Use an explicit component list for generated content.

**Structure:** `JSXPreview` → `JSXPreviewContent` + `JSXPreviewError`. `useJSXPreview` exposes source, processed source, streaming state, error state, components, bindings, and state setters.

**Props:** `JSXPreview` requires `jsx`. It accepts `isStreaming`, `components`, `bindings`, and `onError`. Added `componentsOnly` defaults to `false`; `allowUnknownElements` defaults to `true`. Set them to `true` and `false`, respectively, to restrict rendered elements. `JSXPreviewContent` accepts div props without children. `JSXPreviewError` accepts normal children or an error render function.

**Motion:** Stream updates do not animate individual text fragments or replay existing content. Error feedback fades in with `duration.quick` (140ms). The demo output feedback uses the same token.

**Reduced motion:** Error feedback uses `duration.instant` (80ms). No travel, scale, or looping effects are added.

**Accessibility:** Errors use `role="alert"`. Keep streaming announcements in a separate, concise status region. Supplied components must provide their own accessible structure and controls.

**Changes from upstream:**

- Replaces the error icon and uses semantic error colors.
- Defers parser error state updates until commit to avoid updates during child rendering.
- Adds parser element restrictions without changing upstream defaults.
- Handles quoted attributes, dotted tag names, and void tags when completing streamed markup.
- Clears errors when streaming ends, even if the source string is unchanged.

Streaming closes complete opening tags and omits a trailing incomplete tag. Invalid partial expressions fall back to the last valid preview. Completion is best effort, not a full JSX repair system. Invalid final source reports an error.

This parser is not a security sandbox. Use trusted source and trusted components. Bindings can expose capabilities. Restrict elements, omit unnecessary bindings, and make wrapper components discard untrusted attributes. Do not use this component to isolate hostile code.

```tsx
import { JSXPreview, JSXPreviewContent, JSXPreviewError } from "@sift-design/ui/ai/jsx-preview";
import type { ReactNode } from "react";

const components = {
  BenchText: ({ children }: { children?: ReactNode }) => <p>{children}</p>,
};

<JSXPreview
  jsx="<BenchText>24 herb trays remain."
  isStreaming
  components={components}
  componentsOnly
  allowUnknownElements={false}
>
  <JSXPreviewContent />
  <JSXPreviewError>Preview could not render. Check the closing tags, then try again.</JSXPreviewError>
</JSXPreview>;
```

Upstream reference: [AI SDK Elements JSX Preview](https://elements.ai-sdk.dev/components/jsx-preview). shadcn/ui did not rebuild this element.

## Terminal

**When:** Show a command the agent runs and its output. Use it for builds, checks and scripts. Use Tool for a call with structured input and output.

**Structure:** `Terminal` is a Trace with one collapsible line. `TerminalHeader` is the line: `TerminalTitle` is the toggle, and `TerminalStatus` and `TerminalActions` sit after it. `TerminalContent` opens below the line and shows the output in a small kit Code Block. `TerminalCopyButton` and `TerminalClearButton` go in the actions. With no children, `Terminal` renders all of these.

**Props:**

- `Terminal`: `output` (a string, with ANSI color codes or not), `isStreaming`, `autoScroll` (default `true`) and `onClear`.
- Kit additions on `Terminal`: `command`, `exitCode`, `open`, `defaultOpen` (default `false`) and `onOpenChange`.
- With a `command`, the title is a sentence. It reads "Running larkspur test" while output streams and "Ran larkspur test" after. When `exitCode` is not 0, it reads "larkspur test exited with code 1". Without a command, it reads "Terminal". Children replace the words.
- The output opens when the first output of a run arrives. If the reader opens or closes it during the run, their choice stays.
- `TerminalStatus` shows "Running" only while `isStreaming` is true. Children replace the word.
- `TerminalCopyButton`: `onCopy`, `onError` and `timeout` (default 2000 ms). It copies the output without ANSI codes.
- `TerminalClearButton` renders only when `Terminal` has `onClear`.
- `TerminalContent`: `className` goes on the Code Block content, so `max-h-96` sets the height. Children replace the output.
- ANSI foreground colors 30–37 and 90–97, bold, dim, italic and underline map to theme colors. Other codes are removed.

**Motion:** Output does not animate line by line. New lines appear at once. The output area grows on the kit Collapsible spring up to its maximum height, then scrolls. It stays on the newest line unless the reader scrolls up, and it follows again when they scroll back down. The title shimmers only while the command runs. "Running" fades in over 140 ms and leaves when the command ends. The output opens and closes on the kit Collapsible spring.

**Reduced motion:** The shimmer stops, and the chevron turns at once. Height changes at once. "Running" keeps its short fade.

**Accessibility:** The title is a real button with `aria-expanded`. The output is a scroll region named "Terminal output" that the keyboard can reach. "Running" is a status. A failed command has the error color and the words "exited with code 1", not only color. Copy and Clear have names. "Output copied" is announced. Closed output is inert.

**Changes from upstream:** Upstream is a dark card with a header bar. The kit renders it as a Trace line that opens to a small Code Block, like Tool. Added: `command`, `exitCode`, `open`, `defaultOpen` and `onOpenChange`. Status is a word, not a dot. The blinking cursor is removed.

```tsx
import {
  Terminal,
  TerminalActions,
  TerminalClearButton,
  TerminalContent,
  TerminalCopyButton,
  TerminalHeader,
  TerminalStatus,
  TerminalTitle,
} from "@sift-design/ui/ai/terminal";

<Terminal command="larkspur schedule check" output={output} isStreaming={running} exitCode={exitCode} onClear={clear}>
  <TerminalHeader>
    <TerminalTitle />
    <TerminalStatus />
    <TerminalActions>
      <TerminalCopyButton />
      <TerminalClearButton />
    </TerminalActions>
  </TerminalHeader>
  <TerminalContent />
</Terminal>;
```

Upstream reference: [shadcn/ui AI Elements Terminal](https://ui.shadcn.com/docs/ai-elements/radix/terminal).

## Stack trace

**When:** Show a JavaScript error and its call stack, for example from a failed tool call or test. Use Test results for a full test run.

**Structure:** `StackTrace` is a Trace with one collapsible line. `StackTraceHeader` is the line. `StackTraceError` is its title, with `StackTraceErrorType` and `StackTraceErrorMessage`. `StackTraceActions` sit after the toggle and hold `StackTraceCopyButton`. `StackTraceContent` opens below the line in a small kit Code Block. It shows the first line of the error, then `StackTraceFrames`. With no children, `StackTrace` renders all of these.

**Props:**

- `StackTrace`: `trace` (the error text), `open`, `defaultOpen`, `onOpenChange` and `onFilePathClick(path, line, column)`.
- The title reads "Failed: TypeError: Cannot read properties of undefined". Children replace the words.
- `StackTraceContent`: `maxHeight` (default 400 px). Longer frames scroll.
- `StackTraceFrames`: `showInternalFrames` (default `true`). When it is `false`, a line counts the hidden frames.
- `StackTraceCopyButton`: `onCopy`, `onError` and `timeout` (default 2000 ms). It copies the full trace.
- `StackTraceExpandButton` stays for old code and renders nothing. The line itself is the toggle.

**Motion:** The frames open and close on the kit Collapsible spring. The chevron turns on `spring.snappy`. A second click mid-motion turns the motion around from where it is.

**Reduced motion:** Height changes at once, and the content fades. The chevron turns at once.

**Accessibility:** The line is a real button with `aria-expanded`. The error has an icon, the word "Failed" and the error color. Your frames use the body color. Internal frames, such as dependency (`node_modules`) and runtime frames, are quieter. With `onFilePathClick`, each path is a button, such as "src/irrigation/zone-4-schedule.ts:14:26". Paths break after a slash, not in a name. A long stack is a scroll region named "Stack frames". "Stack trace copied" is announced. Closed frames are inert.

**Changes from upstream:** Upstream is a card with a header bar and a separate expand button. The kit renders it as a Trace line that opens to a small Code Block, like Tool. The whole line is the toggle, so `StackTraceExpandButton` renders nothing. Frames use a hanging indent. A header `asChild` is ignored.

```tsx
import {
  StackTrace,
  StackTraceActions,
  StackTraceContent,
  StackTraceCopyButton,
  StackTraceError,
  StackTraceErrorMessage,
  StackTraceErrorType,
  StackTraceFrames,
  StackTraceHeader,
} from "@sift-design/ui/ai/stack-trace";

<StackTrace trace={error.stack} defaultOpen onFilePathClick={(path, line) => openFile(path, line)}>
  <StackTraceHeader>
    <StackTraceError>
      <StackTraceErrorType />
      <StackTraceErrorMessage />
    </StackTraceError>
    <StackTraceActions>
      <StackTraceCopyButton />
    </StackTraceActions>
  </StackTraceHeader>
  <StackTraceContent>
    <StackTraceFrames showInternalFrames={false} />
  </StackTraceContent>
</StackTrace>;
```

Upstream reference: [shadcn/ui AI Elements Stack Trace](https://ui.shadcn.com/docs/ai-elements/radix/stack-trace).

## Test results

**When:** Show a test run: the counts, each test file and each case. Use Stack trace for one error on its own.

**Structure:** `TestResults` is a Trace with one collapsible line. `TestResultsHeader` is the line, with `TestResultsSummary` and `TestResultsDuration`. `TestResultsContent` opens below it and holds `TestResultsProgress` and one `TestSuite` per file. `TestSuite` is a collapsible line. `TestSuiteName` is the line, and a `TestSuiteStats` child of the suite moves into it, after the path. `TestSuiteContent` holds one `Test` per case. A `Test` with a `TestError` is a collapsible line too. The error opens in a small kit Code Block, with `TestErrorMessage` and `TestErrorStack`. With no children, `TestResults` renders the line with the summary and duration.

**Props:**

- `TestResults`: `summary` (`passed`, `failed`, `skipped`, `total` and `duration` in ms).
- Kit additions on `TestResults`: `isRunning`, `open`, `defaultOpen` and `onOpenChange`. The run starts open when a test failed.
- The summary reads "Ran 8 tests: 6 passed, 1 failed, 1 skipped". It reads "Running" while `isRunning` is true.
- `TestResultsProgress` shows a bar and the text "8/8 completed" and "75% passed".
- `TestSuite`: `name`, `status`, `open`, `defaultOpen` and `onOpenChange`. A suite with status `"failed"` starts open. `TestSuiteName` shows the `name` unless it has children.
- `TestSuiteStats`: `passed`, `failed` and `skipped`. Without it, the suite line shows its status word.
- `Test`: `name`, `status` and `duration` in ms. Kit addition: `defaultOpen`. A failed test with an error starts open.
- Status is `"passed"`, `"failed"`, `"skipped"` or `"running"`.

**Motion:** The run, each suite and each failing case open and close on the kit Collapsible spring. While a run streams in, new suites and cases appear at once, and the run grows on the same spring. The bar segments grow on the smooth spring. The summary line shimmers only while `isRunning` is true.

**Reduced motion:** The shimmer stops, and chevrons turn at once. Height changes at once, and the bar segments do not animate.

**Accessibility:** Each line is a real button with `aria-expanded`. Every status has an icon and a word: Passed, Failed, Skipped or Running. Only failures use the danger color. Counts, durations and paths are mono with tabular figures. The bar is an image with a label, such as "6 passed, 1 failed, 1 skipped, 0 not run, of 8 tests". Closed content is inert.

**Changes from upstream:** Upstream is a card with badges and an always-open list. The kit renders each level as a Trace line, like Tool. Failures open by default. Added: `isRunning`, `open`, `defaultOpen` and `onOpenChange` on `TestResults`, and `defaultOpen` on `Test`. The error shows in a small Code Block.

```tsx
import {
  Test,
  TestError,
  TestErrorMessage,
  TestErrorStack,
  TestResults,
  TestResultsContent,
  TestResultsDuration,
  TestResultsHeader,
  TestResultsProgress,
  TestResultsSummary,
  TestSuite,
  TestSuiteContent,
  TestSuiteName,
  TestSuiteStats,
} from "@sift-design/ui/ai/test-results";

<TestResults summary={{ passed: 6, failed: 1, skipped: 1, total: 8, duration: 349 }}>
  <TestResultsHeader>
    <TestResultsSummary />
    <TestResultsDuration />
  </TestResultsHeader>
  <TestResultsContent>
    <TestResultsProgress />
    <TestSuite name="tests/zone-4-schedule.test.ts" status="failed">
      <TestSuiteName />
      <TestSuiteStats passed={3} failed={1} />
      <TestSuiteContent>
        <Test name="closes valve 4 after a rain delay" status="failed" duration={113}>
          <TestError>
            <TestErrorMessage>TypeError: Cannot read properties of undefined (reading 'opensAt')</TestErrorMessage>
            <TestErrorStack>at nextCloseTime (src/irrigation/zone-4-schedule.ts:14:26)</TestErrorStack>
          </TestError>
        </Test>
      </TestSuiteContent>
    </TestSuite>
  </TestResultsContent>
</TestResults>;
```

Upstream reference: [shadcn/ui AI Elements Test Results](https://ui.shadcn.com/docs/ai-elements/radix/test-results).

## File tree

**When:** Show files by folder, such as the files a change touched. Let the reader open folders and choose a file. Use Commit for a flat list of changed files.

**Structure:** `FileTree` is the tree. `FileTreeFolder` is a row that opens to its children, and `FileTreeFile` is a row. Each row is a ghost Button and a tree item. `FileTreeIcon` and `FileTreeName` build a custom row. `FileTreeActions` sit after a file's row, not in it.

**Props:**

- `FileTree`: `expanded`, `defaultExpanded` and `onExpandedChange` (a `Set` of folder paths), and `selectedPath` and `onSelect(path)`.
- `FileTreeFolder`: `path` and `name`. `className` goes on the folder. Other props go on its row.
- `FileTreeFile`: `path`, `name` and `icon`. Children replace the row content, for example a status icon and a diff size. `FileTreeActions` children render after the row.
- A click on a folder opens or closes it and calls `onSelect`. Your `onSelect` can choose to select files only.

**Motion:** A folder opens on the kit Collapsible spring and closes on the exit spring. Its content fades. The chevron turns on `spring.snappy`. The selection wash moves between rows on `selectionSpring`, under the text of each row it passes. A second click mid-motion turns the motion around from where it is. Rows keep the pressed wash but do not scale.

**Reduced motion:** Folders open and close at once. The selection moves without motion, and the chevron turns at once.

**Accessibility:** The tree uses `role="tree"`, rows use `role="treeitem"` with `aria-level`, and folders have `aria-expanded`. Selection uses `aria-selected`. One row is in the Tab order. Up and Down move between visible rows. Right opens a folder or moves into it. Left closes a folder or moves to its parent. Home and End jump. Enter and Space select, and on a folder they also open or close it. The focus ring is inside the row. Closed folders are inert. Give the tree an `aria-label` that names the files, such as "Files changed in commit 3f9c2a7".

**Changes from upstream:** As upstream, a folder is a Collapsible and each row is a ghost Button with `size="sm"`. The kit row is also the tree item, so a folder's name is only its own name. The folder body uses the kit Collapsible springs but is drawn in the tree. The kit body marks an open body `aria-hidden="false"`, and a tree does not allow that. There is no card, so the tree fits in a panel or a sheet. The selection wash moves between rows.

```tsx
import { FileTree, FileTreeFile, FileTreeFolder } from "@sift-design/ui/ai/file-tree";

<FileTree
  aria-label="Files changed in commit 3f9c2a7"
  defaultExpanded={new Set(["src", "src/irrigation"])}
  selectedPath={selected}
  onSelect={setSelected}
>
  <FileTreeFolder path="src" name="src">
    <FileTreeFolder path="src/irrigation" name="irrigation">
      <FileTreeFile path="src/irrigation/valve-timing.ts" name="valve-timing.ts" />
      <FileTreeFile path="src/irrigation/zone-4-schedule.ts" name="zone-4-schedule.ts" />
    </FileTreeFolder>
  </FileTreeFolder>
</FileTree>;
```

Upstream reference: [shadcn/ui AI Elements File Tree](https://ui.shadcn.com/docs/ai-elements/radix/file-tree).

## Schema display

**When:** Explain an application programming interface (API) endpoint before a person creates a request.

**Structure:** `SchemaDisplay` supplies context and a default endpoint view. It contains `SchemaDisplayHeader`, `SchemaDisplayMethod`, `SchemaDisplayPath`, `SchemaDisplayDescription`, and `SchemaDisplayContent`. `SchemaDisplayParameters`, `SchemaDisplayRequest`, and `SchemaDisplayResponse` are collapsible sections. `SchemaDisplayParameter` and recursive `SchemaDisplayProperty` render fields. `SchemaDisplayBody` groups custom content. `SchemaDisplayExample` contains preformatted examples.

**Props:** `method` accepts GET, POST, PUT, PATCH, or DELETE. `path` highlights brace-delimited parameters. Optional `description`, `parameters`, `requestBody`, and `responseBody` populate the default view. Parameters support `name`, `type`, `required`, `description`, and `location`. Properties also support nested `properties` and array `items`. Custom children replace default sections. Section props include `open`, `defaultOpen`, and `onOpenChange` from the kit `Collapsible`.

**Motion:** Sections use measured height with `spring.smooth` (280ms visual duration) on opening and `spring.exit` (160ms) on closing. Opening opacity uses `duration.quick` (140ms); closing opacity uses `duration.instant` (80ms). Chevrons use `--spring-snappy` and its duration. Nested properties start expanded at depths zero and one. Static endpoint content has no entrance animation.

**Reduced motion:** Height updates immediately. Chevrons update without rotation animation. Short disclosure fades remain.

**Accessibility:** Section triggers are real buttons with expanded state and visible focus. Closed content is inert. Method labels identify each operation without color alone. Required fields have text labels. Paths render as text, not HTML. Long paths and field descriptions wrap on narrow screens.

**Changes from upstream:**

- Replaced method colors with status and accent tokens.
- Replaced icons and added kit disclosure motion.
- Removed HTML injection from path rendering; custom children remain valid elements.
- Added wrapping and bounded indentation for nested fields.

```tsx
import { SchemaDisplay } from "@sift-design/ui/ai/schema-display";

<SchemaDisplay
  method="POST"
  path="/api/tasks"
  description="Create a task for a greenhouse grower."
  requestBody={[
    { name: "title", type: "string", required: true },
    {
      name: "assignment",
      type: "object",
      properties: [{ name: "benchId", type: "string", required: true }],
    },
  ]}
  responseBody={[{ name: "id", type: "string" }]}
/>;
```

Upstream reference: [AI SDK Elements Schema Display](https://elements.ai-sdk.dev/components/schema-display). shadcn/ui did not rebuild this element.

## Environment variables

**When:** Show connection settings while keeping values visually hidden by default.

**Structure:** `EnvironmentVariables` owns visibility. `EnvironmentVariablesHeader` contains `EnvironmentVariablesTitle` and `EnvironmentVariablesToggle`. `EnvironmentVariablesContent` contains `EnvironmentVariable` rows. Compose rows with `EnvironmentVariableGroup`, `EnvironmentVariableName`, `EnvironmentVariableValue`, `EnvironmentVariableRequired`, and `EnvironmentVariableCopyButton`.

**Props:** The root accepts controlled `showValues`, initial `defaultShowValues`, and `onShowValuesChange`. A row requires `name` and `value`. Its default children display both. Add a copy button and required badge through custom children. Copy accepts `copyFormat="name" | "value" | "export"`, `timeout` (2000ms default), `onCopy`, and `onError`. Copy always uses the actual value, even when hidden. Hidden values use at most 20 masking characters.

**Motion:** The copy icon swaps in place through the shared `CopyStateIcon`: the check pops in on `spring.lively`, the return to the copy icon settles on `spring.snappy`, and the old icon leaves on `spring.exit` with an 80ms fade. Nothing animates on first render. Eye icons swap with `spring.snappy` (200ms visual duration, 0.12 bounce). Opacity uses `duration.instant` (80ms). Exiting icons use `spring.exit` (160ms visual duration, no bounce). The kit switch supplies its own state motion. Value text updates immediately without a reveal animation.

**Reduced motion:** Icons only fade for 80ms. They do not rotate or scale. Values remain available without waiting for motion.

**Accessibility:** The visibility switch has an accessible name. Copy buttons include the variable name. A status region announces copy success or failure. Hidden values have the accessible label “Value hidden”. Required badges use text. Focus remains on the active control during icon changes.

**Changes from upstream:**

- Replaced icons and fixed styling with kit components and semantic colors.
- Added spring icon swaps, copy names, and live status feedback.
- Cleared previous confirmation timers on repeat copies and cleaned them up on unmount.
- Shell export formatting now quotes apostrophes and preserves literal value characters.

Masking is a display feature, not a security boundary. Values remain in application memory. Do not send private credentials to an untrusted client.

```tsx
import {
  EnvironmentVariables,
  EnvironmentVariablesHeader,
  EnvironmentVariablesTitle,
  EnvironmentVariablesToggle,
  EnvironmentVariablesContent,
  EnvironmentVariable,
  EnvironmentVariableGroup,
  EnvironmentVariableName,
  EnvironmentVariableValue,
  EnvironmentVariableRequired,
  EnvironmentVariableCopyButton,
} from "@sift-design/ui/ai/environment-variables";

<EnvironmentVariables>
  <EnvironmentVariablesHeader>
    <EnvironmentVariablesTitle>Greenhouse connection</EnvironmentVariablesTitle>
    <EnvironmentVariablesToggle />
  </EnvironmentVariablesHeader>
  <EnvironmentVariablesContent>
    <EnvironmentVariable name="LARKSPUR_API_KEY" value="fictional-demo-key">
      <div className="min-w-0 flex-1">
        <EnvironmentVariableGroup>
          <EnvironmentVariableName />
          <EnvironmentVariableRequired />
        </EnvironmentVariableGroup>
        <EnvironmentVariableValue />
      </div>
      <EnvironmentVariableCopyButton />
    </EnvironmentVariable>
  </EnvironmentVariablesContent>
</EnvironmentVariables>;
```

Upstream reference: [AI SDK Elements Environment Variables](https://elements.ai-sdk.dev/components/environment-variables). shadcn/ui did not rebuild this element.

## Commit

**When:** Show a commit the agent made: its message, hash, author, time, size and changed files. Use File tree to browse the changed files by folder.

**Structure:** `Commit` is a Trace with one collapsible line. `CommitHeader` is the line. It holds `CommitAuthorAvatar` and `CommitInfo`, with `CommitMessage` and `CommitMetadata`. `CommitActions` sit after the toggle and hold `CommitCopyButton`. `CommitContent` opens below the line. `CommitFiles` lists one `CommitFile` per file: `CommitFileInfo` with `CommitFileStatus`, `CommitFileIcon` and `CommitFilePath`, then `CommitFileChanges` with `CommitFileAdditions` and `CommitFileDeletions`.

**Props:**

- `Commit`: `open`, `defaultOpen`, `onOpenChange` and `disabled`.
- `CommitAuthorAvatar`: `initials`. It takes the place of the commit icon. It is decorative unless it has an `aria-label`.
- `CommitTimestamp`: `date`, and `now` for fixed examples. It reads "today" or "3 days ago". Children replace the words.
- `CommitCopyButton`: `hash`, `onCopy`, `onError` and `timeout` (default 2000 ms).
- `CommitSeparator` defaults to "·".
- `CommitFileStatus`: `status` (`"added"`, `"modified"`, `"deleted"` or `"renamed"`). It shows an icon and a word: Added, Edited, Deleted or Renamed.
- `CommitFilePath`: a string path truncates in the folder part first, so the file name stays.
- `CommitFileAdditions` and `CommitFileDeletions`: `count`. They read "+20" and "−8", and render nothing for 0. Put them in `CommitFileChanges`, in `CommitMetadata` for the total, or next to a file.

**Motion:** The files open on the kit Collapsible spring and close on the exit spring. The chevron turns on `spring.snappy`. A second click mid-motion turns the motion around from where it is. The copy icon swaps on the kit copy spring.

**Reduced motion:** Height changes at once, and the content fades. The chevron turns at once. The copy icon swaps without scale.

**Accessibility:** The line is a real button with `aria-expanded`, named by the message and its metadata. Hash, path, time and diff sizes are mono with tabular figures. "+20 −8" reads as "20 additions, 8 deletions". File status has an icon and a word, not color. "Commit hash copied" is announced. Closed files are inert.

**Changes from upstream:** Upstream is a card with a header bar. The kit renders it as a Trace line, as in the shadcn Trace Commit example. The avatar takes the place of the commit icon, and the actions sit outside the toggle. File status is an icon and a word, not a colored letter badge. "Modified" reads "Edited". `asChild` on `Commit` and `CommitHeader` is ignored.

```tsx
import {
  Commit,
  CommitActions,
  CommitAuthor,
  CommitAuthorAvatar,
  CommitContent,
  CommitCopyButton,
  CommitFile,
  CommitFileAdditions,
  CommitFileChanges,
  CommitFileDeletions,
  CommitFileInfo,
  CommitFilePath,
  CommitFiles,
  CommitFileStatus,
  CommitHash,
  CommitHeader,
  CommitInfo,
  CommitMessage,
  CommitMetadata,
  CommitSeparator,
  CommitTimestamp,
} from "@sift-design/ui/ai/commit";

<Commit>
  <CommitHeader>
    <CommitAuthorAvatar initials="JS" />
    <CommitInfo>
      <CommitMessage>Replace zone 4 valve schedule</CommitMessage>
      <CommitMetadata>
        <CommitHash>3f9c2a7</CommitHash>
        <CommitSeparator />
        <CommitAuthor>John Smith</CommitAuthor>
        <CommitSeparator />
        <CommitTimestamp date={committedAt} />
      </CommitMetadata>
    </CommitInfo>
    <CommitActions>
      <CommitCopyButton hash="3f9c2a7e81b04d6c95a2f7b13e08d4c61a5b9f20" />
    </CommitActions>
  </CommitHeader>
  <CommitContent>
    <CommitFiles>
      <CommitFile>
        <CommitFileInfo>
          <CommitFileStatus status="modified" />
          <CommitFilePath>src/irrigation/zone-4-schedule.ts</CommitFilePath>
        </CommitFileInfo>
        <CommitFileChanges>
          <CommitFileAdditions count={20} />
          <CommitFileDeletions count={8} />
        </CommitFileChanges>
      </CommitFile>
    </CommitFiles>
  </CommitContent>
</Commit>;
```

Upstream reference: [shadcn/ui Trace, commit example](https://ui.shadcn.com/docs/components/radix/trace#commit).

## Package info

**When:** Review a dependency change before applying it. Show the version change, release type, description, and required packages.

**Structure:** `PackageInfo` provides shared package data. Without children, it renders `PackageInfoHeader`, `PackageInfoName`, `PackageInfoChangeType`, and `PackageInfoVersion`. Custom children can add `PackageInfoDescription` and `PackageInfoContent`. Use `PackageInfoDependencies` with `PackageInfoDependency` rows inside content. Compose application-specific controls beside these parts.

**Props:** `PackageInfo` requires `name`. Optional props are `currentVersion`, `newVersion`, and `changeType`. Change types are `major`, `minor`, `patch`, `added`, and `removed`. Only `major` takes the warning color, because it can break callers; `minor` and `patch` stay neutral, and danger stays reserved for failures. `PackageInfoDependency` requires `name` and accepts `version`. Context supplies the name, versions, and change type to child parts. Child content can replace their default text. All parts accept `className` and their upstream element props.

**Motion:** Package information is static, with no mount animation. In the specimen, selection borders use `--dur-quick` (140ms). The selection mark enters with `--spring-smooth` (280ms visual duration, no bounce) and a 140ms fade. It exits with `--spring-exit` (160ms visual duration, no bounce) and an 80ms fade using `--ease-leave`. The Apply control uses the kit Switch motion. Selection never installs a package.

**Reduced motion:** The card remains static. The selection mark uses an 80ms opacity change without scaling. The kit Switch follows the shared reduced-motion rules.

**Accessibility:** Change badges include both an icon and a visible label. Versions use monospaced text. The version arrow has a text equivalent for assistive technology. Added or removed packages can show one version. Label each application-specific control with the package name. Announce selection changes without claiming an installation occurred.

**Changes from upstream:**

- Icons use the kit icon set. Badges use semantic theme colors.
- Package names and dependency rows wrap on narrow screens.
- Versions include accessible current and new labels.
- `data-slot="package-info"` and `data-change-type` support integration styling.
- The optional Apply switches belong to the specimen, not the reusable package component.

```tsx
import {
  PackageInfo,
  PackageInfoHeader,
  PackageInfoName,
  PackageInfoChangeType,
  PackageInfoVersion,
  PackageInfoDescription,
  PackageInfoContent,
  PackageInfoDependencies,
  PackageInfoDependency,
} from "@sift-design/ui/ai/package-info";

<PackageInfo name="@larkspur/sensors" currentVersion="2.8.1" newVersion="3.0.0" changeType="major">
  <PackageInfoHeader>
    <PackageInfoName />
    <PackageInfoChangeType />
  </PackageInfoHeader>
  <PackageInfoVersion />
  <PackageInfoDescription>
    Read soil moisture for each bench. The new version requires a probe identifier.
  </PackageInfoDescription>
  <PackageInfoContent>
    <PackageInfoDependencies>
      <PackageInfoDependency name="@larkspur/probe-types" version="^2.0.0" />
    </PackageInfoDependencies>
  </PackageInfoContent>
</PackageInfo>;
```

Upstream reference: [AI SDK Elements Package Info](https://elements.ai-sdk.dev/components/package-info). shadcn/ui did not rebuild this element.

## Canvas

**When:** show an editable workflow with connected steps. Set an explicit height on the containing element.

**Structure:** `Canvas` contains the dotted background, custom nodes, edges, `Controls`, and fixed `Panel` elements. `Node` contains header, title, description, action, content, footer, and optional connection handles. A selected node can show `Toolbar`. Register `Edge.Animated` and `Edge.Temporary` in `edgeTypes`. Pass `Connection` as `connectionLineComponent`.

**Props:** all `ReactFlowProps` pass through. This includes controlled `nodes`, `edges`, change handlers, `nodeTypes`, `edgeTypes`, and `onConnect`. Generic node and edge types are supported. Defaults enable `fitView`, scroll panning, and drag selection. Double-click zoom and drag panning are disabled. Delete and Backspace remove selected elements unless `deleteKeyCode` overrides them.

**Motion:** the canvas has no entrance animation. Selection feedback uses `--dur-quick` (**140ms**, linear). Toolbar arrival uses `--spring-snappy` (**358ms** CSS duration; **200ms** visual duration, **0.12** bounce). An active edge marker follows its path in **2s** cycles. Set `data.running` or `animated` only while work runs. Remove that state when work stops. Dragging follows the pointer without an added spring.

**Reduced motion:** active edges show a static midpoint marker. Toolbar arrival becomes a **140ms** linear fade. Programmatic view changes should use `duration: 0`. The specimen uses instant responsive fitting.

**Accessibility:** preserve the flow library's keyboard support. Tab reaches nodes and controls. Enter selects a focused node. Arrow keys move the selected node. Give the canvas an accessible name. Name custom actions and announce meaningful run states outside the graph. Add button alternatives for connecting and moving steps. Supply a text description of the workflow. Do not communicate completion through color alone.

**Changes from upstream:**

- Canvas, handles, selection, controls, panels, and minimap use semantic theme tokens in both themes.
- Node parts use compact typography and semantic surfaces.
- Animated edges require an explicit running state. They no longer animate while idle.
- Edge paths use supplied handle coordinates, including custom handle positions.
- Temporary edges preserve marker, style, and interaction width props.
- Connection previews use theme tokens instead of a fixed endpoint fill.
- Canvas supports typed node and edge generics. Public upstream names and props remain available.

```tsx
import { useState } from "react";
import { addEdge, type Connection as FlowConnection, type Edge as FlowEdge } from "@xyflow/react";
import { Canvas } from "@sift-design/ui/ai/canvas";
import { Node, NodeHeader, NodeTitle, NodeContent } from "@sift-design/ui/ai/node";
import { Edge } from "@sift-design/ui/ai/edge";
import { Connection } from "@sift-design/ui/ai/connection";
import { Controls } from "@sift-design/ui/ai/controls";
import { Panel } from "@sift-design/ui/ai/panel";
import { Toolbar } from "@sift-design/ui/ai/toolbar";

const nodeTypes = {
  step: ({ data }) => (
    <Node handles={{ target: true, source: true }}>
      <NodeHeader>
        <NodeTitle>{data.title}</NodeTitle>
      </NodeHeader>
      <NodeContent>{data.detail}</NodeContent>
      <Toolbar>
        <button type="button">Inspect step</button>
      </Toolbar>
    </Node>
  ),
};
const edgeTypes = { activity: Edge.Animated, temporary: Edge.Temporary };

function Workflow() {
  const [edges, setEdges] = useState<FlowEdge[]>([]);
  const onConnect = (connection: FlowConnection) =>
    setEdges((current) => addEdge({ ...connection, type: "temporary" }, current));
  return (
    <div style={{ height: 480 }}>
      <Canvas
        aria-label="Climate watch workflow"
        defaultNodes={[
          {
            id: "sensor",
            type: "step",
            position: { x: 0, y: 0 },
            data: { title: "Sensor hub", detail: "Read the greenhouse temperature." },
          },
          {
            id: "check",
            type: "step",
            position: { x: 440, y: 0 },
            data: { title: "Check temperature", detail: "Continue above 30°C." },
          },
        ]}
        edges={edges}
        onConnect={onConnect}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        connectionLineComponent={Connection}
      >
        <Controls />
        <Panel position="top-right">Climate watch</Panel>
      </Canvas>
    </div>
  );
}
```

Upstream reference: [AI SDK Elements Canvas](https://elements.ai-sdk.dev/components/canvas). shadcn/ui did not rebuild this element.

## Node

**When:** represent one workflow step. See Canvas for the combined workflow example.

**Structure:** `Node` → `NodeHeader` with `NodeTitle`, `NodeDescription`, and `NodeAction`; then `NodeContent` and `NodeFooter`. Handles sit on the left and right.

**Props:** `handles={{ target, source }}` controls the two handles. All card props pass through. Optional `data-state="running"` adds a ring. `data-state="done"` changes the border. Pair each state with visible text.

**Motion:** border and ring feedback use `--dur-quick`, **140ms** linear. There is no entrance animation.

**Reduced motion:** state feedback stays. No travel occurs.

**Accessibility:** the flow node wrapper owns keyboard focus. Name the step in its title. Give controls inside the node the `nodrag` class.

**Changes from upstream:** compact type, semantic surfaces, titled handles, and optional state styling. All node part exports remain available.

```tsx
import { Node, NodeHeader, NodeTitle, NodeDescription, NodeContent, NodeFooter } from "@sift-design/ui/ai/node";

<Node handles={{ target: true, source: true }} data-state="done">
  <NodeHeader>
    <NodeTitle>Check temperature</NodeTitle>
    <NodeDescription>Propagation house</NodeDescription>
  </NodeHeader>
  <NodeContent>
    Continue above <span className="font-mono">30°C</span>.
  </NodeContent>
  <NodeFooter>Done</NodeFooter>
</Node>;
```

Upstream reference: [AI SDK Elements Node](https://elements.ai-sdk.dev/components/node). shadcn/ui did not rebuild this element.

## Edge

**When:** show a connection between workflow steps. See Canvas for registration and the combined example.

**Structure:** `Edge.Temporary` draws a dashed path. `Edge.Animated` draws a path with an optional activity marker.

**Props:** both accept `EdgeProps`, including path coordinates, markers, style, and interaction width. `Edge.Animated` also accepts `running`. Otherwise it reads `data.running`, then `animated`. The default is inactive.

**Motion:** the marker follows the path in **2s** cycles only while running. This activity timing is separate from interface transition tokens. Native marching dashes are disabled to avoid duplicate activity signals.

**Reduced motion:** the active marker stays at the path midpoint. The path remains visible.

**Accessibility:** explain active and complete states in visible text and a suitable status region. The marker is decorative. Selected edges retain focus feedback.

**Changes from upstream:** idle edges no longer loop. Handle coordinates come from the flow library. Temporary paths preserve style, marker, and interaction props. Theme tokens replace fixed styling.

```tsx
import { Edge } from "@sift-design/ui/ai/edge";

const edgeTypes = { activity: Edge.Animated, temporary: Edge.Temporary };
const edges = [{ id: "sensor-check", source: "sensor", target: "check", type: "activity", data: { running: true } }];
// Set data.running to false when work stops.
```

Upstream reference: [AI SDK Elements Edge](https://elements.ai-sdk.dev/components/edge). shadcn/ui did not rebuild this element.

## Connection

**When:** preview a new connection while a person drags from a handle. See Canvas for the complete setup.

**Structure:** a dashed path and endpoint marker inside an SVG group.

**Props:** accepts the library's `ConnectionLineComponent` props. Handle coordinates and positions determine the curve. Connection validity is available through `data-state`.

**Motion:** the endpoint follows pointer coordinates directly. There is no looping animation or delayed entrance.

**Reduced motion:** the preview still follows deliberate pointer movement. No additional motion occurs.

**Accessibility:** the preview is decorative. Provide a button or form alternative for connecting steps without dragging.

**Changes from upstream:** semantic endpoint fill, a thicker path, and support for all supplied handle positions. Removed automatic dash animation.

```tsx
import { Canvas } from "@sift-design/ui/ai/canvas";
import { Connection } from "@sift-design/ui/ai/connection";

<div style={{ height: 480 }}>
  <Canvas connectionLineComponent={Connection} />
</div>;
```

Upstream reference: [AI SDK Elements Connection](https://elements.ai-sdk.dev/components/connection). shadcn/ui did not rebuild this element.

## Controls

**When:** provide zoom, fit, and interaction controls for a canvas.

**Structure:** place `Controls` inside `Canvas`. The flow library supplies the control buttons.

**Props:** all library control props pass through. Use `orientation`, `position`, `showZoom`, `showFitView`, `showInteractive`, and `fitViewOptions` as needed.

**Motion:** background feedback uses `--dur-quick`, **140ms** linear. The controls stay fixed during viewport movement.

**Reduced motion:** use `fitViewOptions={{ duration: 0 }}` for instant programmatic fitting.

**Accessibility:** buttons retain their accessible names and keyboard operation. Focus uses the semantic focus ring. Buttons measure **32 × 32px**.

**Changes from upstream:** controls use theme surfaces, button sizing, focus rings, and hover feedback. No framework directive is required.

```tsx
import { Canvas } from "@sift-design/ui/ai/canvas";
import { Controls } from "@sift-design/ui/ai/controls";

<div style={{ height: 480 }}>
  <Canvas>
    <Controls orientation="horizontal" showInteractive={false} />
  </Canvas>
</div>;
```

Upstream reference: [AI SDK Elements Controls](https://elements.ai-sdk.dev/components/controls). shadcn/ui did not rebuild this element.

## Panel

**When:** keep workflow actions or status fixed above the canvas.

**Structure:** place `Panel` inside `Canvas`. Put real buttons or readable status text inside the panel.

**Props:** accepts the library panel props. `position` selects a corner or centered edge. `className` adjusts layout and spacing.

**Motion:** **0ms**. The panel stays fixed while the canvas pans and zooms.

**Reduced motion:** unchanged. The panel has no spatial animation.

**Accessibility:** this is a nonmodal container, not a dialog. It does not trap focus. Name controls and announce changing status when useful.

**Changes from upstream:** semantic surface, compact text, and consistent spacing. The prop type is exported.

```tsx
import { Canvas } from "@sift-design/ui/ai/canvas";
import { Panel } from "@sift-design/ui/ai/panel";
import { Button } from "@sift-design/ui/button";

<div style={{ height: 480 }}>
  <Canvas>
    <Panel position="top-right">
      <Button>Run</Button>
    </Panel>
  </Canvas>
</div>;
```

Upstream reference: [AI SDK Elements Panel](https://elements.ai-sdk.dev/components/panel). shadcn/ui did not rebuild this element.

## Toolbar

**When:** show actions for a selected workflow step.

**Structure:** place `Toolbar` inside a custom node. It stays outside the node card through the library's portal.

**Props:** accepts all `NodeToolbar` props. The default position is bottom. `isVisible` overrides selection-based visibility. `offset` adjusts spacing.

**Motion:** arrival uses `--spring-snappy`, **358ms** CSS duration, with a **4px** translation and opacity change. The visual spring duration is **200ms**, with **0.12** bounce. Removal is immediate, with no delayed focus removal.

**Reduced motion:** arrival becomes a **140ms** linear fade using `--dur-quick`. Translation is removed.

**Accessibility:** the container uses `role="group"`. Give the group a name and use real buttons inside it. The default library selection behavior controls visibility.

**Changes from upstream:** semantic card surface, named group support, token-based arrival motion, and exported prop type.

```tsx
import { Toolbar } from "@sift-design/ui/ai/toolbar";
import { Button } from "@sift-design/ui/button";

<Toolbar aria-label="Sensor hub actions">
  <Button variant="ghost" size="sm">
    Inspect step
  </Button>
</Toolbar>;
```

Upstream reference: [AI SDK Elements Toolbar](https://elements.ai-sdk.dev/components/toolbar). shadcn/ui did not rebuild this element.

## Audio player

**When:** Let people play a generated response or review a voice note. Provide a transcript when speech carries information.

**Structure:** `AudioPlayer` wraps `AudioPlayerElement` and `AudioPlayerControlBar`. The bar contains play, seek, time, range, mute, and volume controls.

**Props:** `AudioPlayer` accepts the media controller props, except `audio`, which is always enabled. `AudioPlayerElement` accepts `src` or generated speech `data`, plus native audio props and `ref`. Seek buttons accept `seekOffset`, which defaults to `10` seconds. All controls retain their underlying media control props, including custom children and styles.

**Motion:** Hover colors use `duration.quick` (**140ms**, linear). The round play button presses to 0.94 scale on `--spring-press`; reduced motion removes the scale. Playback follows the native media clock. Seeking and volume updates have no delayed animation.

**Reduced motion:** Playback controls retain brief color feedback. There is no spatial animation.

**Accessibility:** Controls retain keyboard support and accessible names from the media controller. Focus uses a **2px** token-colored outline. Time displays use the mono typeface. Provide a text transcript alongside speech.

**Changes from upstream:**

- Controls use semantic theme tokens in light and dark themes.
- Buttons measure **28px**. Range tracks measure **6px**, with **16px** circular thumbs.
- Time and duration use mono type. Controls use kit icons.
- The control bar uses flexible spacing instead of grouped borders.
- Generated speech data does not leak onto the audio element as a DOM attribute.
- The specimen generates a local WAV blob. It makes no audio requests.

```tsx
import {
  AudioPlayer,
  AudioPlayerElement,
  AudioPlayerControlBar,
  AudioPlayerPlayButton,
  AudioPlayerTimeDisplay,
  AudioPlayerTimeRange,
  AudioPlayerDurationDisplay,
  AudioPlayerMuteButton,
} from "@sift-design/ui/ai/audio-player";

// audioUrl is a local blob URL. Revoke it when the owner unmounts.
<AudioPlayer>
  <AudioPlayerElement src={audioUrl} onTimeUpdate={handleTimeUpdate} />
  <AudioPlayerControlBar>
    <AudioPlayerPlayButton />
    <AudioPlayerTimeDisplay />
    <AudioPlayerTimeRange />
    <AudioPlayerDurationDisplay />
    <AudioPlayerMuteButton />
  </AudioPlayerControlBar>
</AudioPlayer>;
```

Upstream reference: [AI SDK Elements Audio player](https://elements.ai-sdk.dev/components/audio-player). shadcn/ui did not rebuild this element.

## Transcription

**When:** Show text that follows audio playback. Let people select a segment to seek to its start.

**Structure:** `Transcription` receives segments and a render function. Render one `TranscriptionSegment` for each segment. Each segment includes text, `startSecond`, and `endSecond`.

**Props:** `segments` is required. `currentTime` controls the playback position. `onSeek(time)` receives segment selections. The child function receives `(segment, index)`. `TranscriptionSegment` requires `segment` and `index`. Set `showTimestamp` to display a mono start time. Custom children replace the segment text. Native button props remain available.

**Motion:** Background and text colors transition with `duration.quick` (**140ms**, linear). Playback retargets the existing color transition. Segments do not replay an entrance.

**Reduced motion:** Colors transition with `duration.instant` (**80ms**). No segment moves or scales.

**Accessibility:** Segments are keyboard-operable buttons. The current segment exposes `aria-current`. An inset line reinforces its color change. Focus uses a **2px** token-colored outline. Playback changes do not flood a live region.

**Changes from upstream:**

- Optional mono timestamps support a full-width transcript list.
- Active segments use a calm highlight instead of low-contrast inactive text.
- Uncontrolled selections update the internal playback position.
- A prevented click does not seek. Custom children render inside the segment.

```tsx
import { Transcription, TranscriptionSegment } from "@sift-design/ui/ai/transcription";

<Transcription
  segments={segments}
  currentTime={currentTime}
  onSeek={(time) => {
    audioRef.current.currentTime = time;
    setCurrentTime(time);
  }}
  className="flex-col"
>
  {(segment, index) => <TranscriptionSegment key={segment.startSecond} segment={segment} index={index} showTimestamp />}
</Transcription>;
```

Upstream reference: [AI SDK Elements Transcription](https://elements.ai-sdk.dev/components/transcription). shadcn/ui did not rebuild this element.

## Speech input

**When:** Let people dictate text after an explicit button press. Use simulation for demonstrations that must not request microphone access.

**Structure:** `SpeechInput` contains a kit button and a hidden status message. Its wrapper exposes `data-state`: `idle`, `starting`, `listening`, or `processing`.

**Props:** `onTranscriptionChange(text)` receives recognized text. Native speech recognition emits finalized text. `onAudioRecorded(blob)` supplies the recording fallback and returns a transcript promise. `lang` defaults to `en-US`. `simulate` bypasses microphone access. `simulatedTranscript` supplies the sample text. Simulation emits the growing full text every **240ms**. `onListeningChange` reports recording state. `onSpeechError` receives a recovery message. Button props, children, and a cancelable `onClick` remain available.

**Motion:** Button color feedback uses kit defaults. A recording ring scales and fades over **1.2s** while listening. It stops when recording stops. Processing uses the kit spinner. No entrance or exit delays block input.

**Reduced motion:** The recording ring stays still. The kit spinner honors its reduced-motion rules.

**Accessibility:** The default button name switches between Start recording and Stop recording. It exposes `aria-pressed` and `aria-busy`. A polite status announces capture, processing, unsupported input, or errors. Supply `onSpeechError` to display recovery text visibly in the surrounding form. Keep a labeled text field available for typing.

**Changes from upstream:**

- Kit icons, semantic colors, and a single bounded activity ring replace the original styling.
- Simulation never requests permission and stops automatically after the sample.
- Microphone access starts only after activation. Pending access prevents repeated requests.
- Recorder blobs use the recorder's actual media type.
- Capture resources stop on unmount. Late callbacks cannot update an unmounted component.
- An unsupported fallback remains disabled without `onAudioRecorded`.

```tsx
import { SpeechInput } from "@sift-design/ui/ai/speech-input";

// Keep a labeled, editable text field connected to note.
<SpeechInput
  simulate
  simulatedTranscript="Check the greenhouse vents before watering."
  onTranscriptionChange={setNote}
  onListeningChange={setListening}
/>;

// For real capture, omit simulate. Supply the fallback when needed.
<SpeechInput
  onTranscriptionChange={appendRecognizedText}
  onAudioRecorded={transcribeRecordedAudio}
  onSpeechError={setError}
/>;
```

Upstream reference: [AI SDK Elements Speech input](https://elements.ai-sdk.dev/components/speech-input). shadcn/ui did not rebuild this element.

## Mic selector

**When:** choose an audio input before a voice conversation. Use supplied devices for examples that must not access microphone hardware.

**Structure:** `MicSelector` → `MicSelectorTrigger` with `MicSelectorValue`, then `MicSelectorContent`. Content contains `MicSelectorInput`, `MicSelectorList`, and `MicSelectorEmpty`. The list render function receives devices. Render each device with `MicSelectorItem` and `MicSelectorLabel`.

**Props:** root supports `value`, `defaultValue`, `onValueChange`, `open`, `defaultOpen`, and `onOpenChange`. Optional `devices: MediaDeviceInfo[]` bypasses all media APIs. An empty array represents no connected devices. `MicSelectorContent.popoverOptions` forwards overlay options. Each item needs an explicit device ID as `value`. Add the device label to `keywords` for search.

`useAudioDevices({ devices? })` returns `devices`, `loading`, `error`, `hasPermission`, and `loadDevices`. Without fixtures, enumeration runs on mount without requesting permission. Opening the selector requests permission once per opening when needed. Call `loadDevices()` for an explicit permission request or retry. Every temporary media track stops immediately after permission is granted. Device changes refresh enumeration without another permission request. Permission errors appear with a retry action.

**Motion:** the shared popover uses `--spring-snappy-duration` / `--spring-snappy` for entrance: **358ms**, corresponding to `spring.snappy` (**0.2s** visual duration, **0.12** bounce). Exit uses `--spring-exit-duration` / `--spring-exit`: **335ms**, corresponding to `spring.exit` (**0.16s**, no bounce). Opacity enters over `duration.quick` (**140ms linear**) and exits over `duration.instant` (**80ms leave**). Selection checks crossfade over **140ms linear**. Keyboard focus does not change the saved device until selection.

**Reduced motion:** the overlay uses a **140ms** entrance fade and **80ms** exit fade without travel or scale. Selection checks fade over **80ms**.

**Accessibility:** the trigger is a named button. The popover and search field have default accessible names. Arrow keys navigate results. Enter chooses a device. Escape closes the popover and restores focus. A visible check and hidden selected text identify the saved choice. Loading and permission errors use status messages. Override the trigger name when its visible contents do not identify the setting.

**Changes from upstream:**

- Adds optional supplied devices to the root and hook.
- Replaces icons with the kit icon set and styles with semantic tokens.
- Adds selected checks, loading feedback, permission errors, and retry.
- Prevents repeated permission prompts after denial during one opening.
- Uses device enumeration, not permission requests, for device-change events.
- Search navigation no longer changes the saved selection. Item callbacks run after the default selection behavior.
- Empty device labels use “Microphone”. Hardware IDs use monospaced type.

```tsx
import {
  MicSelector,
  MicSelectorTrigger,
  MicSelectorValue,
  MicSelectorContent,
  MicSelectorInput,
  MicSelectorList,
  MicSelectorItem,
  MicSelectorLabel,
  MicSelectorEmpty,
} from "@sift-design/ui/ai/mic-selector";

// Pass application-managed MediaDeviceInfo objects to bypass microphone access.
function AudioInput({ devices }: { devices: MediaDeviceInfo[] }) {
  return (
    <MicSelector devices={devices}>
      <MicSelectorTrigger aria-label="Choose microphone">
        <MicSelectorValue />
      </MicSelectorTrigger>
      <MicSelectorContent>
        <MicSelectorInput />
        <MicSelectorList>
          {(items) =>
            items.map((device) => (
              <MicSelectorItem key={device.deviceId} value={device.deviceId} keywords={[device.label]}>
                <MicSelectorLabel device={device} />
              </MicSelectorItem>
            ))
          }
        </MicSelectorList>
        <MicSelectorEmpty>No microphones connected.</MicSelectorEmpty>
      </MicSelectorContent>
    </MicSelector>
  );
}
```

Upstream reference: [AI SDK Elements Mic selector](https://elements.ai-sdk.dev/components/mic-selector). shadcn/ui did not rebuild this element.

## Voice selector

**When:** compare voice names, attributes, and previews before choosing an assistant voice.

**Structure:** `VoiceSelector` → `VoiceSelectorTrigger` and `VoiceSelectorContent`. Content wraps a command interface with `VoiceSelectorInput`, `VoiceSelectorList`, `VoiceSelectorEmpty`, `VoiceSelectorGroup`, and `VoiceSelectorItem`. `VoiceSelectorDialog` remains available as the standalone command-dialog form. `VoiceSelectorSeparator` divides groups. `VoiceSelectorShortcut` shows keyboard hints.

Use `VoiceSelectorName`, `VoiceSelectorDescription`, and `VoiceSelectorAttributes` for each voice. Attributes contain `VoiceSelectorGender`, `VoiceSelectorAccent`, `VoiceSelectorAge`, and optional `VoiceSelectorBullet` separators. `VoiceSelectorPreview` exposes play, pause, and loading states without choosing an audio implementation.

**Props:** root supports `value`, `defaultValue`, `onValueChange`, `open`, `defaultOpen`, and `onOpenChange`. `useVoiceSelector()` exposes `value`, `setValue`, `open`, and `setOpen` within the root. Set item `value`, `keywords`, and `onSelect` explicitly. Selection and dismissal remain application-controlled. Content accepts a `title` for its accessible name. Gender accepts all upstream gender values. Accent accepts any string. Both parts accept custom children. Preview accepts `playing`, `loading`, `onPlay`, native button props, and `disabled`. Its `onPlay` callback also handles pause requests when `playing` is true.

**Motion:** the shared dialog enters with `--spring-smooth-duration` / `--spring-smooth`: **538ms**, corresponding to `spring.smooth` (**0.28s** visual duration, no bounce). It exits with `--spring-exit-duration` / `--spring-exit`: **335ms**, corresponding to `spring.exit` (**0.16s**, no bounce). Opacity enters over `duration.quick` (**140ms linear**) and exits over `duration.instant` (**80ms leave**). Row focus uses **140ms linear** background feedback. Preview buttons inherit the **263ms** press spring. No decorative motion repeats.

**Reduced motion:** the dialog uses a **140ms** entrance fade and **80ms** exit fade without travel or scale. Press scale is removed. Loading indicators remain static.

**Accessibility:** content supplies a dialog title. The search field has a default accessible name. Arrow keys navigate the command list. Escape closes the dialog and restores trigger focus. Preview uses a real button with play/pause names, pressed state, and busy state. Preview keyboard events do not select a containing command item. Prefer a separate preview area outside the list to keep each option focused on selection. Provide a voice-specific preview name when multiple buttons appear. Attribute values use visible text, not icon or flag recognition.

**Changes from upstream:**

- Preserves every exported component, hook, prop, and gender value.
- Replaces gender symbols and accent flags with readable text. Custom children remain supported.
- Replaces preview icons with the kit icon set.
- Adds preview pressed and busy states. A prevented click does not invoke `onPlay`.
- Adds default search and list names, semantic styling, and shared overlay motion.
- The example uses fictional voices and a generated **1.35s** tone, not recorded speech. Audio starts only on a preview press.
- The example stops audio on pause, selection, dismissal, or unmount. An unavailable audio API produces a readable fallback message.

```tsx
import { useState } from "react";
import { Button } from "@sift-design/ui/button";
import {
  VoiceSelector,
  VoiceSelectorTrigger,
  VoiceSelectorContent,
  VoiceSelectorInput,
  VoiceSelectorList,
  VoiceSelectorEmpty,
  VoiceSelectorGroup,
  VoiceSelectorItem,
  VoiceSelectorName,
  VoiceSelectorAttributes,
  VoiceSelectorAccent,
  VoiceSelectorGender,
} from "@sift-design/ui/ai/voice-selector";

function AssistantVoice() {
  const [voice, setVoice] = useState("rowan");
  const [open, setOpen] = useState(false);
  return (
    <VoiceSelector value={voice} onValueChange={(next) => setVoice(next ?? "rowan")} open={open} onOpenChange={setOpen}>
      <VoiceSelectorTrigger asChild>
        <Button variant="outline">Choose assistant voice</Button>
      </VoiceSelectorTrigger>
      <VoiceSelectorContent title="Choose assistant voice">
        <VoiceSelectorInput />
        <VoiceSelectorList>
          <VoiceSelectorEmpty>No matching voices.</VoiceSelectorEmpty>
          <VoiceSelectorGroup heading="Suggested voices">
            <VoiceSelectorItem
              value="rowan"
              keywords={["british"]}
              onSelect={() => {
                setVoice("rowan");
                setOpen(false);
              }}
            >
              <VoiceSelectorName>Rowan</VoiceSelectorName>
              <VoiceSelectorAttributes>
                <VoiceSelectorGender value="non-binary" />
                <VoiceSelectorAccent value="british" />
              </VoiceSelectorAttributes>
            </VoiceSelectorItem>
          </VoiceSelectorGroup>
        </VoiceSelectorList>
      </VoiceSelectorContent>
    </VoiceSelector>
  );
}
```

Upstream reference: [AI SDK Elements Voice selector](https://elements.ai-sdk.dev/components/voice-selector). shadcn/ui did not rebuild this element.

## Persona

**When:** show whether an assistant is ready, listening, thinking, speaking, or asleep. Pair the mark with a readable status in larger interfaces.

**Structure:** one `Persona` root contains a local SVG mark. Layered shapes surround a state symbol. The default size is 64px. Use `className` to change the size.

**Props:** `state` accepts `idle`, `listening`, `thinking`, `speaking`, and `asleep`. `variant` defaults to `obsidian`. `level` accepts an optional amplitude from 0 to 1. Values outside that range are clamped. Listening and speaking respond to this value. Omit `level` to use a speaking pulse. `aria-label` replaces the default accessible name.

The original variant identifiers remain available. Their local shapes are:

| Variant    | Shape            |
| ---------- | ---------------- |
| `command`  | Rounded square   |
| `glint`    | Soft diamond     |
| `halo`     | Concentric rings |
| `mana`     | Nested shapes    |
| `obsidian` | Offset squares   |
| `opal`     | Wide rings       |

`onLoad` and `onReady` run after mount. `onPlay` reports an active listening, thinking, or speaking state. `onPause` reports sleep or reduced-motion activity. `onStop` reports idle. These callbacks receive a local `{ type, data? }` event, except `onReady`, which has no arguments. `onLoadError` remains accepted. Local rendering does not load an external resource, so it does not emit loading errors.

**Motion:** state and amplitude transforms use `spring.smooth`: 280ms visual duration, zero bounce. Opacity uses `duration.quick`: 140ms linear. Thinking orbits once every eight seconds. Speaking pulses every 1.4 seconds when `level` is absent. These loops run only in their matching active state. State changes retarget the current springs. Idle and asleep have no loops.

**Reduced motion:** all geometry updates immediately. The thinking orbit and speaking pulse stop. Speaking bars remain static, even when amplitude changes. Short opacity feedback remains.

**Accessibility:** the root has `role="img"` and the name `Assistant: <state>`. Idle uses a square, listening a ring, thinking three dots, speaking bars, and asleep a line. These symbols retain meaning without animation. The SVG is decorative within the named root. Add a separate polite status region when the surrounding interface needs state announcements. Do not announce every amplitude update.

**Changes from upstream:**

- Replaces the remote animation player with original local SVG shapes.
- Retains all six variant identifiers, but uses neutral visual designs.
- Uses theme tokens in light and dark themes without theme observers.
- Replaces player-specific callback payloads with documented local lifecycle events.
- Adds `level`, `aria-label`, and exported prop, variant, and event types.
- Does not provide a player instance or external loading events.

```tsx
import { Persona } from "@sift-design/ui/ai/persona";

<div className="flex items-center gap-3">
  <Persona state="listening" variant="halo" level={0.4} className="size-12" />
  <p role="status">Listening to your greenhouse question.</p>
</div>;
```

Upstream reference: [AI SDK Elements Persona](https://elements.ai-sdk.dev/components/persona). shadcn/ui did not rebuild this element.
