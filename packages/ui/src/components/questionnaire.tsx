import * as React from "react";
import { Questionnaire as QuestionnairePrimitive } from "@shadcn/react/questionnaire";
import { cn } from "cn";

import { buttonVariants, type Button } from "@sift-design/ui/button";
import { IconCheck } from "@tabler/icons-react";

const ITEM = '[data-slot="questionnaire-item"]';
const ENTER_TRAVEL = 12;

/**
 * Moves between questions. The headless primitive keeps every item mounted and hides the inactive ones,
 * so the CSS in motion/questionnaire.css keeps a leaving item on screen while it fades out, and this hook:
 * - pins the leaving item over the slot, so the two questions overlap instead of stacking;
 * - starts a fresh question from the side it comes from (12px, by the direction of travel);
 * - moves the slot height from the old question to the new one, so the actions below never jump;
 * - does the same for a change inside the active question, such as a validation message.
 * Every change runs on CSS transitions, so a second press turns the motion around from where it is.
 */
function useQuestionMotion(form: HTMLFormElement | null) {
  React.useLayoutEffect(() => {
    if (!form) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const items = () =>
      Array.from(form.querySelectorAll<HTMLElement>(ITEM)).filter(
        (item) => item.closest('[data-slot="questionnaire"]') === form,
      );
    const findActive = () => items().find((item) => item.hasAttribute("data-active")) ?? null;
    const heights = new WeakMap<HTMLElement, number>();
    const leaving = new WeakSet<HTMLElement>();
    const timers = new Map<HTMLElement, number>();
    let active = findActive();
    if (active) heights.set(active, active.offsetHeight);

    const clearTimer = (item: HTMLElement) => {
      window.clearTimeout(timers.get(item));
      timers.delete(item);
    };
    const release = (item: HTMLElement) => {
      clearTimer(item);
      item.style.removeProperty("height");
      item.style.removeProperty("overflow");
      item.style.removeProperty("overflow-clip-margin");
      delete item.dataset.resize;
      delete item.dataset.enter;
      if (item === active) heights.set(item, item.offsetHeight);
    };
    const resize = (item: HTMLElement, from: number, to: number) => {
      clearTimer(item);
      heights.set(item, to);
      if (reduced.matches || Math.abs(from - to) < 1) return release(item);
      // Grow on the smooth spring, shrink on the exit spring. Clip while the box is shorter than its content.
      item.dataset.resize = to > from ? "grow" : "shrink";
      item.style.overflow = "clip";
      item.style.setProperty("overflow-clip-margin", "6px");
      item.style.height = `${from}px`;
      void item.offsetHeight;
      item.style.height = `${to}px`;
      timers.set(
        item,
        window.setTimeout(() => release(item), to > from ? 600 : 400),
      );
    };

    const swap = (previous: HTMLElement, next: HTMLElement) => {
      const forward = !!(previous.compareDocumentPosition(next) & Node.DOCUMENT_POSITION_FOLLOWING);
      form.dataset.direction = forward ? "forward" : "backward";

      // The leaving item: pin it over the slot at the slot width. Its fade and slide come from CSS.
      clearTimer(previous);
      delete previous.dataset.enter;
      previous.style.setProperty("--questionnaire-item-top", `${next.offsetTop}px`);
      previous.style.setProperty("--questionnaire-item-left", `${next.offsetLeft}px`);
      previous.style.setProperty("--questionnaire-item-width", `${next.offsetWidth}px`);
      const moving = previous.style.height !== "";
      const from = moving ? previous.getBoundingClientRect().height : (heights.get(previous) ?? previous.offsetHeight);
      if (moving) previous.style.height = `${from}px`;
      leaving.add(previous);
      timers.set(
        previous,
        window.setTimeout(() => {
          leaving.delete(previous);
          release(previous);
          for (const name of ["top", "left", "width"]) previous.style.removeProperty(`--questionnaire-item-${name}`);
        }, 400),
      );

      // The new item. One that was still leaving turns around from where it is. A fresh one starts off to the side.
      clearTimer(next);
      next.style.removeProperty("height");
      next.style.removeProperty("overflow");
      if (!leaving.has(next)) {
        next.style.transition = "none";
        next.style.opacity = "0";
        if (!reduced.matches) next.style.transform = `translateX(${forward ? ENTER_TRAVEL : -ENTER_TRAVEL}px)`;
        void next.offsetWidth;
        // A fresh question fades in just after the old one has mostly gone, so the two never read as one.
        next.dataset.enter = "";
        next.style.removeProperty("transition");
        next.style.removeProperty("opacity");
        next.style.removeProperty("transform");
      }
      leaving.delete(next);
      const to = next.offsetHeight;
      resize(next, from, to);
    };

    const observer = new MutationObserver(() => {
      const next = findActive();
      if (next !== active) {
        const previous = active;
        active = next;
        if (previous?.isConnected && next) swap(previous, next);
        else if (next) heights.set(next, next.offsetHeight);
        return;
      }
      // Same question, new content (an error appeared or cleared): move the slot height, do not snap it.
      if (!active) return;
      const moving = active.style.height !== "";
      const from = moving ? active.getBoundingClientRect().height : heights.get(active);
      if (from === undefined) return;
      if (moving) active.style.removeProperty("height");
      const to = active.offsetHeight;
      if (moving || Math.abs(from - to) >= 1) resize(active, from, to);
    });
    observer.observe(form, {
      attributes: true,
      attributeFilter: ["data-active", "hidden"],
      childList: true,
      subtree: true,
    });
    // Window and font changes re-wrap the question. Keep the settled height current.
    const sizes = new ResizeObserver(() => {
      if (active && active.style.height === "") heights.set(active, active.offsetHeight);
    });
    sizes.observe(form);
    return () => {
      observer.disconnect();
      sizes.disconnect();
      for (const item of timers.keys()) clearTimer(item);
    };
  }, [form]);
}

function Questionnaire({ className, ref, ...props }: React.ComponentProps<typeof QuestionnairePrimitive.Root>) {
  const [form, setForm] = React.useState<HTMLFormElement | null>(null);
  useQuestionMotion(form);
  const setRef = React.useCallback(
    (node: HTMLFormElement | null) => {
      setForm(node);
      if (typeof ref === "function") return ref(node);
      if (ref) ref.current = node;
    },
    [ref],
  );
  return (
    <QuestionnairePrimitive.Root
      data-slot="questionnaire"
      ref={setRef}
      className={cn("relative flex w-full min-w-0 flex-col gap-4 text-[14px]", className)}
      {...props}
    />
  );
}

function QuestionnaireProgress({
  children,
  className,
  render,
  ...props
}: React.ComponentProps<typeof QuestionnairePrimitive.Progress>) {
  return (
    <QuestionnairePrimitive.Progress
      data-slot="questionnaire-progress"
      className={cn("min-h-[1lh] w-fit font-mono text-[12px] leading-4 text-muted-foreground tabular-nums", className)}
      // Screen readers keep "Question 2 of 4" from aria-valuetext. The visible count is the short "2 of 4".
      render={
        render ??
        ((progressProps, state) => (
          <div {...progressProps}>{children ?? (state.total ? `${state.current} of ${state.total}` : null)}</div>
        ))
      }
      {...props}
    >
      {children}
    </QuestionnairePrimitive.Progress>
  );
}

function QuestionnaireItem({ className, ...props }: React.ComponentProps<typeof QuestionnairePrimitive.Item>) {
  return (
    <QuestionnairePrimitive.Item
      data-slot="questionnaire-item"
      className={cn("m-0 flex min-w-0 flex-col gap-3 border-0 p-0 outline-none", className)}
      {...props}
    />
  );
}

function QuestionnaireTitle({ className, ...props }: React.ComponentProps<typeof QuestionnairePrimitive.Title>) {
  return (
    <QuestionnairePrimitive.Title
      data-slot="questionnaire-title"
      className={cn(
        "mb-0.5 p-0 text-[14px] leading-5 font-semibold tracking-[-0.005em] text-pretty text-foreground [&:not(:has(~[data-slot=questionnaire-description]))]:mb-3",
        className,
      )}
      {...props}
    />
  );
}

function QuestionnaireDescription({
  className,
  ...props
}: React.ComponentProps<typeof QuestionnairePrimitive.Description>) {
  return (
    <QuestionnairePrimitive.Description
      data-slot="questionnaire-description"
      className={cn("text-[13px] leading-5 text-pretty text-muted-foreground", className)}
      {...props}
    />
  );
}

function QuestionnaireChoices({ className, ...props }: React.ComponentProps<typeof QuestionnairePrimitive.Choices>) {
  return (
    <QuestionnairePrimitive.Choices
      data-slot="questionnaire-choices"
      className={cn("group/questionnaire-choices grid min-w-0 gap-2", className)}
      {...props}
    />
  );
}

function QuestionnaireChoice({
  children,
  className,
  ...props
}: React.ComponentProps<typeof QuestionnairePrimitive.Choice>) {
  return (
    <QuestionnairePrimitive.Choice
      data-slot="questionnaire-choice"
      className={cn(
        "group/questionnaire-choice relative flex min-h-10 cursor-pointer items-start gap-3 rounded-md border border-input bg-background px-3 py-2.5 text-start text-[14px] leading-5 text-foreground transition-[background-color,border-color,box-shadow] duration-[var(--dur-quick)] outline-none select-none hover:bg-tint",
        "has-[>input:focus-visible]:border-ring has-[>input:focus-visible]:ring-2 has-[>input:focus-visible]:ring-ring has-[>input:focus-visible]:ring-offset-2 has-[>input:focus-visible]:ring-offset-background",
        "data-checked:border-link data-checked:bg-accent-soft/60 data-checked:hover:bg-accent-soft",
        "data-disabled:cursor-not-allowed data-disabled:opacity-65 data-disabled:hover:bg-background",
        className,
      )}
      {...props}
    >
      <QuestionnairePrimitive.ChoiceInput
        data-slot="questionnaire-choice-input"
        className="absolute inset-0 z-10 m-0 size-full cursor-pointer appearance-none rounded-[inherit] opacity-0 disabled:cursor-not-allowed"
      />
      <span
        aria-hidden="true"
        data-slot="questionnaire-choice-indicator"
        className="relative mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-[4px] border border-input bg-background text-background transition-[background-color,border-color] duration-[var(--dur-quick)] group-data-checked/questionnaire-choice:border-link group-data-checked/questionnaire-choice:bg-link group-data-[type=radio]/questionnaire-choice:rounded-full"
      >
        <IconCheck data-slot="questionnaire-choice-check" aria-hidden="true" className="size-3" stroke={3} />
      </span>
      <QuestionnairePrimitive.ChoiceLabel
        data-slot="questionnaire-choice-label"
        className="flex min-w-0 flex-1 flex-col gap-0.5"
      >
        {children}
      </QuestionnairePrimitive.ChoiceLabel>
      <QuestionnairePrimitive.ChoiceShortcut
        data-slot="questionnaire-choice-shortcut"
        className="pointer-events-none ms-auto inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-[4px] border border-input bg-muted px-1 font-mono text-[12px] leading-none text-muted-foreground"
      />
    </QuestionnairePrimitive.Choice>
  );
}

function QuestionnaireChoiceDescription({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="questionnaire-choice-description"
      className={cn("text-[13px] leading-[18px] text-muted-foreground", className)}
      {...props}
    />
  );
}

function QuestionnaireInput({ className, ...props }: React.ComponentProps<typeof QuestionnairePrimitive.Input>) {
  return (
    <div data-slot="questionnaire-input-wrapper" className="group/questionnaire-input relative w-full min-w-0">
      <QuestionnairePrimitive.Input
        data-slot="questionnaire-input"
        className={cn(
          "h-10 w-full min-w-0 rounded-md border border-input bg-background px-3 text-[14px] text-foreground caret-[var(--ink)] transition-[border-color,box-shadow] duration-[var(--dur-quick)] outline-none placeholder:text-muted-foreground",
          "focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          "disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground",
          "data-filled:border-link",
          "selection:bg-accent-soft selection:text-foreground",
          className,
        )}
        {...props}
      />
    </div>
  );
}

function QuestionnaireError({ className, ...props }: React.ComponentProps<typeof QuestionnairePrimitive.Error>) {
  return (
    <QuestionnairePrimitive.Error
      data-slot="questionnaire-error"
      className={cn("text-[12.5px] leading-[18px] text-destructive", className)}
      {...props}
    />
  );
}

function QuestionnaireActions({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="questionnaire-actions"
      className={cn("grid w-full grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2", className)}
      {...props}
    />
  );
}

type NavigationProps = Pick<React.ComponentProps<typeof Button>, "size" | "variant">;

function QuestionnairePrevious({
  children,
  className,
  size = "default",
  variant = "outline",
  ...props
}: React.ComponentProps<typeof QuestionnairePrimitive.Previous> & NavigationProps) {
  return (
    <QuestionnairePrimitive.Previous
      data-slot="questionnaire-previous"
      data-ui-button=""
      data-size={size}
      data-variant={variant}
      className={cn(buttonVariants({ size, variant }), "col-start-1 row-start-1 justify-self-start", className)}
      {...props}
    >
      {children ?? "Previous"}
    </QuestionnairePrimitive.Previous>
  );
}

function QuestionnaireSkip({
  children,
  className,
  size = "default",
  variant = "outline",
  ...props
}: React.ComponentProps<typeof QuestionnairePrimitive.Skip> & NavigationProps) {
  return (
    <QuestionnairePrimitive.Skip
      data-slot="questionnaire-skip"
      data-ui-button=""
      data-size={size}
      data-variant={variant}
      className={cn(buttonVariants({ size, variant }), "col-start-2 row-start-1 justify-self-end", className)}
      {...props}
    >
      {children ?? "Skip"}
    </QuestionnairePrimitive.Skip>
  );
}

function QuestionnaireNext({
  children,
  className,
  size = "default",
  variant = "default",
  ...props
}: React.ComponentProps<typeof QuestionnairePrimitive.Next> & NavigationProps) {
  return (
    <QuestionnairePrimitive.Next
      data-slot="questionnaire-next"
      data-ui-button=""
      data-size={size}
      data-variant={variant}
      className={cn(buttonVariants({ size, variant }), "col-start-3 row-start-1 justify-self-end", className)}
      {...props}
    >
      {children ?? "Next"}
    </QuestionnairePrimitive.Next>
  );
}

function QuestionnaireSubmit({
  children,
  className,
  size = "default",
  variant = "default",
  ...props
}: React.ComponentProps<typeof QuestionnairePrimitive.Submit> & NavigationProps) {
  return (
    <QuestionnairePrimitive.Submit
      data-slot="questionnaire-submit"
      data-ui-button=""
      data-size={size}
      data-variant={variant}
      className={cn(buttonVariants({ size, variant }), "col-start-3 row-start-1 justify-self-end", className)}
      {...props}
    >
      {children ?? "Submit"}
    </QuestionnairePrimitive.Submit>
  );
}

export {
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
};
