import type { Accordion, AccordionItem } from "@sift-design/ui/accordion";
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
import { IconAlertTriangle, IconBan, IconLoader2, IconLock, IconRobot, IconTool } from "@tabler/icons-react";
import type { Tool, ToolUIPart } from "ai";
import { cn } from "cn";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  type ComponentProps,
  createContext,
  type KeyboardEvent,
  memo,
  type ReactNode,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import { formatToolDuration, ToolIconSwap, ToolReflow } from "./tool";

const AgentOpenContext = createContext(false);

export type AgentProps = ComponentProps<"div"> & {
  /** Controlled open state of the run's details. Pass it with `onOpenChange`. */
  open?: boolean;
  /** Whether the details start open. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
};
/** A subagent run: a Trace with one collapsible line, and its own steps nested inside. */
export const Agent = memo(
  ({ className, open: controlled, defaultOpen = false, onOpenChange, children, ...props }: AgentProps) => {
    const [internal, setInternal] = useState(defaultOpen);
    const open = controlled ?? internal;
    return (
      <AgentOpenContext.Provider value={open}>
        <Trace className={cn("not-prose", className)}>
          <TraceCollapsible
            data-slot="agent"
            open={open}
            onOpenChange={(next) => {
              setInternal(next);
              onOpenChange?.(next);
            }}
            {...(props as Omit<ComponentProps<typeof TraceCollapsible>, "open" | "onOpenChange">)}
          >
            {children}
          </TraceCollapsible>
        </Trace>
      </AgentOpenContext.Provider>
    );
  },
);

type Phase = "running" | "approval" | "done" | "failed" | "denied";
const phases = {
  running: { prefix: "Running", status: "running", icon: IconLoader2 },
  approval: { prefix: "Needs approval to run", status: undefined, icon: IconLock },
  done: { prefix: "Ran", status: undefined, icon: IconRobot },
  failed: { prefix: "Failed to run", status: "error", icon: IconAlertTriangle },
  denied: { prefix: "Denied", status: undefined, icon: IconBan },
} as const;
const phaseOf = (state: ToolUIPart["state"] | undefined, preliminary?: boolean): Phase => {
  if (state === undefined) return "done";
  if (state === "output-available") return preliminary ? "running" : "done";
  if (state === "output-error") return "failed";
  if (state === "output-denied") return "denied";
  if (state === "approval-requested") return "approval";
  return "running";
};

export type AgentHeaderProps = ComponentProps<"div"> & {
  name: string;
  model?: string;
  /** The state of the subagent's tool part. Without it the run reads as done: "Ran …". */
  state?: ToolUIPart["state"];
  /** A preliminary output is a run still in progress. */
  preliminary?: boolean;
  /** Shown in mono after the title once the run ends. */
  durationMs?: number;
  /** What the run is doing now, such as "Reading orders · 2 of 4 steps". Shows under the line while it runs and is closed. */
  summary?: ReactNode;
};
/**
 * The run's line: "Running Market prep", then "Ran Market prep" with its time.
 * The icon swaps in place and the changed word slides the rest of the line.
 * While the run is active and closed, a summary line under it says what it is
 * doing; it opens on spring.smooth and closes on spring.exit.
 */
export const AgentHeader = memo(
  ({ className, name, model, state, preliminary, durationMs, summary, ...props }: AgentHeaderProps) => {
    const reduced = useReducedMotion();
    const open = useContext(AgentOpenContext);
    const phase = phaseOf(state, preliminary);
    const { prefix, status, icon } = phases[phase];
    const running = phase === "running";
    const ended = phase === "done" || phase === "failed";
    const showSummary = running && !open && summary !== undefined && summary !== null && summary !== "";
    return (
      <>
        <TraceCollapsibleTrigger data-agent-header="" data-agent-state={phase} className={cn("min-h-7", className)}>
          <TraceLine status={status} {...(props as ComponentProps<typeof TraceLine>)}>
            <TraceIcon className={phase === "approval" ? "text-warn" : undefined}>
              <ToolIconSwap swapKey={phase} icon={icon} spin={running} />
            </TraceIcon>
            <TraceTitle>
              <ToolReflow fade={!running}>{prefix}</ToolReflow> {name}
            </TraceTitle>
            {model && (
              <Badge variant="secondary" className="shrink-0">
                {model}
              </Badge>
            )}
            <ToolReflow
              className="-ml-2"
              innerClassName={ended && durationMs !== undefined ? "pl-2" : undefined}
              swapKey={ended && durationMs !== undefined ? formatToolDuration(durationMs) : ""}
            >
              {ended && durationMs !== undefined && (
                <TraceDescription className="text-current">{formatToolDuration(durationMs)}</TraceDescription>
              )}
            </ToolReflow>
          </TraceLine>
        </TraceCollapsibleTrigger>
        <span className="sr-only" aria-live="polite" aria-atomic="true">
          {`${prefix} ${name}`}
        </span>
        <AnimatePresence initial={false}>
          {showSummary && (
            <motion.div
              key="summary"
              data-slot="agent-summary"
              className="overflow-hidden"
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
                reduced
                  ? { duration: duration.quick }
                  : { height: spring.smooth, opacity: { duration: duration.quick, ease: "linear" } }
              }
            >
              <p aria-live="polite" className="truncate pt-0.5 pb-1 pl-6 text-[13px] text-muted-foreground">
                {summary}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </>
    );
  },
);

export type AgentContentProps = ComponentProps<"div">;
/** The run's details, indented behind a thin rule. Height comes from the kit Collapsible. */
export const AgentContent = memo(({ className, ...props }: AgentContentProps) => (
  <TraceCollapsibleContent
    data-slot="agent-content"
    className={cn("mt-1 flex flex-col gap-4", className)}
    {...(props as ComponentProps<typeof TraceCollapsibleContent>)}
  />
));

const Label = ({ children }: { children: ReactNode }) => (
  <p className="text-[12px] font-medium text-muted-foreground">{children}</p>
);

export type AgentInstructionsProps = ComponentProps<"div"> & { children: string };
/** The task the subagent was given. */
export const AgentInstructions = memo(({ className, children, ...props }: AgentInstructionsProps) => (
  <div data-slot="agent-instructions" className={cn("flex flex-col gap-1", className)} {...props}>
    <Label>Instructions</Label>
    <p className="text-[14px] leading-relaxed whitespace-pre-wrap text-foreground">{children}</p>
  </div>
));

type AccordionValue = string | string[];
type AgentToolsState = {
  isOpen: (value: string) => boolean;
  /** True when the item is open and cannot close: a single, non-collapsible list. */
  isLocked: (value: string) => boolean;
  setOpen: (value: string, open: boolean) => void;
  disabled?: boolean;
};
const AgentToolsContext = createContext<AgentToolsState | null>(null);

export type AgentToolsProps = ComponentProps<typeof Accordion>;
/**
 * The subagent's tools: a nested Trace. `AgentTool` rows follow the accordion
 * props: `type`, `value`, `defaultValue`, `onValueChange`, `collapsible` and
 * `disabled`. Nested `Tool` calls can sit in the same list. Arrow keys, Home
 * and End move between the rows of both kinds.
 */
export const AgentTools = memo(({ className, children, ...props }: AgentToolsProps) => {
  const {
    type,
    value,
    defaultValue,
    onValueChange,
    collapsible,
    disabled,
    orientation = "vertical",
    dir,
    ...rest
  } = props as {
    type: "single" | "multiple";
    value?: AccordionValue;
    defaultValue?: AccordionValue;
    onValueChange?: (value: AccordionValue) => void;
    collapsible?: boolean;
    disabled?: boolean;
    orientation?: "horizontal" | "vertical";
    dir?: "ltr" | "rtl";
  } & ComponentProps<"div">;
  const multiple = type === "multiple";
  const [internal, setInternal] = useState<AccordionValue>(defaultValue ?? (multiple ? [] : ""));
  const current = value ?? internal;
  const isOpen = useCallback(
    (item: string) => (Array.isArray(current) ? current.includes(item) : current === item),
    [current],
  );
  const setOpen = useCallback(
    (item: string, open: boolean) => {
      let next: AccordionValue;
      if (multiple) {
        const list = Array.isArray(current) ? current : [];
        next = open ? [...list.filter((entry) => entry !== item), item] : list.filter((entry) => entry !== item);
      } else {
        if (!open && !collapsible) return;
        next = open ? item : "";
      }
      setInternal(next);
      onValueChange?.(next);
    },
    [current, multiple, collapsible, onValueChange],
  );
  const state = useMemo<AgentToolsState>(
    () => ({ isOpen, isLocked: (item) => !multiple && !collapsible && isOpen(item), setOpen, disabled }),
    [isOpen, setOpen, multiple, collapsible, disabled],
  );
  // Arrow keys move between tool rows, as in an accordion. Home and End go to the first and last.
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const keys =
      orientation === "horizontal"
        ? { next: dir === "rtl" ? "ArrowLeft" : "ArrowRight", previous: dir === "rtl" ? "ArrowRight" : "ArrowLeft" }
        : { next: "ArrowDown", previous: "ArrowUp" };
    if (![keys.next, keys.previous, "Home", "End"].includes(event.key)) return;
    // Tool rows and nested tool call lines of this list, not of a list inside them, and not in closed details.
    const list = event.currentTarget.closest('[data-slot="agent-tools"]');
    const triggers = Array.from(
      event.currentTarget.querySelectorAll<HTMLButtonElement>(
        "[data-agent-tool-trigger]:not(:disabled), [data-tool-header]:not(:disabled)",
      ),
    ).filter((trigger) => trigger.closest('[data-slot="agent-tools"]') === list && !trigger.closest("[inert]"));
    const index = triggers.indexOf(event.target as HTMLButtonElement);
    if (index === -1) return;
    event.preventDefault();
    const target =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? triggers.length - 1
          : (index + (event.key === keys.next ? 1 : -1) + triggers.length) % triggers.length;
    triggers[target]?.focus();
  };
  return (
    <AgentToolsContext.Provider value={state}>
      <div data-slot="agent-tools" className={cn("flex min-w-0 flex-col gap-1", className)}>
        <Label>Tools</Label>
        <Trace data-orientation={orientation} dir={dir} className="gap-0" onKeyDown={onKeyDown} {...rest}>
          {children}
        </Trace>
      </div>
    </AgentToolsContext.Provider>
  );
});

function AgentCode({ label, code, language }: { label: string; code: string; language: string }) {
  const lines = useHighlightedCode(code, language);
  return (
    <CodeBlock size="sm">
      <CodeBlockHeader>
        <CodeBlockTitle>{label}</CodeBlockTitle>
        <CodeBlockActions>
          <CodeBlockCopyButton value={code} aria-label={`Copy ${label.toLowerCase()}`} />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent wrap className="max-h-64">
        {lines.map((line, index) => (
          <CodeBlockLine key={index}>{line}</CodeBlockLine>
        ))}
      </CodeBlockContent>
    </CodeBlock>
  );
}

const schemaOf = (tool: Tool) => {
  const raw = "jsonSchema" in tool && tool.jsonSchema ? tool.jsonSchema : tool.inputSchema;
  // A schema built with `jsonSchema()` wraps the plain JSON Schema.
  if (raw && typeof raw === "object" && "jsonSchema" in raw) {
    const inner = (raw as { jsonSchema?: unknown }).jsonSchema;
    if (inner && typeof inner === "object" && !("then" in inner)) return inner;
  }
  return raw;
};

export type AgentToolProps = ComponentProps<typeof AccordionItem> & { tool: Tool };
/** A tool the subagent can call. It opens to its input schema. Inside `AgentTools` it follows the accordion state. */
export const AgentTool = memo(({ className, tool, value, disabled, ...props }: AgentToolProps) => {
  const tools = useContext(AgentToolsContext);
  const description = typeof tool.description === "string" ? tool.description : undefined;
  const control = tools
    ? { open: tools.isOpen(value), onOpenChange: (next: boolean) => tools.setOpen(value, next) }
    : {};
  const locked = tools?.isLocked(value) ?? false;
  return (
    <TraceCollapsible
      data-slot="agent-tool"
      data-value={value}
      className={className}
      disabled={disabled || tools?.disabled}
      {...control}
      {...(props as Omit<ComponentProps<typeof TraceCollapsible>, "open" | "onOpenChange">)}
    >
      <TraceCollapsibleTrigger data-agent-tool-trigger="" aria-disabled={locked || undefined} className="min-h-7">
        <TraceLine>
          <TraceIcon>
            <IconTool />
          </TraceIcon>
          <TraceTitle>{description ?? (value || "No description")}</TraceTitle>
          {description && value && description !== value && <TraceDescription>{value}</TraceDescription>}
        </TraceLine>
      </TraceCollapsibleTrigger>
      <TraceCollapsibleContent className="mt-1">
        <AgentCode label="Input schema" code={JSON.stringify(schemaOf(tool), null, 2) ?? "{}"} language="json" />
      </TraceCollapsibleContent>
    </TraceCollapsible>
  );
});

export type AgentOutputProps = ComponentProps<"div"> & { schema: string };
/** The shape of what the subagent returns, as highlighted TypeScript in a small Code Block. */
export const AgentOutput = memo(({ className, schema, ...props }: AgentOutputProps) => (
  <div data-slot="agent-output" className={cn("min-w-0", className)} {...props}>
    <AgentCode label="Output schema" code={schema} language="typescript" />
  </div>
));

Agent.displayName = "Agent";
AgentHeader.displayName = "AgentHeader";
AgentContent.displayName = "AgentContent";
AgentInstructions.displayName = "AgentInstructions";
AgentTools.displayName = "AgentTools";
AgentTool.displayName = "AgentTool";
AgentOutput.displayName = "AgentOutput";
