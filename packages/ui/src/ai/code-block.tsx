import { Button } from "@sift-design/ui/button";
import {
  CodeBlock as KitCodeBlock,
  CodeBlockActions as KitCodeBlockActions,
  CodeBlockContent as KitCodeBlockContent,
  CodeBlockHeader as KitCodeBlockHeader,
  CodeBlockLine as KitCodeBlockLine,
  CodeBlockTitle as KitCodeBlockTitle,
} from "@sift-design/ui/code-block";
import { useHighlightedCode } from "@sift-design/ui/hooks/use-highlighted-code";
import { loadHighlighter } from "@sift-design/ui/lib/highlighter";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@sift-design/ui/select";
import { cn } from "cn";
import {
  type ComponentProps,
  createContext,
  type CSSProperties,
  type HTMLAttributes,
  isValidElement,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { BundledLanguage, ThemedToken } from "shiki";
import { CopyStateIcon } from "./copy-icon";

export type CodeBlockProps = HTMLAttributes<HTMLDivElement> & {
  code: string;
  language: BundledLanguage;
  showLineNumbers?: boolean;
};
export interface TokenizedCode {
  tokens: ThemedToken[][];
  fg: string;
  bg: string;
}
const CodeBlockContext = createContext({ code: "", language: "text" });

const createRawTokens = (code: string): TokenizedCode => ({
  fg: "inherit",
  bg: "transparent",
  tokens: code.split("\n").map((line) => (line ? [{ content: line, color: "inherit", offset: 0 }] : [])),
});

// The shared highlighter returns one React node per line, each a list of
// styled spans. Read them back into tokens for callers of the token API.
const toTokenized = (code: string, lines: ReactNode[]): TokenizedCode => {
  let offset = 0;
  const rows = code.split("\n");
  const tokens = lines.map((line, index) => {
    const nodes = Array.isArray(line) ? line : [line];
    const start = offset;
    let position = start;
    const row = nodes.flatMap((node): ThemedToken[] => {
      const element = isValidElement<{ style?: CSSProperties; children?: ReactNode }>(node) ? node : undefined;
      const content = element ? String(element.props.children ?? "") : typeof node === "string" ? node : "";
      if (!content) return [];
      const style = element?.props.style;
      const token: ThemedToken = {
        content,
        offset: position,
        color: typeof style?.color === "string" ? style.color : undefined,
        htmlStyle: style
          ? Object.fromEntries(
              Object.entries(style).filter((entry): entry is [string, string] => typeof entry[1] === "string"),
            )
          : undefined,
      };
      position += content.length;
      return [token];
    });
    offset = start + (rows[index]?.length ?? 0) + 1;
    return row;
  });
  return { tokens, fg: "var(--code-foreground)", bg: "var(--code-background)" };
};

const escapeHtml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const styleText = (token: ThemedToken) =>
  Object.entries(token.htmlStyle ?? (token.color ? { color: token.color } : {}))
    .map(([key, value]) => `${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}:${value}`)
    .join(";");

async function tokenize(code: string, language: string) {
  const highlighter = await loadHighlighter(language);
  return highlighter ? toTokenized(code, highlighter.highlight(code).lines) : createRawTokens(code);
}

// The earlier HTML result: one <pre> string, given twice for the light and dark slots it used to fill.
async function highlightHtml(code: string, language: BundledLanguage, numbered: boolean) {
  const { tokens, fg, bg } = await tokenize(code, language).catch(() => createRawTokens(code));
  const lines = tokens.map(
    (line, index) =>
      `<span class="line">${numbered ? `<span class="ai-code-line-number" aria-hidden="true">${index + 1}</span>` : ""}${line
        .map((token) => {
          const style = styleText(token);
          return `<span${style ? ` style="${escapeHtml(style)}"` : ""}>${escapeHtml(token.content)}</span>`;
        })
        .join("")}</span>`,
  );
  const html = `<pre class="shiki kit-code" style="background-color:${bg};color:${fg}"><code>${lines.join("\n")}</code></pre>`;
  return [html, html];
}

const tokensCache = new Map<string, TokenizedCode>();
const subscribers = new Map<string, Set<(result: TokenizedCode) => void>>();
const cacheKey = (code: string, language: BundledLanguage) => JSON.stringify([language, code]);

/**
 * Token API on the kit's shared highlighter (`@sift-design/ui/lib/highlighter`).
 * Returns cached tokens at once, or null and calls `callback` when they are
 * ready. An explicit boolean third argument returns the earlier HTML result.
 */
export function highlightCode(
  code: string,
  language: BundledLanguage,
  callback?: (result: TokenizedCode) => void,
): TokenizedCode | null;
export function highlightCode(code: string, language: BundledLanguage, showLineNumbers: boolean): Promise<string[]>;
export function highlightCode(
  code: string,
  language: BundledLanguage,
  callback?: boolean | ((result: TokenizedCode) => void),
): TokenizedCode | null | Promise<string[]> {
  if (typeof callback === "boolean") return highlightHtml(code, language, callback);
  const key = cacheKey(code, language);
  const cached = tokensCache.get(key);
  if (cached) return cached;
  const pending = subscribers.get(key);
  if (pending) {
    if (callback) pending.add(callback);
    return null;
  }
  const listeners = new Set<(result: TokenizedCode) => void>();
  if (callback) listeners.add(callback);
  subscribers.set(key, listeners);
  tokenize(code, language)
    .catch(() => createRawTokens(code))
    .then((result) => {
      // Bound retained source data and use the full source key to avoid same-length collisions.
      if (tokensCache.size >= 100) tokensCache.delete(tokensCache.keys().next().value!);
      tokensCache.set(key, result);
      subscribers.delete(key);
      for (const listener of listeners) listener(result);
    });
  return null;
}

export type CodeBlockContainerProps = HTMLAttributes<HTMLDivElement> & { language: string };
/** The kit Code Block frame, without source context. Copy actions need `CodeBlock`. */
export const CodeBlockContainer = ({ language, className, ...props }: CodeBlockContainerProps) => (
  <KitCodeBlock data-language={language} className={cn("ai-code-block not-prose", className)} {...props} />
);

export type CodeBlockContentProps = { code: string; language: BundledLanguage; showLineNumbers?: boolean };
/**
 * The source, highlighted by the kit's shared highlighter. Text shows at once
 * and takes its colors when the language loads. Streamed code is tokenized one
 * new line at a time. Languages the highlighter does not list stay plain text.
 */
export const CodeBlockContent = ({ code, language, showLineNumbers = false }: CodeBlockContentProps) => {
  const lines = useHighlightedCode(code, language);
  return (
    <KitCodeBlockContent
      className="ai-code-scroll"
      lineNumbers={showLineNumbers}
      role="region"
      aria-label={`${language} code`}
    >
      {lines.map((line, index) => (
        <KitCodeBlockLine key={index}>{line}</KitCodeBlockLine>
      ))}
    </KitCodeBlockContent>
  );
};

export const CodeBlock = ({ code, language, showLineNumbers = false, children, ...props }: CodeBlockProps) => {
  const value = useMemo(() => ({ code, language }), [code, language]);
  return (
    <CodeBlockContext.Provider value={value}>
      <CodeBlockContainer language={language} {...props}>
        {children}
        <CodeBlockContent code={code} language={language} showLineNumbers={showLineNumbers} />
      </CodeBlockContainer>
    </CodeBlockContext.Provider>
  );
};

export type CodeBlockHeaderProps = HTMLAttributes<HTMLDivElement>;
export const CodeBlockHeader = (props: CodeBlockHeaderProps) => <KitCodeBlockHeader {...props} />;
export type CodeBlockTitleProps = HTMLAttributes<HTMLDivElement>;
export const CodeBlockTitle = (props: CodeBlockTitleProps) => <KitCodeBlockTitle {...props} />;
export type CodeBlockActionsProps = HTMLAttributes<HTMLDivElement>;
export const CodeBlockActions = (props: CodeBlockActionsProps) => <KitCodeBlockActions {...props} />;
export type CodeBlockFilenameProps = HTMLAttributes<HTMLSpanElement>;
export const CodeBlockFilename = ({ className, ...props }: CodeBlockFilenameProps) => (
  <span
    data-slot="code-block-filename"
    className={cn("truncate font-mono text-[12px] font-normal", className)}
    {...props}
  />
);
export type CodeBlockLanguageProps = HTMLAttributes<HTMLSpanElement>;
export const CodeBlockLanguage = ({ className, children, ...props }: CodeBlockLanguageProps) => {
  const { language } = useContext(CodeBlockContext);
  return (
    <span
      data-slot="code-block-language"
      className={cn("font-mono text-[12px] text-muted-foreground", className)}
      {...props}
    >
      {children ?? language}
    </span>
  );
};

export type CodeBlockLanguageSelectorProps = ComponentProps<typeof Select>;
export const CodeBlockLanguageSelector = (props: CodeBlockLanguageSelectorProps) => <Select {...props} />;
export type CodeBlockLanguageSelectorTriggerProps = ComponentProps<typeof SelectTrigger>;
export const CodeBlockLanguageSelectorTrigger = ({ className, ...props }: CodeBlockLanguageSelectorTriggerProps) => (
  <SelectTrigger
    aria-label="Code language"
    size="sm"
    className={cn("h-7 border-none bg-transparent px-2 font-mono text-[12px] shadow-none", className)}
    {...props}
  />
);
export type CodeBlockLanguageSelectorValueProps = ComponentProps<typeof SelectValue>;
export const CodeBlockLanguageSelectorValue = (props: CodeBlockLanguageSelectorValueProps) => (
  <SelectValue {...props} />
);
export type CodeBlockLanguageSelectorContentProps = ComponentProps<typeof SelectContent>;
export const CodeBlockLanguageSelectorContent = ({
  align = "end",
  ...props
}: CodeBlockLanguageSelectorContentProps) => <SelectContent align={align} {...props} />;
export type CodeBlockLanguageSelectorItemProps = ComponentProps<typeof SelectItem>;
export const CodeBlockLanguageSelectorItem = (props: CodeBlockLanguageSelectorItemProps) => <SelectItem {...props} />;

type ClipboardOptions = { onCopy?: () => void; onError?: (error: Error) => void; timeout?: number };
/** Shared copy feedback for block and inline code. Timers are cleared on repeat and unmount. */
export function useCodeClipboard(code: string, { onCopy, onError, timeout = 2000 }: ClipboardOptions) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const copiedCode = useRef<string | undefined>(undefined);
  const copying = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearTimeout(timer.current);
    };
  }, []);
  const copy = useCallback(async () => {
    if (copying.current || (state === "copied" && copiedCode.current === code)) return;
    copying.current = true;
    try {
      if (typeof navigator === "undefined" || !navigator.clipboard?.writeText)
        throw new Error("Clipboard API not available");
      await navigator.clipboard.writeText(code);
      if (!mounted.current) return;
      copiedCode.current = code;
      setState("copied");
      onCopy?.();
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setState("idle"), timeout);
    } catch (error) {
      if (!mounted.current) return;
      setState("failed");
      onError?.(error instanceof Error ? error : new Error(String(error)));
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setState("idle"), timeout);
    } finally {
      copying.current = false;
    }
  }, [code, onCopy, onError, timeout, state]);
  return { state, copy };
}

export function CodeCopyFeedback({
  state,
  children,
}: {
  state: "idle" | "copied" | "failed";
  children?: React.ReactNode;
}) {
  return (
    <>
      <CopyStateIcon state={state} size={14} className="ai-code-copy-icon" />
      {children ?? <span>{state === "copied" ? "Copied" : state === "failed" ? "Copy failed" : "Copy"}</span>}
    </>
  );
}

export type CodeBlockCopyButtonProps = ComponentProps<typeof Button> & ClipboardOptions;
/**
 * Copies the source of the surrounding `CodeBlock`. It is a ghost icon button,
 * like the kit Code Block copy action. Children replace the icon's hidden label
 * with visible text.
 */
export const CodeBlockCopyButton = ({
  onCopy,
  onError,
  timeout = 2000,
  children,
  className,
  onClick,
  ...props
}: CodeBlockCopyButtonProps) => {
  const { code } = useContext(CodeBlockContext);
  const { state, copy } = useCodeClipboard(code, { onCopy, onError, timeout });
  return (
    <Button
      type="button"
      data-slot="code-block-copy-button"
      data-copy-state={state}
      className={cn("ai-code-copy shrink-0", className)}
      size={children ? "xs" : "icon-xs"}
      variant="ghost"
      // Visible words name the button themselves. An icon-only button needs a label.
      aria-label={
        children
          ? undefined
          : state === "copied"
            ? "Copied code"
            : state === "failed"
              ? "Copy failed. Try again"
              : "Copy code"
      }
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) void copy();
      }}
      {...props}
    >
      <CodeCopyFeedback state={state}>{children ?? <></>}</CodeCopyFeedback>
      <span className="sr-only" role="status">
        {state === "copied" ? "Code copied to clipboard" : state === "failed" ? "Could not copy code" : ""}
      </span>
    </Button>
  );
};
