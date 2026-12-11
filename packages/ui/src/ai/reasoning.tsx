import { useControllableState } from "@radix-ui/react-use-controllable-state";
import { duration as motionDuration, leave } from "@sift-design/tokens/motion";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@sift-design/ui/collapsible";
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@sift-design/ui/trace";
import { IconBrain } from "@tabler/icons-react";
import { cn } from "cn";
import { AnimatePresence, motion } from "motion/react";
import type { ComponentProps, ReactNode } from "react";
import { createContext, memo, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Streamdown } from "streamdown";

type ReasoningContextValue = {
  isStreaming: boolean;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  duration: number | undefined;
};

const ReasoningContext = createContext<ReasoningContextValue | null>(null);

/** Whether the thinking has any text yet. Until it has, there is nothing to open. */
const ReasoningTextContext = createContext<{ hasText: boolean; setHasText: (hasText: boolean) => void } | null>(null);

export const useReasoning = () => {
  const context = useContext(ReasoningContext);
  if (!context) throw new Error("Reasoning components must be used within Reasoning");
  return context;
};

export type ReasoningProps = ComponentProps<typeof Collapsible> & {
  isStreaming?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  duration?: number;
};

const AUTO_CLOSE_DELAY = 1000;

/**
 * A Trace line for the agent's thinking. It opens while `isStreaming` is true
 * and closes one second after it ends, unless the person opened or closed it
 * during that cycle. It also measures how long the thinking took.
 */
export const Reasoning = memo(
  ({
    className,
    isStreaming = false,
    open,
    defaultOpen,
    onOpenChange,
    duration: durationProp,
    children,
    asChild: _asChild,
    ...props
  }: ReasoningProps) => {
    const isExplicitlyClosed = defaultOpen === false;
    const [isOpen = false, setIsOpen] = useControllableState({
      prop: open,
      defaultProp: defaultOpen ?? isStreaming,
      onChange: onOpenChange,
    });
    // `duration` replaces the measured time. It can arrive later (undefined while streaming, a number once
    // the reply is stored), so it is an override, not a controlled value that may not switch modes.
    const [measured, setDuration] = useState<number | undefined>(undefined);
    const duration = durationProp ?? measured;
    const [hasText, setHasText] = useState(true);
    const [hasAutoClosed, setHasAutoClosed] = useState(false);
    const startTime = useRef<number | null>(null);
    const hasEverStreamed = useRef(isStreaming);
    // The person's choice wins until the next streaming cycle starts.
    const personChose = useRef(false);

    // A layout effect, so the measured duration replaces "a few seconds" before the frame is painted.
    useLayoutEffect(() => {
      if (isStreaming) {
        hasEverStreamed.current = true;
        if (startTime.current === null) {
          startTime.current = Date.now();
          personChose.current = false;
          setHasAutoClosed(false);
        }
      } else if (startTime.current !== null) {
        setDuration(Math.ceil((Date.now() - startTime.current) / 1000));
        startTime.current = null;
      }
    }, [isStreaming, setDuration]);

    useEffect(() => {
      if (isStreaming && !isOpen && !isExplicitlyClosed && !personChose.current) setIsOpen(true);
    }, [isStreaming, isOpen, isExplicitlyClosed, setIsOpen]);

    useEffect(() => {
      if (!hasEverStreamed.current || isStreaming || !isOpen || hasAutoClosed || personChose.current) return;
      const timer = setTimeout(() => {
        setIsOpen(false);
        setHasAutoClosed(true);
      }, AUTO_CLOSE_DELAY);
      return () => clearTimeout(timer);
    }, [isStreaming, isOpen, hasAutoClosed, setIsOpen]);

    const contextValue = useMemo(
      () => ({ isStreaming, isOpen, setIsOpen, duration }),
      [isStreaming, isOpen, setIsOpen, duration],
    );
    const textValue = useMemo(() => ({ hasText, setHasText }), [hasText]);

    return (
      <ReasoningContext.Provider value={contextValue}>
        <ReasoningTextContext.Provider value={textValue}>
          <Trace data-slot="reasoning" data-streaming={isStreaming} className={cn("not-prose", className)}>
            <TraceCollapsible
              open={isOpen}
              onOpenChange={(next) => {
                personChose.current = true;
                setIsOpen(next);
              }}
              {...props}
            >
              {children}
            </TraceCollapsible>
          </Trace>
        </ReasoningTextContext.Provider>
      </ReasoningContext.Provider>
    );
  },
);

export type ReasoningTriggerProps = ComponentProps<typeof CollapsibleTrigger> & {
  getThinkingMessage?: (isStreaming: boolean, duration?: number) => ReactNode;
};

const defaultGetThinkingMessage = (isStreaming: boolean, duration?: number) => {
  if (isStreaming) return "Thinking";
  if (duration === undefined) return "Thought for a few seconds";
  const brief = duration < 1;
  return (
    <>
      Thought for{" "}
      <span aria-hidden="true" className="font-mono text-[12px] tabular-nums">
        {brief ? "<1" : duration}s
      </span>
      <span className="sr-only">
        {brief ? "less than a second" : `${duration} ${duration === 1 ? "second" : "seconds"}`}
      </span>
    </>
  );
};

/**
 * The line that opens the thinking. It reads "Thinking" and shimmers while it
 * streams, then "Thought for 5s". The label cross-fades between the two. The
 * line has no chevron until the first text arrives, because there is nothing
 * to open before that. Children replace the default line.
 */
export const ReasoningTrigger = memo(
  ({
    className,
    children,
    getThinkingMessage = defaultGetThinkingMessage,
    asChild,
    disabled,
    ...props
  }: ReasoningTriggerProps) => {
    const { isStreaming, duration } = useReasoning();
    const waiting = !(useContext(ReasoningTextContext)?.hasText ?? true);
    if (asChild)
      return (
        <CollapsibleTrigger asChild data-slot="reasoning-trigger" className={className} disabled={disabled} {...props}>
          {children}
        </CollapsibleTrigger>
      );
    return (
      <TraceCollapsibleTrigger
        data-waiting={waiting || undefined}
        disabled={disabled || waiting}
        className={className}
        {...props}
      >
        {children ?? (
          <TraceLine status={isStreaming ? "running" : undefined}>
            <TraceIcon>
              <IconBrain />
            </TraceIcon>
            <TraceTitle className="grid" aria-live="polite" aria-atomic="true">
              <AnimatePresence initial={false}>
                <motion.span
                  key={isStreaming ? "thinking" : "thought"}
                  className="col-start-1 row-start-1 min-w-0 truncate"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, transition: { duration: motionDuration.quick, ease: "linear" } }}
                  exit={{ opacity: 0, transition: { duration: motionDuration.instant, ease: leave } }}
                >
                  {getThinkingMessage(isStreaming, duration)}
                </motion.span>
              </AnimatePresence>
            </TraceTitle>
          </TraceLine>
        )}
      </TraceCollapsibleTrigger>
    );
  },
);

export type ReasoningContentProps = ComponentProps<typeof CollapsibleContent> & {
  children: string;
  plugins?: ComponentProps<typeof Streamdown>["plugins"];
};

/** The thinking, as Markdown. It sits behind the Trace rule and grows on the kit Collapsible spring as text streams. */
export const ReasoningContent = memo(
  ({ className, children, plugins, asChild: _asChild, ...props }: ReasoningContentProps) => {
    const { isStreaming } = useReasoning();
    const setHasText = useContext(ReasoningTextContext)?.setHasText;
    const hasText = children.length > 0;
    useLayoutEffect(() => {
      setHasText?.(hasText);
    }, [hasText, setHasText]);
    return (
      // No gap while it waits for text, so the open body takes no room until the first line arrives.
      <TraceCollapsibleContent className={cn(!hasText && "my-0", className)} {...props}>
        <Streamdown animated={false} isAnimating={isStreaming} plugins={plugins} className="space-y-3">
          {children}
        </Streamdown>
      </TraceCollapsibleContent>
    );
  },
);

Reasoning.displayName = "Reasoning";
ReasoningTrigger.displayName = "ReasoningTrigger";
ReasoningContent.displayName = "ReasoningContent";
