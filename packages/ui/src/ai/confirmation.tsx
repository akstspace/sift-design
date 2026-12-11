import type { Alert, AlertDescription } from "@sift-design/ui/alert";
import { Button } from "@sift-design/ui/button";
import { Item, ItemActions, ItemContent, ItemGroup, ItemTitle } from "@sift-design/ui/item";
import { cn } from "cn";
import type { ToolUIPart } from "ai";
import { AnimatePresence, animate, motion, useReducedMotion } from "motion/react";
import { duration, leave, spring } from "@sift-design/tokens/motion";
import {
  type ComponentProps,
  createContext,
  type ReactNode,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";

type ToolUIPartApproval = { id: string; approved?: boolean; reason?: string } | undefined;
type ConfirmationContextValue = { approval: ToolUIPartApproval; state: ToolUIPart["state"] };
const ConfirmationContext = createContext<ConfirmationContextValue | null>(null);
const useConfirmation = () => {
  const context = useContext(ConfirmationContext);
  if (!context) throw new Error("Confirmation components must be used within Confirmation");
  return context;
};

/** Moves the box height when the prompt swaps for its outcome, so the Item border never jumps. Otherwise auto. */
function useSwapHeight(key: unknown, active: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const settled = useRef<number | undefined>(undefined);
  const first = useRef(true);
  const reduced = useReducedMotion();
  useLayoutEffect(() => {
    const element = ref.current;
    if (!active || !element) return;
    const observer = new ResizeObserver(() => {
      if (!element.style.height) settled.current = element.offsetHeight;
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [active]);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!active || !element) return;
    if (first.current) {
      first.current = false;
      settled.current = element.offsetHeight;
      return;
    }
    const from = element.style.height ? element.getBoundingClientRect().height : settled.current;
    element.style.height = "";
    element.style.overflow = "";
    element.style.removeProperty("overflow-clip-margin");
    const to = element.offsetHeight;
    if (from === undefined || reduced || Math.abs(from - to) < 1) return;
    // Hold the old height before the browser paints; the spring takes it from there.
    element.style.height = `${from}px`;
    element.style.overflow = "clip";
    element.style.setProperty("overflow-clip-margin", "6px");
    let done = false;
    const controls = animate(element, { height: [from, to] }, to > from ? spring.smooth : spring.exit);
    controls.then(() => {
      if (done) return;
      element.style.height = "";
      element.style.overflow = "";
      element.style.removeProperty("overflow-clip-margin");
      settled.current = element.offsetHeight;
    });
    return () => {
      done = true;
      controls.stop();
    };
  }, [key, active, reduced]);
  return ref;
}

export type ConfirmationProps = ComponentProps<typeof Alert> & {
  approval?: ToolUIPartApproval;
  state: ToolUIPart["state"];
};

/**
 * An outline Item that asks before a tool runs. When the person answers, the prompt swaps for its outcome
 * in the same place: the old content fades out, the outcome fades in, and the height moves between them.
 */
export const Confirmation = ({ className, approval, state, children, variant, ...props }: ConfirmationProps) => {
  const contextValue = useMemo(() => ({ approval, state }), [approval, state]);
  const reduced = useReducedMotion();
  const visible = !!approval && state !== "input-streaming" && state !== "input-available";
  const phase = state === "approval-requested" ? "request" : approval?.approved ? "accepted" : "rejected";
  const panel = useSwapHeight(phase, visible);
  if (!visible) return null;
  return (
    // The kit Item is a list item, so a single confirmation sits in its own group.
    <ItemGroup data-slot="confirmation-group">
      <Item
        variant="outline"
        size="sm"
        reflow={false}
        data-alert-variant={variant ?? undefined}
        data-slot="confirmation"
        data-state={phase}
        role="status"
        aria-live="polite"
        className={cn(
          "block text-[14px] text-foreground",
          variant === "good" && "border-good/20 bg-good/5 text-good",
          variant === "warning" && "border-warn/20 bg-warn/5 text-warn",
          variant === "destructive" && "border-destructive/20 bg-destructive/5 text-destructive",
          className,
        )}
        {...props}
      >
        <div ref={panel} className="relative">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.div
              key={phase}
              data-slot="confirmation-body"
              className="flex flex-wrap items-center gap-x-4 gap-y-3"
              initial={{ opacity: 0, y: reduced ? 0 : 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{
                opacity: 0,
                y: 0,
                pointerEvents: "none",
                transition: { duration: duration.instant, ease: leave },
              }}
              transition={
                reduced
                  ? { duration: duration.quick, delay: 0.06 }
                  : { ...spring.smooth, opacity: { duration: duration.quick, ease: "linear", delay: 0.06 } }
              }
            >
              <ConfirmationContext.Provider value={contextValue}>{children}</ConfirmationContext.Provider>
            </motion.div>
          </AnimatePresence>
        </div>
      </Item>
    </ItemGroup>
  );
};

export type ConfirmationTitleProps = ComponentProps<typeof AlertDescription>;
export const ConfirmationTitle = ({ className, children, ...props }: ConfirmationTitleProps) => (
  <ItemContent
    data-slot="confirmation-title"
    className={cn("min-w-0 basis-64 gap-0.5 leading-5", className)}
    {...props}
  >
    <ItemTitle className="block w-full text-[14px] leading-5">{children}</ItemTitle>
  </ItemContent>
);

export type ConfirmationRequestProps = { children?: ReactNode };
export const ConfirmationRequest = ({ children }: ConfirmationRequestProps) => {
  const { state } = useConfirmation();
  return state === "approval-requested" ? children : null;
};

const isResponse = (state: ToolUIPart["state"]) =>
  state === "approval-responded" || state === "output-denied" || state === "output-available";

export type ConfirmationAcceptedProps = { children?: ReactNode };
export const ConfirmationAccepted = ({ children }: ConfirmationAcceptedProps) => {
  const { approval, state } = useConfirmation();
  return approval?.approved && isResponse(state) ? children : null;
};

export type ConfirmationRejectedProps = { children?: ReactNode };
export const ConfirmationRejected = ({ children }: ConfirmationRejectedProps) => {
  const { approval, state } = useConfirmation();
  return approval?.approved === false && isResponse(state) ? children : null;
};

export type ConfirmationActionsProps = ComponentProps<"div">;
export const ConfirmationActions = ({ className, ...props }: ConfirmationActionsProps) => {
  const { state } = useConfirmation();
  return state === "approval-requested" ? (
    <ItemActions
      data-slot="confirmation-actions"
      className={cn("ml-auto flex-wrap justify-end", className)}
      {...props}
    />
  ) : null;
};

export type ConfirmationActionProps = ComponentProps<typeof Button>;
export const ConfirmationAction = ({ size = "sm", type = "button", ...props }: ConfirmationActionProps) => (
  <Button size={size} type={type} {...props} />
);
