import { useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { IconCircleCheck, IconSparkles } from "@tabler/icons-react";
import { AnimatePresence, animate, motion, useReducedMotion } from "motion/react";
import { duration, leave, spring } from "@sift-design/tokens/motion";
import { Button } from "@sift-design/ui/button";
import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoiceDescription,
  QuestionnaireChoices,
  QuestionnaireDescription,
  QuestionnaireError,
  QuestionnaireInput,
  QuestionnaireItem,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireProgress,
  QuestionnaireSkip,
  QuestionnaireSubmit,
  QuestionnaireTitle,
} from "@sift-design/ui/questionnaire";

const sizes = [
  { value: "9 cm", stock: "180 left, about 4 days" },
  { value: "12 cm", stock: "640 left, about 3 weeks" },
  { value: "15 cm", stock: "95 left, about 2 weeks" },
];
const days = ["Wednesday 11 November", "Thursday 12 November", "Friday 13 November"];

// The definitions give each choice its number key and let the progress render before the items mount.
const items = [
  { name: "size", required: true, choices: sizes.map(({ value }) => ({ value })) },
  { name: "quantity", required: true, choices: [{ value: "1000" }, { value: "2000" }] },
  { name: "days", required: true, choices: days.map((value) => ({ value })) },
  { name: "note" },
];

type Answers = { size: string; quantity: string; days: string[]; note: string };

/** Animates the panel height when the questionnaire and its answers swap, so the specimen never jumps. */
function useSwapHeight(key: unknown) {
  const ref = useRef<HTMLDivElement>(null);
  const settled = useRef<number | undefined>(undefined);
  const first = useRef(true);
  const reduced = useReducedMotion();
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      if (!element.style.height) settled.current = element.offsetHeight;
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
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
  }, [key, reduced]);
  return ref;
}

function Swap({ id, children }: { id: string; children: ReactNode }) {
  const reduced = useReducedMotion();
  return (
    <AnimatePresence initial={false} mode="popLayout">
      <motion.div
        key={id}
        initial={{ opacity: 0, y: reduced ? 0 : 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 0, transition: { duration: duration.instant, ease: leave } }}
        // The new view fades in once the old one has mostly gone, as the questions do.
        transition={
          reduced
            ? { duration: duration.quick, delay: 0.06 }
            : { ...spring.smooth, opacity: { duration: duration.quick, delay: 0.06 } }
        }
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

function Summary({ answers }: { answers: Answers }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => heading.current?.focus({ preventScroll: true }), []);
  const rows: [string, ReactNode][] = [
    ["Pot size", answers.size],
    [
      "Quantity",
      <>
        <span className="font-mono tabular-nums">{Number(answers.quantity).toLocaleString("en-GB")}</span> pots
      </>,
    ],
    ["Delivery days", answers.days.join(", ")],
    ["Note", answers.note || <span className="text-muted-foreground">Skipped</span>],
  ];
  return (
    <div role="status" className="flex flex-col gap-3">
      <h4 ref={heading} tabIndex={-1} className="flex items-center gap-2 text-[14px] font-semibold outline-none">
        <IconCircleCheck aria-hidden="true" className="size-4 text-good" />
        Answers sent to the assistant
      </h4>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-1.5 text-[14px] leading-5">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-[13px] text-muted-foreground">{label}</dt>
            <dd className="min-w-0 break-words">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-[13px] text-muted-foreground">
        The assistant reorders with these answers. This example places no order.
      </p>
    </div>
  );
}

export function QuestionnaireDemo() {
  const [answers, setAnswers] = useState<Answers | null>(null);
  const [run, setRun] = useState(0);
  const panel = useSwapHeight(answers ? "answers" : `questions-${run}`);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setAnswers({
      size: String(data.get("size") ?? ""),
      quantity: String(data.get("quantity") ?? ""),
      days: data.getAll("days").map(String),
      note: String(data.get("note") ?? "").trim(),
    });
  }

  return (
    <div className="flex w-full max-w-[560px] flex-col gap-4">
      <div className="flex flex-col gap-1">
        <p className="flex items-center gap-2 text-[13px] font-medium">
          <IconSparkles aria-hidden="true" className="size-4 text-muted-foreground" />
          Larkspur assistant
        </p>
        <p className="text-[14px] leading-relaxed">
          Jane, Stock count says the 9 cm pots run out in about 4 days. Before I reorder, I need four answers.
        </p>
      </div>
      <div ref={panel} className="relative">
        <Swap id={answers ? "answers" : `questions-${run}`}>
          {answers ? (
            <Summary answers={answers} />
          ) : (
            <Questionnaire items={items} defaultItem="size" shortcuts="numbers" onSubmit={submit}>
              <QuestionnaireProgress />
              <QuestionnaireItem name="size" required>
                <QuestionnaireTitle>Which pot size should I reorder?</QuestionnaireTitle>
                <QuestionnaireChoices>
                  {sizes.map((size) => (
                    <QuestionnaireChoice key={size.value} value={size.value}>
                      <span>{size.value}</span>
                      <QuestionnaireChoiceDescription>{size.stock}</QuestionnaireChoiceDescription>
                    </QuestionnaireChoice>
                  ))}
                </QuestionnaireChoices>
                <QuestionnaireError />
              </QuestionnaireItem>
              <QuestionnaireItem name="quantity" required>
                <QuestionnaireTitle>How many pots?</QuestionnaireTitle>
                <QuestionnaireDescription>Choose an amount or enter another.</QuestionnaireDescription>
                <QuestionnaireChoices>
                  <QuestionnaireChoice value="1000">
                    <span>
                      <span className="font-mono tabular-nums">1,000</span> pots
                    </span>
                  </QuestionnaireChoice>
                  <QuestionnaireChoice value="2000">
                    <span>
                      <span className="font-mono tabular-nums">2,000</span> pots
                    </span>
                    <QuestionnaireChoiceDescription>Your usual order</QuestionnaireChoiceDescription>
                  </QuestionnaireChoice>
                  <QuestionnaireInput
                    aria-label="Another amount of pots"
                    type="number"
                    min={1}
                    step={1}
                    inputMode="numeric"
                    placeholder="Another amount"
                    className="font-mono tabular-nums placeholder:font-sans"
                  />
                </QuestionnaireChoices>
                <QuestionnaireError />
              </QuestionnaireItem>
              <QuestionnaireItem name="days" required multiple>
                <QuestionnaireTitle>Which days can the delivery come?</QuestionnaireTitle>
                <QuestionnaireDescription>
                  Choose every day that works. Alex Lee takes deliveries.
                </QuestionnaireDescription>
                <QuestionnaireChoices>
                  {days.map((day) => (
                    <QuestionnaireChoice key={day} value={day}>
                      {day}
                    </QuestionnaireChoice>
                  ))}
                </QuestionnaireChoices>
                <QuestionnaireError>Choose at least one day to continue.</QuestionnaireError>
              </QuestionnaireItem>
              <QuestionnaireItem name="note">
                <QuestionnaireTitle>Anything to tell the supplier?</QuestionnaireTitle>
                <QuestionnaireDescription>Optional. Skip this if there is nothing to add.</QuestionnaireDescription>
                <QuestionnaireChoices>
                  <QuestionnaireInput aria-label="Note for the supplier" placeholder="For example, use the side gate" />
                </QuestionnaireChoices>
                <QuestionnaireError />
              </QuestionnaireItem>
              <QuestionnaireActions>
                <QuestionnairePrevious />
                <QuestionnaireSkip />
                <QuestionnaireNext />
                <QuestionnaireSubmit>Send answers</QuestionnaireSubmit>
              </QuestionnaireActions>
            </Questionnaire>
          )}
        </Swap>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
        <p className="text-[12.5px] text-muted-foreground">
          Press <span className="font-mono">1</span>–<span className="font-mono">3</span> to answer and Enter to go on.
          This example sends nothing.
        </p>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            setAnswers(null);
            setRun((value) => value + 1);
          }}
        >
          Start again
        </Button>
      </div>
    </div>
  );
}
