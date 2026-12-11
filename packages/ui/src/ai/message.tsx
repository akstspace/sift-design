import { Bubble, BubbleContent } from "@sift-design/ui/bubble";
import { Button } from "@sift-design/ui/button";
import { ButtonGroup } from "@sift-design/ui/button-group";
import { Message as MessageRoot, MessageContent as MessageBody, MessageFooter } from "@sift-design/ui/message";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@sift-design/ui/tooltip";
import { duration, leave, spring } from "@sift-design/tokens/motion";
import { IconChevronLeft, IconChevronRight, IconPaperclip, IconX } from "@tabler/icons-react";
import type { FileUIPart, UIMessage } from "ai";
import { cn } from "cn";
import {
  type AnimationPlaybackControls,
  animate,
  motion,
  motionValue,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import type { ComponentProps, CSSProperties, HTMLAttributes, ReactElement, ReactNode } from "react";
import {
  Children,
  createContext,
  memo,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { Components, ExtraProps } from "streamdown";
import { defaultComponents, Streamdown, StreamdownContext, useIsCodeFenceIncomplete } from "streamdown";
import { CodeBlock, CodeBlockActions, CodeBlockCopyButton, CodeBlockHeader, CodeBlockLanguage } from "./code-block";

/**
 * Lets a frame follow its body's height on a spring, so growth reads as movement and not a jump.
 * The frame keeps its natural height when idle. It clips its body only while it moves.
 * `shouldAnimate` decides per change. When it says no, the frame snaps to the new height.
 */
function useSmoothHeight(shouldAnimate: (from: number, to: number, moving: boolean) => boolean) {
  const reduced = !!useReducedMotion();
  const frame = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const decide = useRef(shouldAnimate);
  decide.current = shouldAnimate;
  useLayoutEffect(() => {
    const outer = frame.current;
    const inner = body.current;
    if (!outer || !inner || reduced || typeof ResizeObserver === "undefined") return;
    const height = motionValue(inner.offsetHeight);
    let last = inner.offsetHeight;
    let width = inner.offsetWidth;
    let controls: AnimationPlaybackControls | undefined;
    const unsubscribe = height.on("change", (value) => {
      outer.style.height = `${value}px`;
    });
    const settle = () => {
      controls = undefined;
      outer.style.height = "";
      outer.style.overflow = "";
    };
    const observer = new ResizeObserver(() => {
      const next = inner.offsetHeight;
      const from = controls ? height.get() : last;
      const resized = inner.offsetWidth !== width;
      last = next;
      width = inner.offsetWidth;
      if (Math.abs(next - from) < 1) return;
      if ((!controls && resized) || !decide.current(from, next, !!controls)) {
        controls?.stop();
        settle();
        return;
      }
      if (!controls) height.jump(from);
      // Hold the old height in this frame. Otherwise the new height paints once before the spring starts.
      outer.style.height = `${from}px`;
      outer.style.overflow = "clip";
      controls = animate(height, next, { ...(next < from ? spring.exit : spring.smooth), onComplete: settle });
    });
    observer.observe(inner);
    return () => {
      observer.disconnect();
      controls?.stop();
      unsubscribe();
      settle();
    };
  }, [reduced]);
  return { frame, body };
}

export type MessageProps = HTMLAttributes<HTMLDivElement> & { from: UIMessage["role"] };

const MessageRoleContext = createContext<UIMessage["role"]>("assistant");

// Layout projection is off: inside a scrolling thread it would replay every scroll jump as movement.
export const Message = ({ className, from, children, ...props }: MessageProps) => (
  <MessageRoleContext.Provider value={from}>
    <MessageRoot
      data-slot="ai-message"
      data-from={from}
      align={from === "user" ? "end" : "start"}
      reflow={false}
      className={cn(
        "group flex-col gap-2 text-[14px] data-[align=end]:flex-col",
        from === "user" ? "is-user items-end" : "is-assistant",
        className,
      )}
      {...props}
    >
      {children}
    </MessageRoot>
  </MessageRoleContext.Provider>
);

export type MessageContentProps = HTMLAttributes<HTMLDivElement>;

export const MessageContent = ({ children, className, ...props }: MessageContentProps) => {
  const from = useContext(MessageRoleContext);
  return (
    <MessageBody
      data-slot="ai-message-content"
      className={cn("gap-2 text-[14px] leading-relaxed text-foreground", className)}
      {...props}
    >
      {from === "user" ? (
        <Bubble align="end" variant="muted">
          <BubbleContent>{children}</BubbleContent>
        </Bubble>
      ) : (
        children
      )}
    </MessageBody>
  );
};

export type MessageActionsProps = ComponentProps<"div">;

export const MessageActions = ({ className, children, ...props }: MessageActionsProps) => (
  <MessageFooter data-slot="ai-message-actions" className={cn("-mx-1.5 flex-wrap gap-0.5 px-0", className)} {...props}>
    {children}
  </MessageFooter>
);

export type MessageActionProps = ComponentProps<typeof Button> & { tooltip?: string; label?: string };

export const MessageAction = ({
  tooltip,
  children,
  label,
  variant = "ghost",
  size = "icon-sm",
  ...props
}: MessageActionProps) => {
  // An icon button shows its name in a tooltip. A button with visible text needs no tooltip.
  const name = label ?? tooltip;
  const tip = tooltip ?? (size?.startsWith("icon") ? label : undefined);
  const button = (
    <Button aria-label={name} size={size} type="button" variant={variant} {...props}>
      {children}
    </Button>
  );
  return tip ? (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>{button}</TooltipTrigger>
        <TooltipContent>{tip}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  ) : (
    button
  );
};

type MessageBranchContextType = {
  currentBranch: number;
  totalBranches: number;
  direction: 1 | -1;
  goToPrevious: () => void;
  goToNext: () => void;
  branches: ReactElement[];
  setBranches: (branches: ReactElement[]) => void;
};
const MessageBranchContext = createContext<MessageBranchContextType | null>(null);
const useMessageBranch = () => {
  const context = useContext(MessageBranchContext);
  if (!context) throw new Error("MessageBranch components must be used within MessageBranch");
  return context;
};

export type MessageBranchProps = HTMLAttributes<HTMLDivElement> & {
  defaultBranch?: number;
  onBranchChange?: (branchIndex: number) => void;
};

export const MessageBranch = ({ defaultBranch = 0, onBranchChange, className, ...props }: MessageBranchProps) => {
  const [currentBranch, setCurrentBranch] = useState(Math.max(0, defaultBranch));
  const [branches, setBranches] = useState<ReactElement[]>([]);
  const [direction, setDirection] = useState<1 | -1>(1);
  // Keep selection valid when an answer is removed, without announcing a user action.
  useEffect(() => {
    if (branches.length) setCurrentBranch((current) => Math.min(current, branches.length - 1));
  }, [branches.length]);
  const change = useCallback(
    (step: 1 | -1) => {
      if (branches.length <= 1) return;
      const next = (currentBranch + step + branches.length) % branches.length;
      setDirection(step);
      setCurrentBranch(next);
      onBranchChange?.(next);
    },
    [branches.length, currentBranch, onBranchChange],
  );
  const goToPrevious = useCallback(() => change(-1), [change]);
  const goToNext = useCallback(() => change(1), [change]);
  const contextValue = useMemo<MessageBranchContextType>(
    () => ({
      currentBranch,
      totalBranches: branches.length,
      direction,
      goToPrevious,
      goToNext,
      branches,
      setBranches,
    }),
    [currentBranch, direction, goToPrevious, goToNext, branches],
  );
  return (
    <MessageBranchContext.Provider value={contextValue}>
      <div data-slot="ai-message-branch" className={cn("grid w-full min-w-0 gap-2", className)} {...props} />
    </MessageBranchContext.Provider>
  );
};

// Keep every answer mounted, including local state. Only the active answer can receive focus.
function BranchPanel({ active, direction, children }: { active: boolean; direction: 1 | -1; children: ReactNode }) {
  const reduced = !!useReducedMotion();
  const opacity = useMotionValue(active ? 1 : 0);
  const x = useMotionValue(0);
  const visibility = useMotionValue(active ? "visible" : "hidden");
  const previous = useRef(active);
  useLayoutEffect(() => {
    if (previous.current === active) return;
    previous.current = active;
    if (active) {
      // A fresh answer waits for the old one to fade, so two answers never overlap.
      // An answer that was still fading out turns back at once, from where it is.
      const fresh = opacity.get() < 0.05;
      const delay = fresh ? duration.instant : 0;
      if (fresh) x.jump(reduced ? 0 : direction * 14);
      visibility.set("visible");
      animate(opacity, 1, { duration: duration.quick, ease: "linear", delay });
      animate(x, 0, reduced ? { duration: 0 } : { ...spring.smooth, delay });
    } else {
      animate(opacity, 0, {
        duration: duration.instant,
        ease: leave,
        onComplete: () => visibility.set("hidden"),
      });
      animate(x, reduced ? 0 : direction * -10, reduced ? { duration: 0 } : spring.exit);
    }
  }, [active, direction, reduced, opacity, x, visibility]);
  return (
    <div
      data-active={active}
      aria-hidden={!active}
      inert={!active}
      // Without the height spring nothing clips a taller answer while it fades, so it clips itself.
      className={cn(
        "min-w-0",
        active ? "relative" : reduced ? "absolute inset-0 overflow-clip" : "absolute inset-x-0 top-0",
      )}
    >
      <motion.div style={{ opacity, x, visibility }} className="grid min-w-0 gap-2">
        {children}
      </motion.div>
    </div>
  );
}

export type MessageBranchContentProps = HTMLAttributes<HTMLDivElement>;

export const MessageBranchContent = ({ children, className, ...props }: MessageBranchContentProps) => {
  const { currentBranch, direction, setBranches, branches } = useMessageBranch();
  const childrenArray = useMemo(() => Children.toArray(children) as ReactElement[], [children]);
  useEffect(() => {
    if (branches.length !== childrenArray.length) setBranches(childrenArray);
  }, [childrenArray, branches.length, setBranches]);
  // The frame moves to the new answer's height only when the answer changes. A streaming answer grows on its own.
  const switched = useRef({ branch: currentBranch, pending: false });
  if (switched.current.branch !== currentBranch) switched.current = { branch: currentBranch, pending: true };
  const { frame, body } = useSmoothHeight((_from, _to, moving) => {
    const pending = switched.current.pending;
    switched.current.pending = false;
    return pending || moving;
  });
  return (
    <div
      ref={frame}
      data-slot="ai-message-branch-content"
      className={cn("min-w-0 overflow-x-clip", className)}
      {...props}
    >
      <div ref={body} className="relative min-w-0">
        {childrenArray.map((branch, index) => (
          <BranchPanel key={branch.key ?? index} active={index === currentBranch} direction={direction}>
            {branch}
          </BranchPanel>
        ))}
      </div>
    </div>
  );
};

export type MessageBranchSelectorProps = ComponentProps<typeof ButtonGroup> & { from?: UIMessage["role"] };
export const MessageBranchSelector = ({ className, from, ...props }: MessageBranchSelectorProps) => {
  const { totalBranches } = useMessageBranch();
  if (totalBranches <= 1) return null;
  return (
    <ButtonGroup
      data-slot="ai-message-branch-selector"
      data-from={from}
      aria-label="Response versions"
      className={cn("items-center gap-0.5", from === "user" && "ml-auto", className)}
      orientation="horizontal"
      {...props}
    />
  );
};

export type MessageBranchPreviousProps = ComponentProps<typeof Button>;
export const MessageBranchPrevious = ({ children, onClick, ...props }: MessageBranchPreviousProps) => {
  const { goToPrevious, totalBranches } = useMessageBranch();
  return (
    <Button
      aria-label="Previous branch"
      disabled={totalBranches <= 1}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) goToPrevious();
      }}
      size="icon-sm"
      type="button"
      variant="ghost"
      {...props}
    >
      {children ?? <IconChevronLeft aria-hidden />}
    </Button>
  );
};

export type MessageBranchNextProps = ComponentProps<typeof Button>;
export const MessageBranchNext = ({ children, onClick, ...props }: MessageBranchNextProps) => {
  const { goToNext, totalBranches } = useMessageBranch();
  return (
    <Button
      aria-label="Next branch"
      disabled={totalBranches <= 1}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) goToNext();
      }}
      size="icon-sm"
      type="button"
      variant="ghost"
      {...props}
    >
      {children ?? <IconChevronRight aria-hidden />}
    </Button>
  );
};

export type MessageBranchPageProps = HTMLAttributes<HTMLSpanElement>;
export const MessageBranchPage = ({ className, ...props }: MessageBranchPageProps) => {
  const { currentBranch, totalBranches } = useMessageBranch();
  return (
    <span
      data-slot="ai-message-branch-page"
      aria-live="polite"
      aria-atomic="true"
      className={cn("px-1.5 font-mono text-[12px] tabular-nums text-muted-foreground", className)}
      {...props}
    >
      {totalBranches ? currentBranch + 1 : 0} of {totalBranches}
    </span>
  );
};

export type MessageResponseProps = ComponentProps<typeof Streamdown>;

function codeText(children: ReactNode): string {
  return Children.toArray(children)
    .map((child) => {
      if (typeof child === "string" || typeof child === "number") return String(child);
      return typeof child === "object" && child !== null && "props" in child
        ? codeText((child as ReactElement<{ children?: ReactNode }>).props.children)
        : "";
    })
    .join("");
}

function MessageCode({
  node,
  children,
  className,
  ...props
}: ComponentProps<"code"> & ExtraProps & { "data-block"?: string }) {
  const { lineNumbers, codeBlockMaxHeight } = useContext(StreamdownContext);
  // True while the closing fence has not arrived. Copy waits for the whole block.
  const incomplete = useIsCodeFenceIncomplete();
  const DefaultCode = defaultComponents.code;
  if (!("data-block" in props))
    return (
      <DefaultCode node={node} className={className} {...props}>
        {children}
      </DefaultCode>
    );
  const language = className?.match(/language-([^\s]+)/)?.[1] || "text";
  const meta = typeof node?.properties.metastring === "string" ? node.properties.metastring : "";
  if (/\bstartLine=\d+/.test(meta))
    return (
      <DefaultCode node={node} className={className} {...props}>
        {children}
      </DefaultCode>
    );
  const code = codeText(children).replace(/\n$/, "");
  return (
    <CodeBlock
      code={code}
      language={language as ComponentProps<typeof CodeBlock>["language"]}
      showLineNumbers={lineNumbers && !/\bnoLineNumbers\b/.test(meta)}
      className="ai-message-code"
      style={
        {
          "--message-code-max-height":
            typeof codeBlockMaxHeight === "number"
              ? codeBlockMaxHeight > 0 && Number.isFinite(codeBlockMaxHeight)
                ? `${codeBlockMaxHeight}px`
                : "none"
              : codeBlockMaxHeight,
        } as CSSProperties
      }
    >
      <CodeBlockHeader>
        <CodeBlockLanguage>{language}</CodeBlockLanguage>
        <CodeBlockActions>
          <CodeBlockCopyButton disabled={incomplete} />
        </CodeBlockActions>
      </CodeBlockHeader>
    </CodeBlock>
  );
}

// Explicit plugins retain their native renderer. Consumer component overrides always win.
// While text streams in, the frame grows on spring.smooth, so a thread that follows it glides instead of jumping.
export const MessageResponse = memo(
  ({ className, components, plugins, controls = false, isAnimating, ...props }: MessageResponseProps) => {
    const responseComponents = useMemo<Components>(
      () => ({
        ...(!controls && !plugins?.code && !plugins?.mermaid && !plugins?.renderers?.length
          ? { code: MessageCode }
          : {}),
        ...components,
      }),
      [components, controls, plugins?.code, plugins?.mermaid, plugins?.renderers],
    );
    const streaming = useRef(isAnimating);
    streaming.current = isAnimating;
    // Only growth animates. A cleared or restarted answer snaps, so no empty space slides away.
    const { frame, body } = useSmoothHeight((from, to, moving) => (moving || !!streaming.current) && to > from);
    return (
      <div ref={frame} data-slot="ai-message-response" className="w-full min-w-0">
        <div ref={body} className="flow-root">
          <Streamdown
            controls={controls}
            animated={false}
            isAnimating={isAnimating}
            className={cn("ai-message-response w-full min-w-0", className)}
            components={responseComponents}
            plugins={plugins}
            {...props}
          />
        </div>
      </div>
    );
  },
);
MessageResponse.displayName = "MessageResponse";

export type MessageAttachmentProps = HTMLAttributes<HTMLDivElement> & {
  data: FileUIPart;
  className?: string;
  onRemove?: () => void;
};
export function MessageAttachment({ data, className, onRemove, ...props }: MessageAttachmentProps) {
  const isImage = data.mediaType?.startsWith("image/") && !!data.url;
  const label = data.filename || (isImage ? "Image" : "Attachment");
  return (
    <div
      data-slot="ai-message-attachment"
      data-kind={isImage ? "image" : "file"}
      className={cn(
        "relative flex max-w-full min-w-0 items-center gap-1.5 bg-subtle text-[13px] text-foreground",
        isImage ? "size-24 rounded-xl" : "h-8 rounded-full ps-3",
        !isImage && (onRemove ? "pe-0.5" : "pe-3"),
        className,
      )}
      {...props}
    >
      {isImage ? (
        <img alt={label} className="size-full rounded-xl object-cover" height={96} width={96} src={data.url} />
      ) : (
        <>
          <IconPaperclip aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          <span className="min-w-0 truncate" title={label}>
            {label}
          </span>
        </>
      )}
      {onRemove && (
        <Button
          aria-label={`Remove ${label}`}
          size="icon-sm"
          className={cn("shrink-0 rounded-full", isImage && "absolute top-1 right-1 bg-card")}
          onClick={(event) => {
            event.stopPropagation();
            onRemove();
          }}
          type="button"
          variant="ghost"
        >
          <IconX aria-hidden className="size-3.5" />
        </Button>
      )}
    </div>
  );
}

export type MessageAttachmentsProps = ComponentProps<"div">;
export function MessageAttachments({ children, className, ...props }: MessageAttachmentsProps) {
  if (!children) return null;
  return (
    <div
      data-slot="ai-message-attachments"
      className={cn("flex w-fit max-w-full flex-wrap items-start gap-2 group-[.is-user]:ms-auto", className)}
      {...props}
    >
      {children}
    </div>
  );
}

export type MessageToolbarProps = ComponentProps<"div">;
export const MessageToolbar = ({ className, children, ...props }: MessageToolbarProps) => (
  <div
    data-slot="ai-message-toolbar"
    className={cn("flex w-full flex-wrap items-center justify-between gap-2", className)}
    {...props}
  >
    {children}
  </div>
);
