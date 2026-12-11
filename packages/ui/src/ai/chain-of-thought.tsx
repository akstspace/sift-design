import { useControllableState } from "@radix-ui/react-use-controllable-state";
import { arrivalMotion, duration, leave, reflowTransition, spring } from "@sift-design/tokens/motion";
import { Badge } from "@sift-design/ui/badge";
import { CollapsibleContent, CollapsibleTrigger } from "@sift-design/ui/collapsible";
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
import { IconBrain, IconCircle, IconCircleCheck, IconCircleDot, IconCircleX } from "@tabler/icons-react";
import { cn } from "cn";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion, type HTMLMotionProps } from "motion/react";
import type { ComponentProps, Dispatch, ElementType, ReactNode, RefObject, SetStateAction } from "react";
import { createContext, memo, useContext, useEffect, useMemo, useRef, useState } from "react";

type ChainOfThoughtContextValue = {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  isStreaming: boolean | undefined;
  activeSteps: number;
  setActiveSteps: Dispatch<SetStateAction<number>>;
  /** True after the first render, so only steps added later play their arrival. */
  mounted: RefObject<boolean>;
};
const ChainOfThoughtContext = createContext<ChainOfThoughtContextValue | null>(null);

const AUTO_CLOSE_DELAY = 1000;

export type ChainOfThoughtProps = ComponentProps<"div"> & {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /**
   * Kit addition. While true, the header shimmers and the steps open. When it
   * turns false, active steps stop shimmering and the steps close one second
   * later, unless the person opened or closed them. Leave it out to control
   * the open state yourself.
   */
  isStreaming?: boolean;
};

/** A summary line that opens to the steps an agent took. It renders a Trace with one TraceCollapsible. */
export const ChainOfThought = memo(
  ({ className, open, defaultOpen, onOpenChange, isStreaming, children, ...props }: ChainOfThoughtProps) => {
    const [isOpen = false, setIsOpen] = useControllableState({
      prop: open,
      defaultProp: defaultOpen ?? isStreaming ?? false,
      onChange: onOpenChange,
    });
    const [activeSteps, setActiveSteps] = useState(0);
    const [hasAutoClosed, setHasAutoClosed] = useState(false);
    const mounted = useRef(false);
    const streamingBefore = useRef(false);
    const hasStreamed = useRef(false);
    // The person's choice wins until the next streaming cycle starts.
    const personChose = useRef(false);

    useEffect(() => {
      mounted.current = true;
    }, []);

    useEffect(() => {
      if (isStreaming && !streamingBefore.current) {
        personChose.current = false;
        hasStreamed.current = true;
        setHasAutoClosed(false);
      }
      streamingBefore.current = !!isStreaming;
    }, [isStreaming]);

    useEffect(() => {
      if (isStreaming && !isOpen && defaultOpen !== false && !personChose.current) setIsOpen(true);
    }, [isStreaming, isOpen, defaultOpen, setIsOpen]);

    useEffect(() => {
      if (isStreaming !== false || !hasStreamed.current || !isOpen || hasAutoClosed || personChose.current) return;
      const timer = setTimeout(() => {
        setIsOpen(false);
        setHasAutoClosed(true);
      }, AUTO_CLOSE_DELAY);
      return () => clearTimeout(timer);
    }, [isStreaming, isOpen, hasAutoClosed, setIsOpen]);

    const context = useMemo(
      () => ({ isOpen, setIsOpen, isStreaming, activeSteps, setActiveSteps, mounted }),
      [isOpen, setIsOpen, isStreaming, activeSteps],
    );
    return (
      <ChainOfThoughtContext.Provider value={context}>
        <Trace
          data-slot="chain-of-thought"
          data-streaming={isStreaming}
          className={cn("not-prose", className)}
          {...props}
        >
          <TraceCollapsible
            open={isOpen}
            onOpenChange={(next) => {
              personChose.current = true;
              setIsOpen(next);
            }}
          >
            {children}
          </TraceCollapsible>
        </Trace>
      </ChainOfThoughtContext.Provider>
    );
  },
);

export type ChainOfThoughtHeaderProps = ComponentProps<typeof CollapsibleTrigger>;

/**
 * The summary line, such as "Checked 4 sources". It shimmers while the chain
 * streams (or, without `isStreaming`, while a step is active), except when the
 * steps are open and the running step already shimmers. Write the title in the
 * tense that matches: "Checking" while it runs, "Checked" after.
 */
export const ChainOfThoughtHeader = memo(({ className, children, asChild, ...props }: ChainOfThoughtHeaderProps) => {
  const context = useContext(ChainOfThoughtContext);
  const working = context ? (context.isStreaming ?? context.activeSteps > 0) : false;
  // One focus of motion: while the steps are open and one of them runs, that step shimmers and the header stays still.
  const running = working && !(context?.isOpen && context.activeSteps > 0);
  if (asChild)
    return (
      <CollapsibleTrigger asChild data-slot="chain-of-thought-header" className={className} {...props}>
        {children}
      </CollapsibleTrigger>
    );
  return (
    <TraceCollapsibleTrigger className={className} {...props}>
      <TraceLine status={running ? "running" : undefined}>
        <TraceIcon>
          <IconBrain />
        </TraceIcon>
        <TraceTitle aria-live="polite">{children ?? "Chain of thought"}</TraceTitle>
      </TraceLine>
    </TraceCollapsibleTrigger>
  );
});

type StepStatus = "complete" | "active" | "pending" | "error";

const stepStatus = {
  complete: { icon: IconCircleCheck, word: "done", line: undefined },
  active: { icon: IconCircleDot, word: "in progress", line: "running" },
  pending: { icon: IconCircle, word: "not started", line: "pending" },
  error: { icon: IconCircleX, word: "failed", line: "error" },
} as const;

/** A status icon that pops in on spring.snappy when the status changes. The old one leaves on spring.exit. */
function StepIcon({ id, icon: Icon }: { id: string; icon: ElementType }) {
  const reduced = !!useReducedMotion();
  return (
    <TraceIcon className="grid">
      <AnimatePresence initial={false}>
        <motion.span
          key={id}
          className="col-start-1 row-start-1 flex"
          initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
          animate={{
            opacity: 1,
            scale: 1,
            transition: reduced
              ? { duration: duration.quick }
              : { ...spring.snappy, opacity: { duration: duration.quick, ease: "linear" } },
          }}
          exit={{
            opacity: 0,
            scale: reduced ? 1 : 0.6,
            transition: reduced
              ? { duration: duration.instant }
              : { ...spring.exit, opacity: { duration: duration.instant, ease: leave } },
          }}
        >
          <Icon />
        </motion.span>
      </AnimatePresence>
    </TraceIcon>
  );
}

/** Detail under a step (results, an image). When it appears after the step, it fades in and the steps below slide down. */
function StepDetail({ arrives, children }: { arrives: boolean; children: ReactNode }) {
  const [fade] = useState(arrives);
  return (
    <motion.div
      data-slot="chain-of-thought-step-detail"
      initial={fade ? { opacity: 0 } : false}
      animate={{ opacity: 1, transition: { duration: duration.quick, ease: "linear" } }}
      className="ml-6 flex min-w-0 flex-col gap-2"
    >
      {children}
    </motion.div>
  );
}

export type ChainOfThoughtStepProps = ComponentProps<"div"> & {
  icon?: ElementType;
  label: ReactNode;
  description?: ReactNode;
  /** `error` is a kit addition. */
  status?: StepStatus;
};

/**
 * One step, as a Trace line. "active" maps to a running line, which shimmers
 * only while the chain streams; "pending" dims the icon; "error" uses the
 * danger color and a failed icon. A step added after the first render arrives
 * below the previous one with `arrivalMotion`. Steps that were already there
 * never replay it.
 */
export const ChainOfThoughtStep = memo(
  ({ className, icon, label, description, status = "complete", children, ...props }: ChainOfThoughtStepProps) => {
    const reduced = !!useReducedMotion();
    const context = useContext(ChainOfThoughtContext);
    const [arrives] = useState(() => context?.mounted.current ?? false);
    const stepMounted = useRef(false);
    const setActiveSteps = context?.setActiveSteps;
    useEffect(() => {
      stepMounted.current = true;
    }, []);
    useEffect(() => {
      if (status !== "active" || !setActiveSteps) return;
      setActiveSteps((count) => count + 1);
      return () => setActiveSteps((count) => count - 1);
    }, [status, setActiveSteps]);
    const details = stepStatus[status];
    const lineStatus = status === "active" && context?.isStreaming === false ? undefined : details.line;
    const Icon = status === "error" ? IconCircleX : (icon ?? details.icon);
    // A custom icon stays put when the status changes; a status icon swaps.
    const iconKey = status === "error" ? "error" : icon ? "custom" : status;
    const arrival = arrivalMotion(reduced);
    const {
      onAnimationStart: _onAnimationStart,
      onDrag: _onDrag,
      onDragStart: _onDragStart,
      onDragEnd: _onDragEnd,
      ...rest
    } = props;
    return (
      <motion.div
        data-slot="chain-of-thought-step"
        data-status={status}
        layout={reduced ? false : "position"}
        initial={arrives ? arrival.initial : false}
        animate={arrival.animate}
        exit={arrival.exit}
        transition={{ layout: reflowTransition(reduced) }}
        className={cn("flex w-full min-w-0 flex-col gap-2", className)}
        {...(rest as HTMLMotionProps<"div">)}
      >
        <TraceLine status={lineStatus}>
          <StepIcon id={iconKey} icon={Icon} />
          <TraceTitle>
            {label}
            <span className="sr-only">, {details.word}</span>
          </TraceTitle>
          {description && <TraceDescription className="max-w-full truncate">{description}</TraceDescription>}
        </TraceLine>
        {children && <StepDetail arrives={stepMounted.current}>{children}</StepDetail>}
      </motion.div>
    );
  },
);

export type ChainOfThoughtSearchResultsProps = ComponentProps<"div">;
export const ChainOfThoughtSearchResults = memo(({ className, ...props }: ChainOfThoughtSearchResultsProps) => (
  <div
    data-slot="chain-of-thought-search-results"
    className={cn("flex flex-wrap items-center gap-1.5", className)}
    {...props}
  />
));

export type ChainOfThoughtSearchResultProps = ComponentProps<typeof Badge>;
export const ChainOfThoughtSearchResult = memo(({ className, children, ...props }: ChainOfThoughtSearchResultProps) => (
  <Badge
    data-slot="chain-of-thought-search-result"
    variant="secondary"
    className={cn("max-w-full rounded-full px-2.5 font-normal", className)}
    {...props}
  >
    {children}
  </Badge>
));

export type ChainOfThoughtContentProps = ComponentProps<typeof CollapsibleContent>;

/** The steps, in a Trace behind the Trace rule. Give each step a stable key so new ones arrive and old ones stay still. */
export const ChainOfThoughtContent = memo(
  ({ className, children, asChild: _asChild, ...props }: ChainOfThoughtContentProps) => (
    <TraceCollapsibleContent className={className} {...props}>
      <Trace>
        <LayoutGroup>
          <AnimatePresence initial={false}>{children}</AnimatePresence>
        </LayoutGroup>
      </Trace>
    </TraceCollapsibleContent>
  ),
);

export type ChainOfThoughtImageProps = ComponentProps<"div"> & { caption?: string };
export const ChainOfThoughtImage = memo(({ className, children, caption, ...props }: ChainOfThoughtImageProps) => (
  <div data-slot="chain-of-thought-image" className={cn("mt-2 space-y-2", className)} {...props}>
    <div className="relative flex max-h-[22rem] items-center justify-center overflow-hidden rounded-md bg-subtle [&_img]:max-h-[22rem] [&_img]:max-w-full [&_img]:object-contain">
      {children}
    </div>
    {caption && <p className="text-[12px] leading-relaxed text-muted-foreground">{caption}</p>}
  </div>
));

ChainOfThought.displayName = "ChainOfThought";
ChainOfThoughtHeader.displayName = "ChainOfThoughtHeader";
ChainOfThoughtStep.displayName = "ChainOfThoughtStep";
ChainOfThoughtSearchResults.displayName = "ChainOfThoughtSearchResults";
ChainOfThoughtSearchResult.displayName = "ChainOfThoughtSearchResult";
ChainOfThoughtContent.displayName = "ChainOfThoughtContent";
ChainOfThoughtImage.displayName = "ChainOfThoughtImage";
