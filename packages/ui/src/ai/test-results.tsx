import { CodeBlock, CodeBlockContent } from "@sift-design/ui/code-block";
import type { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@sift-design/ui/collapsible";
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
import { IconCheck, IconCircleDashed, IconCircleDot, IconFlask, IconX } from "@tabler/icons-react";
import { cn } from "cn";
import type { ComponentProps, HTMLAttributes, ReactNode } from "react";
import { Children, createContext, isValidElement, useContext, useMemo } from "react";

type TestStatus = "passed" | "failed" | "skipped" | "running";

interface TestResultsSummary {
  passed: number;
  failed: number;
  skipped: number;
  total: number;
  duration?: number;
}

interface TestResultsContextType {
  summary?: TestResultsSummary;
  isRunning?: boolean;
}

const TestResultsContext = createContext<TestResultsContextType>({});

const formatDuration = (ms: number) => {
  if (ms < 1000) {
    return `${ms}ms`;
  }
  return `${(ms / 1000).toFixed(2)}s`;
};

/** Each outcome has an icon and a word, so status never relies on color. */
const statusDetails: Record<TestStatus, { icon: typeof IconCheck; label: string }> = {
  failed: { icon: IconX, label: "Failed" },
  passed: { icon: IconCheck, label: "Passed" },
  running: { icon: IconCircleDot, label: "Running" },
  skipped: { icon: IconCircleDashed, label: "Skipped" },
};

const lineStatus = (status: TestStatus) =>
  status === "failed" ? "error" : status === "running" ? "running" : undefined;

/** A count inside a title: mono, with tabular figures. */
const Count = ({ children }: { children: ReactNode }) => (
  <span className="font-mono text-[12.5px] tabular-nums">{children}</span>
);

type OpenProps = {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
};

/** TraceCollapsible needs `onOpenChange` with `open`. */
const openProps = ({ open, defaultOpen, onOpenChange }: OpenProps) =>
  open !== undefined ? { open, onOpenChange: onOpenChange ?? (() => {}) } : { defaultOpen, onOpenChange };

export type TestResultsHeaderProps = HTMLAttributes<HTMLDivElement>;

/** The summary line that opens the run. It is the run's trigger, so put only text in it. */
export const TestResultsHeader = ({ className, children, ...props }: TestResultsHeaderProps) => {
  const { isRunning } = useContext(TestResultsContext);
  // The run line stays neutral. Only its failed count takes the danger color.
  return (
    <TraceCollapsibleTrigger
      data-slot="test-results-header"
      className={className}
      {...(props as HTMLAttributes<HTMLButtonElement>)}
    >
      <TraceLine status={isRunning ? "running" : undefined}>
        <TraceIcon>
          <IconFlask />
        </TraceIcon>
        {children}
      </TraceLine>
    </TraceCollapsibleTrigger>
  );
};

export type TestResultsDurationProps = HTMLAttributes<HTMLSpanElement>;

export const TestResultsDuration = ({ className, children, ...props }: TestResultsDurationProps) => {
  const { summary } = useContext(TestResultsContext);

  if (summary?.duration === undefined) {
    return null;
  }

  return (
    <TraceDescription data-slot="test-results-duration" className={className} {...props}>
      {children ?? formatDuration(summary.duration)}
    </TraceDescription>
  );
};

export type TestResultsSummaryProps = HTMLAttributes<HTMLDivElement>;

/** The title: "Ran 7 tests: 5 passed, 1 failed, 1 skipped", or "Running 7 tests: …" while the run lasts. */
export const TestResultsSummary = ({ className, children, ...props }: TestResultsSummaryProps) => {
  const { summary, isRunning } = useContext(TestResultsContext);

  if (!summary) {
    return null;
  }

  const counts = [
    <>
      <Count>{summary.passed}</Count> passed
    </>,
    summary.failed > 0 && (
      <span className="text-destructive">
        <Count>{summary.failed}</Count> failed
      </span>
    ),
    summary.skipped > 0 && (
      <>
        <Count>{summary.skipped}</Count> skipped
      </>
    ),
  ].filter(Boolean);

  return (
    <TraceTitle data-slot="test-results-summary" className={className} {...(props as HTMLAttributes<HTMLSpanElement>)}>
      {children ?? (
        <>
          {isRunning ? "Running" : "Ran"} <Count>{summary.total}</Count> {summary.total === 1 ? "test" : "tests"}:{" "}
          {counts.map((count, index) => (
            <span key={index}>
              {index > 0 && ", "}
              {count}
            </span>
          ))}
        </>
      )}
    </TraceTitle>
  );
};

export type TestResultsProps = HTMLAttributes<HTMLDivElement> & {
  summary?: TestResultsSummary;
  /** Kit addition. Shimmers the summary line while tests still run. Remove it when the run ends. */
  isRunning?: boolean;
  /** Kit addition. Controls whether the run is open. */
  open?: boolean;
  /** Kit addition. Whether the run starts open. Defaults to open when a test failed. */
  defaultOpen?: boolean;
  /** Kit addition. Called when the reader opens or closes the run. */
  onOpenChange?: (open: boolean) => void;
};

/** A test run as one Trace line. It opens to show the progress and each suite. */
export const TestResults = ({
  summary,
  isRunning = false,
  open,
  defaultOpen,
  onOpenChange,
  className,
  children,
  ...props
}: TestResultsProps) => {
  const contextValue = useMemo(() => ({ isRunning, summary }), [isRunning, summary]);

  return (
    <TestResultsContext.Provider value={contextValue}>
      <Trace data-slot="test-results" className={cn("not-prose", className)} {...props}>
        <TraceCollapsible
          {...openProps({ defaultOpen: defaultOpen ?? (summary?.failed ?? 0) > 0, onOpenChange, open })}
        >
          {children ??
            (summary && (
              <TestResultsHeader>
                <TestResultsSummary />
                <TestResultsDuration />
              </TestResultsHeader>
            ))}
        </TraceCollapsible>
      </Trace>
    </TestResultsContext.Provider>
  );
};

export type TestResultsProgressProps = HTMLAttributes<HTMLDivElement>;

/**
 * One bar with a segment per outcome, so a failure is never hidden inside a full
 * bar. Segment widths follow new results on the smooth spring.
 */
export const TestResultsProgress = ({ className, children, ...props }: TestResultsProgressProps) => {
  const { summary } = useContext(TestResultsContext);

  if (!summary) {
    return null;
  }

  const total = Math.max(0, summary.total);
  const completed = Math.min(total, Math.max(0, summary.passed + summary.failed + summary.skipped));
  const passedPercent = total > 0 ? Math.min(100, Math.max(0, (summary.passed / total) * 100)) : 0;
  const pending = Math.max(0, total - completed);
  const segments = [
    { key: "passed", count: summary.passed, className: "bg-good" },
    { key: "failed", count: summary.failed, className: "bg-danger" },
    { key: "skipped", count: summary.skipped, className: "bg-input" },
  ];
  return (
    <div
      data-slot="test-results-progress"
      className={cn("flex w-full max-w-md flex-col gap-1.5", className)}
      {...props}
    >
      {children ?? (
        <>
          <div
            role="img"
            aria-label={`${summary.passed} passed, ${summary.failed} failed, ${summary.skipped} skipped, ${pending} not run, of ${total} tests`}
            data-slot="test-results-bar"
            className="flex h-1.5 overflow-hidden rounded-full bg-subtle"
          >
            {segments.map((segment) => (
              <span
                key={segment.key}
                data-empty={segment.count === 0 || undefined}
                className={cn("test-results-segment h-full rounded-full", segment.className)}
                style={{ flexGrow: segment.count, flexBasis: 0 }}
              />
            ))}
            <span className="test-results-segment h-full" style={{ flexGrow: pending, flexBasis: 0 }} />
          </div>
          <div className="flex flex-wrap justify-between gap-2 font-mono text-[12px] text-muted-foreground tabular-nums">
            <span>
              {completed}/{total} completed
            </span>
            <span>{passedPercent.toFixed(0)}% passed</span>
          </div>
        </>
      )}
    </div>
  );
};

export type TestResultsContentProps = HTMLAttributes<HTMLDivElement>;

/** The detail of the run: a Trace with the progress and each suite. */
export const TestResultsContent = ({ className, children, ...props }: TestResultsContentProps) => (
  <TraceCollapsibleContent data-slot="test-results-content">
    <Trace className={className} {...props}>
      {children}
    </Trace>
  </TraceCollapsibleContent>
);

interface TestSuiteContextType {
  name: string;
  status: TestStatus;
  stats?: ReactNode;
}

const TestSuiteContext = createContext<TestSuiteContextType>({
  name: "",
  status: "passed",
});

export type TestSuiteProps = ComponentProps<typeof Collapsible> & {
  name: string;
  status: TestStatus;
};

/**
 * A test file as a collapsible line. It starts open when it has a failure.
 * A `TestSuiteStats` child moves into the name line, after the path.
 */
export const TestSuite = ({
  name,
  status,
  open,
  defaultOpen,
  onOpenChange,
  asChild: _asChild,
  className,
  children,
  ...props
}: TestSuiteProps) => {
  const items = Children.toArray(children);
  const isType = (child: ReactNode, type: unknown) => isValidElement(child) && child.type === type;
  const hasName = items.some((child) => isType(child, TestSuiteName));
  const stats = hasName ? items.filter((child) => isType(child, TestSuiteStats)) : [];
  const rest = items.filter((child) => !stats.includes(child));
  const contextValue = { name, stats: stats.length > 0 ? stats : undefined, status };

  return (
    <TestSuiteContext.Provider value={contextValue}>
      <TraceCollapsible
        data-slot="test-suite"
        data-status={status}
        className={className}
        {...openProps({ defaultOpen: defaultOpen ?? status === "failed", onOpenChange, open })}
        {...(props as HTMLAttributes<HTMLDivElement>)}
      >
        {rest}
      </TraceCollapsible>
    </TestSuiteContext.Provider>
  );
};

export type TestSuiteNameProps = ComponentProps<typeof CollapsibleTrigger>;

/**
 * The suite line: a status icon, the file path in mono, then the counts from
 * `TestSuiteStats` or, without them, the status word. The path truncates first.
 */
export const TestSuiteName = ({ className, children, asChild: _asChild, ...props }: TestSuiteNameProps) => {
  const { name, status, stats } = useContext(TestSuiteContext);
  const { icon: Icon, label } = statusDetails[status];

  return (
    <TraceCollapsibleTrigger data-slot="test-suite-name" className={className} {...props}>
      <TraceLine status={lineStatus(status)}>
        <TraceIcon>
          <Icon />
        </TraceIcon>
        <TraceTitle className="font-mono text-[12.5px]">{children ?? name}</TraceTitle>
        {stats ?? <span className="shrink-0 text-[12px]">{label}</span>}
      </TraceLine>
    </TraceCollapsibleTrigger>
  );
};

export type TestSuiteStatsProps = HTMLAttributes<HTMLDivElement> & {
  passed?: number;
  failed?: number;
  skipped?: number;
};

/** Counts with words, in mono. Only the failed count uses the danger color. */
export const TestSuiteStats = ({
  passed = 0,
  failed = 0,
  skipped = 0,
  className,
  children,
  ...props
}: TestSuiteStatsProps) => {
  const counts = [
    passed > 0 && <span key="passed">{passed} passed</span>,
    failed > 0 && (
      <span key="failed" className="text-destructive">
        {failed} failed
      </span>
    ),
    skipped > 0 && <span key="skipped">{skipped} skipped</span>,
  ].filter(Boolean);
  return (
    <span
      data-slot="test-suite-stats"
      className={cn(
        "flex shrink-0 items-center gap-x-1.5 font-mono text-[12px] whitespace-nowrap text-muted-foreground tabular-nums",
        className,
      )}
      {...(props as HTMLAttributes<HTMLSpanElement>)}
    >
      {children ??
        counts.map((count, index) => (
          <span key={index} className="flex items-center gap-x-1.5">
            {index > 0 && <span aria-hidden="true">·</span>}
            {count}
          </span>
        ))}
    </span>
  );
};

export type TestSuiteContentProps = ComponentProps<typeof CollapsibleContent>;

/** The tests of a suite, as a Trace. */
export const TestSuiteContent = ({ className, children, asChild: _asChild, ...props }: TestSuiteContentProps) => (
  <TraceCollapsibleContent data-slot="test-suite-content" {...props}>
    <Trace className={className}>{children}</Trace>
  </TraceCollapsibleContent>
);

interface TestContextType {
  name: string;
  status: TestStatus;
  duration?: number;
}

const TestContext = createContext<TestContextType>({
  name: "",
  status: "passed",
});

export type TestNameProps = HTMLAttributes<HTMLSpanElement>;

export const TestName = ({ className, children, ...props }: TestNameProps) => {
  const { name } = useContext(TestContext);

  return (
    <TraceTitle data-slot="test-name" className={className} {...props}>
      {children ?? name}
    </TraceTitle>
  );
};

export type TestDurationProps = HTMLAttributes<HTMLSpanElement>;

export const TestDuration = ({ className, children, ...props }: TestDurationProps) => {
  const { duration } = useContext(TestContext);

  if (duration === undefined) {
    return null;
  }

  return (
    <TraceDescription data-slot="test-duration" className={className} {...props}>
      {children ?? formatDuration(duration)}
    </TraceDescription>
  );
};

export type TestStatusProps = HTMLAttributes<HTMLSpanElement>;

/** The status icon and its word: "Passed", "Failed", "Skipped" or "Running". */
export const TestStatus = ({ className, children, ...props }: TestStatusProps) => {
  const { status } = useContext(TestContext);
  const { icon: Icon, label } = statusDetails[status];

  return (
    <span data-slot="test-status" className={cn("flex shrink-0 items-center gap-2", className)} {...props}>
      {children ?? (
        <>
          <TraceIcon>
            <Icon />
          </TraceIcon>
          {label}
        </>
      )}
    </span>
  );
};

export type TestProps = HTMLAttributes<HTMLDivElement> & {
  name: string;
  status: TestStatus;
  duration?: number;
  /** Kit addition. Whether a test with a `TestError` starts open. Defaults to open when it failed. */
  defaultOpen?: boolean;
};

/**
 * One test as a Trace line. A test with a `TestError` child becomes a
 * collapsible line, and the error opens below it in a small Code Block.
 */
export const Test = ({ name, status, duration, defaultOpen, className, children, ...props }: TestProps) => {
  const contextValue = useMemo(() => ({ duration, name, status }), [duration, name, status]);
  const items = Children.toArray(children);
  const errors = items.filter((child) => isValidElement(child) && child.type === TestError);
  const parts = items.filter((child) => !errors.includes(child));
  const line =
    parts.length > 0 ? parts : [<TestStatus key="status" />, <TestName key="name" />, <TestDuration key="duration" />];

  return (
    <TestContext.Provider value={contextValue}>
      {errors.length > 0 ? (
        <TraceCollapsible
          data-slot="test"
          data-status={status}
          defaultOpen={defaultOpen ?? status === "failed"}
          className={className}
          {...props}
        >
          <TraceCollapsibleTrigger>
            <TraceLine status={lineStatus(status)}>{line}</TraceLine>
          </TraceCollapsibleTrigger>
          <TraceCollapsibleContent>{errors}</TraceCollapsibleContent>
        </TraceCollapsible>
      ) : (
        <TraceLine
          data-slot="test"
          data-test-status={status}
          status={lineStatus(status)}
          className={className}
          {...(props as HTMLAttributes<HTMLSpanElement>)}
        >
          {line}
        </TraceLine>
      )}
    </TestContext.Provider>
  );
};

export type TestErrorProps = HTMLAttributes<HTMLDivElement>;

/** A failure in a small Code Block. Put `TestErrorMessage` and `TestErrorStack` inside. */
export const TestError = ({ className, children, ...props }: TestErrorProps) => (
  <CodeBlock size="sm" data-slot="test-error" className={className} {...props}>
    <CodeBlockContent wrap className="max-h-64">
      {children}
    </CodeBlockContent>
  </CodeBlock>
);

export type TestErrorMessageProps = HTMLAttributes<HTMLParagraphElement>;

export const TestErrorMessage = ({ className, children, ...props }: TestErrorMessageProps) => (
  <span data-slot="test-error-message" className={cn("block text-destructive", className)} {...props}>
    {children}
  </span>
);

export type TestErrorStackProps = HTMLAttributes<HTMLPreElement>;

export const TestErrorStack = ({ className, children, ...props }: TestErrorStackProps) => (
  <span
    data-slot="test-error-stack"
    className={cn("mt-2 block whitespace-pre-wrap text-muted-foreground", className)}
    {...props}
  >
    {children}
  </span>
);
