import { useEffect, useId, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import {
  IconAlertTriangle,
  IconChevronDown,
  IconFileCode,
  IconFileDiff,
  IconRotateClockwise,
  IconTerminal2,
  IconTextWrap,
} from "@tabler/icons-react";
import { Button } from "@sift-design/ui/button";
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockFooter,
  CodeBlockHeader,
  CodeBlockLine,
  CodeBlockTitle,
} from "@sift-design/ui/code-block";
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@sift-design/ui/trace";
import { useHighlightedCode } from "@sift-design/ui/hooks/use-highlighted-code";

/* Fernbrook Greenhouse: John Smith is chasing why the pepper starts on bench 4 dried out. */

const reading = `export async function readMoisture(bench: number) {
  const reading = await probes.read({ bench, sensor: "soil" })
  const percent = Math.round(reading.value * 100)

  // Below the band, ask John to check the misting line.
  if (percent < TARGET.min) return { bench, percent, status: "dry" }
  return { bench, percent, status: "ok" }
}`;

const esc = "\u001b[";
const check = [
  `${esc}90m$${esc}0m larkspur probes check --bench 4`,
  `${esc}90m09:42:10${esc}0m ${esc}32m✓${esc}0m probe 1 · 31% moisture`,
  `${esc}90m09:42:10${esc}0m ${esc}32m✓${esc}0m probe 2 · 29% moisture`,
  `${esc}90m09:42:11${esc}0m ${esc}33m!${esc}0m probe 3 · 18% moisture, below the 22% target`,
  `${esc}90m09:42:12${esc}0m ${esc}31m✗${esc}0m probe 4 · no reading after 3 tries`,
  `${esc}1m2 of 4 probes need attention.${esc}0m Calibrate probe 3 with ${esc}36mlarkspur probes calibrate 3${esc}0m, then replace probe 4.`,
].join("\n");
const plain = (text: string) => text.replace(/\u001b\[[\d;]*m/g, "");

// A diff row starts with +, - or a space. The marker is not part of the code.
const patch = ` export const zone4: MistingZone = {
   bench: 4,
-  cycles: ["06:00", "10:00", "14:00"],
+  cycles: ["06:00", "10:00", "13:30", "16:30"],
-  seconds: 20,
+  seconds: 30,
   skipAbove: 38,
 }`;
const highlightedRow = 6;

const calibrate = `// Calibrate a soil-moisture probe against a dry and a wet sample.
export async function calibrate(probe: number) {
  const dry = await probes.read({ probe, sample: "dry" })
  const wet = await probes.read({ probe, sample: "wet" })
  const span = wet.value - dry.value

  if (span < 0.2) {
    throw new Error(\`Probe \${probe} span is \${span}. Clean the tines.\`)
  }

  await probes.save(probe, { dry: dry.value, wet: wet.value })
  return { probe, span }
}`;

const zones = `# Fernbrook Greenhouse misting zones
greenhouse: fernbrook
timezone: Europe/London

zones:
  - id: zone-1
    area: Propagation house
    benches: [1, 2]
    cycles: ["06:00", "09:00", "12:00", "15:00"]
    seconds: 15
  - id: zone-2
    area: Propagation house
    benches: [3]
    cycles: ["06:00", "12:00"]
    seconds: 20
  - id: zone-4
    area: Polytunnel 2
    benches: [4]
    cycles: ["06:00", "10:00", "13:30", "16:30"]
    seconds: 30
    skipAbove: 38
  - id: zone-5
    area: Retail benches
    benches: [7, 8, 9]
    cycles: ["07:00"]
    seconds: 10

alerts:
  notify: [John Smith, Jane Doe]
  quietHours: "20:00-06:00"`;

const toolOutput = `$ larkspur valves status --zone 4
zone 4 · valve open at 13:30 for 30s
zone 4 · flow 1.8 L/min, pressure 2.1 bar`;
const toolError = `Error: Probe 3 span is 0.06. Clean the tines.
    at calibrate (probes/calibrate.ts:8:11)
    at run (tasks/maintenance.ts:21:5)`;

function Lines({ code, language }: { code: string; language: string }) {
  const lines = useHighlightedCode(code, language);
  return lines.map((line, index) => <CodeBlockLine key={index}>{line}</CodeBlockLine>);
}

function Snippet() {
  return (
    <CodeBlock>
      <CodeBlockHeader>
        <CodeBlockTitle>
          <IconFileCode aria-hidden />
          probes/read-moisture.ts
        </CodeBlockTitle>
        <CodeBlockActions>
          <CodeBlockCopyButton value={reading} />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent lineNumbers startLine={12}>
        <Lines code={reading} language="ts" />
      </CodeBlockContent>
    </CodeBlock>
  );
}

function Terminal() {
  const [wrap, setWrap] = useState(true);
  return (
    <CodeBlock>
      <CodeBlockHeader>
        <CodeBlockTitle>
          <IconTerminal2 aria-hidden />
          Terminal
        </CodeBlockTitle>
        <CodeBlockActions>
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label="Wrap lines"
            aria-pressed={wrap}
            className="aria-pressed:bg-tint-strong aria-pressed:text-foreground"
            onClick={() => setWrap(!wrap)}
          >
            <IconTextWrap />
          </Button>
          <CodeBlockCopyButton value={plain(check)} />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent wrap={wrap}>
        <Lines code={check} language="ansi" />
      </CodeBlockContent>
    </CodeBlock>
  );
}

function Diff() {
  const rows = patch.split("\n");
  const source = rows.map((row) => row.slice(1)).join("\n");
  const lines = useHighlightedCode(source, "ts");
  const added = rows.filter((row) => row.startsWith("+")).length;
  const removed = rows.filter((row) => row.startsWith("-")).length;
  return (
    <CodeBlock>
      <CodeBlockHeader>
        <CodeBlockTitle>
          <IconFileDiff aria-hidden />
          misting/zones.ts
        </CodeBlockTitle>
        <span className="shrink-0 font-mono text-xs tabular-nums">
          <span aria-hidden dir="ltr">
            <span className="text-good">+{added}</span> <span className="text-danger">−{removed}</span>
          </span>
          <span className="sr-only">
            {added} lines added, {removed} lines removed
          </span>
        </span>
        <CodeBlockActions>
          <CodeBlockCopyButton value={source} />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent>
        {lines.map((line, index) => (
          <CodeBlockLine
            key={index}
            variant={
              rows[index]?.startsWith("+")
                ? "added"
                : rows[index]?.startsWith("-")
                  ? "removed"
                  : index === highlightedRow
                    ? "highlighted"
                    : "default"
            }
          >
            {line}
          </CodeBlockLine>
        ))}
      </CodeBlockContent>
    </CodeBlock>
  );
}

/** Streams the calibration file in, a few characters at a time, once per press. */
function Stream() {
  const [length, setLength] = useState(calibrate.length);
  const [replayed, setReplayed] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearInterval(timer.current), []);
  const replay = () => {
    window.clearInterval(timer.current);
    let position = 0;
    setLength(0);
    setReplayed(true);
    timer.current = window.setInterval(() => {
      position = Math.min(position + 5, calibrate.length);
      setLength(position);
      if (position === calibrate.length) window.clearInterval(timer.current);
    }, 24);
  };
  const code = calibrate.slice(0, length);
  const streaming = length < calibrate.length;
  const total = calibrate.split("\n").length;
  const shown = code ? code.split("\n").length : 0;
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <CodeBlock>
        <CodeBlockHeader>
          <CodeBlockTitle>
            <IconFileCode aria-hidden />
            probes/calibrate.ts
          </CodeBlockTitle>
          <CodeBlockActions>
            <CodeBlockCopyButton value={calibrate} disabled={streaming} />
          </CodeBlockActions>
        </CodeBlockHeader>
        <CodeBlockContent lineNumbers className="max-h-80">
          <Lines code={code} language="ts" />
        </CodeBlockContent>
      </CodeBlock>
      <div className="flex min-w-0 items-center gap-3">
        <Button variant="outline" size="sm" onClick={replay}>
          <IconRotateClockwise />
          Replay stream
        </Button>
        <span className="font-mono text-xs text-muted-foreground tabular-nums">
          {streaming ? `Streaming · ${shown} of ${total} lines` : `${total} lines`}
        </span>
        <span aria-live="polite" className="sr-only">
          {replayed ? (streaming ? "Streaming probes/calibrate.ts" : `Finished streaming, ${total} lines`) : ""}
        </span>
      </div>
    </div>
  );
}

function ShowMore() {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  const content = useRef<HTMLPreElement>(null);
  const reduced = useReducedMotion();
  const lines = useHighlightedCode(zones, "yaml");
  const toggle = () => {
    if (expanded) content.current?.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    setExpanded(!expanded);
  };
  return (
    <CodeBlock>
      <CodeBlockHeader>
        <CodeBlockTitle>
          <IconFileCode aria-hidden />
          config/zones.yaml
        </CodeBlockTitle>
        <CodeBlockActions>
          <CodeBlockCopyButton value={zones} />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent
        ref={content}
        id={id}
        lineNumbers
        className={expanded ? "max-h-96" : "max-h-48 overflow-y-hidden"}
      >
        {lines.map((line, index) => (
          <CodeBlockLine key={index}>{line}</CodeBlockLine>
        ))}
      </CodeBlockContent>
      <CodeBlockFooter className="justify-center">
        <Button variant="ghost" size="xs" aria-expanded={expanded} aria-controls={id} onClick={toggle}>
          <IconChevronDown className="transition-transform duration-(--spring-snappy-duration) ease-(--spring-snappy) in-aria-expanded:rotate-180 motion-reduce:transition-none" />
          <span className="grid">
            <span className={"col-start-1 row-start-1" + (expanded ? " invisible" : "")}>Show more</span>
            <span className={"col-start-1 row-start-1" + (expanded ? "" : " invisible")}>Show less</span>
          </span>
        </Button>
      </CodeBlockFooter>
    </CodeBlock>
  );
}

function ToolOutput() {
  return (
    <Trace aria-label="Steps the assistant took">
      <TraceCollapsible defaultOpen>
        <TraceCollapsibleTrigger>
          <TraceLine>
            <TraceIcon>
              <IconTerminal2 />
            </TraceIcon>
            <TraceTitle>Checked the zone 4 valve</TraceTitle>
            <TraceDescription>1.2s</TraceDescription>
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent>
          <CodeBlock size="sm">
            <CodeBlockActions>
              <CodeBlockCopyButton value={toolOutput} />
            </CodeBlockActions>
            <CodeBlockContent wrap className="max-h-64">
              {toolOutput}
            </CodeBlockContent>
          </CodeBlock>
        </TraceCollapsibleContent>
      </TraceCollapsible>
      <TraceCollapsible defaultOpen>
        <TraceCollapsibleTrigger>
          <TraceLine status="error">
            <TraceIcon>
              <IconAlertTriangle />
            </TraceIcon>
            <TraceTitle>Could not calibrate probe 3</TraceTitle>
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent>
          <CodeBlock size="sm" variant="destructive">
            <CodeBlockActions>
              <CodeBlockCopyButton value={toolError} />
            </CodeBlockActions>
            <CodeBlockContent wrap className="max-h-64">
              {toolError}
            </CodeBlockContent>
          </CodeBlock>
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </Trace>
  );
}

export function CodeBlockDemo() {
  return (
    <div className="grid w-full min-w-0 items-start gap-4 lg:grid-cols-2">
      <div className="flex min-w-0 flex-col gap-4">
        <Snippet />
        <Terminal />
        <Diff />
      </div>
      <div className="flex min-w-0 flex-col gap-4">
        <Stream />
        <ShowMore />
        <ToolOutput />
      </div>
    </div>
  );
}
