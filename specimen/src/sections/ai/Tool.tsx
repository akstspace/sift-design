import { type ReactNode, useEffect, useRef, useState } from "react";
import type { ToolUIPart } from "ai";
import {
  IconAlertTriangle,
  IconBasket,
  IconCalendarTime,
  IconFileText,
  IconPlayerPlay,
  IconRefresh,
  IconSearch,
  IconTemperature,
  IconTerminal2,
} from "@tabler/icons-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { duration, leave, spring } from "@sift-design/tokens/motion";
import { Bubble, BubbleContent } from "@sift-design/ui/bubble";
import { Button } from "@sift-design/ui/button";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@sift-design/ui/item";
import { Message, MessageContent } from "@sift-design/ui/message";
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockTitle,
  CodeBlockLanguageSelector,
  CodeBlockLanguageSelectorTrigger,
  CodeBlockLanguageSelectorValue,
  CodeBlockLanguageSelectorContent,
  CodeBlockLanguageSelectorItem,
  CodeBlockCopyButton,
  CodeBlockFilename,
  CodeBlockHeader,
} from "@sift-design/ui/ai/code-block";
import { Snippet, SnippetAddon, SnippetCopyButton, SnippetInput, SnippetText } from "@sift-design/ui/ai/snippet";
import { Tool, ToolContent, ToolHeader, ToolInput, ToolOutput, ToolTail } from "@sift-design/ui/ai/tool";
import { SpecimenItem } from "../../frame";

/** Space for a new row grows on spring.smooth and closes on spring.exit, so nothing below jumps. */
function GrowPanel({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className="overflow-hidden"
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: "auto", opacity: 1, transitionEnd: { overflow: "visible" } }}
      exit={{
        height: 0,
        opacity: 0,
        overflow: "hidden",
        transition: reduced
          ? { duration: duration.instant }
          : { height: spring.exit, opacity: { duration: duration.instant, ease: leave } },
      }}
      transition={
        reduced
          ? { duration: duration.quick }
          : { height: spring.smooth, opacity: { duration: duration.quick, ease: "linear" } }
      }
    >
      {children}
    </motion.div>
  );
}

function Grow({ show, children }: { show: boolean; children: ReactNode }) {
  return <AnimatePresence initial={false}>{show && <GrowPanel>{children}</GrowPanel>}</AnimatePresence>;
}

function useTimers() {
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  return {
    at: (ms: number, step: () => void) => void timers.current.push(setTimeout(step, ms)),
    clear: () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    },
  };
}

type Call = { state: ToolUIPart["state"]; approval?: { approved: boolean }; durationMs?: number };
type Answer = "confirmed" | "denied" | "failed";

const sensorInput = { area: "propagation-house", bench: 4, include: ["temperature", "humidity"] };
const sensorOutput = {
  bench: 4,
  temperature_c: 24.6,
  humidity_percent: 72,
  observed_at: "2026-12-11T06:10:00Z",
  status: "within_range",
};
const orderInput = { market: "saturday", date: "2026-12-12", orders: 14, crates: 42, notify: "email" };
const orderOutput = { confirmed: 14, crates: 42, pickup: "07:30", emailed: 14 };
const answers: Record<Answer, string> = {
  confirmed:
    "Bench 4 is within range at 24.6 °C and 72% humidity. I confirmed all 14 Saturday orders, 42 crates in total, and emailed each customer a 07:30 pickup time.",
  denied:
    "Bench 4 is within range at 24.6 °C and 72% humidity. I did not confirm the Saturday orders, so no customer was emailed.",
  failed:
    "I could not reach the sensor hub in the propagation house, so I have no new readings for bench 4. Check the hub connection, then ask me again. I stopped before the Saturday orders.",
};
// The demo opens where the person has a decision to make: the read is done and the write waits for approval.
const waiting: { sensor: Call; order: Call } = {
  sensor: { state: "output-available", durationMs: 1200 },
  order: { state: "approval-requested" },
};

/** The Larkspur assistant checks a bench and confirms market orders, with an approval for the write. */
function AssistantTools() {
  const { at, clear } = useTimers();
  const [sensor, setSensor] = useState<Call | null>(waiting.sensor);
  const [order, setOrder] = useState<Call | null>(waiting.order);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const orderRow = useRef<HTMLDivElement>(null);
  const toggle = (id: string) => (value: boolean) => setOpen((current) => ({ ...current, [id]: value }));

  function start(fail: boolean) {
    clear();
    setSensor(null);
    setOrder(null);
    setAnswer(null);
    setOpen({});
    at(260, () => setSensor({ state: "input-streaming" }));
    at(760, () => setSensor({ state: "input-available" }));
    if (fail) {
      at(2560, () => {
        setSensor({ state: "output-error", durationMs: 1800 });
        setOpen({ sensor: true });
      });
      at(2900, () => setAnswer("failed"));
      return;
    }
    at(1960, () => setSensor({ state: "output-available", durationMs: 1200 }));
    at(2260, () => setOrder({ state: "input-streaming" }));
    at(2760, () => setOrder({ state: "approval-requested" }));
  }
  function answerApproval(approved: boolean) {
    clear();
    orderRow.current?.querySelector<HTMLButtonElement>("button")?.focus();
    if (!approved) {
      setOrder({ state: "output-denied" });
      at(320, () => setAnswer("denied"));
      return;
    }
    setOrder({ state: "approval-responded", approval: { approved: true } });
    at(320, () => setOrder({ state: "input-available" }));
    at(1720, () => setOrder({ state: "output-available", durationMs: 1400 }));
    at(2020, () => setAnswer("confirmed"));
  }
  function reset() {
    clear();
    setSensor(waiting.sensor);
    setOrder(waiting.order);
    setAnswer(null);
    setOpen({});
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-5">
      <div className="flex flex-col gap-4">
        <Message align="end">
          <MessageContent>
            <Bubble align="end" variant="muted">
              <BubbleContent>Is bench 4 holding up? And please confirm the Saturday crate orders.</BubbleContent>
            </Bubble>
          </MessageContent>
        </Message>
        <div className="flex min-w-0 flex-col">
          <Grow show={!!sensor}>
            {sensor && (
              <Tool open={!!open.sensor} onOpenChange={toggle("sensor")}>
                <ToolHeader
                  type="tool-check_sensor_hub"
                  state={sensor.state}
                  icon={IconTemperature}
                  durationMs={sensor.durationMs}
                />
                <ToolContent>
                  <ToolInput input={sensor.state === "input-streaming" ? { area: "propagation-house" } : sensorInput} />
                  <ToolOutput
                    output={sensor.state === "output-available" ? sensorOutput : undefined}
                    errorText={
                      sensor.state === "output-error"
                        ? "The sensor hub did not respond. It may be offline or out of range."
                        : undefined
                    }
                  />
                </ToolContent>
              </Tool>
            )}
          </Grow>
          <Grow show={!!order}>
            {order && (
              <div ref={orderRow}>
                <Tool open={!!open.order} onOpenChange={toggle("order")}>
                  <ToolHeader
                    type="tool-confirm_market_orders"
                    state={order.state}
                    approval={order.approval}
                    icon={IconBasket}
                    durationMs={order.durationMs}
                  />
                  <ToolContent>
                    <ToolInput input={order.state === "input-streaming" ? { market: "saturday" } : orderInput} />
                    {order.state === "output-available" && <ToolOutput output={orderOutput} errorText={undefined} />}
                    {order.state === "output-denied" && (
                      <p className="text-[13px]">Jane Doe denied this call. No orders were confirmed.</p>
                    )}
                  </ToolContent>
                </Tool>
              </div>
            )}
          </Grow>
          <Grow show={order?.state === "approval-requested"}>
            <ItemGroup className="pt-2">
              <Item variant="outline" size="sm" reflow={false}>
                <ItemMedia variant="icon">
                  <IconBasket aria-hidden="true" />
                </ItemMedia>
                <ItemContent className="min-w-48">
                  <ItemTitle>Confirm 14 Saturday orders?</ItemTitle>
                  <ItemDescription>The assistant emails each customer a pickup time.</ItemDescription>
                </ItemContent>
                <ItemActions className="ml-auto">
                  <Button size="sm" variant="outline" onClick={() => answerApproval(false)}>
                    Deny
                  </Button>
                  <Button size="sm" onClick={() => answerApproval(true)}>
                    Approve
                  </Button>
                </ItemActions>
              </Item>
            </ItemGroup>
          </Grow>
          <Grow show={!!answer}>{answer && <p className="pt-3 text-[14px] leading-relaxed">{answers[answer]}</p>}</Grow>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={() => start(false)}>
          <IconPlayerPlay aria-hidden="true" />
          Run
        </Button>
        <Button size="sm" variant="ghost" onClick={() => start(true)}>
          <IconAlertTriangle aria-hidden="true" />
          Run with a failure
        </Button>
        <Button size="sm" variant="ghost" onClick={reset}>
          <IconRefresh aria-hidden="true" />
          Reset
        </Button>
      </div>
    </div>
  );
}

const example = `type Reading = {
  bench: number;
  temperature_c: number;
  humidity_percent: number;
};

export function BenchReading({ reading }: { reading: Reading }) {
  return (
    <section aria-label={\`Bench \${reading.bench}\`}>
      <p>Temperature: {reading.temperature_c} °C</p>
      <p>Humidity: {reading.humidity_percent}%</p>
    </section>
  );
}`;

function SensorCode() {
  const [language, setLanguage] = useState<"tsx" | "json">("tsx");
  return (
    <CodeBlock
      code={language === "tsx" ? example : JSON.stringify(sensorOutput, null, 2)}
      language={language}
      showLineNumbers
    >
      <CodeBlockHeader>
        <CodeBlockTitle>
          <CodeBlockFilename>{language === "tsx" ? "bench-reading.tsx" : "sensor-reading.json"}</CodeBlockFilename>
        </CodeBlockTitle>
        <CodeBlockActions>
          <CodeBlockLanguageSelector value={language} onValueChange={(value) => setLanguage(value as "tsx" | "json")}>
            <CodeBlockLanguageSelectorTrigger>
              <CodeBlockLanguageSelectorValue />
            </CodeBlockLanguageSelectorTrigger>
            <CodeBlockLanguageSelectorContent>
              <CodeBlockLanguageSelectorItem value="tsx">TSX</CodeBlockLanguageSelectorItem>
              <CodeBlockLanguageSelectorItem value="json">JSON</CodeBlockLanguageSelectorItem>
            </CodeBlockLanguageSelectorContent>
          </CodeBlockLanguageSelector>
          <CodeBlockCopyButton />
        </CodeBlockActions>
      </CodeBlockHeader>
    </CodeBlock>
  );
}

type CompactCall = {
  id: string;
  icon: typeof IconFileText;
  verb?: string;
  /** The verb while the call runs. */
  runningVerb?: string;
  target: string;
  toolName: string;
  state: ToolUIPart["state"];
  input: Record<string, unknown>;
  output?: string;
  errorText?: string;
  durationMs?: number;
};

const inspectLines = [
  "bench 4  zone A  moisture 37%  ok",
  "bench 4  zone B  moisture 35%  ok",
  "bench 4  zone C  moisture 23%  low",
  "outer nozzle  flow 0.6 L/min  expected 1.1",
];

const finishedCalls: CompactCall[] = [
  {
    id: "read",
    icon: IconFileText,
    verb: "Read",
    runningVerb: "Reading",
    target: "bench-4-readings.csv",
    toolName: "read",
    state: "output-available",
    input: { path: "records/benches/bench-4-readings.csv" },
    output: "time,zone,moisture\n06:00,A,37\n06:00,B,35\n06:00,C,23",
    durationMs: 380,
  },
  {
    id: "search",
    icon: IconSearch,
    verb: "Searched for",
    runningVerb: "Searching for",
    target: "nozzle",
    toolName: "grep",
    state: "output-available",
    input: { pattern: "nozzle", path: "records/inspections" },
    output: "inspection-2026-11-08.md: Reduced flow at the outer nozzle on bench 4.",
    durationMs: 210,
  },
  {
    id: "inspect",
    icon: IconTerminal2,
    target: "larkspur sensors inspect --bench 4",
    toolName: "bash",
    state: "output-available",
    input: { command: "larkspur sensors inspect --bench 4" },
    output: inspectLines.join("\n"),
    durationMs: 2140,
  },
  {
    id: "schedule",
    icon: IconCalendarTime,
    verb: "Checked the schedule for",
    runningVerb: "Checking the schedule for",
    target: "bench 4",
    toolName: "check_irrigation_schedule",
    state: "output-error",
    input: { bench: 4 },
    errorText: "The schedule service did not respond within 5 seconds.",
    durationMs: 5000,
  },
];

function CompactTools() {
  const { at, clear } = useTimers();
  const [calls, setCalls] = useState<CompactCall[]>(finishedCalls);
  const [answered, setAnswered] = useState(true);
  const [running, setRunning] = useState(false);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const add = (id: string) => {
    const call = finishedCalls.find((c) => c.id === id)!;
    setCalls((list) => [...list, { ...call, state: "input-available", output: undefined, errorText: undefined }]);
  };
  const update = (id: string, patch: Partial<CompactCall>) =>
    setCalls((list) => list.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  const finish = (id: string) => update(id, { ...finishedCalls.find((c) => c.id === id)! });

  function replay() {
    clear();
    setRunning(true);
    setOpen({});
    setAnswered(false);
    setCalls([]);
    at(260, () => add("read"));
    at(700, () => finish("read"));
    at(860, () => add("search"));
    at(1300, () => finish("search"));
    at(1460, () => add("inspect"));
    inspectLines.forEach((_, i) =>
      at(1760 + i * 380, () => update("inspect", { output: inspectLines.slice(0, i + 1).join("\n") })),
    );
    at(3600, () => finish("inspect"));
    at(3760, () => add("schedule"));
    at(4500, () => finish("schedule"));
    at(4700, () => {
      setAnswered(true);
      setRunning(false);
    });
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-5">
      <div className="flex min-w-0 flex-col">
        <AnimatePresence initial={false}>
          {calls.map((call) => {
            const active = call.state === "input-streaming" || call.state === "input-available";
            return (
              <GrowPanel key={call.id}>
                <Tool
                  variant="compact"
                  open={!!open[call.id]}
                  onOpenChange={(value) => setOpen((o) => ({ ...o, [call.id]: value }))}
                >
                  <ToolHeader
                    type="dynamic-tool"
                    toolName={call.toolName}
                    state={call.state}
                    icon={call.icon}
                    verb={active ? call.runningVerb : call.verb}
                    target={call.target}
                    durationMs={call.durationMs}
                  />
                  {active && !open[call.id] && <ToolTail output={call.output} />}
                  <ToolContent>
                    <ToolInput input={call.input} />
                    <ToolOutput output={call.output} errorText={call.errorText} />
                  </ToolContent>
                </Tool>
              </GrowPanel>
            );
          })}
        </AnimatePresence>
        <Grow show={answered}>
          <div className="space-y-3 pt-3 text-[14px] leading-relaxed">
            <p>
              Bench 4 may have uneven irrigation. Its zone C moisture reading is <strong>23%</strong>, against{" "}
              <strong>35–37%</strong> in the other zones.
            </p>
            <p>
              The outer nozzle flows at 0.6 L/min against an expected 1.1. This points to a nozzle fault, but it does
              not confirm the cause. I could not check the watering schedule.
            </p>
          </div>
        </Grow>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={replay} disabled={running}>
          <IconRefresh aria-hidden="true" />
          {running ? "Running tool calls…" : "Replay tool calls"}
        </Button>
      </div>
    </div>
  );
}

export default function ToolExamples() {
  return (
    <>
      <SpecimenItem
        name="Tool"
        note="One trace line per tool call. The title shimmers only while the call runs, then changes in place to what happened; details open on the disclosure spring."
      >
        <AssistantTools />
      </SpecimenItem>
      <SpecimenItem
        name="Compact tool"
        note="Tighter details for transcripts with many calls. A running command shows its last lines under the line, and the icon swaps in place when it ends."
      >
        <CompactTools />
      </SpecimenItem>
      <SpecimenItem
        name="Code block"
        note="Present source code with line numbers and a copy action. Token colors follow the active theme."
        wide
      >
        <SensorCode />
      </SpecimenItem>
      <SpecimenItem
        name="Snippet"
        note="Provide a short command that people can select or copy. The copy icon confirms success in place."
        wide
      >
        <div className="w-full min-w-0 space-y-4">
          <div className="space-y-2">
            <p className="text-[12px] text-muted-foreground">Sync bench 4 with the latest sensor readings.</p>
            <Snippet code="npx larkspur sync --bench 4">
              <SnippetAddon>
                <SnippetText aria-hidden="true">$</SnippetText>
              </SnippetAddon>
              <SnippetInput aria-label="Sync bench 4 command" />
              <SnippetAddon align="inline-end">
                <SnippetCopyButton />
              </SnippetAddon>
            </Snippet>
          </div>
          <div className="space-y-2">
            <p className="text-[12px] text-muted-foreground">
              Inspect the propagation house without changing sensor settings.
            </p>
            <Snippet code="npx larkspur sensors inspect --area propagation-house">
              <SnippetAddon>
                <SnippetText aria-hidden="true">$</SnippetText>
              </SnippetAddon>
              <SnippetInput aria-label="Inspect sensor hub command" />
              <SnippetAddon align="inline-end">
                <SnippetCopyButton />
              </SnippetAddon>
            </Snippet>
          </div>
        </div>
      </SpecimenItem>
    </>
  );
}
