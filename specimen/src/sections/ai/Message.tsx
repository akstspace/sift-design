import { useEffect, useRef, useState } from "react";
import { Button } from "@sift-design/ui/button";
import { MessageHeader } from "@sift-design/ui/message";
import { Marker, MarkerContent, MarkerIcon } from "@sift-design/ui/marker";
import { Spinner } from "@sift-design/ui/spinner";
import {
  Message,
  MessageAction,
  MessageActions,
  MessageAttachment,
  MessageAttachments,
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
import { CopyStateIcon } from "@sift-design/ui/ai/copy-icon";
import { Shimmer } from "@sift-design/ui/ai/shimmer";
import { IconCheck, IconCircleX, IconRefresh, IconThumbDown, IconThumbUp } from "@tabler/icons-react";
import { SpecimenItem } from "../../frame";

const question = "What should we check in the propagation house today?";
const answers = [
  `### Start with the misting nozzles

The propagation house reached **31°C at 14:10**. The vents were closed. Check ventilation before the next misting cycle.

1. Ask John Smith to open the roof vents.
2. Check each nozzle for a clear spray pattern.
3. Record the temperature after **15 minutes**.

| Area | Next action | Owner |
| --- | --- | --- |
| Propagation house | Check misting nozzles | John Smith |
| Bench 4 | Inspect pepper starts | Jane Doe |

Log the follow-up reading against \`probe-3\`:

\`\`\`yaml
area: propagation-house
check: misting-nozzles
follow_up_minutes: 15
\`\`\`

See the [misting checklist](https://larkspur.example/guides/misting) before you start.

> These checks use the attached notes. No equipment settings have changed.`,
  `### Check airflow first

Ask **John Smith** to open the roof vents. Wait **15 minutes**, then compare the temperature with the earlier **31°C** reading.

- Check the misting nozzles while the house cools.
- Keep the pepper starts out of direct midday sun.
- Record the result against \`probe-3\`.

If the temperature stays high, ask Jane Doe to inspect the vent controls.

> This answer puts ventilation before irrigation. No equipment settings have changed.`,
  `### Share the checks

**John Smith:** check the roof vents and misting nozzles in the propagation house.

**Jane Doe:** inspect the pepper starts on bench 4 and record any signs of heat stress.

**Alex Lee:** confirm that the next delivery will not block access to the propagation house.

Review the readings together after **15 minutes**.

> This answer divides the work between three people. No tasks have been assigned.`,
];
const words = (text: string) => text.match(/\S+\s*/g) ?? [];
const file = {
  type: "file" as const,
  mediaType: "text/csv",
  filename: "propagation-notes.csv",
  url: "data:text/csv,area%2Ctemperature%0Apropagation-house%2C31",
};

type Copy = "idle" | "copied" | "failed";
function useCopy(text: string) {
  const [state, setState] = useState<Copy>("idle");
  useEffect(() => {
    if (state === "idle") return;
    const timer = window.setTimeout(() => setState("idle"), 2000);
    return () => window.clearTimeout(timer);
  }, [state]);
  useEffect(() => setState("idle"), [text]);
  const copy = () =>
    navigator.clipboard.writeText(text).then(
      () => setState("copied"),
      () => setState("failed"),
    );
  const label = state === "copied" ? "Copied" : state === "failed" ? "Copy failed. Try again" : undefined;
  return { state, copy, label };
}

function MessageDemo() {
  // Two answers exist. Retry writes the third; after that it writes the current answer again.
  const [versions, setVersions] = useState(2);
  const [branch, setBranch] = useState(0);
  const [stream, setStream] = useState<{ index: number; count: number } | null>(null);
  const [attached, setAttached] = useState(true);
  const [feedback, setFeedback] = useState<("good" | "bad" | null)[]>([null, null, null]);
  const [status, setStatus] = useState("");
  const timer = useRef<number | undefined>(undefined);
  const streaming = stream !== null;

  useEffect(() => {
    if (!stream) return;
    const total = words(answers[stream.index]).length;
    if (stream.count >= total) {
      setStream(null);
      setStatus("Answer ready.");
      return;
    }
    timer.current = window.setTimeout(() => setStream({ ...stream, count: stream.count + 1 }), 24);
    return () => window.clearTimeout(timer.current);
  }, [stream]);

  const write = (index: number) => {
    setStream({ index, count: 1 });
    setStatus("Larkspur is writing an answer.");
  };
  const retry = () => {
    if (versions < answers.length) {
      setVersions(versions + 1);
      setBranch(versions);
      write(versions);
    } else write(branch);
  };
  const stop = () => {
    setStream(null);
    setStatus("Answer stopped. Replay it to see the full text.");
  };
  const textAt = (index: number) =>
    stream?.index === index ? words(answers[index]).slice(0, stream.count).join("") : answers[index];
  const userCopy = useCopy(question);
  const replyCopy = useCopy(answers[branch]);
  const rate = (value: "good" | "bad") =>
    setFeedback((current) => current.map((item, index) => (index === branch ? (item === value ? null : value) : item)));

  return (
    <div className="mx-auto flex w-full max-w-[720px] min-w-0 flex-col gap-6">
      <Message from="user">
        <MessageHeader className="px-4">Jane Doe</MessageHeader>
        <MessageAttachments>
          {attached && <MessageAttachment data={file} onRemove={() => setAttached(false)} />}
        </MessageAttachments>
        <MessageContent>{question}</MessageContent>
        <MessageActions>
          <MessageAction label={userCopy.label ?? "Copy message"} onClick={userCopy.copy}>
            <CopyStateIcon state={userCopy.state} />
          </MessageAction>
        </MessageActions>
      </Message>
      <Message from="assistant">
        <MessageHeader className="gap-2 px-0">
          <span className="text-foreground">Larkspur</span>
          <span role="status">{streaming ? "Writing an answer…" : status || "Answered from the attached notes"}</span>
        </MessageHeader>
        <MessageBranch key={versions} defaultBranch={branch} onBranchChange={setBranch}>
          <MessageBranchContent>
            {answers.slice(0, versions).map((answer, index) => (
              <MessageContent key={answer.slice(0, 24)}>
                <MessageResponse isAnimating={stream?.index === index}>{textAt(index)}</MessageResponse>
              </MessageContent>
            ))}
          </MessageBranchContent>
          <MessageToolbar>
            <MessageActions className={streaming ? "invisible" : undefined}>
              <MessageAction label={replyCopy.label ?? "Copy answer"} onClick={replyCopy.copy}>
                <CopyStateIcon state={replyCopy.state} />
              </MessageAction>
              <MessageAction
                label="Good answer"
                aria-pressed={feedback[branch] === "good"}
                onClick={() => rate("good")}
              >
                <IconThumbUp aria-hidden className={feedback[branch] === "good" ? "fill-current" : undefined} />
              </MessageAction>
              <MessageAction label="Bad answer" aria-pressed={feedback[branch] === "bad"} onClick={() => rate("bad")}>
                <IconThumbDown aria-hidden className={feedback[branch] === "bad" ? "fill-current" : undefined} />
              </MessageAction>
              <MessageAction label="Retry" onClick={retry}>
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
      <div className="flex flex-wrap gap-2 border-t pt-3">
        <Button size="sm" variant="outline" onClick={() => (streaming ? stop() : write(branch))}>
          {streaming ? "Stop the answer" : "Replay this answer"}
        </Button>
        <Button size="sm" variant="ghost" disabled={attached} onClick={() => setAttached(true)}>
          Restore attachment
        </Button>
      </div>
    </div>
  );
}

type Step = { label: string; ms: number };
const steps: Step[] = [
  { label: "Reading 3 propagation notes…", ms: 1400 },
  { label: "Comparing the bench 4 readings…", ms: 1200 },
];

function ShimmerDemo() {
  const [run, setRun] = useState<{ step: number } | null>(null);
  const [result, setResult] = useState<"done" | "stopped">("done");
  useEffect(() => {
    if (!run) return;
    const timer = window.setTimeout(() => {
      if (run.step + 1 < steps.length) setRun({ step: run.step + 1 });
      else {
        setRun(null);
        setResult("done");
      }
    }, steps[run.step].ms);
    return () => window.clearTimeout(timer);
  }, [run]);
  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex min-h-[68px] flex-col justify-center gap-2 rounded-md bg-subtle px-3 py-2.5">
        <p className="text-[13px] font-medium">Morning climate check</p>
        <Marker role="status" className="text-[13px]">
          <MarkerIcon>
            {run ? (
              <Spinner className="size-4" />
            ) : result === "done" ? (
              <IconCheck className="text-good" />
            ) : (
              <IconCircleX />
            )}
          </MarkerIcon>
          <MarkerContent>
            {run ? (
              // The shimmer runs only while a step is running. It stops on the frame the step ends.
              <Shimmer as="span" className="text-[13px]">
                {steps[run.step].label}
              </Shimmer>
            ) : result === "done" ? (
              <>
                Checked 3 notes in <span className="font-mono text-[12px] tabular-nums">2.6s</span>. Bench 4 runs warm.
              </>
            ) : (
              "Check stopped. No readings were compared."
            )}
          </MarkerContent>
        </Marker>
      </div>
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            if (run) {
              setRun(null);
              setResult("stopped");
            } else setRun({ step: 0 });
          }}
        >
          {run ? "Stop the check" : "Run the check again"}
        </Button>
      </div>
    </div>
  );
}

export default function MessageExamples() {
  return (
    <>
      <SpecimenItem
        name="Message"
        note="One turn: the person's message in a bubble and the answer as prose. Actions appear on hover or focus and stay visible on touch; versions slide in from the side they come from."
        wide
      >
        <MessageDemo />
      </SpecimenItem>
      <SpecimenItem
        name="Shimmer"
        note="A highlight that sweeps across a status line while work runs. It stops on the frame the work ends; reduced motion shows plain text."
      >
        <ShimmerDemo />
      </SpecimenItem>
    </>
  );
}
