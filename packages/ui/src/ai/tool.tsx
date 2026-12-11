import { Badge } from "@sift-design/ui/badge";
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockLine,
  CodeBlockTitle,
} from "@sift-design/ui/code-block";
import type { Collapsible, CollapsibleContent } from "@sift-design/ui/collapsible";
import { useHighlightedCode } from "@sift-design/ui/hooks/use-highlighted-code";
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
import { duration, leave, spring } from "@sift-design/tokens/motion";
import {
  IconAlertTriangle,
  IconBan,
  IconCheck,
  IconCircle,
  IconClock,
  IconLoader2,
  IconLock,
  IconTool,
  IconX,
} from "@tabler/icons-react";
import type { DynamicToolUIPart, ToolUIPart } from "ai";
import { cn } from "cn";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  type ComponentProps,
  type ComponentType,
  createContext,
  isValidElement,
  type ReactNode,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

/**
 * Both variants render one Trace line. "card" gives the details room: a
 * code block per section, capped at 256px. "compact" is for transcripts with
 * many calls: tighter details, capped at 192px, and an optional running tail.
 */
export type ToolVariant = "card" | "compact";
const ToolVariantContext = createContext<ToolVariant>("card");
const useToolVariant = () => useContext(ToolVariantContext);

export type ToolProps = ComponentProps<typeof Collapsible> & { variant?: ToolVariant };
/** A Trace with one collapsible line. It accepts the kit Collapsible props: open, defaultOpen and onOpenChange. */
export const Tool = ({ className, variant = "card", ...props }: ToolProps) => (
  <ToolVariantContext.Provider value={variant}>
    <Trace>
      <TraceCollapsible
        data-slot="tool"
        data-variant={variant}
        className={cn("not-prose", className)}
        {...(props as ComponentProps<typeof TraceCollapsible>)}
      />
    </Trace>
  </ToolVariantContext.Provider>
);

export type ToolPart = ToolUIPart | DynamicToolUIPart;
type IconComponent = ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" | "false" }>;
export type ToolHeaderProps = {
  title?: string;
  className?: string;
  /** Names the action, for example a file icon for a read or a terminal icon for a command. Shown once the call is done. */
  icon?: IconComponent;
  /**
   * An action word before the target. Pass words for the state: "Reading" while it runs, "Read" after.
   * Other states add a word after it, such as "Failed" or "Needs approval".
   */
  verb?: string;
  /** The main argument in mono, such as a file name or a command. Long targets truncate. */
  target?: string;
  /** Shown after the call ends, and only when it took a second or more. */
  durationMs?: number;
  /** The approval of an `approval-responded` part. `approved: false` reads as denied; without it the line waits. */
  approval?: { approved?: boolean; reason?: string };
} & (
  | { type: ToolUIPart["type"]; state: ToolUIPart["state"]; toolName?: never }
  | { type: DynamicToolUIPart["type"]; state: DynamicToolUIPart["state"]; toolName: string }
);

const statusDetails = {
  "input-streaming": { label: "Preparing", icon: IconCircle, variant: "secondary" },
  "input-available": { label: "Running", icon: IconClock, variant: "secondary" },
  "approval-requested": { label: "Needs approval", icon: IconLock, variant: "warning" },
  "approval-responded": { label: "Responded", icon: IconCheck, variant: "outline" },
  "output-available": { label: "Completed", icon: IconCheck, variant: "good" },
  "output-error": { label: "Error", icon: IconX, variant: "destructive" },
  "output-denied": { label: "Denied", icon: IconLock, variant: "warning" },
} as const;

/** A standalone status badge, for surfaces that are not a Trace line (for example a sandbox header). */
export const getStatusBadge = (status: ToolPart["state"]) => {
  const { label, icon: Icon, variant } = statusDetails[status];
  return (
    <Badge
      data-slot="tool-status"
      data-tool-state={status}
      className="ai-tool-status gap-1.5 rounded-md text-[12px]"
      variant={variant}
    >
      <Icon aria-hidden="true" className={cn("size-3", status === "input-available" && "ai-tool-running")} />
      {label}
    </Badge>
  );
};

/** "0.4s", "12s" or "1m 5s". */
export const formatToolDuration = (ms: number) =>
  ms < 1000
    ? `${(ms / 1000).toFixed(1)}s`
    : ms < 60000
      ? `${Math.round(ms / 1000)}s`
      : `${Math.floor(ms / 60000)}m ${Math.round((ms % 60000) / 1000)}s`;

const markDetails = {
  "input-streaming": { label: "Preparing", icon: IconLoader2, tone: "text-muted-foreground" },
  "input-available": { label: "Running", icon: IconLoader2, tone: "text-muted-foreground" },
  "approval-requested": { label: "Needs approval", icon: IconLock, tone: "text-warn" },
  "approval-responded": { label: "Responded", icon: IconCheck, tone: "text-muted-foreground" },
  "output-available": { label: "Completed", icon: IconCheck, tone: "text-good" },
  "output-error": { label: "Error", icon: IconX, tone: "text-danger" },
  "output-denied": { label: "Denied", icon: IconLock, tone: "text-warn" },
} as const;

export type ToolIconSwapProps = {
  /** Changing the key swaps the icon. Keep the key while the icon should stay, so a spinner never restarts. */
  swapKey: string;
  icon: IconComponent;
  /** Turns the icon while the work runs. The turn stops under reduced motion. */
  spin?: boolean;
  /** Use "lively" only for a rare finish worth noticing. */
  enter?: "snappy" | "lively";
  className?: string;
};
/**
 * A 16px icon that changes in place. The new icon pops in from a scale of 0.6
 * on spring.snappy and the old one leaves on spring.exit with an 80ms fade, so
 * the line around it never moves. Reduced motion keeps a short cross-fade.
 */
export const ToolIconSwap = ({ swapKey, icon: Icon, spin, enter = "snappy", className }: ToolIconSwapProps) => {
  const reduced = useReducedMotion();
  return (
    <span data-slot="tool-icon-swap" className={cn("relative grid size-4 shrink-0 place-items-center", className)}>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={swapKey}
          aria-hidden="true"
          className="col-start-1 row-start-1 flex"
          initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{
            opacity: 0,
            scale: reduced ? 1 : 0.6,
            transition: reduced
              ? { duration: duration.instant }
              : { ...spring.exit, opacity: { duration: duration.instant, ease: leave } },
          }}
          transition={
            reduced
              ? { duration: duration.quick }
              : { ...spring[enter], opacity: { duration: duration.quick, ease: "linear" } }
          }
        >
          <Icon aria-hidden="true" className={cn("size-4", spin && "ai-tool-spin")} />
        </motion.span>
      </AnimatePresence>
    </span>
  );
};

export type ToolReflowProps = {
  className?: string;
  innerClassName?: string;
  children?: ReactNode;
  /** Changing the key fades the new content in. A string child is its own key. */
  swapKey?: string;
  /**
   * Set false inside a shimmering title: the shimmer paints through the text,
   * and a fading layer would hide it. The words then swap at once.
   */
  fade?: boolean;
};
/**
 * An inline slot whose width springs to its content: smooth when it grows,
 * exit when it shrinks. When a word in a line changes ("Running" to "Ran"),
 * the new word fades in over 140ms and the text after it slides instead of
 * jumping. Reduced motion keeps the fade and snaps the width.
 */
export const ToolReflow = ({ className, innerClassName, children, swapKey, fade = true }: ToolReflowProps) => {
  const reduced = !!useReducedMotion();
  const inner = useRef<HTMLSpanElement | null>(null);
  const [width, setWidth] = useState<number>();
  const previous = useRef<number | undefined>(undefined);
  const key = swapKey ?? (typeof children === "string" || typeof children === "number" ? String(children) : "content");
  // Only a change fades in. The first content shows as it is.
  const firstKey = useRef(key);
  const changed = useRef(false);
  if (key !== firstKey.current) changed.current = true;
  useLayoutEffect(() => {
    const element = inner.current;
    if (!element) return;
    const measure = () => setWidth(element.getBoundingClientRect().width);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [key]);
  const shrinking = width !== undefined && previous.current !== undefined && width < previous.current;
  useLayoutEffect(() => {
    previous.current = width;
  }, [width]);
  return (
    <motion.span
      data-slot="tool-reflow"
      className={cn("inline-flex shrink-0 overflow-hidden", className)}
      initial={false}
      animate={width === undefined ? undefined : { width }}
      transition={reduced ? { duration: 0 } : shrinking ? spring.exit : spring.smooth}
    >
      <span
        key={key}
        ref={inner}
        data-fade={fade && changed.current ? "" : undefined}
        className={cn("inline-flex shrink-0 items-center whitespace-nowrap", innerClassName)}
      >
        {children}
      </span>
    </motion.span>
  );
};

export type ToolStatusMarkProps = ComponentProps<"span"> & { state: ToolPart["state"] };
/**
 * A status icon with its label for screen readers, for rows that are not a
 * Trace line. The spinner turns only while the call is running. A new state
 * pops in on spring.snappy, or spring.lively for a finished one, and the old
 * one leaves on spring.exit.
 */
export const ToolStatusMark = ({ state, className, ...props }: ToolStatusMarkProps) => {
  const { label, icon, tone } = markDetails[state];
  const running = state === "input-streaming" || state === "input-available";
  const finished = state === "output-available" || state === "output-error";
  return (
    <span
      data-slot="tool-status-mark"
      data-tool-state={state}
      className={cn("inline-grid size-4 shrink-0 place-items-center", tone, className)}
      {...props}
    >
      {/* Preparing and running share the spinner, so it keeps turning between them. */}
      <ToolIconSwap
        swapKey={running ? "running" : state}
        icon={icon}
        spin={running}
        enter={finished ? "lively" : "snappy"}
        className="[&_svg]:size-3.5"
      />
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {label}
      </span>
    </span>
  );
};

type Phase = "preparing" | "running" | "approval" | "answered" | "done" | "failed" | "denied";
const phases: Record<
  Phase,
  { prefix: string; word?: string; status?: "running" | "error" | "pending"; icon?: IconComponent; spin?: boolean }
> = {
  preparing: { prefix: "Preparing", word: "Preparing", status: "running", icon: IconLoader2, spin: true },
  running: { prefix: "Running", word: "Running", status: "running", icon: IconLoader2, spin: true },
  approval: { prefix: "Needs approval to run", word: "Needs approval", icon: IconLock },
  answered: { prefix: "Approval answered for", word: "Approval answered", status: "pending" },
  done: { prefix: "Ran" },
  failed: { prefix: "Failed to run", word: "Failed", status: "error", icon: IconAlertTriangle },
  denied: { prefix: "Denied", word: "Denied", icon: IconBan },
};
const phaseOf = (state: ToolPart["state"], approval?: ToolHeaderProps["approval"]): Phase => {
  switch (state) {
    case "input-streaming":
      return "preparing";
    case "input-available":
      return "running";
    case "approval-requested":
      return "approval";
    case "approval-responded":
      return approval?.approved === true ? "running" : approval?.approved === false ? "denied" : "answered";
    case "output-available":
      return "done";
    case "output-error":
      return "failed";
    default:
      return "denied";
  }
};

/**
 * One Trace line for the call. A tool name or target reads as a sentence that
 * carries the status: "Running check_sensor_hub", "Ran …", "Failed to run …",
 * "Denied …". A `title` or a `verb` keeps the caller's words. While the call
 * runs, the shimmer and the spinner show it; other states add a word, such as
 * "Failed". The icon slot swaps in place, the changed words slide the rest of
 * the line, and the title shimmers only while input streams or the call runs.
 */
export const ToolHeader = ({
  className,
  title,
  type,
  state,
  toolName,
  icon = IconTool,
  verb,
  target,
  durationMs,
  approval,
}: ToolHeaderProps) => {
  const name = type === "dynamic-tool" ? toolName : type.split("-").slice(1).join("-");
  const subject = target ?? title ?? name;
  // A title (without a target) or a verb is written by the caller: keep their words as they are.
  const worded = verb !== undefined || (title !== undefined && target === undefined);
  const phase = phaseOf(state, approval);
  const { prefix, word, status, icon: stateIcon, spin } = phases[phase];
  const ended = phase === "done" || phase === "failed";
  const time = ended && durationMs !== undefined && durationMs >= 1000 ? formatToolDuration(durationMs) : undefined;
  // Running words would repeat the spinner and the shimmer. Screen readers still hear them in the sentence.
  const statusWord = worded && status !== "running" ? word : undefined;
  const sentence = worded
    ? `${verb ? `${verb} ` : ""}${verb ? (target ?? "") : subject}${word ? `: ${word}` : ""}`.trim()
    : `${prefix} ${subject}`;
  return (
    <>
      <TraceCollapsibleTrigger
        data-tool-header=""
        data-tool-state={state}
        title={subject.length > 48 ? subject : undefined}
        className={cn("min-h-7", className)}
      >
        <TraceLine status={status}>
          <TraceIcon className={phase === "approval" ? "text-warn" : undefined}>
            <ToolIconSwap
              // Preparing and running share one spinner, so it keeps turning between them.
              swapKey={spin ? "spin" : stateIcon ? phase : "icon"}
              icon={stateIcon ?? icon}
              spin={spin}
            />
          </TraceIcon>
          <TraceTitle>
            {worded ? (
              verb ? (
                <>
                  <ToolReflow fade={status !== "running"}>{verb}</ToolReflow>
                  {target && (
                    <>
                      {" "}
                      <code className="font-mono text-[12.5px]">{target}</code>
                    </>
                  )}
                </>
              ) : (
                subject
              )
            ) : (
              <>
                <ToolReflow fade={status !== "running"}>{prefix}</ToolReflow>{" "}
                <code className="font-mono text-[12.5px]">{subject}</code>
              </>
            )}
          </TraceTitle>
          <ToolReflow
            className="-ml-2"
            innerClassName={cn("gap-2", (statusWord || time) && "pl-2")}
            swapKey={`${statusWord ?? ""}${time ?? ""}`}
          >
            {statusWord && <span>{statusWord}</span>}
            {time && <TraceDescription className="text-current">{time}</TraceDescription>}
          </ToolReflow>
        </TraceLine>
      </TraceCollapsibleTrigger>
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {sentence}
      </span>
    </>
  );
};

export type ToolContentProps = ComponentProps<typeof CollapsibleContent>;
/** The details under the line, indented behind a thin rule. Height comes from the kit Collapsible. */
export const ToolContent = ({ className, ...props }: ToolContentProps) => (
  <TraceCollapsibleContent
    data-slot="tool-content"
    className={cn("mt-1 flex flex-col", useToolVariant() === "compact" ? "gap-2" : "gap-3", className)}
    {...(props as ComponentProps<typeof TraceCollapsibleContent>)}
  />
);

export type ToolTailProps = Omit<ComponentProps<"div">, "children"> & {
  /** Output so far. Only its last lines show. */
  output?: string;
  lines?: number;
};
/**
 * The last lines of a running call's output under its line, so people see
 * progress without opening it. Render it while the call runs and its details
 * are closed. The space is reserved at full height, so new lines scroll up
 * without moving the transcript. It opens on spring.smooth and collapses on
 * spring.exit when the call ends.
 */
export const ToolTail = ({ output, lines = 3, className, ...props }: ToolTailProps) => {
  const reduced = useReducedMotion();
  const text = (output ?? "").replace(/\s+$/, "").split("\n").slice(-lines).join("\n");
  return (
    <AnimatePresence initial={false}>
      {text && (
        <motion.div
          key="tail"
          data-slot="tool-tail"
          aria-hidden="true"
          className={cn("overflow-hidden", className)}
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{
            height: 0,
            opacity: 0,
            transition: reduced
              ? { duration: duration.instant }
              : { height: spring.exit, opacity: { duration: duration.instant, ease: leave } },
          }}
          transition={
            reduced ? { duration: duration.quick } : { height: spring.smooth, opacity: { duration: duration.quick } }
          }
          {...(props as ComponentProps<typeof motion.div>)}
        >
          <pre className="ai-tool-tail" style={{ height: `${lines * 1.5}em` }}>
            {text}
          </pre>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

/** A small kit Code Block with a titled header, a copy action and highlighted lines. */
function ToolCode({
  label,
  code,
  language,
  destructive,
}: {
  label: string;
  code: string;
  language: string;
  destructive?: boolean;
}) {
  const lines = useHighlightedCode(code, language);
  const compact = useToolVariant() === "compact";
  return (
    <CodeBlock size="sm" variant={destructive ? "destructive" : "default"}>
      <CodeBlockHeader>
        <CodeBlockTitle>
          {destructive && <IconAlertTriangle aria-hidden="true" />}
          {label}
        </CodeBlockTitle>
        <CodeBlockActions>
          <CodeBlockCopyButton value={code} aria-label={`Copy ${label.toLowerCase()}`} />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent wrap className={compact ? "max-h-48" : "max-h-64"}>
        {lines.map((line, index) => (
          <CodeBlockLine key={index}>{line}</CodeBlockLine>
        ))}
      </CodeBlockContent>
    </CodeBlock>
  );
}

export type ToolInputProps = ComponentProps<"div"> & { input: ToolPart["input"] };
/** The call's parameters as highlighted JSON in a small Code Block. */
export const ToolInput = ({ className, input, ...props }: ToolInputProps) => (
  <div data-slot="tool-input" className={cn("min-w-0", className)} {...props}>
    <ToolCode label="Parameters" code={JSON.stringify(input, null, 2) ?? "null"} language="json" />
  </div>
);

export type ToolOutputProps = ComponentProps<"div"> & {
  output: ToolPart["output"];
  errorText: ToolPart["errorText"];
};
/**
 * The result in a small Code Block: JSON for data, plain text or terminal
 * colors for a string, or your own React node. A failed call shows its
 * `errorText` in a destructive block. Zero, false and null still show.
 */
export const ToolOutput = ({ className, output, errorText, ...props }: ToolOutputProps) => {
  if (output === undefined && !errorText) return null;
  const text = typeof output === "string" ? output : (JSON.stringify(output, null, 2) ?? "null");
  const language = typeof output === "string" ? (output.includes("\u001b[") ? "ansi" : "text") : "json";
  return (
    <div data-slot="tool-output" className={cn("flex min-w-0 flex-col gap-2", className)} {...props}>
      {errorText && <ToolCode label="Error" code={errorText} language="text" destructive />}
      {output !== undefined &&
        (isValidElement(output) ? (
          <div className="min-w-0 space-y-1.5 text-[13px] text-foreground [&_table]:w-full">
            <p className="text-[12px] font-medium text-muted-foreground">Result</p>
            {output}
          </div>
        ) : (
          <ToolCode label="Result" code={text} language={language} />
        ))}
    </div>
  );
};
