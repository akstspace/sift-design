import { Button } from "@sift-design/ui/button";
import { CodeBlock, CodeBlockContent } from "@sift-design/ui/code-block";
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@sift-design/ui/trace";
import { IconTerminal2 as TerminalIcon, IconTrash as Trash2Icon } from "@tabler/icons-react";
import { cn } from "cn";
import type { ComponentProps, CSSProperties, HTMLAttributes, RefObject, UIEvent } from "react";
import {
  Children,
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { CopyStateIcon } from "./copy-icon";

// Only SGR styles are interpreted. Other escape sequences have no executable effect.
const ANSI_ESCAPE = /\u001b(?:\[([0-9;]*)m|\[[0-?]*[ -/]*[@-~]|\][^\u0007\u001b]*(?:\u0007|\u001b\\))/g;
const stripAnsi = (text: string) =>
  text
    .replace(ANSI_ESCAPE, "")
    .replace(/\u001b[^]*$/, "")
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "");

function AnsiOutput({ output }: { output: string }) {
  const segments = useMemo(() => {
    const result: { text: string; style: CSSProperties; dim: boolean }[] = [];
    let style: CSSProperties = {};
    let dim = false;
    let offset = 0;
    const append = (text: string) => {
      if (text) result.push({ text: stripAnsi(text), style: { ...style }, dim });
    };
    for (const match of output.matchAll(ANSI_ESCAPE)) {
      append(output.slice(offset, match.index));
      offset = match.index! + match[0].length;
      if (match[1] === undefined) continue;
      const codes = (match[1] || "0").split(";").map((code) => Number(code || 0));
      for (let index = 0; index < codes.length; index++) {
        const code = codes[index];
        if (code === 0) {
          style = {};
          dim = false;
        } else if (code === 1) style.fontWeight = 600;
        else if (code === 2) dim = true;
        else if (code === 3) style.fontStyle = "italic";
        else if (code === 4) style.textDecoration = "underline";
        else if (code === 22) {
          delete style.fontWeight;
          dim = false;
        } else if (code === 23) delete style.fontStyle;
        else if (code === 24) delete style.textDecoration;
        else if (code === 39) delete style.color;
        else if ((code >= 30 && code <= 37) || (code >= 90 && code <= 97))
          style.color = `var(--terminal-color-${code})`;
        // Ignore extended foreground/background colors as one instruction.
        else if (code === 38 || code === 48 || code === 58)
          index += codes[index + 1] === 2 ? 4 : codes[index + 1] === 5 ? 2 : 0;
      }
    }
    append(output.slice(offset));
    return result;
  }, [output]);
  // One block child, so the code grid keeps the whole output in one row.
  return (
    <span data-slot="terminal-output" className="block">
      {segments.map((segment, index) => (
        <span key={index} className={segment.dim ? "ai-terminal-dim" : undefined} style={segment.style}>
          {segment.text}
        </span>
      ))}
    </span>
  );
}

interface TerminalContextType {
  output: string;
  isStreaming: boolean;
  autoScroll: boolean;
  onClear?: () => void;
  command?: string;
  exitCode?: number;
}

const TerminalContext = createContext<TerminalContextType>({
  autoScroll: true,
  isStreaming: false,
  output: "",
});

const hasFailed = ({ isStreaming, exitCode }: TerminalContextType) =>
  !isStreaming && exitCode !== undefined && exitCode !== 0;

export type TerminalHeaderProps = HTMLAttributes<HTMLDivElement>;

/**
 * The line that opens the output. The title goes inside the trigger; status and
 * actions sit next to it, because buttons cannot sit inside a trigger.
 */
export const TerminalHeader = ({ className, children, ...props }: TerminalHeaderProps) => {
  const context = useContext(TerminalContext);
  const items = Children.toArray(children);
  const title = items.find((child) => isValidElement(child) && child.type === TerminalTitle);
  const rest = items.filter((child) => child !== title);
  return (
    <div data-slot="terminal-header" className={cn("flex min-w-0 items-center gap-2", className)} {...props}>
      <TraceCollapsibleTrigger>
        <TraceLine status={context.isStreaming ? "running" : hasFailed(context) ? "error" : undefined}>
          {title ?? <TerminalTitle />}
        </TraceLine>
      </TraceCollapsibleTrigger>
      {rest.length > 0 && <div className="ms-auto flex shrink-0 items-center gap-2">{rest}</div>}
    </div>
  );
};

export type TerminalTitleProps = HTMLAttributes<HTMLDivElement>;

/**
 * The terminal icon and a title. With `command` on the root, the default title
 * follows the run: "Running larkspur test", "Ran larkspur test" or "larkspur test exited with code 1".
 */
export const TerminalTitle = ({ className, children, ...props }: TerminalTitleProps) => {
  const context = useContext(TerminalContext);
  const { command, isStreaming, exitCode } = context;
  const code = command && <span className="font-mono text-[12.5px]">{command}</span>;
  const fallback = !command ? (
    "Terminal"
  ) : isStreaming ? (
    <>Running {code}</>
  ) : hasFailed(context) ? (
    <>
      {code} exited with code <span className="font-mono text-[12.5px] tabular-nums">{exitCode}</span>
    </>
  ) : (
    <>Ran {code}</>
  );
  return (
    <>
      <TraceIcon>
        <TerminalIcon />
      </TraceIcon>
      <TraceTitle className={className} {...(props as HTMLAttributes<HTMLSpanElement>)}>
        {children ?? fallback}
      </TraceTitle>
    </>
  );
};

export type TerminalStatusProps = HTMLAttributes<HTMLDivElement>;

/** Shows only while the command runs. It fades in over 140ms and leaves at once. */
export const TerminalStatus = ({ className, children, ...props }: TerminalStatusProps) => {
  const { isStreaming } = useContext(TerminalContext);

  if (!isStreaming) {
    return null;
  }

  return (
    <div
      role="status"
      data-slot="terminal-status"
      className={cn("shrink-0 text-[12px] text-muted-foreground", className)}
      {...props}
    >
      {children ?? "Running"}
    </div>
  );
};

export type TerminalActionsProps = HTMLAttributes<HTMLDivElement>;

export const TerminalActions = ({ className, children, ...props }: TerminalActionsProps) => (
  <div data-slot="terminal-actions" className={cn("flex items-center gap-1", className)} {...props}>
    {children}
  </div>
);

export type TerminalCopyButtonProps = ComponentProps<typeof Button> & {
  onCopy?: () => void;
  onError?: (error: Error) => void;
  timeout?: number;
};

export const TerminalCopyButton = ({
  onCopy,
  onError,
  timeout = 2000,
  children,
  className,
  ...props
}: TerminalCopyButtonProps) => {
  const [isCopied, setIsCopied] = useState(false);
  const timeoutRef = useRef<number>(0);
  const { output } = useContext(TerminalContext);

  const copyToClipboard = useCallback(async () => {
    if (typeof window === "undefined" || !navigator?.clipboard?.writeText) {
      onError?.(new Error("Clipboard API not available"));
      return;
    }

    try {
      await navigator.clipboard.writeText(stripAnsi(output));
      setIsCopied(true);
      onCopy?.();
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = window.setTimeout(() => setIsCopied(false), timeout);
    } catch (error) {
      onError?.(error as Error);
    }
  }, [output, onCopy, onError, timeout]);

  useEffect(
    () => () => {
      window.clearTimeout(timeoutRef.current);
    },
    [],
  );

  return (
    <>
      <Button
        data-slot="terminal-copy-button"
        className={cn("text-muted-foreground hover:text-foreground", className)}
        aria-label={isCopied ? "Output copied" : "Copy terminal output"}
        type="button"
        disabled={!output}
        onClick={copyToClipboard}
        size="icon-sm"
        variant="ghost"
        {...props}
      >
        {children ?? <CopyStateIcon state={isCopied ? "copied" : "idle"} />}
      </Button>
      <span aria-live="polite" className="sr-only">
        {isCopied ? "Output copied" : ""}
      </span>
    </>
  );
};

export type TerminalClearButtonProps = ComponentProps<typeof Button>;

export const TerminalClearButton = ({ children, className, ...props }: TerminalClearButtonProps) => {
  const { onClear, output, isStreaming } = useContext(TerminalContext);

  if (!onClear) {
    return null;
  }

  return (
    <Button
      data-slot="terminal-clear-button"
      className={cn("text-muted-foreground hover:text-foreground", className)}
      aria-label="Clear terminal output"
      type="button"
      disabled={!output && !isStreaming}
      onClick={onClear}
      size="icon-sm"
      variant="ghost"
      {...props}
    >
      {children ?? <Trash2Icon aria-hidden="true" />}
    </Button>
  );
};

export type TerminalContentProps = HTMLAttributes<HTMLDivElement>;

/**
 * The output in a small Code Block. New lines appear without animation; the
 * Trace body grows on the smooth spring until the block reaches its 256px cap,
 * then the block scrolls and stays on the newest line until the reader scrolls up.
 */
export const TerminalContent = ({ className, children, onScroll, ...props }: TerminalContentProps) => {
  const { output, isStreaming, autoScroll } = useContext(TerminalContext);
  const scroller = useRef<HTMLElement>(null);
  const pinned = useRef(true);
  const previous = useRef(output);

  useLayoutEffect(() => {
    // A new run starts empty, so it pins to the bottom again.
    if (output.length < previous.current.length) pinned.current = true;
    previous.current = output;
    const element = scroller.current;
    if (autoScroll && pinned.current && element) element.scrollTop = element.scrollHeight;
  }, [output, autoScroll]);

  const handleScroll = (event: UIEvent<HTMLElement>) => {
    const element = event.currentTarget;
    pinned.current = element.scrollHeight - element.scrollTop - element.clientHeight < 24;
    onScroll?.(event as UIEvent<HTMLDivElement>);
  };

  const region = {
    role: "region",
    "aria-label": "Terminal output",
    onScroll: handleScroll,
  } as const;

  return (
    <TraceCollapsibleContent>
      {children !== undefined ? (
        <div
          ref={scroller as RefObject<HTMLDivElement>}
          tabIndex={0}
          className={cn(
            "max-h-64 overflow-auto rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring",
            className,
          )}
          {...region}
          {...props}
        >
          {children}
        </div>
      ) : (
        <CodeBlock size="sm" data-slot="terminal-block">
          <CodeBlockContent
            ref={scroller as RefObject<HTMLPreElement>}
            wrap
            className={cn("max-h-64", className)}
            {...region}
            {...(props as HTMLAttributes<HTMLPreElement>)}
          >
            {output ? (
              <AnsiOutput output={output} />
            ) : (
              <span className="block text-muted-foreground">{isStreaming ? "Waiting for output" : "No output"}</span>
            )}
          </CodeBlockContent>
        </CodeBlock>
      )}
    </TraceCollapsibleContent>
  );
};

export type TerminalProps = HTMLAttributes<HTMLDivElement> & {
  output: string;
  isStreaming?: boolean;
  autoScroll?: boolean;
  onClear?: () => void;
  /** Kit addition. The command, for the default title. */
  command?: string;
  /** Kit addition. A code other than 0 marks the line as failed once the command stops. */
  exitCode?: number;
  /** Kit addition. Controls whether the output is open. */
  open?: boolean;
  /** Kit addition. Whether the output starts open. Defaults to `false`. */
  defaultOpen?: boolean;
  /** Kit addition. Called when the reader opens or closes the output, or when the first output of a run opens it. */
  onOpenChange?: (open: boolean) => void;
};

/**
 * A command the agent runs, as one Trace line. The output opens once the first
 * output of a run arrives; after that the reader's choice stays.
 */
export const Terminal = ({
  output,
  isStreaming = false,
  autoScroll = true,
  onClear,
  command,
  exitCode,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  className,
  children,
  ...props
}: TerminalProps) => {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const open = openProp ?? internalOpen;
  const setOpen = useCallback(
    (next: boolean) => {
      setInternalOpen(next);
      onOpenChange?.(next);
    },
    [onOpenChange],
  );
  // True once this run has opened the output, or once the reader has chosen.
  const decided = useRef(false);
  useLayoutEffect(() => {
    if (!isStreaming) decided.current = false;
    else if (output && !decided.current) {
      decided.current = true;
      if (!open) setOpen(true);
    }
  }, [output, isStreaming, open, setOpen]);
  const handleOpenChange = (next: boolean) => {
    if (isStreaming) decided.current = true;
    setOpen(next);
  };
  const contextValue = useMemo(
    () => ({ autoScroll, command, exitCode, isStreaming, onClear, output }),
    [autoScroll, command, exitCode, isStreaming, onClear, output],
  );

  return (
    <TerminalContext.Provider value={contextValue}>
      <Trace data-slot="terminal" className={cn("ai-terminal", className)} {...props}>
        <TraceCollapsible open={open} onOpenChange={handleOpenChange}>
          {children ?? (
            <>
              <TerminalHeader>
                <TerminalTitle />
                <TerminalStatus />
                <TerminalActions>
                  <TerminalCopyButton />
                  <TerminalClearButton />
                </TerminalActions>
              </TerminalHeader>
              <TerminalContent />
            </>
          )}
        </TraceCollapsible>
      </Trace>
    </TerminalContext.Provider>
  );
};
