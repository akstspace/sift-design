import { type FormEvent, Fragment, useEffect, useRef, useState } from "react";
import {
  IconAlertTriangle,
  IconArrowUp,
  IconBook2,
  IconChevronDown,
  IconCircleCheck,
  IconFileText,
  IconPaperclip,
  IconPlus,
  IconSearch,
} from "@tabler/icons-react";
import { Button } from "@sift-design/ui/button";
import { Kbd, KbdGroup } from "@sift-design/ui/kbd";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupTextarea } from "@sift-design/ui/input-group";
import {
  Context,
  ContextTrigger,
  ContextContent,
  ContextContentHeader,
  ContextContentBody,
  ContextContentFooter,
  ContextInputUsage,
  ContextOutputUsage,
  ContextReasoningUsage,
  ContextCacheUsage,
  type ContextUsage,
} from "@sift-design/ui/ai/context";
import {
  ModelSelector,
  ModelSelectorTrigger,
  ModelSelectorContent,
  ModelSelectorInput,
  ModelSelectorList,
  ModelSelectorEmpty,
  ModelSelectorGroup,
  ModelSelectorItem,
  ModelSelectorName,
  ModelSelectorLogo,
  ModelSelectorSeparator,
} from "@sift-design/ui/ai/model-selector";
import {
  OpenIn,
  OpenInTrigger,
  OpenInContent,
  OpenInLabel,
  OpenInSeparator,
  OpenInDestination,
} from "@sift-design/ui/ai/open-in-chat";
import { SpecimenItem } from "../../frame";

const providers = ["Meadowlark", "Quarry", "Tidewater"] as const;
const models = [
  { id: "meadowlark-3", provider: "Meadowlark", name: "Meadowlark 3", detail: "Detailed planning", window: 128_000 },
  {
    id: "meadowlark-3-mini",
    provider: "Meadowlark",
    name: "Meadowlark 3 Mini",
    detail: "Everyday questions",
    window: 64_000,
  },
  { id: "quarry-large", provider: "Quarry", name: "Quarry Large", detail: "Long growing records", window: 200_000 },
  { id: "quarry-swift", provider: "Quarry", name: "Quarry Swift", detail: "Quick task updates", window: 64_000 },
  { id: "tidewater-2", provider: "Tidewater", name: "Tidewater 2", detail: "Research and summaries", window: 128_000 },
];
const efforts = [
  { id: "low", name: "Low", detail: "Quick answers" },
  { id: "medium", name: "Medium", detail: "Balanced" },
  { id: "high", name: "High", detail: "Careful plans" },
];
const tokens = (value: number) => new Intl.NumberFormat("en-US").format(value);
const question = "Which seedlings need less water before the Fernbrook plant sale?";

/* Token counts after each batch of growing records. The demo opens on the second step. */
const levels = [0, 15_360, 61_440, 89_600, 117_760];
const limit = 128_000;
const usageFor = (used: number): ContextUsage => {
  const input = Math.round(used * 0.82);
  const output = used - input;
  const cached = Math.round(input * 0.25);
  const reasoning = Math.round(output * 0.4);
  return {
    inputTokens: input,
    outputTokens: output,
    totalTokens: used,
    inputTokenDetails: { noCacheTokens: input - cached, cacheReadTokens: cached, cacheWriteTokens: 0 },
    outputTokenDetails: { textTokens: output - reasoning, reasoningTokens: reasoning },
  };
};

function ContextDemo() {
  const [level, setLevel] = useState(2);
  const controls = useRef<HTMLDivElement>(null);
  const used = levels[level];
  const warning = used / limit >= 0.9;
  // The demo buttons change usage, so pressing them keeps a pinned card open.
  const keepOpen = (event: { target: EventTarget | null; preventDefault: () => void }) => {
    if (event.target instanceof Node && controls.current?.contains(event.target)) event.preventDefault();
  };
  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex items-center justify-between gap-3 border-y py-3">
        <div className="min-w-0">
          <p className="truncate text-[14px] font-semibold tracking-[-0.01em]">Plant sale watering plan</p>
          <p className="truncate text-[12px] text-muted-foreground">
            Meadowlark 3 · <span className="font-mono tabular-nums">{tokens(limit)}</span>-token window
          </p>
        </div>
        <Context
          usedTokens={used}
          maxTokens={limit}
          usage={usageFor(used)}
          modelId="meadowlark-3"
          pricing={{ input: 2, output: 8, cachedInput: 0.5 }}
        >
          <ContextTrigger />
          <ContextContent align="end" onPointerDownOutside={keepOpen} onFocusOutside={keepOpen}>
            <ContextContentHeader />
            <ContextContentBody>
              <ContextInputUsage />
              <ContextCacheUsage />
              <ContextOutputUsage />
              <ContextReasoningUsage />
            </ContextContentBody>
            <ContextContentFooter />
          </ContextContent>
        </Context>
      </div>
      <div role="status" className="flex items-start gap-2 text-[13px]">
        {warning ? (
          <IconAlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0 text-warn" />
        ) : (
          <IconCircleCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-good" />
        )}
        <p>
          {used === 0 ? (
            "New conversation. Nothing is in the context window yet."
          ) : warning ? (
            <>
              Near the limit. Start a new conversation before you add more records.{" "}
              <span className="text-muted-foreground">
                <span className="font-mono tabular-nums">{tokens(limit - used)}</span> tokens left.
              </span>
            </>
          ) : (
            <>
              Space available.{" "}
              <span className="text-muted-foreground">
                <span className="font-mono tabular-nums">{tokens(limit - used)}</span> tokens left.
              </span>
            </>
          )}
        </p>
      </div>
      <div ref={controls} className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" disabled={level === levels.length - 1} onClick={() => setLevel(level + 1)}>
          <IconPlus aria-hidden />
          Add growing records
        </Button>
        <Button size="sm" variant="ghost" disabled={level === 0} onClick={() => setLevel(0)}>
          Start new conversation
        </Button>
      </div>
      <p className="text-[12px] text-muted-foreground">
        Hover or focus the meter to preview token counts. Select it to keep the card open while you add records.
      </p>
    </div>
  );
}

function ModelDemo() {
  const [model, setModel] = useState(models[0].id);
  const [effort, setEffort] = useState("medium");
  const [searchOpen, setSearchOpen] = useState(false);
  const [draft, setDraft] = useState("Draft a watering plan for bench 4 before Saturday.");
  const [sent, setSent] = useState<string | null>(null);
  const current = models.find((item) => item.id === model) ?? models[0];
  const currentEffort = efforts.find((item) => item.id === effort) ?? efforts[1];
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((value) => !value);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);
  const send = (event: FormEvent) => {
    event.preventDefault();
    if (!draft.trim()) return;
    setSent(draft.trim());
    setDraft("");
  };
  return (
    <div className="flex w-full flex-col gap-4">
      <form onSubmit={send}>
        <InputGroup className="rounded-xl">
          <InputGroupTextarea
            aria-label="Message the Larkspur assistant"
            placeholder="Ask about the greenhouse"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
            className="min-h-16 px-3"
          />
          <InputGroupAddon align="block-end" className="gap-1.5">
            <InputGroupButton size="icon-sm" variant="outline" className="rounded-full" aria-label="Attach a file">
              <IconPaperclip aria-hidden />
            </InputGroupButton>
            <ModelSelector>
              <ModelSelectorTrigger asChild>
                <InputGroupButton size="sm" variant="ghost" className="ml-auto min-w-0 gap-1.5 px-2">
                  <ModelSelectorLogo provider={current.provider} className="size-5 text-[12px]" />
                  <ModelSelectorName className="max-w-[9.5rem] text-[13px] text-foreground">
                    {current.name}
                  </ModelSelectorName>
                  <IconChevronDown aria-hidden className="text-muted-foreground" />
                </InputGroupButton>
              </ModelSelectorTrigger>
              <ModelSelectorContent align="end" className="w-64">
                <ModelSelectorList value={model} onValueChange={setModel}>
                  {providers.map((provider, index) => (
                    <Fragment key={provider}>
                      {index > 0 && <ModelSelectorSeparator />}
                      <ModelSelectorGroup heading={provider}>
                        {models
                          .filter((item) => item.provider === provider)
                          .map((item) => (
                            <ModelSelectorItem key={item.id} value={item.id}>
                              <ModelSelectorLogo provider={item.provider} className="size-5 text-[12px]" />
                              <ModelSelectorName>{item.name}</ModelSelectorName>
                              <span className="font-mono text-[12px] text-muted-foreground tabular-nums">
                                {item.window / 1000}k
                              </span>
                            </ModelSelectorItem>
                          ))}
                      </ModelSelectorGroup>
                    </Fragment>
                  ))}
                </ModelSelectorList>
              </ModelSelectorContent>
            </ModelSelector>
            <ModelSelector>
              <ModelSelectorTrigger asChild>
                <InputGroupButton size="sm" variant="ghost" className="gap-1.5 px-2">
                  {/* The name is the visible text, "Effort Medium". Narrow screens keep "Effort" for screen readers. */}
                  <span className="text-muted-foreground max-sm:sr-only">Effort</span>{" "}
                  <span className="text-foreground">{currentEffort.name}</span>
                  <IconChevronDown aria-hidden className="text-muted-foreground" />
                </InputGroupButton>
              </ModelSelectorTrigger>
              <ModelSelectorContent align="end" title="Effort" className="w-48">
                <ModelSelectorGroup heading="How hard it thinks">
                  <ModelSelectorList value={effort} onValueChange={setEffort}>
                    {efforts.map((item) => (
                      <ModelSelectorItem key={item.id} value={item.id}>
                        <ModelSelectorName>{item.name}</ModelSelectorName>
                        <span className="text-[12px] text-muted-foreground">{item.detail}</span>
                      </ModelSelectorItem>
                    ))}
                  </ModelSelectorList>
                </ModelSelectorGroup>
              </ModelSelectorContent>
            </ModelSelector>
            <InputGroupButton
              type="submit"
              size="icon-sm"
              variant="default"
              className="rounded-full"
              aria-label="Send message"
              disabled={!draft.trim()}
            >
              <IconArrowUp aria-hidden />
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      </form>
      <p role="status" className="text-[13px] text-muted-foreground">
        {sent ? (
          <>
            Sent to <span className="text-foreground">{current.name}</span> with {currentEffort.name.toLowerCase()}{" "}
            effort. The demo does not run a model.
          </>
        ) : (
          <>
            <span className="text-foreground">{current.name}</span> with {currentEffort.name.toLowerCase()} effort.
            Context window: <span className="font-mono tabular-nums">{tokens(current.window)}</span> tokens.
          </>
        )}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <ModelSelector open={searchOpen} onOpenChange={setSearchOpen}>
          <ModelSelectorTrigger asChild>
            <Button size="sm" variant="outline" aria-keyshortcuts="Control+K Meta+K">
              <IconSearch aria-hidden />
              Search all models
              <KbdGroup className="ml-1">
                <Kbd>Ctrl</Kbd>
                <Kbd>K</Kbd>
              </KbdGroup>
            </Button>
          </ModelSelectorTrigger>
          <ModelSelectorContent title="Search models">
            <ModelSelectorInput placeholder="Search models or providers" aria-label="Search models or providers" />
            <ModelSelectorList value={model} onValueChange={setModel}>
              <ModelSelectorEmpty>No models match. Try a provider name.</ModelSelectorEmpty>
              {providers.map((provider, index) => (
                <div key={provider}>
                  {index > 0 && <ModelSelectorSeparator />}
                  <ModelSelectorGroup heading={provider}>
                    {models
                      .filter((item) => item.provider === provider)
                      .map((item) => (
                        <ModelSelectorItem
                          key={item.id}
                          value={item.id}
                          keywords={[item.provider, item.name, item.detail]}
                          onSelect={() => setSearchOpen(false)}
                          className="min-h-14 gap-3 px-3 py-2"
                        >
                          <ModelSelectorLogo provider={item.provider} />
                          <ModelSelectorName>
                            <span className="block text-[13px] font-medium">{item.name}</span>
                            <span className="block text-[12px] text-muted-foreground">{item.detail}</span>
                          </ModelSelectorName>
                          <span className="font-mono text-[12px] text-muted-foreground tabular-nums">
                            {tokens(item.window)}
                          </span>
                        </ModelSelectorItem>
                      ))}
                  </ModelSelectorGroup>
                </div>
              ))}
            </ModelSelectorList>
          </ModelSelectorContent>
        </ModelSelector>
      </div>
    </div>
  );
}

function OpenInDemo() {
  return (
    <div className="w-full space-y-5">
      <div className="text-[12px] text-muted-foreground">Share a greenhouse question</div>
      <p className="max-w-lg text-sm leading-relaxed font-semibold tracking-[-0.01em]">{question}</p>
      <p className="text-[13px] text-muted-foreground">
        Choose a destination to continue with the same question. Each link opens in a new tab.
      </p>
      <OpenIn query={question}>
        <OpenInTrigger />
        <OpenInContent>
          <OpenInLabel>Continue with this question</OpenInLabel>
          <OpenInSeparator />
          <OpenInDestination
            title="Larkspur Notes"
            href={(query) => `https://larkspur.example/notes?${new URLSearchParams({ q: query })}`}
            icon={<IconFileText />}
          />
          <OpenInDestination
            title="Fernbrook Wiki"
            href={(query) => `https://larkspur.example/wiki?${new URLSearchParams({ q: query })}`}
            icon={<IconBook2 />}
          />
        </OpenInContent>
      </OpenIn>
      <p className="text-[12px] text-muted-foreground">
        Example links only. No question is sent until you open a destination.
      </p>
    </div>
  );
}

export default function ContextExamples() {
  return (
    <>
      <SpecimenItem
        name="Context"
        note="Show how much of the context window a conversation uses. The ring, the number and the bar move on a spring when usage changes."
      >
        <ContextDemo />
      </SpecimenItem>
      <SpecimenItem
        name="Model selector"
        note="Pick the model and how hard it thinks from two menus in the composer. Each menu grows from its trigger; search opens a dialog."
      >
        <ModelDemo />
      </SpecimenItem>
      <SpecimenItem
        name="Open in chat"
        note="Continue a question in another destination. The menu opens from its trigger."
      >
        <OpenInDemo />
      </SpecimenItem>
    </>
  );
}
