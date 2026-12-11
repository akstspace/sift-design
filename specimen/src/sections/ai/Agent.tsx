import {
  Agent,
  AgentContent,
  AgentHeader,
  AgentInstructions,
  AgentOutput,
  AgentTool,
  AgentTools,
} from "@sift-design/ui/ai/agent";
import { CodeBlock } from "@sift-design/ui/ai/code-block";
import { JSXPreview, JSXPreviewContent, JSXPreviewError } from "@sift-design/ui/ai/jsx-preview";
import {
  Sandbox,
  SandboxContent,
  SandboxHeader,
  SandboxTabContent,
  SandboxTabs,
  SandboxTabsBar,
  SandboxTabsList,
  SandboxTabsTrigger,
} from "@sift-design/ui/ai/sandbox";
import { Tool, ToolContent, ToolHeader, ToolInput, ToolOutput } from "@sift-design/ui/ai/tool";
import { Badge } from "@sift-design/ui/badge";
import { Bubble, BubbleContent } from "@sift-design/ui/bubble";
import { Button } from "@sift-design/ui/button";
import { Message, MessageContent } from "@sift-design/ui/message";
import {
  IconAlertTriangle,
  IconArrowRight,
  IconCheck,
  IconChecklist,
  IconChevronDown,
  IconFileCode,
  IconFileText,
  IconLeaf,
  IconPlayerPlay,
  IconRefresh,
  IconStack2,
  IconTemperature,
} from "@tabler/icons-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger, useInsideDisclosure } from "@sift-design/ui/collapsible";
import { duration, leave, spring } from "@sift-design/tokens/motion";
import { jsonSchema, type ToolUIPart } from "ai";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { SpecimenItem } from "../../frame";

/**
 * Space for a new row grows on spring.smooth and closes on spring.exit. Inside a
 * disclosure the body already springs to its content, so the row only fades.
 */
function GrowPanel({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  const inside = useInsideDisclosure();
  const height = !inside;
  return (
    <motion.div
      className={height ? "overflow-hidden" : undefined}
      initial={height ? { height: 0, opacity: 0 } : { opacity: 0 }}
      animate={height ? { height: "auto", opacity: 1, transitionEnd: { overflow: "visible" } } : { opacity: 1 }}
      exit={{
        ...(height ? { height: 0, overflow: "hidden" } : {}),
        opacity: 0,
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

type Step = {
  id: string;
  icon: typeof IconFileText;
  verb: string;
  /** The verb while the call runs. */
  runningVerb: string;
  target: string;
  toolName: string;
  doing: string;
  ms: number;
  input: Record<string, unknown>;
  output: Record<string, unknown>;
};
const steps: Step[] = [
  {
    id: "orders",
    icon: IconFileText,
    verb: "Read",
    runningVerb: "Reading",
    target: "saturday-orders.csv",
    toolName: "read_orders",
    doing: "Reading the Saturday orders",
    ms: 1100,
    input: { market: "saturday", date: "2026-12-12" },
    output: { orders: 14, crates: 42, herb_trays: 30 },
  },
  {
    id: "stock",
    icon: IconStack2,
    verb: "Counted stock on",
    runningVerb: "Counting stock on",
    target: "retail-benches",
    toolName: "count_stock",
    doing: "Counting stock on the retail benches",
    ms: 1300,
    input: { area: "retail-benches", items: ["herb trays", "9cm pots"] },
    output: { herb_trays: 24, pots_9cm: 180 },
  },
  {
    id: "cold",
    icon: IconTemperature,
    verb: "Checked",
    runningVerb: "Checking",
    target: "cold-room",
    toolName: "check_sensor_hub",
    doing: "Checking the cold room",
    ms: 1200,
    input: { area: "cold-room" },
    output: { temperature_c: 3.8, status: "within_range" },
  },
  {
    id: "task",
    icon: IconChecklist,
    verb: "Drafted",
    runningVerb: "Drafting",
    target: "restock task",
    toolName: "draft_task",
    doing: "Drafting a restock task for John Smith",
    ms: 900,
    input: { title: "Restock 6 herb trays", assignee: "John Smith", due: "2026-12-11T16:00" },
    output: { draft: "T-482", status: "waiting_for_review" },
  },
];
const coldError = "The cold-room sensor did not respond.";
type Call = { id: string; state: ToolUIPart["state"]; durationMs?: number };
type RunState = { state: ToolUIPart["state"]; preliminary?: boolean; durationMs?: number };
type Outcome = "done" | "failed";
const results: Record<Outcome, string> = {
  done: "42 crates are ready for 14 orders. Herb trays are 6 short: the orders need 30 and the retail benches hold 24. The cold room is at 3.8 °C. I drafted a restock task for John Smith, due Friday at 16:00. I did not send it.",
  failed:
    "The orders need 30 herb trays and the retail benches hold 24. I stopped at the cold room because its sensor did not respond.",
};
const answers: Record<Outcome, string> = {
  done: "Saturday is nearly ready. Only the herb trays are short, by 6. Market prep drafted a restock task for John Smith, and it waits for you to send it.",
  failed:
    "Market prep stopped because the cold-room sensor did not respond. The orders and stock counts are in, but the cold room is not confirmed. Check the sensor, then run it again.",
};
const finished: Call[] = steps.map((step) => ({ id: step.id, state: "output-available", durationMs: step.ms }));
/** The same total the timeline in `start` reaches: a 600 ms lead, then each step and a 150 ms gap. */
const finishedRun: RunState = {
  state: "output-available",
  durationMs: steps.reduce((total, step) => total + step.ms + 150, 600),
};

/** The Larkspur assistant hands Saturday market prep to a subagent and reports what it found. */
function MarketPrep() {
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const at = (ms: number, step: () => void) => void timers.current.push(setTimeout(step, ms));
  const [run, setRun] = useState<RunState>(finishedRun);
  const [calls, setCalls] = useState<Call[]>(finished);
  const [outcome, setOutcome] = useState<Outcome | null>("done");
  const [answer, setAnswer] = useState<Outcome | null>("done");
  const [open, setOpen] = useState(true);
  const [openCalls, setOpenCalls] = useState<Record<string, boolean>>({});
  const update = (id: string, patch: Partial<Call>) =>
    setCalls((list) => list.map((call) => (call.id === id ? { ...call, ...patch } : call)));

  function start(fail: boolean) {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setOpen(false);
    setOpenCalls({});
    setCalls([]);
    setOutcome(null);
    setAnswer(null);
    setRun({ state: "input-streaming" });
    at(300, () => setRun({ state: "input-available" }));
    let t = 600;
    for (const step of steps) {
      at(t, () => {
        setCalls((list) => [...list, { id: step.id, state: "input-available" }]);
        setRun({ state: "output-available", preliminary: true });
      });
      t += step.ms;
      if (fail && step.id === "cold") {
        const total = t;
        at(t, () => {
          update(step.id, { state: "output-error", durationMs: step.ms });
          setRun({ state: "output-error", durationMs: total });
          setOutcome("failed");
        });
        at(t + 320, () => setAnswer("failed"));
        return;
      }
      at(t, () => update(step.id, { state: "output-available", durationMs: step.ms }));
      t += 150;
    }
    const total = t;
    at(t, () => {
      setRun({ state: "output-available", durationMs: total });
      setOutcome("done");
    });
    at(t + 320, () => setAnswer("done"));
  }
  function reset() {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setRun(finishedRun);
    setCalls(finished);
    setOutcome("done");
    setAnswer("done");
    setOpen(true);
    setOpenCalls({});
  }

  // The latest call names the work. It stays in the summary through the short gap before the next call starts.
  const latest = calls.at(-1);
  const activeIndex = latest ? steps.findIndex((step) => step.id === latest.id) : -1;
  const summary =
    activeIndex >= 0 ? (
      <>
        {steps[activeIndex].doing}
        <span className="ml-2 font-mono text-[12px] tabular-nums">
          {activeIndex + 1}/{steps.length}
        </span>
      </>
    ) : (
      "Starting"
    );

  return (
    <div className="flex w-full min-w-0 flex-col gap-5">
      <div className="flex flex-col gap-4">
        <Message align="end">
          <MessageContent>
            <Bubble align="end" variant="muted">
              <BubbleContent>Get us ready for Saturday's market.</BubbleContent>
            </Bubble>
          </MessageContent>
        </Message>
        <div className="flex min-w-0 flex-col">
          <Agent open={open} onOpenChange={setOpen}>
            <AgentHeader
              name="Market prep"
              model="Quarry Swift"
              state={run.state}
              preliminary={run.preliminary}
              durationMs={run.durationMs}
              summary={summary}
            />
            <AgentContent>
              <AgentInstructions>
                Check the Saturday crate orders against the stock on the retail benches. Confirm the cold room is at 4
                °C or below. Draft a restock task for anything short, but do not send it.
              </AgentInstructions>
              <AgentTools type="multiple">
                <AnimatePresence initial={false}>
                  {calls.map((call) => {
                    const step = steps.find((entry) => entry.id === call.id)!;
                    return (
                      <GrowPanel key={call.id}>
                        <Tool
                          variant="compact"
                          open={!!openCalls[call.id]}
                          onOpenChange={(value) => setOpenCalls((current) => ({ ...current, [call.id]: value }))}
                        >
                          <ToolHeader
                            type="dynamic-tool"
                            toolName={step.toolName}
                            state={call.state}
                            icon={step.icon}
                            verb={call.state === "input-available" ? step.runningVerb : step.verb}
                            target={step.target}
                            durationMs={call.durationMs}
                          />
                          <ToolContent>
                            <ToolInput input={step.input} />
                            <ToolOutput
                              output={call.state === "output-available" ? step.output : undefined}
                              errorText={call.state === "output-error" ? coldError : undefined}
                            />
                          </ToolContent>
                        </Tool>
                      </GrowPanel>
                    );
                  })}
                </AnimatePresence>
              </AgentTools>
              <Grow show={!!outcome}>
                {outcome && (
                  <div className="flex flex-col gap-1">
                    <p className="text-[12px] font-medium text-muted-foreground">Result</p>
                    <p className="text-[14px] leading-relaxed text-foreground">{results[outcome]}</p>
                  </div>
                )}
              </Grow>
            </AgentContent>
          </Agent>
          <Grow show={!!answer}>{answer && <p className="pt-4 text-[14px] leading-relaxed">{answers[answer]}</p>}</Grow>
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

const ordersTool = {
  description: "Read the crate orders for a market day",
  inputSchema: jsonSchema({
    type: "object",
    properties: {
      market: { type: "string", description: "Market name, such as saturday" },
      date: { type: "string", format: "date" },
    },
    required: ["market"],
    additionalProperties: false,
  }),
};
const stockTool = {
  description: "Count stock in a greenhouse area",
  inputSchema: jsonSchema({
    type: "object",
    properties: {
      area: { type: "string", description: "Greenhouse area to count" },
      items: { type: "array", items: { type: "string" } },
    },
    required: ["area"],
    additionalProperties: false,
  }),
};
const sensorTool = {
  description: "Read the latest values from a sensor hub",
  inputSchema: jsonSchema({
    type: "object",
    properties: { area: { type: "string" }, bench: { type: "number" } },
    required: ["area"],
    additionalProperties: false,
  }),
};
const reportSchema = `type MarketPrepReport = {
  crates: number;
  short: { item: string; missing: number }[];
  coldRoomC: number;
  draftTaskId?: string;
};`;

/** The tools Market prep may call, one open at a time, and the report it returns. */
function MarketPrepTools() {
  const [value, setValue] = useState("read_orders");
  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <p className="text-[13px] text-muted-foreground">
        Market prep runs on Quarry Swift. It may call these tools, and it returns a report in this shape.
      </p>
      <AgentTools type="single" collapsible value={value} onValueChange={setValue}>
        <AgentTool value="read_orders" tool={ordersTool} />
        <AgentTool value="count_stock" tool={stockTool} />
        <AgentTool value="check_sensor_hub" tool={sensorTool} />
      </AgentTools>
      <AgentOutput schema={reportSchema} />
    </div>
  );
}

const reportCode = `const stock = await read_inventory({
  area: "Retail benches"
});
const lowStock = stock.filter(item =>
  item.daysRemaining < 7
);
print(lowStock);`;

function SandboxDemo() {
  const [run, setRun] = useState(0);
  const [phase, setPhase] = useState(0);
  const [tab, setTab] = useState("output");
  useEffect(() => {
    const first = window.setTimeout(() => setPhase(1), 700);
    const done = window.setTimeout(() => setPhase(2), 1900);
    return () => {
      window.clearTimeout(first);
      window.clearTimeout(done);
    };
  }, [run]);
  const running = phase < 2;
  return (
    <div className="w-full min-w-0 space-y-3">
      <Sandbox>
        <SandboxHeader title="bench-report.ts" state={running ? "input-available" : "output-available"} />
        <SandboxContent>
          <SandboxTabs value={tab} onValueChange={setTab}>
            <SandboxTabsBar>
              <SandboxTabsList aria-label="Bench report views">
                <SandboxTabsTrigger value="code">Code</SandboxTabsTrigger>
                <SandboxTabsTrigger value="output">Output</SandboxTabsTrigger>
                <SandboxTabsTrigger value="files">Files</SandboxTabsTrigger>
              </SandboxTabsList>
            </SandboxTabsBar>
            <SandboxTabContent value="code" className="p-4">
              <CodeBlock code={reportCode} language="typescript" />
            </SandboxTabContent>
            <SandboxTabContent value="output" className="p-4">
              <div className="min-h-36 space-y-3 font-mono text-[12px] leading-relaxed">
                <p className="text-muted-foreground">$ run bench-report.ts</p>
                <p>Reading Retail benches inventory…</p>
                {phase >= 1 && (
                  <div className="agent-demo-result space-y-1">
                    <p>9cm pots: 180 left · 4 days</p>
                    <p>Herb trays: 24 left · 6 days</p>
                  </div>
                )}
                {phase === 2 && (
                  <p className="agent-demo-result flex items-center gap-2 text-good">
                    <IconCheck aria-hidden="true" className="size-3.5" />
                    Report ready. No tasks filed.
                  </p>
                )}
              </div>
            </SandboxTabContent>
            <SandboxTabContent value="files" className="p-4">
              <div className="flex min-h-36 items-start justify-between gap-4 text-[13px]">
                <span className="flex items-center gap-2">
                  <IconFileCode aria-hidden="true" className="size-4 text-muted-foreground" />
                  <span className="font-mono">bench-report.ts</span>
                </span>
                <span className="text-muted-foreground">Read only</span>
              </div>
            </SandboxTabContent>
          </SandboxTabs>
        </SandboxContent>
      </Sandbox>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p role="status" className="text-[12px] text-muted-foreground">
          {running ? "Running the local example." : "Local example complete. Nothing was saved."}
        </p>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setPhase(0);
            setTab("output");
            setRun(run + 1);
          }}
        >
          <IconRefresh aria-hidden="true" className="size-3.5" />
          Run again
        </Button>
      </div>
    </div>
  );
}

// These components intentionally ignore all parsed attributes. Only text children are accepted.
function BenchCard({ children }: { children?: ReactNode }) {
  return (
    <article className="w-full space-y-4 rounded-lg border bg-card p-4 text-card-foreground">
      <div className="flex items-center gap-2 text-[12px] text-muted-foreground">
        <IconLeaf aria-hidden="true" className="size-4" />
        Larkspur · Retail benches
      </div>
      {children}
    </article>
  );
}
function BenchTitle({ children }: { children?: ReactNode }) {
  return <h4 className="text-[14px] font-medium">{children}</h4>;
}
function BenchText({ children }: { children?: ReactNode }) {
  return <p className="text-[13px] leading-relaxed text-muted-foreground">{children}</p>;
}
function BenchTag({ children }: { children?: ReactNode }) {
  return <Badge variant="secondary">{children}</Badge>;
}
function BenchAction({ children }: { children?: ReactNode }) {
  return (
    <a
      href="https://larkspur.example/inventory"
      className="inline-flex items-center gap-2 rounded-sm text-[13px] font-medium underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {children}
      <IconArrowRight aria-hidden="true" className="size-3.5" />
    </a>
  );
}
const safeComponents = { BenchCard, BenchTitle, BenchText, BenchTag, BenchAction };
const jsxFrames = [
  "<BenchCard>",
  "<BenchCard>\n  <BenchTag>Stock count</BenchTag>\n  <BenchTi",
  "<BenchCard>\n  <BenchTag>Stock count</BenchTag>\n  <BenchTitle>Restock the herb bench</BenchTitle>",
  "<BenchCard>\n  <BenchTag>Stock count</BenchTag>\n  <BenchTitle>Restock the herb bench</BenchTitle>\n  <BenchText>24 herb trays remain. Prepare the bench before Saturday.</BenchText>\n  <BenchAction",
  "<BenchCard>\n  <BenchTag>Stock count</BenchTag>\n  <BenchTitle>Restock the herb bench</BenchTitle>\n  <BenchText>24 herb trays remain. Prepare the bench before Saturday.</BenchText>\n  <BenchAction>View inventory</BenchAction>\n</BenchCard>",
];
function PreviewDemo() {
  const [frame, setFrame] = useState(jsxFrames.length - 1);
  const [playing, setPlaying] = useState(false);
  const [replay, setReplay] = useState(0);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      if (frame >= jsxFrames.length - 1) setPlaying(false);
      else setFrame(frame + 1);
    }, 550);
    return () => window.clearTimeout(timer);
  }, [frame, playing, replay]);
  return (
    <div className="w-full min-w-0 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-[12px] text-muted-foreground">
          {playing ? "Building the preview…" : "Preview complete. Only supplied components render."}
        </p>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setFrame(0);
            setPlaying(true);
            setReplay(replay + 1);
          }}
        >
          <IconPlayerPlay aria-hidden="true" className="size-3.5" />
          Replay JSX
        </Button>
      </div>
      <JSXPreview
        jsx={jsxFrames[frame]}
        isStreaming={playing}
        components={safeComponents}
        componentsOnly
        allowUnknownElements={false}
      >
        <div className="min-h-64">
          <JSXPreviewContent />
        </div>
        <JSXPreviewError />
      </JSXPreview>
      <Collapsible>
        <CollapsibleTrigger className="flex items-center gap-1.5 rounded-sm py-1 text-[12px] font-medium text-muted-foreground hover:text-foreground">
          View streamed JSX
          <IconChevronDown aria-hidden="true" className="size-3.5" />
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="pt-2">
            <CodeBlock code={jsxFrames[frame]} language="jsx" />
          </div>
        </CollapsibleContent>
      </Collapsible>
      <div className="space-y-2 border-t pt-4">
        <p className="text-[12px] font-medium text-muted-foreground">Error example</p>
        <JSXPreview
          jsx="<BenchCard><BenchTitle>Missing closing tag"
          components={safeComponents}
          componentsOnly
          allowUnknownElements={false}
        >
          <JSXPreviewContent />
          <JSXPreviewError>Preview could not render. Close the missing tags, then try again.</JSXPreviewError>
        </JSXPreview>
      </div>
    </div>
  );
}

export default function AgentExamples() {
  return (
    <>
      <SpecimenItem
        name="Agent"
        note="A subagent run as one trace line. While it runs, a summary under the line says what it is doing; open it to watch its own tool calls arrive."
      >
        <MarketPrep />
      </SpecimenItem>
      <SpecimenItem
        name="Agent tools"
        note="The tools a subagent may call, each with its input schema, and the shape of its result. One tool opens at a time on the disclosure spring."
      >
        <MarketPrepTools />
      </SpecimenItem>
      <SpecimenItem
        name="Sandbox"
        note="Follow a local report from running to completed. Tabs share a moving selection indicator."
      >
        <SandboxDemo />
      </SpecimenItem>
      <SpecimenItem
        name="JSX preview"
        note="Build a card from streamed JSX. Incomplete tags close during streaming; invalid final code shows an error."
      >
        <PreviewDemo />
      </SpecimenItem>
    </>
  );
}
