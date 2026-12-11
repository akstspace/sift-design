import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@sift-design/ui/button";
import { Switch } from "@sift-design/ui/switch";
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
import { SpecimenItem } from "../../frame";

/* Terminal: the schedule check for John Smith's zone 4 change. */

const command = "larkspur schedule check";
const dim = (text: string) => `\u001b[2m${text}\u001b[0m`;
const ok = "\u001b[32mok\u001b[0m";
const passingRun = [
  dim("> larkspur-scheduler 2.4.0: schedule check"),
  dim("> schedule-check --site fernbrook"),
  "",
  "\u001b[1mChecking the Fernbrook schedule\u001b[0m",
  `zone 1  propagation  06:00   8m  ${ok}`,
  `zone 2  seedlings    06:10   6m  ${ok}`,
  `zone 3  peppers      06:18  12m  ${ok}`,
  `zone 4  herbs        06:32  12m  ${ok}`,
  `zone 5  shade house  06:46   9m  ${ok}`,
  "",
  "Valve 4 opens at 06:32 and closes at 06:44.",
  "No overlaps. Line pressure stays above 2.1 bar.",
  "",
  "Checked 5 zones in 0.41s",
];
const failingRun = [
  ...passingRun.slice(0, 7),
  "zone 4  herbs        06:32  16m  \u001b[31mfail\u001b[0m",
  `zone 5  shade house  06:46   9m  ${ok}`,
  "",
  "\u001b[31m1 problem:\u001b[0m zone 4 closes at 06:48, after zone 5 opens at 06:46.",
  "Two open valves drop line pressure to 1.4 bar.",
  "",
  "Checked 5 zones in 0.43s",
];
const runs = {
  pass: { lines: passingRun, exitCode: 0 },
  fail: { lines: failingRun, exitCode: 1 },
};
type RunKind = keyof typeof runs;

function TerminalDemo() {
  const [kind, setKind] = useState<RunKind>("pass");
  const [count, setCount] = useState(passingRun.length);
  const [streaming, setStreaming] = useState(false);
  const lines = runs[kind].lines;
  useEffect(() => {
    if (!streaming) return;
    if (count >= lines.length) {
      setStreaming(false);
      return;
    }
    const timer = window.setTimeout(() => setCount((value) => value + 1), count === 0 ? 420 : 170);
    return () => window.clearTimeout(timer);
  }, [streaming, count, lines.length]);
  const run = (next: RunKind) => {
    setKind(next);
    setCount(0);
    setStreaming(true);
  };
  const output = count ? lines.slice(0, count).join("\n") + "\n" : "";
  const exitCode = count === lines.length ? runs[kind].exitCode : undefined;
  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <Terminal
        output={output}
        isStreaming={streaming}
        command={command}
        exitCode={exitCode}
        defaultOpen
        onClear={() => {
          setStreaming(false);
          setCount(0);
        }}
      >
        <TerminalHeader>
          <TerminalTitle />
          <TerminalStatus />
          <TerminalActions>
            <TerminalCopyButton />
            <TerminalClearButton />
          </TerminalActions>
        </TerminalHeader>
        <TerminalContent />
      </Terminal>
      <p aria-live="polite" className="sr-only">
        {streaming
          ? "Running the schedule check."
          : exitCode === 0
            ? "The schedule check passed."
            : exitCode
              ? `The schedule check failed with code ${exitCode}.`
              : "The output is clear."}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" disabled={streaming} onClick={() => run("pass")}>
          Run the check
        </Button>
        <Button size="sm" variant="ghost" disabled={streaming} onClick={() => run("fail")}>
          Run with an overlap
        </Button>
      </div>
    </div>
  );
}

/* Stack trace: the failing case from the test run below. */

const stack = `TypeError: Cannot read properties of undefined (reading 'opensAt')
    at nextCloseTime (src/irrigation/zone-4-schedule.ts:14:26)
    at planValveCycle (src/irrigation/valve-timing.ts:15:20)
    at Object.<anonymous> (tests/zone-4-schedule.test.ts:15:19)
    at runTest (node_modules/test-runner/dist/run.js:211:16)
    at drainQueue (internal/process/task_queues.js:95:5)`;

function StackDemo() {
  const id = useId();
  const [internal, setInternal] = useState(true);
  const [opened, setOpened] = useState("");
  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <StackTrace
        trace={stack}
        defaultOpen
        onFilePathClick={(path, line, column) => setOpened(`Opened ${path} at line ${line}, column ${column}.`)}
      >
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
          <StackTraceFrames showInternalFrames={internal} />
        </StackTraceContent>
      </StackTrace>
      <p role="status" className="min-h-5 text-[12.5px] text-muted-foreground">
        {opened || "Select a file path to open it at that line."}
      </p>
      <div className="flex items-center gap-2">
        <Switch id={`${id}-internal`} checked={internal} onCheckedChange={setInternal} />
        <label htmlFor={`${id}-internal`} className="text-[13px] font-[550]">
          Show internal frames
        </label>
      </div>
    </div>
  );
}

/* Test results: the irrigation scheduler suite, with one failing case. */

type Outcome = "passed" | "failed" | "skipped";
type Case = { name: string; outcome: Outcome; duration?: number; error?: boolean };
const suites: { name: string; cases: Case[] }[] = [
  {
    name: "tests/valve-timing.test.ts",
    cases: [
      { name: "opens valve 4 at 06:32", outcome: "passed", duration: 38 },
      { name: "closes valve 4 after 12 minutes", outcome: "passed", duration: 41 },
      { name: "keeps line pressure above 2 bar", outcome: "passed", duration: 27 },
    ],
  },
  {
    name: "tests/zone-4-schedule.test.ts",
    cases: [
      { name: "replaces the old zone 4 slots", outcome: "passed", duration: 52 },
      { name: "skips watering after 6 mm of rain", outcome: "passed", duration: 47 },
      { name: "closes valve 4 after a rain delay", outcome: "failed", duration: 113, error: true },
      { name: "closes at 06:44", outcome: "passed", duration: 31 },
    ],
  },
  {
    name: "tests/forecast.test.ts",
    cases: [{ name: "uses the forecast when it is available", outcome: "skipped" }],
  },
];
const allCases = suites.flatMap((suite) => suite.cases);
const failingSuite = suites.findIndex((suite) => suite.cases.some((test) => test.outcome === "failed"));

const count = (cases: Case[], outcome: Outcome) => cases.filter((test) => test.outcome === outcome).length;

function TestDemo() {
  const [done, setDone] = useState(allCases.length);
  const [runOpen, setRunOpen] = useState(true);
  const [openSuites, setOpenSuites] = useState<Set<number>>(new Set([failingSuite]));
  const running = done < allCases.length;
  const wasRunning = useRef(false);
  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => setDone((value) => value + 1), done === 0 ? 480 : 300);
    return () => window.clearTimeout(timer);
  }, [running, done]);
  // When a run ends, open the suites that have a failure, as at first load.
  useEffect(() => {
    if (running) wasRunning.current = true;
    else if (wasRunning.current) {
      wasRunning.current = false;
      setOpenSuites(new Set([failingSuite]));
    }
  }, [running]);
  const finished = allCases.slice(0, done);
  const summary = {
    passed: count(finished, "passed"),
    failed: count(finished, "failed"),
    skipped: count(finished, "skipped"),
    total: allCases.length,
    duration: running ? undefined : finished.reduce((sum, test) => sum + (test.duration ?? 0), 0),
  };
  let offset = 0;
  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <TestResults summary={summary} isRunning={running} open={runOpen} onOpenChange={setRunOpen}>
        <TestResultsHeader>
          <TestResultsSummary />
          <TestResultsDuration />
        </TestResultsHeader>
        <TestResultsContent>
          <TestResultsProgress />
          {suites.map((suite, index) => {
            const start = offset;
            offset += suite.cases.length;
            // A runner reports a file once it starts.
            if (done < start) return null;
            const cases = suite.cases.slice(0, Math.max(0, done - start));
            const suiteDone = cases.length === suite.cases.length;
            const status = !suiteDone
              ? "running"
              : count(cases, "failed")
                ? "failed"
                : count(cases, "passed")
                  ? "passed"
                  : "skipped";
            return (
              <TestSuite
                key={suite.name}
                name={suite.name}
                status={status}
                open={openSuites.has(index)}
                onOpenChange={(open) =>
                  setOpenSuites((current) => {
                    const next = new Set(current);
                    if (open) next.add(index);
                    else next.delete(index);
                    return next;
                  })
                }
              >
                <TestSuiteName />
                <TestSuiteStats
                  passed={count(cases, "passed")}
                  failed={count(cases, "failed")}
                  skipped={count(cases, "skipped")}
                />
                <TestSuiteContent>
                  {suite.cases.map((test, caseIndex) => {
                    const outcome = caseIndex < cases.length ? test.outcome : "running";
                    if (caseIndex > cases.length) return null;
                    return (
                      <Test
                        key={test.name}
                        name={test.name}
                        status={outcome}
                        duration={outcome === "running" ? undefined : test.duration}
                      >
                        {test.error && outcome === "failed" && (
                          <TestError>
                            <TestErrorMessage>
                              TypeError: Cannot read properties of undefined (reading 'opensAt')
                            </TestErrorMessage>
                            <TestErrorStack>
                              {`at nextCloseTime (src/irrigation/zone-4-schedule.ts:14:26)\nat planValveCycle (src/irrigation/valve-timing.ts:15:20)\nat tests/zone-4-schedule.test.ts:15:19`}
                            </TestErrorStack>
                          </TestError>
                        )}
                      </Test>
                    );
                  })}
                </TestSuiteContent>
              </TestSuite>
            );
          })}
        </TestResultsContent>
      </TestResults>
      <p aria-live="polite" className="sr-only">
        {running ? "Running the scheduler tests." : `Tests finished. ${summary.failed} failed.`}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={running}
          onClick={() => {
            setOpenSuites(new Set());
            setRunOpen(true);
            setDone(0);
          }}
        >
          Run the tests again
        </Button>
      </div>
    </div>
  );
}

export default function TerminalExamples() {
  return (
    <>
      <SpecimenItem
        name="Terminal"
        note="A command the agent runs. Output streams in without animation, the block grows on a spring and stays on the newest line."
        wide
      >
        <TerminalDemo />
      </SpecimenItem>
      <SpecimenItem
        name="Stack trace"
        note="A failed call and its frames. The line opens on the shared disclosure spring; your own frames stand out from internal ones."
        wide
      >
        <StackDemo />
      </SpecimenItem>
      <SpecimenItem
        name="Test results"
        note="A test run with its suites. Suites with a failure open when the run ends, and the failing case shows its error."
        wide
      >
        <TestDemo />
      </SpecimenItem>
    </>
  );
}
