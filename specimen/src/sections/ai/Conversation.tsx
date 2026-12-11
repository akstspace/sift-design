import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { duration, spring } from "@sift-design/tokens/motion";
import {
  IconArrowUp,
  IconDownload,
  IconLeaf,
  IconMessages,
  IconPlayerStopFilled,
  IconRefresh,
} from "@tabler/icons-react";
import {
  Conversation,
  ConversationContent,
  ConversationDownload,
  ConversationEmptyState,
  ConversationScrollButton,
  type ConversationMessage,
} from "@sift-design/ui/ai/conversation";
import { Message, MessageAction, MessageActions, MessageContent, MessageResponse } from "@sift-design/ui/ai/message";
import { Shimmer } from "@sift-design/ui/ai/shimmer";
import { Suggestion, Suggestions } from "@sift-design/ui/ai/suggestion";
import { CopyStateIcon } from "@sift-design/ui/ai/copy-icon";
import { Button } from "@sift-design/ui/button";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@sift-design/ui/input-group";
import { Marker, MarkerContent } from "@sift-design/ui/marker";
import { MessageScrollerItem } from "@sift-design/ui/message-scroller";
import { SpecimenItem } from "../../frame";

type Line =
  | { kind: "day"; id: string; label: string; dateTime: string }
  | (ConversationMessage & { kind: "message"; id: string; text: string; arrival?: boolean });

const say = (id: string, role: "user" | "assistant", text: string): Line => ({
  kind: "message",
  id,
  role,
  text,
  parts: [{ type: "text", text }],
});

const earlier: Line[] = [
  { kind: "day", id: "day-monday", label: "Monday 9 November", dateTime: "2026-11-09" },
  say("m1", "user", "Did the lavender plugs root well?"),
  say(
    "m2",
    "assistant",
    "Most of them did. John Smith counted **120 rooted plugs** in tray 4. Eight plugs need another week.",
  ),
  say("m3", "user", "Then plan the potting for Tuesday morning."),
  say("m4", "assistant", "Done in this example. John has the potting on his Tuesday list, before the 10:30 round."),
];

const today: Line[] = [
  { kind: "day", id: "day-today", label: "Today", dateTime: "2026-11-10" },
  say("t0", "user", "Is the propagation house warm enough this morning?"),
  say(
    "t0a",
    "assistant",
    "Yes. The house read **21°C** at 08:00, and the heater switched off at 07:40. The vents open at 11:00.",
  ),
  say("t1", "user", "What needs attention in the propagation house today?"),
  say(
    "t2",
    "assistant",
    "Two things. John has **120 lavender plugs** to pot on. The misting nozzles on bench 3 also need a check before the afternoon watering.",
  ),
  say("t3", "user", "What did the last inspection find?"),
  say(
    "t4",
    "assistant",
    "The inspection note lists uneven misting on bench 3. Check the nozzle filters before you change the watering schedule.",
  ),
];

const replies: Record<string, string> = {
  "Draft a handover for John": `Here is a short handover for John Smith:

1. Check the nozzle filters on bench 3.
2. Pot on the **120 lavender plugs** from tray 4.
3. Record blocked nozzles in the maintenance list.

No tasks were assigned in this example.`,
  "Check the watering schedule": `The afternoon watering runs at **15:00** for **12 minutes**. Keep it unchanged until the bench 3 nozzles are clear. Uneven misting would leave the pepper starts dry at the far end.`,
  "Which benches need misting?": `Benches 3 and 4. Bench 3 has the uneven nozzles. Bench 4 holds the pepper starts, which dry out fastest after **31°C** afternoons.`,
  "List the market tasks": `For Saturday's market:

- Pack **12 crates**: six of lavender, four of basil, two of mixed herbs.
- Print the price cards.
- Charge the card reader.

Sam Taylor packs the crates on Friday.`,
};
const prompts = Object.keys(replies);
const fallback =
  "This example only knows the suggested questions. Pick one of them to see a full reply. No request was sent.";

const words = (text: string) => text.match(/\S+\s*/g) ?? [];

function ReplyActions({ text, onRetry, retry }: { text: string; onRetry: () => void; retry: boolean }) {
  const [copied, setCopied] = useState<"idle" | "copied" | "failed">("idle");
  useEffect(() => {
    if (copied === "idle") return;
    const timer = window.setTimeout(() => setCopied("idle"), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);
  return (
    <MessageActions>
      <MessageAction
        label={copied === "copied" ? "Copied" : copied === "failed" ? "Copy failed" : "Copy reply"}
        onClick={() =>
          navigator.clipboard.writeText(text).then(
            () => setCopied("copied"),
            () => setCopied("failed"),
          )
        }
      >
        <CopyStateIcon state={copied} />
      </MessageAction>
      {retry && (
        <MessageAction label="Retry reply" onClick={onRetry}>
          <IconRefresh aria-hidden />
        </MessageAction>
      )}
    </MessageActions>
  );
}

function ConversationDemo() {
  const reduced = !!useReducedMotion();
  const [lines, setLines] = useState<Line[]>(today);
  const [loadedEarlier, setLoadedEarlier] = useState(false);
  const [empty, setEmpty] = useState(false);
  const [draft, setDraft] = useState("");
  // The reply being prepared. Its line is in the thread from the start, so the list only ever grows by appending.
  const [live, setLive] = useState<{ id: string; text: string; count: number; reading: boolean } | null>(null);
  const [status, setStatus] = useState("");
  const timers = useRef<number[]>([]);
  const nextId = useRef(1);
  const input = useRef<HTMLInputElement>(null);
  const busy = live !== null;

  const clearTimers = useCallback(() => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
  }, []);
  useEffect(() => clearTimers, [clearTimers]);
  const later = (ms: number, run: () => void) => timers.current.push(window.setTimeout(run, ms));

  // Streams a canned reply word by word. The words are real text; only the timing is simulated.
  const stream = (id: string, text: string) => {
    setLive({ id, text, count: 0, reading: true });
    setStatus("Larkspur is reading the propagation notes.");
    later(700, () => {
      const parts = words(text);
      // The first word replaces the status line in place, so the reply never starts from zero height.
      setLive({ id, text, count: 1, reading: false });
      setStatus("Larkspur is writing a reply.");
      parts
        .slice(1)
        .forEach((_, index) =>
          later(30 * (index + 1), () => setLive((current) => current && { ...current, count: index + 2 })),
        );
      later(30 * parts.length, () => {
        setLines((current) => current.map((line) => (line.id === id ? say(id, "assistant", text) : line)));
        setLive(null);
        setStatus("Reply ready.");
      });
    });
  };

  const send = (text: string) => {
    const question = text.trim();
    if (!question || busy) return;
    const id = `n${nextId.current++}`;
    setLines((current) => [
      ...(empty ? [] : current),
      { ...say(`${id}-q`, "user", question), arrival: true },
      say(`${id}-a`, "assistant", ""),
    ]);
    setEmpty(false);
    setDraft("");
    stream(`${id}-a`, replies[question] ?? fallback);
  };

  const stop = () => {
    if (!live) return;
    clearTimers();
    const partial = live.reading ? "" : words(live.text).slice(0, live.count).join("").trimEnd();
    setLines((current) =>
      current.map((line) =>
        line.id === live.id
          ? say(live.id, "assistant", partial ? `${partial} …` : "Reply stopped before it began.")
          : line,
      ),
    );
    setLive(null);
    setStatus("Reply stopped. The partial reply stays in the thread.");
    input.current?.focus();
  };

  // A retry streams into the same line, so the thread does not swap one item for another.
  const retry = (id: string) => {
    if (busy) return;
    const index = lines.findIndex((line) => line.id === id);
    const question = lines
      .slice(0, index)
      .findLast((line): line is Extract<Line, { kind: "message" }> => line.kind === "message" && line.role === "user");
    setLines((current) => current.map((line) => (line.id === id ? say(id, "assistant", "") : line)));
    stream(id, question ? (replies[question.text] ?? fallback) : fallback);
  };

  const reset = () => {
    clearTimers();
    setLive(null);
    setLines(today);
    setLoadedEarlier(false);
    setEmpty(false);
    setStatus("Example conversation restored.");
  };

  const shown = empty ? [] : lines;
  const transcript = shown.filter(
    (line): line is Extract<Line, { kind: "message" }> => line.kind === "message" && line.text !== "",
  );
  const lastReply = transcript.findLast((line) => line.role === "assistant");

  return (
    <div className="flex w-full min-w-0 flex-col">
      <header className="flex items-center justify-between gap-3 border-b pb-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <IconLeaf aria-hidden className="size-5 shrink-0 text-accent" />
          <div className="min-w-0">
            <h4 className="truncate text-[14px] font-medium">Propagation house</h4>
            <p className="truncate text-[12px] text-muted-foreground">Larkspur assistant · Fernbrook Greenhouse</p>
          </div>
        </div>
        <ConversationDownload
          messages={transcript}
          filename="propagation-house.md"
          disabled={!transcript.length}
          className="static shrink-0 rounded-md bg-transparent"
          variant="ghost"
          size="sm"
        >
          <IconDownload aria-hidden />
          <span className="max-sm:sr-only">Download transcript</span>
        </ConversationDownload>
      </header>
      <Conversation className="h-[400px] flex-none" aria-label="Propagation house conversation" aria-live="off">
        <ConversationContent className="gap-5 px-1 py-5 sm:px-2" scrollClassName="px-1">
          {shown.length === 0 ? (
            <ConversationEmptyState
              icon={<IconMessages className="size-6" />}
              title="Plan the next greenhouse check"
              description="Ask about an inspection, the watering schedule or the market. Pick a suggestion below to start."
            />
          ) : (
            shown.map((line) => {
              if (line.kind === "day")
                return (
                  <MessageScrollerItem key={line.id} messageId={line.id}>
                    <Marker variant="separator" className="text-[12px]">
                      <MarkerContent>
                        <time dateTime={line.dateTime}>{line.label}</time>
                      </MarkerContent>
                    </Marker>
                  </MessageScrollerItem>
                );
              if (line.role === "user")
                return (
                  <MessageScrollerItem key={line.id} messageId={line.id} scrollAnchor>
                    {/* The item itself stays still: the scroller measures it to settle the question near the top. */}
                    <motion.div
                      style={{ originX: 1, originY: 1 }}
                      initial={line.arrival ? (reduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }) : false}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={
                        reduced
                          ? { duration: duration.quick }
                          : { ...spring.smooth, opacity: { duration: duration.quick, ease: "linear" } }
                      }
                    >
                      <Message from="user">
                        <MessageContent>{line.text}</MessageContent>
                      </Message>
                    </motion.div>
                  </MessageScrollerItem>
                );
              const current = live?.id === line.id ? live : null;
              return (
                <MessageScrollerItem key={line.id} messageId={line.id}>
                  <Message from="assistant">
                    <MessageContent>
                      {current?.reading ? (
                        // The status line follows the question in, so the reply never shows before the question.
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ duration: duration.quick, ease: "linear", delay: duration.quick }}
                        >
                          <Shimmer as="p" className="leading-[25px]">
                            Reading the propagation notes…
                          </Shimmer>
                        </motion.div>
                      ) : (
                        <MessageResponse isAnimating={!!current}>
                          {current ? words(current.text).slice(0, current.count).join("") : line.text}
                        </MessageResponse>
                      )}
                    </MessageContent>
                    {!current && line.text && (
                      <ReplyActions
                        text={line.text}
                        retry={line.id === lastReply?.id && !busy}
                        onRetry={() => retry(line.id)}
                      />
                    )}
                  </Message>
                </MessageScrollerItem>
              );
            })
          )}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>
      <div className="flex flex-col gap-2.5 border-t pt-3">
        <Suggestions aria-label="Suggested questions">
          {prompts.map((prompt) => (
            <Suggestion key={prompt} suggestion={prompt} disabled={busy} onClick={send} />
          ))}
        </Suggestions>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (busy) stop();
            else send(draft);
          }}
        >
          <InputGroup>
            <InputGroupInput
              ref={input}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Ask about the propagation house…"
              aria-label="Message Larkspur"
            />
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                type="submit"
                size="icon-xs"
                variant={busy ? "outline" : "default"}
                disabled={!busy && !draft.trim()}
                aria-label={busy ? "Stop reply" : "Send message"}
                className="rounded-full"
              >
                {busy ? <IconPlayerStopFilled aria-hidden /> : <IconArrowUp aria-hidden />}
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        </form>
        <p role="status" aria-live="polite" className="min-h-[18px] text-[12px] text-muted-foreground">
          {status || "Scroll up to read earlier messages. A new reply does not move you while you read."}
        </p>
      </div>
      <div className="mt-1 flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={loadedEarlier || empty}
          onClick={() => {
            setLines((current) => [...earlier, ...current]);
            setLoadedEarlier(true);
            setStatus("Loaded 4 earlier messages from Monday. Your place in the thread did not move.");
          }}
        >
          {loadedEarlier ? "Earlier messages loaded" : "Load earlier messages"}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          aria-pressed={empty}
          disabled={busy}
          onClick={() => {
            setEmpty((value) => !value);
            setStatus("");
          }}
        >
          {empty ? "Restore conversation" : "Show empty state"}
        </Button>
        <Button size="sm" variant="ghost" onClick={reset}>
          Reset example
        </Button>
      </div>
    </div>
  );
}

const suggestionReplies: Record<string, string> = {
  "Show the inspection notes": "The last inspection lists uneven misting on bench 3 and a loose vent chain in house 2.",
  "Draft a handover for John": "John: check the bench 3 nozzle filters, then pot on the 120 lavender plugs.",
  "Check the watering schedule": "The afternoon watering runs at 15:00 for 12 minutes. Nothing changes today.",
  "Which benches need misting?": "Benches 3 and 4. Bench 4 holds the pepper starts, which dry out fastest.",
  "List the market tasks": "Pack 12 crates, print the price cards and charge the card reader before Saturday.",
  "Who is on the 10:30 round?": "Alex Lee walks the 10:30 round. Sam Taylor covers the afternoon.",
};

const firstPrompt = "Show the inspection notes";

function SuggestionDemo() {
  const reduced = !!useReducedMotion();
  const [prompt, setPrompt] = useState<string | null>(firstPrompt);
  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      {/* The space for one turn is reserved, so a new answer never pushes the row down. */}
      <div className="grid min-h-[150px] content-end">
        <AnimatePresence initial={false} mode="popLayout">
          {prompt ? (
            <motion.div
              key={prompt}
              className="flex flex-col gap-3"
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: duration.instant } }}
              // The new turn waits for the old one to fade, so the two never overlap.
              transition={
                reduced
                  ? { duration: duration.quick, delay: duration.instant }
                  : {
                      ...spring.smooth,
                      delay: duration.instant,
                      opacity: { duration: duration.quick, ease: "linear", delay: duration.instant },
                    }
              }
            >
              <Message from="user">
                <MessageContent>{prompt}</MessageContent>
              </Message>
              <Message from="assistant">
                <MessageContent>
                  <p>{suggestionReplies[prompt]}</p>
                </MessageContent>
              </Message>
            </motion.div>
          ) : (
            <motion.p
              key="empty"
              className="text-[13px] text-muted-foreground"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { duration: duration.quick, delay: duration.instant } }}
              exit={{ opacity: 0, transition: { duration: duration.instant } }}
            >
              Pick a question below. It is sent as it is written.
            </motion.p>
          )}
        </AnimatePresence>
      </div>
      <Suggestions aria-label="Greenhouse questions">
        {Object.keys(suggestionReplies).map((prompt) => (
          <Suggestion key={prompt} suggestion={prompt} onClick={setPrompt} />
        ))}
      </Suggestions>
      <p className="text-[12px] text-muted-foreground">
        Swipe or scroll the row sideways. With a keyboard, Tab into the row and use the arrow keys.
      </p>
      <div>
        <Button size="sm" variant="ghost" disabled={!prompt} onClick={() => setPrompt(null)}>
          Clear the turn
        </Button>
      </div>
    </div>
  );
}

export default function ConversationExamples() {
  return (
    <>
      <SpecimenItem
        name="Conversation"
        note="A thread that follows the reply while you are at the latest message and keeps your place when you scroll back. A new question rises from the composer; earlier messages load without moving the view."
        wide
      >
        <ConversationDemo />
      </SpecimenItem>
      <SpecimenItem
        name="Suggestion"
        note="Short prompts that send in one press. The row scrolls sideways and fades the edge with more to show; pills give a little under the press."
      >
        <SuggestionDemo />
      </SpecimenItem>
    </>
  );
}
