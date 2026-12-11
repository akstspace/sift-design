import { useControllableState } from "@radix-ui/react-use-controllable-state";
import { Button } from "@sift-design/ui/button";
import { CodeBlock } from "@sift-design/ui/code-block";
import type { CollapsibleContent, CollapsibleTrigger } from "@sift-design/ui/collapsible";
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@sift-design/ui/trace";
import { IconCircleX } from "@tabler/icons-react";
import { cn } from "cn";
import type { ComponentProps, HTMLAttributes } from "react";
import {
  Children,
  createContext,
  isValidElement,
  memo,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { CopyStateIcon } from "./copy-icon";

// Regex patterns for parsing stack traces
const STACK_FRAME_WITH_PARENS_REGEX = /^at\s+(.+?)\s+\((.+):(\d+):(\d+)\)$/;
const STACK_FRAME_WITHOUT_FN_REGEX = /^at\s+(.+):(\d+):(\d+)$/;
const ERROR_TYPE_REGEX = /^(\w+Error|Error):\s*(.*)$/;
const AT_PREFIX_REGEX = /^at\s+/;

interface StackFrame {
  raw: string;
  functionName: string | null;
  filePath: string | null;
  lineNumber: number | null;
  columnNumber: number | null;
  isInternal: boolean;
}

interface ParsedStackTrace {
  errorType: string | null;
  errorMessage: string;
  frames: StackFrame[];
  raw: string;
}

interface StackTraceContextValue {
  trace: ParsedStackTrace;
  raw: string;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  onFilePathClick?: (filePath: string, line?: number, column?: number) => void;
}

const StackTraceContext = createContext<StackTraceContextValue | null>(null);

const useStackTrace = () => {
  const context = useContext(StackTraceContext);
  if (!context) {
    throw new Error("StackTrace components must be used within StackTrace");
  }
  return context;
};

const isInternalPath = (path: string) =>
  path.includes("node_modules") || path.startsWith("node:") || path.includes("internal/");

const parseStackFrame = (line: string): StackFrame => {
  const trimmed = line.trim();

  // Pattern: at functionName (filePath:line:column)
  const withParensMatch = trimmed.match(STACK_FRAME_WITH_PARENS_REGEX);
  if (withParensMatch) {
    const [, functionName, filePath, lineNum, colNum] = withParensMatch;
    return {
      columnNumber: colNum ? Number.parseInt(colNum, 10) : null,
      filePath: filePath ?? null,
      functionName: functionName ?? null,
      isInternal: isInternalPath(filePath),
      lineNumber: lineNum ? Number.parseInt(lineNum, 10) : null,
      raw: trimmed,
    };
  }

  // Pattern: at filePath:line:column (no function name)
  const withoutFnMatch = trimmed.match(STACK_FRAME_WITHOUT_FN_REGEX);
  if (withoutFnMatch) {
    const [, filePath, lineNum, colNum] = withoutFnMatch;
    return {
      columnNumber: colNum ? Number.parseInt(colNum, 10) : null,
      filePath: filePath ?? null,
      functionName: null,
      isInternal: filePath ? isInternalPath(filePath) : false,
      lineNumber: lineNum ? Number.parseInt(lineNum, 10) : null,
      raw: trimmed,
    };
  }

  // Fallback: unparseable line
  return {
    columnNumber: null,
    filePath: null,
    functionName: null,
    isInternal: trimmed.includes("node_modules") || trimmed.includes("node:"),
    lineNumber: null,
    raw: trimmed,
  };
};

const parseStackTrace = (trace: string): ParsedStackTrace => {
  const lines = trace.split("\n").filter((line) => line.trim());

  if (lines.length === 0) {
    return {
      errorMessage: trace,
      errorType: null,
      frames: [],
      raw: trace,
    };
  }

  const firstLine = lines[0].trim();
  let errorType: string | null = null;
  let errorMessage = firstLine;

  // Try to extract error type from "ErrorType: message" format
  const errorMatch = firstLine.match(ERROR_TYPE_REGEX);
  if (errorMatch) {
    const [, type, msg] = errorMatch;
    errorType = type;
    errorMessage = msg || "";
  }

  // Parse stack frames (lines starting with "at")
  const frames = lines
    .slice(1)
    .filter((line) => line.trim().startsWith("at "))
    .map(parseStackFrame);

  return {
    errorMessage,
    errorType,
    frames,
    raw: trace,
  };
};

export type StackTraceProps = ComponentProps<"div"> & {
  trace: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onFilePathClick?: (filePath: string, line?: number, column?: number) => void;
};

/**
 * A failed tool call as one Trace line. The error is the title; the line opens
 * on the kit Collapsible spring to show the full error and its frames.
 */
export const StackTrace = memo(
  ({
    trace,
    className,
    open,
    defaultOpen = false,
    onOpenChange,
    onFilePathClick,
    children,
    ...props
  }: StackTraceProps) => {
    const [isOpen, setIsOpen] = useControllableState({
      defaultProp: defaultOpen,
      onChange: onOpenChange,
      prop: open,
    });

    const parsedTrace = useMemo(() => parseStackTrace(trace), [trace]);

    const contextValue = useMemo(
      () => ({
        isOpen,
        onFilePathClick,
        raw: trace,
        setIsOpen,
        trace: parsedTrace,
      }),
      [parsedTrace, trace, isOpen, setIsOpen, onFilePathClick],
    );

    return (
      <StackTraceContext.Provider value={contextValue}>
        <Trace data-slot="stack-trace" className={cn("not-prose", className)} {...props}>
          <TraceCollapsible open={isOpen} onOpenChange={setIsOpen}>
            {children ?? (
              <>
                <StackTraceHeader>
                  <StackTraceError />
                  <StackTraceActions>
                    <StackTraceCopyButton />
                  </StackTraceActions>
                </StackTraceHeader>
                <StackTraceContent>
                  <StackTraceFrames />
                </StackTraceContent>
              </>
            )}
          </TraceCollapsible>
        </Trace>
      </StackTraceContext.Provider>
    );
  },
);

export type StackTraceHeaderProps = ComponentProps<typeof CollapsibleTrigger>;

/**
 * The error line. Its text goes inside the trigger; `StackTraceActions` sit next
 * to it, because buttons cannot sit inside a trigger. `asChild` is accepted and
 * ignored: the trigger is always a button.
 */
export const StackTraceHeader = memo(({ className, children, asChild: _asChild, ...props }: StackTraceHeaderProps) => {
  const items = Children.toArray(children);
  const outside = items.filter(
    (child) => isValidElement(child) && (child.type === StackTraceActions || child.type === StackTraceExpandButton),
  );
  const actions = outside.filter((child) => isValidElement(child) && child.type === StackTraceActions);
  const inside = items.filter((child) => !outside.includes(child));
  return (
    <div data-slot="stack-trace-header" className="flex min-w-0 items-center gap-2">
      <TraceCollapsibleTrigger className={className} {...props}>
        <TraceLine status="error">
          <TraceIcon>
            <IconCircleX />
          </TraceIcon>
          {inside.length > 0 ? inside : <StackTraceError />}
        </TraceLine>
      </TraceCollapsibleTrigger>
      {actions.length > 0 && <div className="ms-auto flex shrink-0 items-center gap-1">{actions}</div>}
    </div>
  );
});

export type StackTraceErrorProps = ComponentProps<"div">;

/** The title: "Failed: TypeError: …". It truncates; the content repeats the full error. */
export const StackTraceError = memo(({ className, children, ...props }: StackTraceErrorProps) => (
  <TraceTitle data-slot="stack-trace-error" className={className} {...(props as HTMLAttributes<HTMLSpanElement>)}>
    Failed:{" "}
    {children ?? (
      <>
        <StackTraceErrorType />
        <StackTraceErrorMessage />
      </>
    )}
  </TraceTitle>
));

export type StackTraceErrorTypeProps = ComponentProps<"span">;

export const StackTraceErrorType = memo(({ className, children, ...props }: StackTraceErrorTypeProps) => {
  const { trace } = useStackTrace();

  if (children === undefined && !trace.errorType) {
    return null;
  }

  return (
    <span data-slot="stack-trace-error-type" className={cn("font-medium", className)} {...props}>
      {children ?? `${trace.errorType}: `}
    </span>
  );
});

export type StackTraceErrorMessageProps = ComponentProps<"span">;

export const StackTraceErrorMessage = memo(({ className, children, ...props }: StackTraceErrorMessageProps) => {
  const { trace } = useStackTrace();

  return (
    <span data-slot="stack-trace-error-message" className={className} {...props}>
      {children ?? trace.errorMessage}
    </span>
  );
});

export type StackTraceActionsProps = ComponentProps<"div">;

const handleActionsClick = (e: React.MouseEvent) => e.stopPropagation();
const handleActionsKeyDown = (e: React.KeyboardEvent) => {
  if (e.key === "Enter" || e.key === " ") {
    e.stopPropagation();
  }
};

export const StackTraceActions = memo(({ className, children, ...props }: StackTraceActionsProps) => (
  <div
    data-slot="stack-trace-actions"
    className={cn("flex shrink-0 items-center gap-1", className)}
    onClick={handleActionsClick}
    onKeyDown={handleActionsKeyDown}
    role="group"
    {...props}
  >
    {children}
  </div>
));

export type StackTraceCopyButtonProps = ComponentProps<typeof Button> & {
  onCopy?: () => void;
  onError?: (error: Error) => void;
  timeout?: number;
};

export const StackTraceCopyButton = memo(
  ({ onCopy, onError, timeout = 2000, className, children, ...props }: StackTraceCopyButtonProps) => {
    const [isCopied, setIsCopied] = useState(false);
    const timeoutRef = useRef<number>(0);
    const { raw } = useStackTrace();

    const copyToClipboard = useCallback(async () => {
      if (typeof window === "undefined" || !navigator?.clipboard?.writeText) {
        onError?.(new Error("Clipboard API not available"));
        return;
      }

      try {
        await navigator.clipboard.writeText(raw);
        setIsCopied(true);
        onCopy?.();
        window.clearTimeout(timeoutRef.current);
        timeoutRef.current = window.setTimeout(() => setIsCopied(false), timeout);
      } catch (error) {
        onError?.(error as Error);
      }
    }, [raw, onCopy, onError, timeout]);

    useEffect(
      () => () => {
        window.clearTimeout(timeoutRef.current);
      },
      [],
    );

    return (
      <>
        <Button
          data-slot="stack-trace-copy-button"
          aria-label={isCopied ? "Stack trace copied" : "Copy stack trace"}
          type="button"
          className={cn("text-muted-foreground hover:text-foreground", className)}
          onClick={copyToClipboard}
          size="icon-sm"
          variant="ghost"
          {...props}
        >
          {children ?? <CopyStateIcon state={isCopied ? "copied" : "idle"} />}
        </Button>
        <span aria-live="polite" className="sr-only">
          {isCopied ? "Stack trace copied" : ""}
        </span>
      </>
    );
  },
);

export type StackTraceExpandButtonProps = ComponentProps<"div">;

/** Renders nothing. The whole line opens the frames, and the Trace chevron shows the state. */
export const StackTraceExpandButton = memo((_props: StackTraceExpandButtonProps) => null);

export type StackTraceContentProps = ComponentProps<typeof CollapsibleContent> & {
  maxHeight?: number;
};

/**
 * The full error, then the frames, in one small Code Block. The block scrolls
 * after `maxHeight` pixels and becomes a tab stop only when it scrolls.
 */
export const StackTraceContent = memo(
  ({ className, maxHeight = 400, children, asChild: _asChild, ...props }: StackTraceContentProps) => {
    const { trace } = useStackTrace();
    const scroller = useRef<HTMLDivElement>(null);
    const [scrollable, setScrollable] = useState(false);
    const error =
      trace.raw
        .split("\n")
        .find((line) => line.trim())
        ?.trim() ?? "";

    useLayoutEffect(() => {
      const element = scroller.current;
      if (!element) return;
      const measure = () => setScrollable(element.scrollHeight > element.clientHeight + 1);
      measure();
      const observer = new ResizeObserver(measure);
      observer.observe(element);
      if (element.firstElementChild) observer.observe(element.firstElementChild);
      return () => observer.disconnect();
    }, []);

    return (
      <TraceCollapsibleContent className={className} {...props}>
        <CodeBlock size="sm" data-slot="stack-trace-block">
          <div
            ref={scroller}
            data-slot="stack-trace-scroller"
            tabIndex={scrollable ? 0 : undefined}
            role={scrollable ? "region" : undefined}
            aria-label={scrollable ? "Stack frames" : undefined}
            className="overflow-y-auto px-3 py-3 font-mono leading-relaxed outline-none"
            style={{ maxHeight }}
          >
            <div className="flex flex-col gap-2">
              <p data-slot="stack-trace-message" className="wrap-break-word text-destructive">
                {error}
              </p>
              {children}
            </div>
          </div>
        </CodeBlock>
      </TraceCollapsibleContent>
    );
  },
);

export type StackTraceFramesProps = ComponentProps<"div"> & {
  showInternalFrames?: boolean;
};

interface FilePathButtonProps {
  frame: StackFrame;
  onFilePathClick?: (filePath: string, lineNumber?: number, columnNumber?: number) => void;
}

const FilePathButton = memo(({ frame, onFilePathClick }: FilePathButtonProps) => {
  const handleClick = useCallback(() => {
    if (frame.filePath) {
      onFilePathClick?.(frame.filePath, frame.lineNumber ?? undefined, frame.columnNumber ?? undefined);
    }
  }, [frame, onFilePathClick]);

  // A long path may wrap after a slash, never inside a name.
  const location = (
    <>
      {(frame.filePath ?? "").split("/").map((part, index, parts) => (
        <span key={index}>
          {part}
          {index < parts.length - 1 && (
            <>
              /<wbr />
            </>
          )}
        </span>
      ))}
      {frame.lineNumber !== null && `:${frame.lineNumber}`}
      {frame.columnNumber !== null && `:${frame.columnNumber}`}
    </>
  );

  if (!onFilePathClick) return <span>{location}</span>;
  return (
    <button
      data-slot="stack-trace-file"
      className="cursor-pointer rounded-sm text-left underline decoration-dotted underline-offset-4 outline-none hover:text-link hover:decoration-solid focus-visible:ring-2 focus-visible:ring-ring"
      onClick={handleClick}
      type="button"
    >
      {location}
    </button>
  );
});

FilePathButton.displayName = "FilePathButton";

/**
 * The frames as a list. Your own frames use the foreground color; frames from
 * `node_modules` and the runtime stay muted, so the frames you can fix stand out.
 */
export const StackTraceFrames = memo(({ className, showInternalFrames = true, ...props }: StackTraceFramesProps) => {
  const { trace, onFilePathClick } = useStackTrace();

  const framesToShow = showInternalFrames ? trace.frames : trace.frames.filter((f) => !f.isInternal);
  const hidden = trace.frames.length - framesToShow.length;

  return (
    <div data-slot="stack-trace-frames" className={cn("tabular-nums", className)} {...props}>
      <ol className="flex flex-col">
        {framesToShow.map((frame, index) => (
          <li
            data-slot="stack-trace-frame"
            data-internal={frame.isInternal || undefined}
            className={cn(
              "ps-8 -indent-4 wrap-break-word",
              frame.isInternal ? "text-muted-foreground" : "text-foreground",
            )}
            key={`${index}-${frame.raw}`}
          >
            <span className="text-muted-foreground">at </span>
            {frame.functionName && <span>{frame.functionName} </span>}
            {frame.filePath && (
              <span>
                <span className="text-muted-foreground">(</span>
                <FilePathButton frame={frame} onFilePathClick={onFilePathClick} />
                <span className="text-muted-foreground">)</span>
              </span>
            )}
            {!(frame.filePath || frame.functionName) && <span>{frame.raw.replace(AT_PREFIX_REGEX, "")}</span>}
          </li>
        ))}
      </ol>
      {hidden > 0 && (
        <p className="ps-4 text-muted-foreground">
          {hidden} internal {hidden === 1 ? "frame" : "frames"} hidden
        </p>
      )}
      {trace.frames.length === 0 && <p className="text-muted-foreground">No stack frames</p>}
    </div>
  );
});

StackTrace.displayName = "StackTrace";
StackTraceHeader.displayName = "StackTraceHeader";
StackTraceError.displayName = "StackTraceError";
StackTraceErrorType.displayName = "StackTraceErrorType";
StackTraceErrorMessage.displayName = "StackTraceErrorMessage";
StackTraceActions.displayName = "StackTraceActions";
StackTraceCopyButton.displayName = "StackTraceCopyButton";
StackTraceExpandButton.displayName = "StackTraceExpandButton";
StackTraceContent.displayName = "StackTraceContent";
StackTraceFrames.displayName = "StackTraceFrames";
