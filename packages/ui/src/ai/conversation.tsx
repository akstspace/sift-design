import { Button } from "@sift-design/ui/button";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerProvider,
  MessageScrollerViewport,
  useMessageScroller,
  useMessageScrollerScrollable,
} from "@sift-design/ui/message-scroller";
import { IconArrowDown, IconDownload } from "@tabler/icons-react";
import type { UIMessage } from "ai";
import { cn } from "cn";
import { useReducedMotion } from "motion/react";
import type { AriaAttributes, ComponentProps, HTMLAttributes, ReactNode, Ref, RefObject } from "react";
import { createContext, useCallback, useContext, useImperativeHandle, useMemo, useRef } from "react";

/** Scroll animation names from the earlier stick-to-bottom API. Message Scroller follows the latest message on every frame. */
export type ConversationAnimation = "instant" | "smooth" | { damping?: number; stiffness?: number; mass?: number };

/** What a render-prop child and `contextRef` receive. */
export type ConversationContext = {
  /** True while the latest message is in view. */
  isAtBottom: boolean;
  /** True after the reader scrolls away from the latest message. */
  escapedFromLock: boolean;
  /** Scrolls to the latest message and follows it again. */
  scrollToBottom: (animation?: ConversationAnimation) => Promise<boolean>;
  /** Stops following new messages, as if the reader had scrolled. */
  stopScroll: () => void;
  /** The scrolling viewport. */
  scrollRef: RefObject<HTMLDivElement | null>;
  /** The message list inside the viewport. */
  contentRef: RefObject<HTMLDivElement | null>;
};

type ConversationChildren = ReactNode | ((context: ConversationContext) => ReactNode);
type LogAttributes = Pick<
  AriaAttributes,
  "aria-label" | "aria-labelledby" | "aria-live" | "aria-relevant" | "aria-atomic" | "aria-busy"
>;

const ConversationStateContext = createContext<{ context: ConversationContext; log: LogAttributes } | null>(null);

function useConversationState(part: string) {
  const state = useContext(ConversationStateContext);
  if (!state) throw new Error(`${part} must be used within Conversation`);
  return state;
}

const render = (children: ConversationChildren, context: ConversationContext) =>
  typeof children === "function" ? children(context) : children;

export type ConversationProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  children?: ConversationChildren;
  /** `false` opens the thread at its first message. Any other value opens it at the latest message. */
  initial?: ConversationAnimation | boolean;
  /** Kept for compatibility. The thread follows growing replies on every frame. */
  resize?: ConversationAnimation;
  /** Kept for compatibility. Has no effect. */
  damping?: number;
  /** Kept for compatibility. Has no effect. */
  stiffness?: number;
  /** Kept for compatibility. Has no effect. */
  mass?: number;
  /** Kept for compatibility. Has no effect. */
  targetScrollTop?: (
    targetScrollTop: number,
    context: { scrollElement: HTMLElement; contentElement: HTMLElement },
  ) => number;
  contextRef?: Ref<ConversationContext>;
  /** Kept for compatibility. Message Scroller owns the scroll state. */
  instance?: unknown;
};

function ConversationRoot({
  children,
  contextRef,
  "aria-label": label,
  "aria-labelledby": labelledBy,
  "aria-live": live,
  "aria-relevant": relevant,
  "aria-atomic": atomic,
  "aria-busy": busy,
  ...props
}: Omit<ConversationProps, "initial" | "resize" | "damping" | "stiffness" | "mass" | "targetScrollTop" | "instance">) {
  const reduced = !!useReducedMotion();
  const { end } = useMessageScrollerScrollable();
  const { scrollToEnd } = useMessageScroller();
  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const scrollToBottom = useCallback(
    (animation?: ConversationAnimation) =>
      Promise.resolve(scrollToEnd({ behavior: reduced || animation === "instant" ? "instant" : "smooth" })),
    [reduced, scrollToEnd],
  );
  // Message Scroller stops following when the reader scrolls. A wheel event with no distance says the same.
  const stopScroll = useCallback(() => {
    scrollRef.current?.dispatchEvent(new WheelEvent("wheel", { bubbles: true }));
  }, []);
  const context = useMemo<ConversationContext>(
    () => ({ isAtBottom: !end, escapedFromLock: end, scrollToBottom, stopScroll, scrollRef, contentRef }),
    [end, scrollToBottom, stopScroll],
  );
  useImperativeHandle(contextRef, () => context, [context]);
  const state = useMemo(
    () => ({
      context,
      log: {
        "aria-label": label,
        "aria-labelledby": labelledBy,
        "aria-live": live,
        "aria-relevant": relevant,
        "aria-atomic": atomic,
        "aria-busy": busy,
      },
    }),
    [context, label, labelledBy, live, relevant, atomic, busy],
  );
  return (
    <ConversationStateContext.Provider value={state}>
      <MessageScroller data-slot="conversation" {...props}>
        {render(children, context)}
      </MessageScroller>
    </ConversationStateContext.Provider>
  );
}

export const Conversation = ({
  className,
  initial,
  resize: _resize,
  damping: _damping,
  stiffness: _stiffness,
  mass: _mass,
  targetScrollTop: _targetScrollTop,
  instance: _instance,
  ...props
}: ConversationProps) => (
  <MessageScrollerProvider autoScroll defaultScrollPosition={initial === false ? "start" : "end"}>
    <ConversationRoot className={cn("relative min-h-0 min-w-0 flex-1 overflow-hidden", className)} {...props} />
  </MessageScrollerProvider>
);

export type ConversationContentProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  children?: ConversationChildren;
  /** Classes for the scrolling viewport. `className` styles the message list inside it. */
  scrollClassName?: string;
};

export const ConversationContent = ({ className, scrollClassName, children, ...props }: ConversationContentProps) => {
  const { context, log } = useConversationState("ConversationContent");
  const { "aria-label": label, "aria-labelledby": labelledBy, ...live } = log;
  return (
    <MessageScrollerViewport
      ref={context.scrollRef}
      className={cn("conversation-viewport", scrollClassName)}
      aria-label={labelledBy ? undefined : (label ?? "Conversation")}
      aria-labelledby={labelledBy}
    >
      <MessageScrollerContent
        ref={context.contentRef}
        data-slot="conversation-content"
        className={cn("min-w-0 gap-5 p-4 text-[14px]", className)}
        {...live}
        {...props}
      >
        {render(children, context)}
      </MessageScrollerContent>
    </MessageScrollerViewport>
  );
};

export type ConversationEmptyStateProps = ComponentProps<"div"> & {
  title?: string;
  description?: string;
  icon?: ReactNode;
};

export const ConversationEmptyState = ({
  className,
  title = "No messages yet",
  description = "Start a conversation to see messages here.",
  icon,
  children,
  ...props
}: ConversationEmptyStateProps) => (
  <div
    data-slot="conversation-empty-state"
    className={cn("flex min-h-48 w-full flex-1 flex-col items-center justify-center gap-3 p-6 text-center", className)}
    {...props}
  >
    {children ?? (
      <>
        {icon && (
          <div className="text-muted-foreground" aria-hidden="true">
            {icon}
          </div>
        )}
        <div className="max-w-[32ch] space-y-1">
          <h3 className="text-[14px] font-medium">{title}</h3>
          {description && <p className="text-[13px] leading-relaxed text-muted-foreground">{description}</p>}
        </div>
      </>
    )}
  </div>
);

export type ConversationScrollButtonProps = ComponentProps<typeof Button>;

// Beyond this many screens, a smooth scroll takes too long to read as one movement.
const SMOOTH_SCROLL_SCREENS = 3;

export const ConversationScrollButton = ({
  onClick,
  children,
  variant = "outline",
  size = "icon-sm",
  "aria-label": label = "Scroll to latest message",
  ...props
}: ConversationScrollButtonProps) => {
  const reduced = !!useReducedMotion();
  const { context } = useConversationState("ConversationScrollButton");
  const { scrollToEnd } = useMessageScroller();
  return (
    <MessageScrollerButton
      variant={variant}
      size={size}
      aria-label={label}
      {...(props as ComponentProps<typeof MessageScrollerButton>)}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        // The button turns inert once the thread follows again, so focus moves to the thread itself.
        event.preventDefault();
        const viewport = context.scrollRef.current;
        const distance = viewport ? viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop : Infinity;
        const far = !viewport || distance > viewport.clientHeight * SMOOTH_SCROLL_SCREENS;
        scrollToEnd({ behavior: reduced || far ? "instant" : "smooth" });
        viewport?.focus({ preventScroll: true });
      }}
    >
      {children ?? <IconArrowDown aria-hidden="true" />}
    </MessageScrollerButton>
  );
};

/** The text-bearing parts of a message. Other parts remain available to a custom formatter. */
export type ConversationMessage = Pick<UIMessage, "role" | "parts">;

export type MessagesToMarkdownOptions<Message extends ConversationMessage = ConversationMessage> = {
  formatMessage?: (message: Message, index: number) => string;
};

const defaultFormatMessage = (message: ConversationMessage): string => {
  const role = message.role.charAt(0).toUpperCase() + message.role.slice(1);
  const text = message.parts
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("");
  return `**${role}:** ${text}`;
};

/** Export visible text only by default. Tool payloads and hidden reasoning are not included. */
export const messagesToMarkdown = <Message extends ConversationMessage>(
  messages: Message[],
  formatter: ((message: Message, index: number) => string) | MessagesToMarkdownOptions<Message> = defaultFormatMessage,
): string => {
  const formatMessage = typeof formatter === "function" ? formatter : (formatter.formatMessage ?? defaultFormatMessage);
  return messages.map((message, index) => formatMessage(message, index)).join("\n\n");
};

export type ConversationDownloadProps<Message extends ConversationMessage = UIMessage> = ComponentProps<typeof Button> &
  MessagesToMarkdownOptions<Message> & {
    messages: Message[];
    filename?: string;
  };

export const ConversationDownload = <Message extends ConversationMessage>({
  messages,
  filename = "conversation.md",
  formatMessage,
  onClick,
  children,
  className,
  ...props
}: ConversationDownloadProps<Message>) => (
  <Button
    data-slot="conversation-download"
    type="button"
    variant="outline"
    size="icon"
    className={cn("absolute top-4 right-4 rounded-full bg-card text-foreground", className)}
    aria-label="Download transcript"
    {...props}
    onClick={(event) => {
      onClick?.(event);
      if (event.defaultPrevented) return;
      const url = URL.createObjectURL(
        new Blob([messagesToMarkdown(messages, { formatMessage })], { type: "text/markdown;charset=utf-8" }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.append(link);
      link.click();
      link.remove();
      // Give the browser time to consume the object URL before releasing it.
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }}
  >
    {children ?? <IconDownload aria-hidden="true" className="size-4" />}
  </Button>
);
