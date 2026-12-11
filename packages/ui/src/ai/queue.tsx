import { arrivalMotion, duration, leave, reflowTransition, spring } from "@sift-design/tokens/motion";
import { Button } from "@sift-design/ui/button";
import { Collapsible, CollapsibleContent } from "@sift-design/ui/collapsible";
import type { ScrollArea } from "@sift-design/ui/scroll-area";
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
import { IconCircle, IconCircleCheck, IconCircleDot, IconPaperclip } from "@tabler/icons-react";
import { cn } from "cn";
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useIsPresent,
  useReducedMotion,
  type HTMLMotionProps,
} from "motion/react";
import type { ComponentProps, ReactNode, RefObject } from "react";
import { Children, createContext, isValidElement, useContext, useEffect, useRef, useState } from "react";

export interface QueueMessagePart {
  type: string;
  text?: string;
  url?: string;
  filename?: string;
  mediaType?: string;
}
export interface QueueMessage {
  id: string;
  parts: QueueMessagePart[];
}
export interface QueueTodo {
  id: string;
  title: string;
  description?: string;
  /** "in_progress" is a kit addition, as in the agent todo tools. */
  status?: "pending" | "in_progress" | "completed";
}

/** True after the list first rendered, so only todos added later play their arrival. */
const QueueListContext = createContext<RefObject<boolean> | null>(null);

/**
 * Stacks an icon or a number in one grid cell so a new one replaces the old in
 * place. Icons pop on spring.snappy; numbers travel `travel` px on
 * spring.smooth, up when the count grows and down when it shrinks.
 */
function Swap({ id, children, travel = 0 }: { id: string | number; children: ReactNode; travel?: number }) {
  const reduced = !!useReducedMotion();
  const variants = {
    enter: (offset: number) =>
      reduced ? { opacity: 0 } : offset ? { opacity: 0, y: offset } : { opacity: 0, scale: 0.6 },
    shown: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: reduced
        ? { duration: duration.quick }
        : { ...(travel ? spring.smooth : spring.snappy), opacity: { duration: duration.quick, ease: "linear" } },
    },
    leave: (offset: number) => ({
      ...(reduced ? { opacity: 0 } : offset ? { opacity: 0, y: -offset } : { opacity: 0, scale: 0.6 }),
      transition: reduced
        ? { duration: duration.instant }
        : { ...spring.exit, opacity: { duration: duration.instant, ease: leave } },
    }),
  } as const;
  return (
    <AnimatePresence initial={false} custom={travel}>
      <motion.span
        key={id}
        aria-hidden="true"
        className="col-start-1 row-start-1 flex justify-center"
        custom={travel}
        variants={variants}
        initial="enter"
        animate="shown"
        exit="leave"
      >
        {children}
      </motion.span>
    </AnimatePresence>
  );
}

/** A count that ticks to its new value: up when it grows, down when it shrinks. */
function QueueCount({ value }: { value: number }) {
  const previous = useRef(value);
  const direction = value >= previous.current ? 1 : -1;
  useEffect(() => {
    previous.current = value;
  }, [value]);
  return (
    <span data-slot="queue-count" className="inline-grid align-baseline font-mono text-[12px] tabular-nums">
      <Swap id={value} travel={4 * direction}>
        {value}
      </Swap>
      <span className="sr-only">{value}</span>
    </span>
  );
}

export type QueueItemProps = ComponentProps<"li"> & {
  /**
   * Kit addition: the Trace line status. Set "running" on the todo in
   * progress only while the agent streams, so it stops shimmering when the
   * agent stops.
   */
  status?: "running" | "error" | "pending";
};

/**
 * One todo or message, as a Trace line. Indicator, content, description and
 * actions sit on the line; attachments sit under it. A todo added after the
 * list first rendered arrives with `arrivalMotion`. A removed one fades out of
 * the flow at once while the todos under it slide up.
 */
export const QueueItem = ({ className, children, status, style, ref, ...props }: QueueItemProps) => {
  const reduced = !!useReducedMotion();
  const mounted = useContext(QueueListContext);
  const [arrives] = useState(() => mounted?.current ?? false);
  const arrival = arrivalMotion(reduced);
  // The list's own pop. A leaving todo is pinned where it was, out of the flow, so the todos under it slide up while
  // it fades. Motion's popLayout adds the page scroll to its measure, so on a scrolled page it can place the todo far
  // from where it was. The DOM read happens in render, before the commit moves anything.
  const isPresent = useIsPresent();
  const element = useRef<HTMLDivElement | null>(null);
  const pinnedTop = useRef<number | null>(null);
  if (isPresent) pinnedTop.current = null;
  else if (pinnedTop.current === null && element.current) pinnedTop.current = element.current.offsetTop;
  const pinned = !isPresent && pinnedTop.current !== null;
  const setElement = (node: HTMLDivElement | null) => {
    element.current = node;
    if (typeof ref === "function") ref(node as unknown as HTMLLIElement);
    else if (ref) (ref as RefObject<HTMLLIElement | null>).current = node as unknown as HTMLLIElement;
  };
  const parts = Children.toArray(children);
  const isAttachment = (child: (typeof parts)[number]) => isValidElement(child) && child.type === QueueItemAttachment;
  const {
    onAnimationStart: _onAnimationStart,
    onDrag: _onDrag,
    onDragStart: _onDragStart,
    onDragEnd: _onDragEnd,
    ...rest
  } = props;
  return (
    <motion.div
      ref={setElement}
      role="listitem"
      data-slot="queue-item"
      data-status={status}
      layout={reduced ? false : "position"}
      initial={arrives ? arrival.initial : false}
      animate={arrival.animate}
      // A short fade with no spring to settle, so the todos below close the gap soon after.
      exit={reduced ? arrival.exit : { opacity: 0, scale: 0.98, transition: { duration: duration.quick, ease: leave } }}
      transition={{ layout: reflowTransition(reduced) }}
      className={cn("min-w-0", className)}
      style={pinned ? { ...style, position: "absolute", top: pinnedTop.current ?? 0, left: 0, right: 0 } : style}
      {...(rest as HTMLMotionProps<"div">)}
    >
      <div className="flex min-w-0 flex-col gap-1.5">
        <TraceLine status={status} className="w-full">
          {parts.filter((child) => !isAttachment(child))}
        </TraceLine>
        {parts.filter(isAttachment)}
      </div>
    </motion.div>
  );
};

const todoStatus = {
  pending: { icon: IconCircle, word: "To do" },
  in_progress: { icon: IconCircleDot, word: "In progress" },
  completed: { icon: IconCircleCheck, word: "Completed" },
} as const;

export type QueueItemIndicatorProps = ComponentProps<"span"> & {
  completed?: boolean;
  /** Kit addition. Picks the icon: a circle to do, a dotted circle in progress, a checked circle completed. */
  status?: QueueTodo["status"];
};

/** The status icon of a todo. A new status pops in on spring.snappy. Children replace the icon, for example on a message. */
export const QueueItemIndicator = ({
  completed = false,
  status,
  className,
  children,
  ...props
}: QueueItemIndicatorProps) => {
  const resolved = status ?? (completed ? "completed" : "pending");
  const { icon: Icon, word } = todoStatus[resolved];
  return (
    <>
      <TraceIcon
        data-status={resolved}
        data-completed={resolved === "completed"}
        className={cn("grid", className)}
        {...props}
      >
        {children ?? (
          <Swap id={resolved}>
            <Icon />
          </Swap>
        )}
      </TraceIcon>
      {children == null && <span className="sr-only">{word}: </span>}
    </>
  );
};

export type QueueItemContentProps = ComponentProps<"span"> & { completed?: boolean };

/** The todo text. `completed` draws the kit strike-through across it. */
export const QueueItemContent = ({ completed = false, className, children, ...props }: QueueItemContentProps) => (
  <TraceTitle data-completed={completed} className={className} {...props}>
    <span data-slot="strike" data-struck={completed || undefined}>
      {children}
    </span>
  </TraceTitle>
);

export type QueueItemDescriptionProps = ComponentProps<"div"> & { completed?: boolean };

/** A short fact after the todo, such as "6 crates" or "06:30". Mono, with tabular figures. */
export const QueueItemDescription = ({ completed = false, className, ...props }: QueueItemDescriptionProps) => (
  <TraceDescription
    data-completed={completed}
    className={className}
    {...(props as ComponentProps<typeof TraceDescription>)}
  />
);

export type QueueItemActionsProps = ComponentProps<"div">;
export const QueueItemActions = ({ className, ...props }: QueueItemActionsProps) => (
  <div data-slot="queue-item-actions" className={cn("ml-auto flex shrink-0 gap-1", className)} {...props} />
);

export type QueueItemActionProps = Omit<ComponentProps<typeof Button>, "variant" | "size">;
export const QueueItemAction = ({ className, ...props }: QueueItemActionProps) => (
  <Button
    data-slot="queue-item-action"
    className={cn("size-6 shrink-0 text-muted-foreground hover:text-foreground", className)}
    size="icon-xs"
    type="button"
    variant="ghost"
    {...props}
  />
);

export type QueueItemAttachmentProps = ComponentProps<"div">;
export const QueueItemAttachment = ({ className, ...props }: QueueItemAttachmentProps) => (
  <div data-slot="queue-item-attachment" className={cn("ml-6 flex flex-wrap gap-2", className)} {...props} />
);

export type QueueItemImageProps = ComponentProps<"img">;
export const QueueItemImage = ({ className, ...props }: QueueItemImageProps) => (
  <img
    data-slot="queue-item-image"
    alt=""
    className={cn("size-8 rounded-md border object-cover", className)}
    height={32}
    width={32}
    {...props}
  />
);

export type QueueItemFileProps = ComponentProps<"span">;
export const QueueItemFile = ({ children, className, ...props }: QueueItemFileProps) => (
  <span
    data-slot="queue-item-file"
    className={cn(
      "inline-flex h-6 max-w-full items-center gap-1.5 rounded-full bg-tint px-2.5 font-mono text-[12px] text-foreground",
      className,
    )}
    {...props}
  >
    <IconPaperclip aria-hidden className="size-3 shrink-0" />
    <span className="truncate">{children}</span>
  </span>
);

export type QueueListProps = ComponentProps<typeof ScrollArea>;

/**
 * The todos of a section, as a Trace with list semantics. The ScrollArea is
 * gone: the list grows with its todos. Give each item a stable key. A todo
 * that leaves fades where it was while the todos below it slide up.
 */
export const QueueList = ({
  children,
  className,
  type: _type,
  scrollHideDelay: _scrollHideDelay,
  asChild: _asChild,
  ...props
}: QueueListProps) => {
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
  }, []);
  return (
    <QueueListContext.Provider value={mounted}>
      <Trace role="list" data-slot="queue-list" className={cn("relative", className)} {...props}>
        <LayoutGroup>
          <AnimatePresence initial={false}>{children}</AnimatePresence>
        </LayoutGroup>
      </Trace>
    </QueueListContext.Provider>
  );
};

export type QueueSectionProps = ComponentProps<typeof Collapsible>;
export const QueueSection = ({ className, defaultOpen = true, asChild: _asChild, ...props }: QueueSectionProps) => (
  <TraceCollapsible
    className={className}
    defaultOpen={defaultOpen}
    {...(props as ComponentProps<typeof TraceCollapsible>)}
  />
);

export type QueueSectionTriggerProps = ComponentProps<"button">;
export const QueueSectionTrigger = ({ children, className, ...props }: QueueSectionTriggerProps) => (
  <TraceCollapsibleTrigger className={className} {...props}>
    {children}
  </TraceCollapsibleTrigger>
);

export type QueueSectionLabelProps = ComponentProps<"span"> & { count?: number; label: string; icon?: ReactNode };

/** The section line, such as "2 to do". The count is mono and ticks to its new value. */
export const QueueSectionLabel = ({ count, label, icon, className, ...props }: QueueSectionLabelProps) => (
  <TraceLine className={className} {...props}>
    {icon && <TraceIcon>{icon}</TraceIcon>}
    <TraceTitle>
      {count !== undefined && (
        <>
          <QueueCount value={count} />{" "}
        </>
      )}
      {label}
    </TraceTitle>
  </TraceLine>
);

export type QueueSectionContentProps = ComponentProps<typeof CollapsibleContent>;
export const QueueSectionContent = ({ className, asChild: _asChild, ...props }: QueueSectionContentProps) => (
  <TraceCollapsibleContent className={className} {...props} />
);

export type QueueProps = ComponentProps<"div">;

/** The agent's todo list: sections such as To do and Completed, in one Trace. */
export const Queue = ({ className, ...props }: QueueProps) => (
  <Trace data-slot="queue" className={cn("not-prose", className)} {...props} />
);
