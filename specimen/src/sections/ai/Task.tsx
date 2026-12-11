import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { arrivalMotion, duration, leave, reflowTransition, spring } from "@sift-design/tokens/motion";
import {
  IconArrowUp,
  IconCircle,
  IconCircleCheck,
  IconCircleDot,
  IconFileText,
  IconList,
  IconListCheck,
  IconMessage,
  IconPlayerPlay,
  IconPlayerStop,
  IconPlayerTrackNext,
  IconRotate,
  IconSearch,
  IconX,
} from "@tabler/icons-react";
import { Bubble, BubbleContent } from "@sift-design/ui/bubble";
import { Button } from "@sift-design/ui/button";
import { Message, MessageContent } from "@sift-design/ui/message";
import { TraceIcon, TraceLine, TraceTitle } from "@sift-design/ui/trace";
import { Plan, PlanAction, PlanContent, PlanDescription, PlanHeader, PlanTitle } from "@sift-design/ui/ai/plan";
import { Task, TaskContent, TaskItem, TaskItemFile, TaskTrigger, type TaskStatus } from "@sift-design/ui/ai/task";
import {
  Queue,
  QueueItem,
  QueueItemAction,
  QueueItemActions,
  QueueItemAttachment,
  QueueItemContent,
  QueueItemDescription,
  QueueItemFile,
  QueueItemIndicator,
  QueueList,
  QueueSection,
  QueueSectionContent,
  QueueSectionLabel,
  QueueSectionTrigger,
  type QueueTodo,
} from "@sift-design/ui/ai/queue";
import { SpecimenItem } from "../../frame";

/** A question from Jane Doe, as the person's message in a chat. */
function Question({ children }: { children: ReactNode }) {
  return (
    <Message align="end">
      <MessageContent>
        <Bubble align="end">
          <BubbleContent>{children}</BubbleContent>
        </Bubble>
      </MessageContent>
    </Message>
  );
}

/**
 * The reply text. It fades in when the work ends, and the controls slide to make room. It fades out in place before
 * the controls move, so the two never cover each other.
 */
function Answer({ show, children }: { show: boolean; children: ReactNode }) {
  const reduced = !!useReducedMotion();
  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.p
          key="answer"
          {...arrivalMotion(reduced)}
          exit={{ opacity: 0, transition: { duration: duration.instant, ease: leave } }}
          className="leading-relaxed text-foreground"
        >
          {children}
        </motion.p>
      )}
    </AnimatePresence>
  );
}

/** Quiet controls under a demo. They slide when the demo above them grows or shrinks. */
function Controls({ children }: { children: ReactNode }) {
  const reduced = !!useReducedMotion();
  return (
    <motion.div
      layout={reduced ? false : "position"}
      transition={{ layout: reflowTransition(reduced) }}
      className="flex flex-wrap items-center gap-2 border-t pt-3"
    >
      {children}
    </motion.div>
  );
}

function Mono({ children }: { children: ReactNode }) {
  return <span className="font-mono text-xs tabular-nums">{children}</span>;
}

/** Calls `step` once, `every` ms after `key` last changed, while `running` is true. */
function useTicker(running: boolean, every: number, step: () => void, key: unknown) {
  const latest = useRef(step);
  latest.current = step;
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => latest.current(), every);
    return () => clearTimeout(timer);
  }, [running, every, key]);
}

// ---------------------------------------------------------------- Plan

const planSteps: ReactNode[] = [
  "Pause the zone 4 misting schedule",
  "Find a spare valve in the maintenance stock",
  "Add a hand-watering task for bench 4",
  <>
    Book John Smith for Thursday at <Mono>08:00</Mono>
  </>,
];

function PlanDemo() {
  // The plan was stopped part-way, so the third step is current but nothing runs. A new stream keeps the same plan,
  // so the icons turn back in place. Only a reset builds it again.
  const [run, setRun] = useState(0);
  const [resets, setResets] = useState(0);
  const [current, setCurrent] = useState(2);
  const [streaming, setStreaming] = useState(false);
  const reduced = !!useReducedMotion();
  const done = Math.min(current, planSteps.length);
  useTicker(
    streaming,
    1200,
    () => {
      setCurrent((value) => value + 1);
      if (current + 1 >= planSteps.length) setStreaming(false);
    },
    current,
  );
  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <Question>Plan the zone 4 valve repair for Thursday.</Question>
      <Message>
        <MessageContent className="relative gap-3">
          <Plan key={resets} isStreaming={streaming} defaultOpen>
            <PlanHeader>
              <PlanTitle>Repair the zone 4 valve</PlanTitle>
              <PlanDescription>{`${done} of ${planSteps.length} done`}</PlanDescription>
              <PlanAction>
                <AnimatePresence initial={false}>
                  {streaming && (
                    <motion.span
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1, transition: { duration: duration.quick, ease: "linear" } }}
                      exit={{ opacity: 0, transition: { duration: duration.instant, ease: leave } }}
                    >
                      <Button variant="ghost" size="xs" onClick={() => setStreaming(false)}>
                        <IconPlayerStop aria-hidden="true" />
                        Stop
                      </Button>
                    </motion.span>
                  )}
                </AnimatePresence>
              </PlanAction>
            </PlanHeader>
            <PlanContent>
              <p className="mb-1">Keep bench 4 watered by hand until the new valve passes a test cycle.</p>
              {planSteps.map((step, index) => {
                const state = index < current ? "done" : index === current ? "current" : "pending";
                return (
                  <TraceLine
                    key={index}
                    status={state === "pending" ? "pending" : state === "current" && streaming ? "running" : undefined}
                  >
                    <TraceIcon className="grid">
                      <AnimatePresence initial={false}>
                        <motion.span
                          key={state}
                          className="col-start-1 row-start-1 flex"
                          initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
                          animate={{
                            opacity: 1,
                            scale: 1,
                            transition: reduced
                              ? { duration: duration.quick }
                              : { ...spring.snappy, opacity: { duration: duration.quick, ease: "linear" } },
                          }}
                          exit={{ opacity: 0, transition: { duration: duration.instant, ease: leave } }}
                        >
                          {state === "done" ? (
                            <IconCircleCheck />
                          ) : state === "current" ? (
                            <IconCircleDot />
                          ) : (
                            <IconCircle />
                          )}
                        </motion.span>
                      </AnimatePresence>
                    </TraceIcon>
                    <TraceTitle>
                      {step}
                      <span className="sr-only">
                        , {state === "done" ? "done" : state === "current" ? "in progress" : "not started"}
                      </span>
                    </TraceTitle>
                  </TraceLine>
                );
              })}
            </PlanContent>
          </Plan>
          <Answer show={done === planSteps.length && !streaming}>
            The valve repair is booked. Zone 4 stays paused until John fits the spare on Thursday.
          </Answer>
        </MessageContent>
      </Message>
      <Controls>
        <Button
          variant="outline"
          size="sm"
          disabled={streaming}
          onClick={() => {
            // Continue a stopped plan; start a finished one again.
            if (current >= planSteps.length) {
              setRun((value) => value + 1);
              setCurrent(0);
            }
            setStreaming(true);
          }}
        >
          <IconPlayerPlay aria-hidden="true" />
          Stream plan
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={current >= planSteps.length}
          onClick={() => {
            setCurrent(planSteps.length);
            setStreaming(false);
          }}
        >
          <IconPlayerTrackNext aria-hidden="true" />
          Finish plan
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={current === 2 && !streaming && run === 0}
          onClick={() => {
            setRun(0);
            setResets((value) => value + 1);
            setCurrent(2);
            setStreaming(false);
          }}
        >
          <IconRotate aria-hidden="true" />
          Reset plan
        </Button>
      </Controls>
    </div>
  );
}

// ---------------------------------------------------------------- Task

type Step = { task: string; icon: typeof IconSearch; running: ReactNode; done: ReactNode; failed?: ReactNode };

const tasks = {
  records: {
    running: "Finding the zone 4 valve records",
    done: "Found the zone 4 valve records",
    failed: "Failed to find the zone 4 valve records",
  },
  stock: {
    running: "Checking the spare parts",
    done: "Checked the spare parts",
    failed: "Failed to check the spare parts",
  },
} as const;

const taskSteps: Step[] = [
  {
    task: "records",
    icon: IconSearch,
    running: "Searching the maintenance log for zone 4",
    done: "Searched the maintenance log for zone 4",
  },
  {
    task: "records",
    icon: IconFileText,
    running: (
      <>
        Reading <TaskItemFile>valve-schedule.csv</TaskItemFile>
      </>
    ),
    done: (
      <>
        Read <TaskItemFile>valve-schedule.csv</TaskItemFile>
      </>
    ),
  },
  {
    task: "stock",
    icon: IconSearch,
    running: "Searching stock for a solenoid valve",
    done: "Searched stock for a solenoid valve",
  },
  {
    task: "stock",
    icon: IconFileText,
    running: (
      <>
        Reading <TaskItemFile>shelf-b2-count.csv</TaskItemFile>
      </>
    ),
    done: (
      <>
        Read <TaskItemFile>shelf-b2-count.csv</TaskItemFile>
      </>
    ),
    failed: (
      <>
        Failed to read <TaskItemFile>shelf-b2-count.csv</TaskItemFile>
      </>
    ),
  },
];

function TaskRow({
  id,
  run,
  cursor,
  streaming,
}: {
  id: keyof typeof tasks;
  run: number;
  cursor: number;
  streaming: boolean;
}) {
  // The person's choice wins for the current run; otherwise a task is open while it runs, and when it failed.
  const [choice, setChoice] = useState<{ run: number; open: boolean }>();
  const chosen = choice?.run === run ? choice.open : undefined;
  const steps = taskSteps.map((step, index) => ({ step, index })).filter(({ step }) => step.task === id);
  const visible = steps.filter(({ index }) => index <= cursor);
  const stepStatus = (step: Step, index: number): TaskStatus | undefined =>
    index < cursor ? (step.failed ? "error" : "done") : streaming ? "running" : undefined;
  const statuses = visible.map(({ step, index }) => stepStatus(step, index));
  const status: TaskStatus | undefined = statuses.includes("error")
    ? "error"
    : statuses.includes("running")
      ? "running"
      : visible.length === steps.length && statuses.every((value) => value === "done")
        ? "done"
        : undefined;
  return (
    <Task
      open={chosen ?? (status === "running" || status === "error")}
      onOpenChange={(open) => setChoice({ run, open })}
    >
      <TaskTrigger
        title={tasks[id][status === "error" ? "failed" : status === "running" ? "running" : "done"]}
        status={status}
      />
      <TaskContent>
        {visible.map(({ step, index }) => {
          const value = stepStatus(step, index);
          return (
            <TaskItem key={index} icon={step.icon} status={value}>
              {value === "error" ? step.failed : value === "done" ? step.done : step.running}
            </TaskItem>
          );
        })}
      </TaskContent>
    </Task>
  );
}

function TaskDemo() {
  // Run 0 is the finished reply: the records were found, and the stock count could not be read. A new stream keeps the
  // same tasks, so the old steps leave in place. Only a reset builds them again.
  const [run, setRun] = useState(0);
  const [resets, setResets] = useState(0);
  const [cursor, setCursor] = useState(taskSteps.length);
  const streaming = cursor < taskSteps.length;
  const reduced = !!useReducedMotion();
  useTicker(streaming, 1000, () => setCursor((value) => value + 1), cursor);
  const ids = (Object.keys(tasks) as (keyof typeof tasks)[]).filter((id) =>
    taskSteps.some((step, index) => step.task === id && index <= cursor),
  );
  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <Question>Do we have a spare valve for zone 4?</Question>
      <Message>
        <MessageContent className="relative gap-3">
          <div key={resets} className="flex flex-col gap-2">
            <AnimatePresence initial={false}>
              {ids.map((id) => (
                <motion.div key={id} {...arrivalMotion(reduced)}>
                  <TaskRow id={id} run={run} cursor={cursor} streaming={streaming} />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
          <Answer show={!streaming}>
            Zone 4 uses a solenoid valve. I could not read the shelf B2 count, so ask John to check for a spare before
            Thursday.
          </Answer>
        </MessageContent>
      </Message>
      <Controls>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setRun((value) => value + 1);
            setCursor(0);
          }}
        >
          <IconPlayerPlay aria-hidden="true" />
          Stream task
        </Button>
        <Button variant="ghost" size="sm" disabled={!streaming} onClick={() => setCursor(taskSteps.length)}>
          <IconPlayerTrackNext aria-hidden="true" />
          Finish task
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={run === 0}
          onClick={() => {
            setRun(0);
            setResets((value) => value + 1);
            setCursor(taskSteps.length);
          }}
        >
          <IconRotate aria-hidden="true" />
          Reset task
        </Button>
      </Controls>
    </div>
  );
}

// ---------------------------------------------------------------- Queue

const todos: (QueueTodo & { fact: ReactNode })[] = [
  { id: "pick", title: "Pick basil and mint for the crates", fact: "6 crates" },
  { id: "cards", title: "Print the new price cards", fact: "40 cards" },
  { id: "reader", title: "Charge the card reader", fact: "by 17:00" },
  { id: "float", title: "Count the cash float", fact: "£150" },
  { id: "van", title: "Load the van", fact: "06:30" },
];

const message = { id: "mint", text: "Add the new mint price to the cards", file: "price-list.csv" };

function QueueDemo() {
  // Friday afternoon: two todos are done and the agent stopped on the third. A new stream moves every todo back to
  // To do. Only a reset builds the queue again.
  const [run, setRun] = useState(0);
  const [resets, setResets] = useState(0);
  const [current, setCurrent] = useState(2);
  const [streaming, setStreaming] = useState(false);
  const [queued, setQueued] = useState(true);
  useTicker(
    streaming,
    1400,
    () => {
      setCurrent((value) => value + 1);
      if (current + 1 >= todos.length) setStreaming(false);
    },
    current,
  );
  const list = todos.map((todo, index) => ({
    ...todo,
    status: (index < current ? "completed" : index === current ? "in_progress" : "pending") as QueueTodo["status"],
  }));
  const open = list.filter((todo) => todo.status !== "completed");
  const completed = list.filter((todo) => todo.status === "completed");
  const todoItem = (todo: (typeof list)[number]) => (
    <QueueItem key={todo.id} status={streaming && todo.status === "in_progress" ? "running" : undefined}>
      <QueueItemIndicator status={todo.status} />
      <QueueItemContent>{todo.title}</QueueItemContent>
      <QueueItemDescription>{todo.fact}</QueueItemDescription>
    </QueueItem>
  );
  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <Question>Get the Saturday market prep done.</Question>
      <Message>
        <MessageContent className="relative gap-3">
          <Queue key={resets}>
            <QueueSection>
              <QueueSectionTrigger>
                <QueueSectionLabel count={open.length} label="to do" icon={<IconList />} />
              </QueueSectionTrigger>
              <QueueSectionContent>
                <QueueList aria-label="To do">{open.map(todoItem)}</QueueList>
                <EmptyLine show={open.length === 0}>Nothing left to do.</EmptyLine>
              </QueueSectionContent>
            </QueueSection>
            <QueueSection>
              <QueueSectionTrigger>
                <QueueSectionLabel count={completed.length} label="completed" icon={<IconListCheck />} />
              </QueueSectionTrigger>
              <QueueSectionContent>
                <QueueList aria-label="Completed">{completed.map(todoItem)}</QueueList>
                <EmptyLine show={completed.length === 0}>Nothing completed yet.</EmptyLine>
              </QueueSectionContent>
            </QueueSection>
            <QueueSection defaultOpen={false}>
              <QueueSectionTrigger>
                <QueueSectionLabel
                  count={queued ? 1 : 0}
                  label={queued ? "queued message" : "queued messages"}
                  icon={<IconMessage />}
                />
              </QueueSectionTrigger>
              <QueueSectionContent>
                <QueueList aria-label="Queued messages">
                  {queued && (
                    <QueueItem key={message.id}>
                      <QueueItemIndicator>
                        <IconMessage />
                      </QueueItemIndicator>
                      <QueueItemContent>{message.text}</QueueItemContent>
                      <QueueItemActions>
                        <QueueItemAction aria-label={`Send now: ${message.text}`} onClick={() => setQueued(false)}>
                          <IconArrowUp aria-hidden="true" />
                        </QueueItemAction>
                        <QueueItemAction aria-label={`Remove: ${message.text}`} onClick={() => setQueued(false)}>
                          <IconX aria-hidden="true" />
                        </QueueItemAction>
                      </QueueItemActions>
                      <QueueItemAttachment>
                        <QueueItemFile>{message.file}</QueueItemFile>
                      </QueueItemAttachment>
                    </QueueItem>
                  )}
                </QueueList>
                <EmptyLine show={!queued}>No messages wait to be sent.</EmptyLine>
              </QueueSectionContent>
            </QueueSection>
          </Queue>
          <Answer show={completed.length === todos.length && !streaming}>
            Everything for Saturday is ready. The van leaves at 06:30.
          </Answer>
        </MessageContent>
      </Message>
      <Controls>
        <Button
          variant="outline"
          size="sm"
          disabled={streaming}
          onClick={() => {
            // Continue a stopped list; start a finished one again.
            if (current >= todos.length) {
              setRun((value) => value + 1);
              setCurrent(0);
            }
            setStreaming(true);
          }}
        >
          <IconPlayerPlay aria-hidden="true" />
          Stream todos
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={current >= todos.length}
          onClick={() => {
            setCurrent(todos.length);
            setStreaming(false);
          }}
        >
          <IconPlayerTrackNext aria-hidden="true" />
          Finish todos
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={current === 2 && !streaming && run === 0 && queued}
          onClick={() => {
            setRun(0);
            setResets((value) => value + 1);
            setCurrent(2);
            setStreaming(false);
            setQueued(true);
          }}
        >
          <IconRotate aria-hidden="true" />
          Reset todos
        </Button>
      </Controls>
    </div>
  );
}

/**
 * A calm sentence for an empty section. It takes the place of the last item, and starts to fade in once that item
 * has faded out, so the two never show on top of each other.
 */
function EmptyLine({ show, children }: { show: boolean; children: ReactNode }) {
  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: duration.quick, ease: "linear", delay: duration.quick } }}
          exit={{ opacity: 0, transition: { duration: duration.instant, ease: leave } }}
          className="text-muted-foreground"
        >
          {children}
        </motion.p>
      )}
    </AnimatePresence>
  );
}

export default function TaskExamples() {
  return (
    <>
      <SpecimenItem
        name="Plan"
        note="Show the steps the agent chose before it started, and how far it got. Only the running step shimmers, and only while the agent works."
      >
        <PlanDemo />
      </SpecimenItem>
      <SpecimenItem
        name="Task"
        note="Show the steps the agent takes, as it takes them. Each step arrives below the last one; a task opens while it runs and closes when it is done."
      >
        <TaskDemo />
      </SpecimenItem>
      <SpecimenItem
        name="Queue"
        note="Show the agent's todo list in two sections. A finished todo leaves To do, the counts tick, and it arrives under Completed."
      >
        <QueueDemo />
      </SpecimenItem>
    </>
  );
}
