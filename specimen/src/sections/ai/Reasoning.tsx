import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { arrivalMotion, duration, leave, reflowTransition } from "@sift-design/tokens/motion";
import { IconFileText, IconPlayerPlay, IconPlayerTrackNext, IconRotate } from "@tabler/icons-react";
import { Bubble, BubbleContent } from "@sift-design/ui/bubble";
import { Button } from "@sift-design/ui/button";
import { Message, MessageContent } from "@sift-design/ui/message";
import { Reasoning, ReasoningContent, ReasoningTrigger } from "@sift-design/ui/ai/reasoning";
import {
  ChainOfThought,
  ChainOfThoughtContent,
  ChainOfThoughtHeader,
  ChainOfThoughtSearchResult,
  ChainOfThoughtSearchResults,
  ChainOfThoughtStep,
} from "@sift-design/ui/ai/chain-of-thought";
import { SpecimenItem } from "../../frame";

/** The thinking streams in these pieces, as a model would send them. */
const thought = [
  "Bench 4 is on irrigation zone 4. ",
  "The misting log shows zone 4 ran at 06:00 and 10:00, ",
  "then skipped the 14:00 cycle.",
  "\n\nSoil-moisture probe 3 fell from 38% to 21% ",
  "between 14:00 and 17:00. ",
  "Bench 3 is on the same schedule and stayed at 36%, ",
  "so the heat alone does not explain it.",
  "\n\nThe controller logged a valve fault on zone 4 at 13:58. ",
  "A stuck valve would skip the cycle and dry only this bench.",
];

const steps = [
  { id: "log", running: "Reading the misting log", done: "Read the misting log", fact: "48 rows" },
  {
    id: "faults",
    running: "Searching the controller faults for zone 4",
    done: "Searched the controller faults for zone 4",
    fact: "1 fault",
    results: ["controller-faults.log", "zone-4-valve.pdf"],
  },
  { id: "probe", running: "Comparing probe 3 with bench 3", done: "Compared probe 3 with bench 3", fact: "21% vs 36%" },
];

/** A question from Jane Doe, as the person's message in a chat. */
function Question({ children }: { children: ReactNode }) {
  return (
    <Message align="end">
      <MessageContent>
        <Bubble align="end">
          <BubbleContent>{children}</BubbleContent>
        </Bubble>
      </MessageContent>
    </Message>
  );
}

/**
 * The reply text. It fades in when the work ends, and the controls slide to make room. One key for every run, so a
 * quick stream and finish turns the leaving text around instead of stacking a second copy on it. It fades out in
 * place before the controls move, so the two never cover each other.
 */
function Answer({ show, children }: { show: boolean; children: ReactNode }) {
  const reduced = !!useReducedMotion();
  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.p
          key="answer"
          {...arrivalMotion(reduced)}
          exit={{ opacity: 0, transition: { duration: duration.instant, ease: leave } }}
          className="leading-relaxed text-foreground"
        >
          {children}
        </motion.p>
      )}
    </AnimatePresence>
  );
}

/** Quiet controls under a demo. They slide when the demo above them grows or shrinks. */
function Controls({ children }: { children: ReactNode }) {
  const reduced = !!useReducedMotion();
  return (
    <motion.div
      layout={reduced ? false : "position"}
      transition={{ layout: reflowTransition(reduced) }}
      className="flex flex-wrap items-center gap-2 border-t pt-3"
    >
      {children}
    </motion.div>
  );
}

function Mono({ children }: { children: ReactNode }) {
  return <span className="font-mono text-xs tabular-nums">{children}</span>;
}

function ReasoningDemo() {
  // Run 0 is the finished reply from earlier. Each stream is a new run.
  const [run, setRun] = useState(0);
  const [chunks, setChunks] = useState(thought.length);
  const streaming = chunks < thought.length;
  useEffect(() => {
    if (!streaming) return;
    const timer = setTimeout(() => setChunks((value) => value + 1), chunks === 0 ? 600 : 380);
    return () => clearTimeout(timer);
  }, [streaming, chunks]);
  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <Question>Why did bench 4 dry out on Tuesday?</Question>
      <Message>
        <MessageContent className="relative gap-3">
          <Reasoning key={run} isStreaming={streaming} duration={run === 0 ? 6 : undefined}>
            <ReasoningTrigger />
            <ReasoningContent>{thought.slice(0, chunks).join("")}</ReasoningContent>
          </Reasoning>
          <Answer show={!streaming}>
            The zone 4 valve stuck at 13:58, so bench 4 missed the 14:00 misting cycle. Water bench 4 by hand today, and
            replace the valve before Thursday.
          </Answer>
        </MessageContent>
      </Message>
      <Controls>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setRun((value) => value + 1);
            setChunks(0);
          }}
        >
          <IconPlayerPlay aria-hidden="true" />
          Stream reasoning
        </Button>
        <Button variant="ghost" size="sm" disabled={!streaming} onClick={() => setChunks(thought.length)}>
          <IconPlayerTrackNext aria-hidden="true" />
          Finish reasoning
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={run === 0}
          onClick={() => {
            setRun(0);
            setChunks(thought.length);
          }}
        >
          <IconRotate aria-hidden="true" />
          Reset reasoning
        </Button>
      </Controls>
    </div>
  );
}

function ChainDemo() {
  // Run 0 is the finished reply from earlier, opened to show its steps. A new stream keeps the same chain, so the old
  // steps leave and the body shrinks. Only a reset builds it again.
  const [run, setRun] = useState(0);
  const [resets, setResets] = useState(0);
  const [current, setCurrent] = useState(steps.length);
  const streaming = current < steps.length;
  useEffect(() => {
    if (!streaming) return;
    const timer = setTimeout(() => setCurrent((value) => value + 1), 1300);
    return () => clearTimeout(timer);
  }, [streaming, current]);
  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <Question>What happened to zone 4 on Tuesday?</Question>
      <Message>
        <MessageContent className="relative gap-3">
          <ChainOfThought key={resets} isStreaming={streaming} defaultOpen>
            <ChainOfThoughtHeader>
              {streaming ? (
                "Checking zone 4"
              ) : (
                <>
                  Checked zone 4 in <Mono>{steps.length}</Mono> steps
                </>
              )}
            </ChainOfThoughtHeader>
            <ChainOfThoughtContent>
              {steps.slice(0, current + 1).map((step, index) => {
                const done = index < current;
                return (
                  <ChainOfThoughtStep
                    key={step.id}
                    label={done ? step.done : step.running}
                    status={done ? "complete" : "active"}
                    description={done ? step.fact : undefined}
                  >
                    {done && step.results && (
                      <ChainOfThoughtSearchResults>
                        {step.results.map((result) => (
                          <ChainOfThoughtSearchResult key={result}>
                            <IconFileText aria-hidden="true" />
                            <span className="font-mono">{result}</span>
                          </ChainOfThoughtSearchResult>
                        ))}
                      </ChainOfThoughtSearchResults>
                    )}
                  </ChainOfThoughtStep>
                );
              })}
            </ChainOfThoughtContent>
          </ChainOfThought>
          <Answer show={!streaming}>
            Zone 4 skipped the 14:00 cycle after a valve fault at 13:58. Probe 3 fell to 21%, while bench 3 stayed at
            36%.
          </Answer>
        </MessageContent>
      </Message>
      <Controls>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setRun((value) => value + 1);
            setCurrent(0);
          }}
        >
          <IconPlayerPlay aria-hidden="true" />
          Stream steps
        </Button>
        <Button variant="ghost" size="sm" disabled={!streaming} onClick={() => setCurrent(steps.length)}>
          <IconPlayerTrackNext aria-hidden="true" />
          Finish steps
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={run === 0}
          onClick={() => {
            setRun(0);
            setResets((value) => value + 1);
            setCurrent(steps.length);
          }}
        >
          <IconRotate aria-hidden="true" />
          Reset steps
        </Button>
      </Controls>
    </div>
  );
}

export default function ReasoningExamples() {
  return (
    <>
      <SpecimenItem
        name="Reasoning"
        note="Show the agent's thinking on one Trace line. It opens and shimmers while the thinking streams, then closes and says how long it took."
      >
        <ReasoningDemo />
      </SpecimenItem>
      <SpecimenItem
        name="Chain of thought"
        note="Show the steps an agent takes under one summary line. Each new step arrives below the last one, and only the running step shimmers."
      >
        <ChainDemo />
      </SpecimenItem>
    </>
  );
}
