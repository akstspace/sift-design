import type {
  ChangeEvent,
  ComponentProps,
  FormEvent,
  HTMLAttributes,
  KeyboardEvent,
  MouseEvent,
  ReactNode,
} from "react";
import { Button } from "@sift-design/ui/button";
import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoices,
  QuestionnaireDescription,
  QuestionnaireItem,
  QuestionnaireSubmit,
  QuestionnaireTitle,
} from "@sift-design/ui/questionnaire";
import { Textarea } from "@sift-design/ui/textarea";
import { IconCircleCheck } from "@tabler/icons-react";
import { cn } from "cn";
import { AnimatePresence, animate, motion, useReducedMotion } from "motion/react";
import { duration, leave, spring } from "@sift-design/tokens/motion";
import {
  createContext,
  useCallback,
  useContext,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type Ref,
} from "react";

export interface QuestionValue {
  selectedValues: readonly string[];
  text: string;
}
export interface QuestionResponse {
  selectedValues: readonly string[];
  text?: string;
}
type SelectionMode = "multiple" | "single";
interface QuestionContextValue {
  disabled: boolean;
  pending: boolean;
  selectedValues: readonly string[];
  selectionMode: SelectionMode;
  setText: (text: string) => void;
  text: string;
  toggleValue: (value: string) => void;
  promptId: string;
  registerPrompt: () => () => void;
}
const QuestionContext = createContext<QuestionContextValue | null>(null);
const useQuestion = () => {
  const context = useContext(QuestionContext);
  if (!context) throw new Error("Question components must be used within Question");
  return context;
};

export type QuestionProps = Omit<ComponentProps<"form">, "defaultValue" | "onSubmit" | "value"> & {
  defaultValue?: QuestionValue;
  disabled?: boolean;
  onSubmit?: (response: QuestionResponse, event: FormEvent<HTMLFormElement>) => void | Promise<void>;
  onValueChange?: (value: QuestionValue) => void;
  selectionMode?: SelectionMode;
  value?: QuestionValue;
  /** Control the answer summary, or let the form show it after a successful submission. */
  submitted?: boolean;
  onSubmittedChange?: (submitted: boolean) => void;
  summary?: ReactNode | ((response: QuestionResponse) => ReactNode);
};
const EMPTY_VALUE: QuestionValue = { selectedValues: [], text: "" };
const getSelectedValues = (current: readonly string[], option: string, mode: SelectionMode): readonly string[] => {
  if (mode === "single") return current.includes(option) ? [] : [option];
  return current.includes(option) ? current.filter((item) => item !== option) : [...current, option];
};
const assignRef = <T,>(ref: Ref<T> | undefined, node: T | null) => {
  if (typeof ref === "function") ref(node);
  else if (ref) ref.current = node;
};

/** Moves the height of a box when its content swaps (`key` changes), so the panel never jumps. Otherwise auto. */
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

/**
 * One question on the kit Questionnaire: a form with a single item. Question keeps its own value, so the
 * free text in QuestionInput counts as an answer and a click on the chosen option clears it, as before.
 */
export const Question = ({
  children,
  className,
  defaultValue = EMPTY_VALUE,
  disabled = false,
  onSubmit,
  onValueChange,
  selectionMode = "single",
  value: controlledValue,
  submitted: controlledSubmitted,
  onSubmittedChange,
  summary,
  onKeyDownCapture,
  ref,
  ...props
}: QuestionProps) => {
  const [internalValue, setInternalValue] = useState(defaultValue);
  const [internalSubmitted, setInternalSubmitted] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [prompts, setPrompts] = useState(0);
  const submitting = useRef(false);
  const submitted = controlledSubmitted ?? internalSubmitted;
  const value = controlledValue ?? internalValue;
  const promptId = useId();
  const itemName = useId();
  const panel = useSwapHeight(submitted);
  const editButton = useRef<HTMLButtonElement>(null);
  const form = useRef<HTMLFormElement | null>(null);
  const setSubmitted = (next: boolean) => {
    if (controlledSubmitted === undefined) setInternalSubmitted(next);
    onSubmittedChange?.(next);
  };
  const setValue = useCallback(
    (next: QuestionValue) => {
      if (controlledValue === undefined) setInternalValue(next);
      onValueChange?.(next);
    },
    [controlledValue, onValueChange],
  );
  const setText = useCallback((text: string) => setValue({ ...value, text }), [setValue, value]);
  const toggleValue = useCallback(
    (option: string) => {
      setValue({ ...value, selectedValues: getSelectedValues(value.selectedValues, option, selectionMode) });
    },
    [selectionMode, setValue, value],
  );
  const registerPrompt = useCallback(() => {
    setPrompts((count) => count + 1);
    return () => setPrompts((count) => count - 1);
  }, []);
  const contextValue = useMemo(
    () => ({
      disabled: disabled || pending,
      pending,
      selectedValues: value.selectedValues,
      selectionMode,
      setText,
      text: value.text,
      toggleValue,
      promptId,
      registerPrompt,
    }),
    [disabled, pending, selectionMode, setText, toggleValue, value, promptId, registerPrompt],
  );
  const response: QuestionResponse = { selectedValues: value.selectedValues, text: value.text.trim() || undefined };
  // Question validates its own answer (an option or text), so it handles submit before the Questionnaire does.
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (disabled || submitting.current || submitted || (!response.selectedValues.length && !response.text)) return;
    submitting.current = true;
    setPending(true);
    setError("");
    try {
      await onSubmit?.(response, event);
      const hadFocus = form.current?.contains(document.activeElement);
      setSubmitted(true);
      if (hadFocus) requestAnimationFrame(() => editButton.current?.focus());
    } catch {
      setError("The answer could not be submitted. Try again.");
    } finally {
      submitting.current = false;
      setPending(false);
    }
  };
  // Command or Control with Enter sends the answer from anywhere, the text included.
  const handleKeyDown = (event: KeyboardEvent<HTMLFormElement>) => {
    onKeyDownCapture?.(event);
    if (event.defaultPrevented || event.key !== "Enter" || !(event.metaKey || event.ctrlKey)) return;
    event.preventDefault();
    form.current?.requestSubmit();
  };
  return (
    <QuestionContext.Provider value={contextValue}>
      <Questionnaire
        ref={(node: HTMLFormElement | null) => {
          form.current = node;
          assignRef(ref, node);
        }}
        data-slot="question"
        data-state={submitted ? "submitted" : "open"}
        className={cn("gap-0 rounded-lg border bg-card p-4", className)}
        onSubmitCapture={handleSubmit}
        onKeyDownCapture={handleKeyDown}
        {...props}
      >
        <div ref={panel} className="relative">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.div
              key={submitted ? "summary" : "options"}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, pointerEvents: "none", transition: { duration: duration.instant, ease: leave } }}
              transition={{ duration: duration.quick, ease: "linear", delay: 0.06 }}
            >
              {submitted ? (
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div role="status" className="flex min-w-0 flex-1 items-start gap-2">
                    <IconCircleCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-good" />
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-[12.5px] text-muted-foreground">Answer sent</p>
                      <div className="text-[14px] font-medium break-words">
                        {typeof summary === "function"
                          ? summary(response)
                          : (summary ?? [...response.selectedValues, response.text].filter(Boolean).join(" · "))}
                      </div>
                    </div>
                  </div>
                  <Button
                    ref={editButton}
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={disabled}
                    onClick={() => {
                      setSubmitted(false);
                      requestAnimationFrame(() => {
                        const options = "[data-question-option]:not([data-disabled]) input";
                        const target =
                          form.current?.querySelector<HTMLInputElement>(`${options}:checked`) ??
                          form.current?.querySelector<HTMLInputElement>(options);
                        target?.focus();
                      });
                    }}
                  >
                    Change answer
                  </Button>
                </div>
              ) : (
                <QuestionnaireItem
                  name={itemName}
                  multiple={selectionMode === "multiple"}
                  aria-labelledby={prompts > 0 ? promptId : undefined}
                  className="gap-4"
                >
                  {children}
                  {error && (
                    <p role="alert" className="text-[12.5px] text-destructive">
                      {error}
                    </p>
                  )}
                </QuestionnaireItem>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </Questionnaire>
    </QuestionContext.Provider>
  );
};

export type QuestionPromptProps = HTMLAttributes<HTMLParagraphElement>;
export const QuestionPrompt = ({ className, ...props }: QuestionPromptProps) => {
  const { promptId, registerPrompt } = useQuestion();
  useLayoutEffect(registerPrompt, [registerPrompt]);
  return (
    <QuestionnaireTitle
      id={promptId}
      render={<p />}
      data-slot="question-prompt"
      className={cn("mb-0 [&:not(:has(~[data-slot=questionnaire-description]))]:mb-0", className)}
      {...props}
    />
  );
};

export type QuestionDescriptionProps = HTMLAttributes<HTMLParagraphElement>;
export const QuestionDescription = ({ className, ...props }: QuestionDescriptionProps) => (
  <QuestionnaireDescription data-slot="question-description" className={className} {...props} />
);

export type QuestionOptionsProps = HTMLAttributes<HTMLDivElement>;
export const QuestionOptions = ({ className, ...props }: QuestionOptionsProps) => (
  <QuestionnaireChoices data-slot="question-options" className={className} {...props} />
);

export type QuestionOptionProps = Omit<ComponentProps<typeof Button>, "value"> & { value: string };
/** A Questionnaire choice row. Button-only props (`variant`, `size`, `asChild`, `loading`) are accepted and ignored. */
export const QuestionOption = ({
  children,
  className,
  disabled,
  onClick,
  value,
  variant: _variant,
  size: _size,
  asChild: _asChild,
  loading: _loading,
  type: _type,
  ref: _ref,
  ...props
}: QuestionOptionProps) => {
  const question = useQuestion();
  const selected = question.selectedValues.includes(value);
  const multiple = question.selectionMode === "multiple";
  return (
    <QuestionnaireChoice
      {...(props as Omit<ComponentProps<typeof QuestionnaireChoice>, "value">)}
      value={value}
      checked={selected}
      disabled={question.disabled || disabled}
      data-question-option=""
      data-state={selected ? "checked" : "unchecked"}
      className={className}
      onChange={() => question.toggleValue(value)}
      onClick={(event: MouseEvent<HTMLLabelElement>) => {
        onClick?.(event as unknown as MouseEvent<HTMLButtonElement>);
        // A second click on the chosen option clears it, as the earlier pill buttons did.
        if (!event.defaultPrevented && !multiple && selected) question.toggleValue(value);
      }}
    >
      {children ?? value}
    </QuestionnaireChoice>
  );
};

export type QuestionInputProps = Omit<ComponentProps<typeof Textarea>, "defaultValue" | "value">;
export const QuestionInput = ({ className, disabled, onChange, ...props }: QuestionInputProps) => {
  const question = useQuestion();
  const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    question.setText(event.currentTarget.value);
    onChange?.(event);
  };
  return (
    <Textarea
      data-slot="question-input"
      className={cn(
        "min-h-20 rounded-md border-input bg-background px-3 py-2.5 text-[14px] leading-5 data-[filled]:border-link",
        className,
      )}
      data-filled={question.text.trim() ? "" : undefined}
      disabled={question.disabled || disabled}
      onChange={handleChange}
      value={question.text}
      {...props}
    />
  );
};

export type QuestionActionsProps = HTMLAttributes<HTMLDivElement>;
export const QuestionActions = ({ className, ...props }: QuestionActionsProps) => (
  <QuestionnaireActions
    data-slot="question-actions"
    className={cn("flex items-center justify-end gap-2", className)}
    {...props}
  />
);

export type QuestionSubmitProps = ComponentProps<typeof Button> & { children?: ReactNode };
export const QuestionSubmit = ({
  children = "Submit",
  disabled,
  loading,
  asChild: _asChild,
  variant = "default",
  size = "default",
  ref,
  ...props
}: QuestionSubmitProps) => {
  const question = useQuestion();
  const hasResponse = question.selectedValues.length > 0 || question.text.trim().length > 0;
  return (
    <QuestionnaireSubmit
      ref={ref}
      variant={variant}
      size={size}
      render={<Button variant={variant} size={size} loading={question.pending || loading} />}
      disabled={question.disabled || disabled || !hasResponse}
      {...props}
    >
      {children}
    </QuestionnaireSubmit>
  );
};
