import { arrivalMotion, duration, leave, spring } from "@sift-design/tokens/motion";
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
import { IconCircleCheck, IconCircleDot, IconCircleX, IconSearch } from "@tabler/icons-react";
import { cn } from "cn";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { ComponentProps, ElementType, RefObject } from "react";
import { createContext, useContext, useEffect, useRef, useState } from "react";

/** True after TaskContent first rendered, so only steps added later play their arrival. */
const TaskContentContext = createContext<RefObject<boolean> | null>(null);

/** Kit addition: the state of a task or one of its steps. Leave it out when the state is not known. */
export type TaskStatus = "running" | "done" | "error";

const lineStatus = (status?: TaskStatus) =>
  status === "running" ? "running" : status === "error" ? "error" : undefined;

const statusIcon = { running: IconCircleDot, done: IconCircleCheck, error: IconCircleX } as const;

/** An icon that pops in on spring.snappy when it changes. The old one leaves on spring.exit. */
function TaskIcon({ id, icon: Icon }: { id: string; icon: ElementType }) {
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

export type TaskItemFileProps = ComponentProps<"div">;

export const TaskItemFile = ({ children, className, ...props }: TaskItemFileProps) => (
  <div
    data-slot="task-item-file"
    className={cn(
      "inline-flex h-6 max-w-full items-center gap-1.5 rounded-full bg-tint px-2.5 font-mono text-[12px] text-foreground",
      className,
    )}
    {...props}
  >
    {children}
  </div>
);

export type TaskItemProps = ComponentProps<"div"> & {
  /** Kit addition. An icon for the kind of step, such as a search or a file. */
  icon?: ElementType;
  /** Kit addition. "running" shimmers the step; "error" uses the danger color and a failed icon. */
  status?: TaskStatus;
};

/**
 * One step of a task, as a Trace line. Write it in the tense that matches its
 * status. A step added after the first render arrives below the previous one
 * with `arrivalMotion`; steps that were already there never replay it.
 */
export const TaskItem = ({ className, children, icon, status, ...props }: TaskItemProps) => {
  const reduced = !!useReducedMotion();
  const mounted = useContext(TaskContentContext);
  const [arrives] = useState(() => mounted?.current ?? false);
  const arrival = arrivalMotion(reduced);
  const Icon = status === "error" ? IconCircleX : icon;
  return (
    <motion.div
      data-slot="task-item"
      data-status={status}
      initial={arrives ? arrival.initial : false}
      animate={arrival.animate}
      exit={arrival.exit}
    >
      <TraceLine status={lineStatus(status)} className={className} {...(props as ComponentProps<typeof TraceLine>)}>
        {Icon && <TaskIcon id={status === "error" ? "error" : "icon"} icon={Icon} />}
        <TraceTitle>{children}</TraceTitle>
      </TraceLine>
    </motion.div>
  );
};

export type TaskProps = ComponentProps<typeof Collapsible>;

/** A piece of work under one Trace line that opens to its steps. Several tasks stack in a column. */
export const Task = ({ defaultOpen = true, className, asChild: _asChild, ...props }: TaskProps) => (
  <Trace data-slot="task" className={cn("not-prose", className)}>
    <TraceCollapsible defaultOpen={defaultOpen} {...(props as ComponentProps<typeof TraceCollapsible>)} />
  </Trace>
);

export type TaskTriggerProps = ComponentProps<typeof CollapsibleTrigger> & {
  title: string;
  /** Kit addition. Without a status the line shows a search icon; with one, a status icon. */
  status?: TaskStatus;
  /** Kit addition. Replaces the icon, except for a failed task. */
  icon?: ElementType;
};

/**
 * The line that opens a task. It shimmers while the task runs. Custom
 * children become the trigger element itself, as before.
 */
export const TaskTrigger = ({ children, className, title, status, icon, asChild, ...props }: TaskTriggerProps) => {
  if (asChild || children != null)
    return (
      <CollapsibleTrigger asChild data-slot="task-trigger" className={className} {...props}>
        {children}
      </CollapsibleTrigger>
    );
  const Icon = status === "error" ? IconCircleX : (icon ?? (status ? statusIcon[status] : IconSearch));
  return (
    <TraceCollapsibleTrigger data-status={status} className={className} {...props}>
      <TraceLine status={lineStatus(status)}>
        <TaskIcon id={status === "error" ? "error" : icon ? "icon" : (status ?? "none")} icon={Icon} />
        <TraceTitle aria-live="polite">{title}</TraceTitle>
      </TraceLine>
    </TraceCollapsibleTrigger>
  );
};

export type TaskContentProps = ComponentProps<typeof CollapsibleContent>;

/** The steps, in a Trace behind the Trace rule. Give each step a stable key so new ones arrive and old ones stay still. */
export const TaskContent = ({ children, className, asChild: _asChild, ...props }: TaskContentProps) => {
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
  }, []);
  return (
    <TraceCollapsibleContent className={className} {...props}>
      <TaskContentContext.Provider value={mounted}>
        <Trace>
          <AnimatePresence initial={false}>{children}</AnimatePresence>
        </Trace>
      </TaskContentContext.Provider>
    </TraceCollapsibleContent>
  );
};
