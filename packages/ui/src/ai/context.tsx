import { Button } from "@sift-design/ui/button";
import { Progress } from "@sift-design/ui/progress";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@sift-design/ui/hover-card";
import { spring } from "@sift-design/tokens/motion";
import { IconAlertTriangle, IconCircleCheck } from "@tabler/icons-react";
import { cn } from "cn";
import type { LanguageModelUsage } from "ai";
import { animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import {
  type ComponentProps,
  type RefObject,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

/** Rates in US dollars per million tokens. Cached and reasoning tokens are subsets, not extra tokens. */
export type ContextPricing = {
  input: number;
  output: number;
  cachedInput?: number;
  reasoning?: number;
};

export type ContextUsage = Partial<LanguageModelUsage> & {
  /** Compatibility with earlier usage objects. Prefer outputTokenDetails.reasoningTokens. */
  reasoningTokens?: number;
  /** Compatibility with earlier usage objects. Prefer inputTokenDetails.cacheReadTokens. */
  cachedInputTokens?: number;
};

type ContextSchema = {
  usedTokens: number;
  maxTokens: number;
  usage?: ContextUsage;
  modelId?: string;
  pricing?: ContextPricing;
};

type ContextValue = ContextSchema & {
  open: boolean;
  setOpen: (open: boolean) => void;
  /** A click or tap keeps the card open until the trigger is pressed again, Escape, or an outside press. */
  pinned: RefObject<boolean>;
  trigger: RefObject<HTMLButtonElement | null>;
  contentId: string;
};
const ContextContext = createContext<ContextValue | null>(null);
const useContextValue = () => {
  const value = useContext(ContextContext);
  if (!value) throw new Error("Context components must be used within Context");
  return value;
};
const safeCount = (value = 0) => (Number.isFinite(value) ? Math.max(0, value) : 0);
const fraction = (used: number, max: number) => (max > 0 ? Math.min(1, safeCount(used) / max) : 0);
const percentFormat = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1 });
const percent = (value: number) => percentFormat.format(value);
const count = (value: number) => new Intl.NumberFormat("en-US").format(safeCount(value));
const money = (value: number) =>
  // A fixed four decimals keeps the cost column aligned (no "$0.129" next to "$0.1194").
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 4,
    maximumFractionDigits: 4,
  }).format(value);
const WARNING = 0.9;

/** Spring for a value change: smooth when usage grows, the shorter exit spring when it drops. */
const useValueSpring = (value: number) => {
  const reduced = useReducedMotion();
  const previous = useRef(value);
  const backwards = value < previous.current;
  useEffect(() => {
    previous.current = value;
  }, [value]);
  return reduced ? { duration: 0 } : backwards ? spring.exit : spring.smooth;
};

export type ContextProps = ComponentProps<typeof HoverCard> & ContextSchema;
export const Context = ({
  usedTokens,
  maxTokens,
  usage,
  modelId,
  pricing,
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  ...props
}: ContextProps) => {
  const [localOpen, setLocalOpen] = useState(defaultOpen);
  const open = controlledOpen ?? localOpen;
  const contentId = useId();
  const pinned = useRef(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const setOpen = useCallback(
    (next: boolean) => {
      if (!next) pinned.current = false;
      if (controlledOpen === undefined) setLocalOpen(next);
      onOpenChange?.(next);
    },
    [controlledOpen, onOpenChange],
  );
  const contextValue = useMemo(
    () => ({ usedTokens, maxTokens, usage, modelId, pricing, open, setOpen, pinned, trigger, contentId }),
    [usedTokens, maxTokens, usage, modelId, pricing, open, setOpen, contentId],
  );
  return (
    <ContextContext.Provider value={contextValue}>
      <HoverCard
        openDelay={150}
        closeDelay={100}
        {...props}
        open={open}
        onOpenChange={(next) => {
          // Hover and focus only preview the card. A pinned card ignores the pointer leaving.
          if (!next && pinned.current) return;
          setOpen(next);
        }}
      />
    </ContextContext.Provider>
  );
};

const ContextIcon = () => {
  const { usedTokens, maxTokens } = useContextValue();
  const value = fraction(usedTokens, maxTokens);
  const transition = useValueSpring(value);
  const circumference = 2 * Math.PI * 10;
  return (
    <svg aria-hidden="true" height="20" width="20" viewBox="0 0 24 24" className="size-4 shrink-0">
      <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="2.5" opacity="0.2" />
      <motion.circle
        cx="12"
        cy="12"
        r="10"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray={circumference}
        initial={false}
        animate={{ strokeDashoffset: circumference * (1 - value) }}
        transition={transition}
        style={{ transformOrigin: "center", transform: "rotate(-90deg)" }}
      />
    </svg>
  );
};

/**
 * The percentage counts on the same spring as the ring. While it counts it keeps the final
 * number of decimals, so its width holds still, and it rests on the exact formatted value.
 */
const ContextPercent = ({ value }: { value: number }) => {
  const reduced = useReducedMotion();
  const current = useMotionValue(value);
  const node = useRef<HTMLSpanElement>(null);
  const [initial] = useState(() => percent(value));
  useEffect(() => {
    const digits = percent(value).includes(".") ? 1 : 0;
    const format = new Intl.NumberFormat("en-US", {
      style: "percent",
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });
    const write = (latest: number) => {
      if (node.current) node.current.textContent = format.format(latest);
    };
    const unsubscribe = current.on("change", write);
    if (reduced) current.jump(value);
    const controls = reduced ? undefined : animate(current, value, current.get() > value ? spring.exit : spring.smooth);
    return () => {
      unsubscribe();
      controls?.stop();
    };
  }, [current, value, reduced]);
  return (
    <span ref={node} className="text-foreground">
      {initial}
    </span>
  );
};

export type ContextTriggerProps = ComponentProps<typeof Button>;
export const ContextTrigger = ({
  children,
  className,
  onClick,
  onKeyDown,
  "aria-label": ariaLabel,
  ...props
}: ContextTriggerProps) => {
  const { usedTokens, maxTokens, open, setOpen, pinned, trigger, contentId } = useContextValue();
  const value = fraction(usedTokens, maxTokens);
  // The name starts with the visible percentage (WCAG 2.5.3, label in name). A custom label
  // that leaves the percentage out gets it in front.
  const visible = percent(value);
  const name = !ariaLabel
    ? `${visible} context used`
    : ariaLabel.includes(visible)
      ? ariaLabel
      : `${visible} context used, ${ariaLabel}`;
  return (
    <HoverCardTrigger asChild>
      {children ?? (
        <Button
          ref={trigger}
          type="button"
          variant="outline"
          size="sm"
          className={cn("ai-context-trigger gap-1.5 px-2.5 font-mono text-[12px] tabular-nums", className)}
          data-warning={value >= WARNING || undefined}
          aria-label={name}
          aria-expanded={open}
          aria-controls={open ? contentId : undefined}
          onClick={(event) => {
            onClick?.(event);
            if (event.defaultPrevented) return;
            if (open && pinned.current) {
              setOpen(false);
            } else {
              pinned.current = true;
              setOpen(true);
            }
          }}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            if (!event.defaultPrevented && event.key === "Escape") setOpen(false);
          }}
          {...props}
        >
          <ContextIcon />
          <ContextPercent value={value} />
        </Button>
      )}
    </HoverCardTrigger>
  );
};

export type ContextContentProps = ComponentProps<typeof HoverCardContent>;
export const ContextContent = ({
  className,
  onPointerDownOutside,
  onFocusOutside,
  onEscapeKeyDown,
  ...props
}: ContextContentProps) => {
  const { contentId, setOpen, pinned, trigger } = useContextValue();
  return (
    <HoverCardContent
      id={contentId}
      className={cn(
        "ai-context-content w-80 max-w-[calc(100vw-2rem)] divide-y overflow-hidden p-0 text-[13px]",
        className,
      )}
      onPointerDownOutside={(event) => {
        onPointerDownOutside?.(event);
        if (event.defaultPrevented) return;
        // A press on the trigger toggles the card in its click handler.
        if (trigger.current?.contains(event.target as Node)) event.preventDefault();
        else pinned.current = false;
      }}
      onFocusOutside={(event) => {
        onFocusOutside?.(event);
        if (event.defaultPrevented || trigger.current?.contains(event.target as Node)) return;
        // A pinned card closes when keyboard focus moves on to something else.
        if (pinned.current) setOpen(false);
      }}
      onEscapeKeyDown={(event) => {
        onEscapeKeyDown?.(event);
        if (event.defaultPrevented) return;
        pinned.current = false;
        // Focus inside the card returns to the trigger before the card leaves.
        if (document.getElementById(contentId)?.contains(document.activeElement)) trigger.current?.focus();
      }}
      {...props}
    />
  );
};

export type ContextContentHeaderProps = ComponentProps<"div">;
export const ContextContentHeader = ({ children, className, ...props }: ContextContentHeaderProps) => {
  const { usedTokens, maxTokens } = useContextValue();
  const value = fraction(usedTokens, maxTokens);
  const warning = value >= WARNING;
  return (
    <div className={cn("flex flex-col gap-2.5 p-4", className)} {...props}>
      {children ?? (
        <>
          <div className="flex items-baseline justify-between gap-3">
            <span className="font-medium">Context window</span>
            <span className="font-mono text-[12px] tabular-nums">
              <ContextPercent value={value} />
            </span>
          </div>
          <Progress
            aria-label="Context used"
            value={value * 100}
            data-warning={warning || undefined}
            className="ai-context-progress"
          />
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[12px]">
            <span className="font-mono text-muted-foreground tabular-nums">
              {count(usedTokens)} / {count(maxTokens)}
            </span>
            <span className="ai-context-status flex items-center gap-1.5" data-warning={warning || undefined}>
              {warning ? (
                <IconAlertTriangle aria-hidden className="size-3.5" />
              ) : (
                <IconCircleCheck aria-hidden className="size-3.5" />
              )}
              <span className="text-foreground">{warning ? "Near the limit" : "Space available"}</span>
            </span>
          </div>
        </>
      )}
    </div>
  );
};

export type ContextContentBodyProps = ComponentProps<"div">;
export const ContextContentBody = ({ className, ...props }: ContextContentBodyProps) => (
  <div className={cn("flex flex-col gap-2 p-4", className)} {...props} />
);

const usageValues = (usage?: ContextUsage) => ({
  input: usage?.inputTokens,
  output: usage?.outputTokens,
  reasoning: usage?.outputTokenDetails?.reasoningTokens ?? usage?.reasoningTokens,
  cache: usage?.inputTokenDetails?.cacheReadTokens ?? usage?.cachedInputTokens,
});
const calculateCosts = (usage?: ContextUsage, pricing?: ContextPricing) => {
  const values = usageValues(usage);
  if (!pricing) return undefined;
  const input = safeCount(values.input);
  const output = safeCount(values.output);
  const cache = Math.min(input, safeCount(values.cache));
  const reasoning = Math.min(output, safeCount(values.reasoning));
  const cacheCost = (cache * safeCount(pricing.cachedInput ?? pricing.input)) / 1e6;
  const reasoningCost = (reasoning * safeCount(pricing.reasoning ?? pricing.output)) / 1e6;
  // Input and output totals include their cached and reasoning subsets.
  const inputCost = ((input - cache) * safeCount(pricing.input)) / 1e6 + cacheCost;
  const outputCost = ((output - reasoning) * safeCount(pricing.output)) / 1e6 + reasoningCost;
  return {
    input: inputCost,
    output: outputCost,
    cache: cacheCost,
    reasoning: reasoningCost,
    total: inputCost + outputCost,
  };
};

export type ContextContentFooterProps = ComponentProps<"div">;
export const ContextContentFooter = ({ children, className, ...props }: ContextContentFooterProps) => {
  const { usage, pricing } = useContextValue();
  const costs = calculateCosts(usage, pricing);
  if (children == null && (!costs || (usage?.inputTokens == null && usage?.outputTokens == null))) return null;
  return (
    <div className={cn("flex items-center justify-between gap-3 bg-tint px-4 py-3 text-[12px]", className)} {...props}>
      {children ?? (
        <>
          <span className="text-muted-foreground">Estimated cost (USD)</span>
          <span className="font-mono tabular-nums">{money(costs!.total)}</span>
        </>
      )}
    </div>
  );
};

type UsageRowProps = ComponentProps<"div"> & { kind: "input" | "output" | "reasoning" | "cache"; label: string };
const UsageRow = ({ kind, label, children, className, ...props }: UsageRowProps) => {
  const { usage, pricing } = useContextValue();
  const tokens = usageValues(usage)[kind];
  const costs = calculateCosts(usage, pricing);
  if (children != null)
    return (
      <div className={className} {...props}>
        {children}
      </div>
    );
  if (tokens == null) return null;
  return (
    <div className={cn("flex items-baseline justify-between gap-3 text-[12px]", className)} {...props}>
      <span className="text-muted-foreground">{label}</span>
      <span className="shrink-0 font-mono whitespace-nowrap tabular-nums">
        {count(tokens)}
        {costs && <span className="ml-2 text-muted-foreground">{money(costs[kind])}</span>}
      </span>
    </div>
  );
};
export type ContextInputUsageProps = ComponentProps<"div">;
export const ContextInputUsage = (props: ContextInputUsageProps) => <UsageRow kind="input" label="Input" {...props} />;
export type ContextOutputUsageProps = ComponentProps<"div">;
export const ContextOutputUsage = (props: ContextOutputUsageProps) => (
  <UsageRow kind="output" label="Output" {...props} />
);
export type ContextReasoningUsageProps = ComponentProps<"div">;
export const ContextReasoningUsage = (props: ContextReasoningUsageProps) => (
  <UsageRow kind="reasoning" label="Reasoning (within output)" {...props} />
);
export type ContextCacheUsageProps = ComponentProps<"div">;
export const ContextCacheUsage = (props: ContextCacheUsageProps) => (
  <UsageRow kind="cache" label="Cache (within input)" {...props} />
);
