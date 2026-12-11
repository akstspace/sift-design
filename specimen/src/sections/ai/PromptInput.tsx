import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { IconAlertCircle, IconFileText, IconPhoto, IconRotate, IconSearch } from "@tabler/icons-react";
import type { FileUIPart } from "ai";
import { Attachment, AttachmentContent, AttachmentMedia, AttachmentTitle } from "@sift-design/ui/attachment";
import { Bubble, BubbleContent } from "@sift-design/ui/bubble";
import { Button } from "@sift-design/ui/button";
import { DropdownMenuLabel, DropdownMenuSeparator } from "@sift-design/ui/dropdown-menu";
import { Marker, MarkerContent } from "@sift-design/ui/marker";
import { Message, MessageContent, MessageFooter, MessageHeader } from "@sift-design/ui/message";
import {
  MessageScroller,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@sift-design/ui/message-scroller";
import {
  PromptInput,
  PromptInputActionAddAttachments,
  PromptInputActionAddScreenshot,
  PromptInputActionMenu,
  PromptInputActionMenuContent,
  PromptInputActionMenuItem,
  PromptInputActionMenuTrigger,
  PromptInputAttachment,
  PromptInputAttachments,
  PromptInputBody,
  PromptInputButton,
  PromptInputFooter,
  PromptInputProvider,
  PromptInputSelect,
  PromptInputSelectContent,
  PromptInputSelectItem,
  PromptInputSelectTrigger,
  PromptInputSelectValue,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools,
  usePromptInputAttachments,
  usePromptInputController,
  type PromptInputMessage,
} from "@sift-design/ui/ai/prompt-input";
import { SpecimenItem } from "../../frame";

type Status = "ready" | "submitted" | "streaming" | "error";
type Turn = {
  id: string;
  text: string;
  files: FileUIPart[];
  model: string;
  search: boolean;
  reply: string;
  state: "waiting" | "streaming" | "done" | "stopped";
};

const models = ["Meadowlark 3", "Quarry Swift", "Tidewater 2"];
const draft =
  "The pepper starts on bench 4 have curled leaves again. I attached a photo and this week's watering log. What should John check before Saturday?";
const reply =
  "The photo shows curled leaves with sticky patches on the undersides. That points to aphids more than water stress. The log shows normal watering on bench 4: 2 cycles a day, 1.2 L per tray. Ask John to check trays 3 to 6 leaf by leaf, and keep those trays off the Saturday crates until they are clean.";
const replyWords = reply.split(" ");

// Mock files, made in the page. Nothing loads from the network.
function benchPhoto() {
  const canvas = document.createElement("canvas");
  canvas.width = 480;
  canvas.height = 360;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const style = getComputedStyle(document.documentElement);
    const color = (token: string) => style.getPropertyValue(token).trim();
    ctx.fillStyle = color("--umber");
    ctx.fillRect(0, 0, 480, 360);
    for (let row = 0; row < 2; row += 1) {
      for (let col = 0; col < 3; col += 1) {
        const x = 24 + col * 152;
        const y = 24 + row * 162;
        ctx.fillStyle = color("--slate");
        ctx.globalAlpha = 0.35;
        ctx.fillRect(x, y, 128, 138);
        ctx.globalAlpha = 1;
        const cx = x + 64;
        const cy = y + 69;
        for (let leaf = 0; leaf < 5; leaf += 1) {
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate((leaf / 5) * Math.PI * 2 + row + col);
          ctx.fillStyle = color(leaf % 2 ? "--cat-6" : "--cat-1");
          ctx.beginPath();
          ctx.ellipse(0, -30, 16, 32, 0, 0, Math.PI * 2);
          ctx.fill();
          if ((row + col + leaf) % 3 === 0) {
            ctx.fillStyle = color("--chartreuse");
            ctx.beginPath();
            ctx.arc(4, -34, 5, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }
    }
  }
  const data = canvas.toDataURL("image/jpeg", 0.86).split(",")[1] ?? "";
  const bytes = Uint8Array.from(atob(data), (char) => char.charCodeAt(0));
  return new File([bytes], "bench-4-peppers.jpg", { type: "image/jpeg" });
}

function wateringLog() {
  const rows = [
    "date,bench,cycles,litres_per_tray",
    "2026-11-04,4,2,1.2",
    "2026-11-05,4,2,1.2",
    "2026-11-06,4,2,1.1",
    "2026-11-07,4,2,1.2",
    "2026-11-08,4,2,1.2",
    "2026-11-09,4,2,1.2",
  ];
  return new File([rows.join("\n")], "bench-4-watering.csv", { type: "text/csv" });
}

/** Recent files in the action menu attach a known file without the file dialog. */
function RecentFiles() {
  const attachments = usePromptInputAttachments();
  return (
    <>
      <DropdownMenuSeparator />
      <DropdownMenuLabel className="text-[12px] font-medium text-muted-foreground">Recent files</DropdownMenuLabel>
      <PromptInputActionMenuItem onSelect={() => attachments.add([benchPhoto()])}>
        <IconPhoto aria-hidden className="size-4" />
        bench-4-peppers.jpg
      </PromptInputActionMenuItem>
      <PromptInputActionMenuItem onSelect={() => attachments.add([wateringLog()])}>
        <IconFileText aria-hidden className="size-4" />
        bench-4-watering.csv
      </PromptInputActionMenuItem>
    </>
  );
}

function SentFiles({ files }: { files: FileUIPart[] }) {
  if (!files.length) return null;
  return (
    <div className="flex flex-wrap justify-end gap-1.5">
      {files.map((file) => {
        const image = file.mediaType.startsWith("image/");
        return (
          <Attachment key={file.filename} size="xs" className="min-w-0 text-[12px]">
            <AttachmentMedia variant={image ? "image" : "icon"}>
              {image ? <img alt="" src={file.url} /> : <IconFileText aria-hidden />}
            </AttachmentMedia>
            <AttachmentContent>
              <AttachmentTitle>{file.filename}</AttachmentTitle>
            </AttachmentContent>
          </Attachment>
        );
      })}
    </div>
  );
}

function Thread({ turns }: { turns: Turn[] }) {
  return (
    <MessageScrollerProvider>
      <MessageScroller className="h-[208px]">
        <MessageScrollerViewport className="pr-1" aria-label="Conversation with the Larkspur assistant">
          <MessageScrollerContent className="justify-end gap-4 pb-1">
            <MessageScrollerItem messageId="day">
              <Marker variant="separator">
                <MarkerContent>
                  <time dateTime="2026-11-10T08:52" className="font-mono text-[12px]">
                    Today · 08:52
                  </time>
                </MarkerContent>
              </Marker>
            </MessageScrollerItem>
            <MessageScrollerItem messageId="earlier-question">
              <Message align="end">
                <MessageContent>
                  <MessageHeader>Jane Doe</MessageHeader>
                  <Bubble>
                    <BubbleContent>Did Climate watch flag anything in Polytunnel 2 overnight?</BubbleContent>
                  </Bubble>
                </MessageContent>
              </Message>
            </MessageScrollerItem>
            <MessageScrollerItem messageId="earlier-answer">
              <Message>
                <MessageContent>
                  <MessageHeader>Larkspur assistant</MessageHeader>
                  <Bubble variant="outline">
                    <BubbleContent>
                      Humidity reached 84% at 05:40. The vents stayed closed until 07:10, and bench 4 was the wettest
                      spot.
                    </BubbleContent>
                  </Bubble>
                </MessageContent>
              </Message>
            </MessageScrollerItem>
            {turns.flatMap((turn) => [
              <MessageScrollerItem key={`${turn.id}-question`} messageId={`${turn.id}-question`}>
                <Message align="end" arrival>
                  <MessageContent>
                    <MessageHeader>Jane Doe</MessageHeader>
                    {turn.text && (
                      <Bubble>
                        <BubbleContent>{turn.text}</BubbleContent>
                      </Bubble>
                    )}
                    <SentFiles files={turn.files} />
                  </MessageContent>
                </Message>
              </MessageScrollerItem>,
              <MessageScrollerItem key={`${turn.id}-answer`} messageId={`${turn.id}-answer`}>
                <Message arrival>
                  <MessageContent>
                    <MessageHeader>Larkspur assistant</MessageHeader>
                    <Bubble variant="outline">
                      <BubbleContent>
                        {turn.state === "waiting" ? (
                          <span className="shimmer text-muted-foreground">Reading the photo and the watering log</span>
                        ) : (
                          turn.reply
                        )}
                      </BubbleContent>
                    </Bubble>
                    {(turn.state === "done" || turn.state === "stopped") && (
                      <MessageFooter>
                        {turn.state === "stopped"
                          ? "Stopped. This reply is incomplete."
                          : `${turn.model}${turn.search ? " · searched greenhouse records" : ""}`}
                      </MessageFooter>
                    )}
                  </MessageContent>
                </Message>
              </MessageScrollerItem>,
            ])}
          </MessageScrollerContent>
        </MessageScrollerViewport>
      </MessageScroller>
    </MessageScrollerProvider>
  );
}

function LarkspurComposer() {
  const controller = usePromptInputController();
  const [status, setStatus] = useState<Status>("ready");
  const [model, setModel] = useState(models[0]);
  const [search, setSearch] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [notice, setNotice] = useState("");
  const [failNext, setFailNext] = useState(false);
  const [seeded, setSeeded] = useState(false);
  const seedRef = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const generating = status === "submitted" || status === "streaming";
  const latest = turns.at(-1);

  const cancelTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Start with the photo and the log attached. The row mounts with them, so nothing animates on load.
  useLayoutEffect(() => {
    if (seedRef.current) return;
    seedRef.current = true;
    controller.attachments.add([benchPhoto(), wateringLog()]);
    setSeeded(true);
  }, [controller.attachments]);

  const updateTurn = (id: string, change: Partial<Turn>) =>
    setTurns((current) => current.map((turn) => (turn.id === id ? { ...turn, ...change } : turn)));

  const submit = (message: PromptInputMessage) => {
    if (generating || (!message.text.trim() && message.files.length === 0)) return;
    if (failNext) {
      setFailNext(false);
      setStatus("error");
      setNotice("The message did not reach the assistant. Your draft and files are still here.");
      // A thrown error tells the prompt input to keep the draft and the files.
      throw new Error("Send failed in the demo.");
    }
    const id = `turn-${Date.now()}`;
    setNotice("");
    setStatus("submitted");
    setTurns((current) => [
      ...current,
      { id, text: message.text.trim(), files: message.files, model, search, reply: "", state: "waiting" },
    ]);
    cancelTimers();
    timers.current.push(
      setTimeout(() => {
        setStatus("streaming");
        updateTurn(id, { state: "streaming" });
        replyWords.forEach((_, index) => {
          timers.current.push(
            setTimeout(
              () => {
                const done = index === replyWords.length - 1;
                updateTurn(id, { reply: replyWords.slice(0, index + 1).join(" "), state: done ? "done" : "streaming" });
                if (done) setStatus("ready");
              },
              (index + 1) * 55,
            ),
          );
        });
      }, 900),
    );
  };

  const stop = () => {
    cancelTimers();
    setStatus("ready");
    if (latest) updateTurn(latest.id, { state: "stopped" });
  };

  const startOver = () => {
    cancelTimers();
    setTurns([]);
    setStatus("ready");
    setNotice("");
    setFailNext(false);
    setModel(models[0]);
    setSearch(false);
    controller.attachments.clear();
    controller.textInput.setInput(draft);
    controller.attachments.add([benchPhoto(), wateringLog()]);
  };

  const empty = !controller.textInput.value.trim() && controller.attachments.files.length === 0;
  const announcement =
    status === "submitted"
      ? "Sending message"
      : status === "streaming"
        ? "Generating reply"
        : latest?.state === "stopped"
          ? "Reply stopped"
          : latest?.state === "done"
            ? "Reply complete"
            : "";

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-3">
      <Thread turns={turns} />
      <PromptInput
        multiple
        maxFiles={4}
        onSubmit={submit}
        onError={(error) => setNotice(error.message)}
        aria-label="Message the Larkspur assistant"
      >
        {seeded && <PromptInputAttachments>{(file) => <PromptInputAttachment data={file} />}</PromptInputAttachments>}
        <PromptInputBody>
          <PromptInputTextarea
            aria-label="Message to the Larkspur assistant"
            aria-describedby={notice ? "larkspur-composer-hint larkspur-composer-notice" : "larkspur-composer-hint"}
            placeholder="Ask about a bench, an order or the market"
          />
        </PromptInputBody>
        <PromptInputFooter>
          <PromptInputTools>
            <PromptInputActionMenu>
              <PromptInputActionMenuTrigger />
              <PromptInputActionMenuContent className="w-56">
                <PromptInputActionAddAttachments />
                <PromptInputActionAddScreenshot />
                <RecentFiles />
              </PromptInputActionMenuContent>
            </PromptInputActionMenu>
            <PromptInputButton
              aria-pressed={search}
              tooltip="Search greenhouse records"
              onClick={() => setSearch((on) => !on)}
              className="rounded-full px-3"
            >
              <IconSearch aria-hidden className="size-4" />
              <span>Search</span>
            </PromptInputButton>
          </PromptInputTools>
          <div className="flex min-w-0 items-center gap-1.5">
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
            <PromptInputSubmit status={status} onStop={stop} disabled={status === "ready" && empty} />
          </div>
        </PromptInputFooter>
      </PromptInput>
      <p id="larkspur-composer-hint" className="px-1 text-[12px] text-muted-foreground">
        Enter sends. Shift + Enter adds a line. Drop files on the composer to attach them.
      </p>
      {notice && (
        <p id="larkspur-composer-notice" role="alert" className="flex items-start gap-1.5 px-1 text-[13px]">
          <IconAlertCircle aria-hidden className="mt-0.5 size-4 shrink-0 text-danger" />
          {notice}
        </p>
      )}
      <p className="sr-only" role="status">
        {announcement}
      </p>
      <div className="flex flex-wrap gap-2 border-t pt-3">
        <Button variant="outline" size="sm" onClick={startOver}>
          <IconRotate aria-hidden className="size-4" />
          Start over
        </Button>
        <Button
          variant="ghost"
          size="sm"
          aria-pressed={failNext}
          disabled={generating}
          onClick={() => setFailNext((on) => !on)}
        >
          <IconAlertCircle aria-hidden className="size-4" />
          {failNext ? "Next send will fail" : "Fail next send"}
        </Button>
      </div>
    </div>
  );
}

function TaskNoteComposer() {
  const [note, setNote] = useState("");
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-2">
      <PromptInput aria-label="Note for John Smith" onSubmit={(message) => setNote(message.text.trim())}>
        <PromptInputTextarea aria-label="Note for John Smith" placeholder="Add a note for John" className="min-h-12" />
        <PromptInputFooter>
          <span className="text-[12px] text-muted-foreground">Aphids on the pepper starts · bench 4</span>
          <PromptInputSubmit />
        </PromptInputFooter>
      </PromptInput>
      <p role="status" className="px-1 text-[12px] text-muted-foreground">
        {note ? `Note added: ${note}` : "Notes go to the task. John sees them on his next check."}
      </p>
    </div>
  );
}

export default function PromptInputExamples() {
  return (
    <>
      <SpecimenItem
        name="Prompt input"
        note="Write a message with files and a model. Files arrive softly, the field grows with the text, and send turns into stop while a reply runs."
        wide
      >
        <PromptInputProvider initialInput={draft}>
          <LarkspurComposer />
        </PromptInputProvider>
      </SpecimenItem>
      <SpecimenItem
        name="Prompt input compact"
        note="A short composer beside a task. The whole surface shows focus, and the field grows one line at a time."
        wide
      >
        <TaskNoteComposer />
      </SpecimenItem>
    </>
  );
}
