import { type ReactNode, useId, useRef, useState } from "react";
import { IconCheck, IconMail, IconMailOff } from "@tabler/icons-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { duration, leave, spring } from "@sift-design/tokens/motion";
import { Button } from "@sift-design/ui/button";
import { ItemMedia } from "@sift-design/ui/item";
import { QuestionnaireChoiceDescription } from "@sift-design/ui/questionnaire";
import {
  Confirmation,
  ConfirmationAccepted,
  ConfirmationAction,
  ConfirmationActions,
  ConfirmationRejected,
  ConfirmationRequest,
  ConfirmationTitle,
} from "@sift-design/ui/ai/confirmation";
import {
  Question,
  QuestionActions,
  QuestionDescription,
  QuestionInput,
  QuestionOption,
  QuestionOptions,
  QuestionPrompt,
  QuestionSubmit,
  type QuestionValue,
} from "@sift-design/ui/ai/question";
import { Checkpoint, CheckpointIcon, CheckpointTrigger } from "@sift-design/ui/ai/checkpoint";
import { Message, MessageContent } from "@sift-design/ui/ai/message";
import { SpecimenItem } from "../../frame";

/** Quiet state controls below a demo: a status line and a ghost button that keeps its space while hidden. */
function Controls({ status, children }: { status: ReactNode; children?: ReactNode }) {
  return (
    <div className="box-content flex min-h-7 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t pt-3">
      <p aria-live="polite" className="text-[12.5px] text-muted-foreground">
        {status}
      </p>
      {children}
    </div>
  );
}

function ApprovalDemo() {
  const [decision, setDecision] = useState<boolean>();
  const reset = useRef<HTMLButtonElement>(null);
  const approve = useRef<HTMLButtonElement>(null);
  const decide = (approved: boolean) => {
    setDecision(approved);
    // The actions leave with the prompt. Keep focus on a control that stays.
    requestAnimationFrame(() => reset.current?.focus());
  };
  return (
    <div className="flex w-full flex-col gap-4">
      <Message from="assistant">
        <MessageContent>
          The confirmation for the 40-tray order is ready. I need your approval before I send it.
        </MessageContent>
      </Message>
      <Confirmation
        approval={{ id: "order-1048", approved: decision }}
        state={decision === undefined ? "approval-requested" : "approval-responded"}
      >
        <ConfirmationRequest>
          <ItemMedia variant="icon">
            <IconMail aria-hidden="true" />
          </ItemMedia>
        </ConfirmationRequest>
        <ConfirmationAccepted>
          <ItemMedia variant="icon" className="text-good">
            <IconCheck aria-hidden="true" />
          </ItemMedia>
        </ConfirmationAccepted>
        <ConfirmationRejected>
          <ItemMedia variant="icon">
            <IconMailOff aria-hidden="true" />
          </ItemMedia>
        </ConfirmationRejected>
        <ConfirmationTitle>
          <ConfirmationRequest>
            Send the order confirmation to Hollins Florist?
            <span className="block text-[13px] font-normal text-muted-foreground">
              It confirms 40 lavender trays for collection on Friday.
            </span>
          </ConfirmationRequest>
          <ConfirmationAccepted>
            Jane Doe approved sending the order confirmation to Hollins Florist.
            <span className="block text-[13px] font-normal text-muted-foreground">
              Approved at <span className="font-mono">10:42</span>. This example sends no email.
            </span>
          </ConfirmationAccepted>
          <ConfirmationRejected>
            Jane Doe denied sending the order confirmation to Hollins Florist.
            <span className="block text-[13px] font-normal text-muted-foreground">
              The draft is unchanged. No email was sent.
            </span>
          </ConfirmationRejected>
        </ConfirmationTitle>
        <ConfirmationActions>
          <ConfirmationAction variant="outline" onClick={() => decide(false)}>
            Deny
          </ConfirmationAction>
          <ConfirmationAction ref={approve} onClick={() => decide(true)}>
            Approve
          </ConfirmationAction>
        </ConfirmationActions>
      </Confirmation>
      <Controls
        status={
          <>
            Order <span className="font-mono">ORD-1048</span>. The approval covers this email only.
          </>
        }
      >
        <Button
          ref={reset}
          type="button"
          variant="ghost"
          size="sm"
          className={decision === undefined ? "invisible" : undefined}
          onClick={() => {
            setDecision(undefined);
            requestAnimationFrame(() => approve.current?.focus());
          }}
        >
          Ask again
        </Button>
      </Controls>
    </div>
  );
}

const benches = [
  { value: "Bench 2", note: "Morning sun" },
  { value: "Bench 4", note: "Full sun, next to the peppers" },
  { value: "Bench 6", note: "Near collection" },
];

function QuestionDemo() {
  const [multiple, setMultiple] = useState(false);
  const [value, setValue] = useState<QuestionValue>({ selectedValues: [], text: "" });
  const [submitted, setSubmitted] = useState(false);
  const inputId = useId();
  return (
    <div className="flex w-full flex-col gap-4">
      <Message from="assistant">
        <MessageContent>The 120 lavender plugs are potted on. Where should they go?</MessageContent>
      </Message>
      <Question
        value={value}
        onValueChange={setValue}
        submitted={submitted}
        onSubmittedChange={setSubmitted}
        selectionMode={multiple ? "multiple" : "single"}
        summary={(response) => [response.selectedValues.join(", "), response.text].filter(Boolean).join(" · ")}
      >
        <div>
          <QuestionPrompt>
            {multiple ? "Which benches can take the lavender?" : "Which bench should the lavender go on?"}
          </QuestionPrompt>
          <QuestionDescription>
            {multiple ? "Choose every bench with room." : "Choose one bench, or write another place below."}
          </QuestionDescription>
        </div>
        <QuestionOptions>
          {benches.map((bench) => (
            <QuestionOption key={bench.value} value={bench.value}>
              {bench.value}
              <QuestionnaireChoiceDescription>{bench.note}</QuestionnaireChoiceDescription>
            </QuestionOption>
          ))}
        </QuestionOptions>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={inputId} className="text-[13px] font-medium">
            Another place or a note
          </label>
          <QuestionInput id={inputId} placeholder="For example, the west propagation bench" rows={2} />
        </div>
        <QuestionActions>
          <QuestionSubmit>Send answer</QuestionSubmit>
        </QuestionActions>
      </Question>
      <Controls status={multiple ? "Several answers allowed." : "One answer. Choose it again to clear it."}>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          aria-pressed={multiple}
          onClick={() => {
            setMultiple(!multiple);
            setValue({ selectedValues: [], text: "" });
            setSubmitted(false);
          }}
        >
          Allow several benches
        </Button>
      </Controls>
    </div>
  );
}

const later = [
  { id: "person", from: "user" as const, text: "Move them to bench 6 instead." },
  {
    id: "assistant",
    from: "assistant" as const,
    text: "I moved the lavender task to bench 6. The collection team can reach it there.",
  },
];

/** A person's line is a chat pill; the assistant answers in plain prose, as in the chat. */
function Line({ from, children }: { from: "user" | "assistant"; children: string }) {
  return (
    <Message from={from}>
      <MessageContent>{children}</MessageContent>
    </Message>
  );
}

function CheckpointDemo() {
  const [restored, setRestored] = useState(false);
  const reduced = useReducedMotion();
  const replay = useRef<HTMLButtonElement>(null);
  const restore = useRef<HTMLButtonElement>(null);
  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-col gap-4">
        <Line from="user">Put the lavender on bench 4.</Line>
        <Line from="assistant">The lavender task now points to bench 4.</Line>
      </div>
      <Checkpoint>
        <CheckpointIcon />
        <span>Lavender on bench 4</span>
        {/* The button stays in place, so the label does not move. Nothing follows a restored turn. */}
        <CheckpointTrigger
          ref={restore}
          aria-label="Restore to lavender on bench 4"
          tooltip="Keeps this turn and removes the two later messages."
          disabled={restored}
          onClick={() => {
            setRestored(true);
            requestAnimationFrame(() => replay.current?.focus());
          }}
        >
          Restore
        </CheckpointTrigger>
      </Checkpoint>
      <AnimatePresence initial={false}>
        {!restored &&
          later.map((message) => (
            <motion.div
              key={message.id}
              // Each message leaves with its share of the gap, so the space closes in one movement.
              className="-mt-4 overflow-clip pt-4"
              initial={{ opacity: 0, height: reduced ? "auto" : 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{
                opacity: 0,
                height: reduced ? "auto" : 0,
                transition: {
                  ...(reduced ? { duration: duration.instant } : spring.exit),
                  opacity: { duration: duration.instant, ease: leave },
                },
              }}
              transition={
                reduced ? { duration: duration.quick } : { ...spring.smooth, opacity: { duration: duration.quick } }
              }
            >
              <Line from={message.from}>{message.text}</Line>
            </motion.div>
          ))}
      </AnimatePresence>
      <Controls
        status={
          restored
            ? "Restored to lavender on bench 4. The two later messages were removed."
            : "Restore keeps the marked turn and removes every message after it."
        }
      >
        <Button
          ref={replay}
          type="button"
          variant="ghost"
          size="sm"
          className={restored ? undefined : "invisible"}
          onClick={(event) => {
            setRestored(false);
            // From the keyboard, focus returns to Restore. A pointer click does not open its tooltip.
            if (event.detail === 0) requestAnimationFrame(() => restore.current?.focus());
          }}
        >
          Replay conversation
        </Button>
      </Controls>
    </div>
  );
}

export default function ConfirmationExamples() {
  return (
    <>
      <SpecimenItem
        name="Confirmation"
        note="Ask before a tool does something that matters. The answer replaces the prompt in place and names who decided; the box height moves with it."
      >
        <ApprovalDemo />
      </SpecimenItem>
      <SpecimenItem
        name="Question"
        note="Ask for a choice or a written answer, on the kit Questionnaire. The mark fills as you choose; sending swaps the question for a short summary."
      >
        <QuestionDemo />
      </SpecimenItem>
      <SpecimenItem
        name="Checkpoint"
        note="Mark a turn the conversation can return to. Restore fades out the later messages, then the space closes."
      >
        <CheckpointDemo />
      </SpecimenItem>
    </>
  );
}
