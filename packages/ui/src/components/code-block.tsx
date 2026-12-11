import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import { animate, motionValue, useReducedMotion, type AnimationPlaybackControls, type MotionValue } from "motion/react";
import { IconCheck, IconCopy, IconX } from "@tabler/icons-react";
import { spring } from "@sift-design/tokens/motion";

import { Button } from "@sift-design/ui/button";
import { useInsideDisclosure } from "@sift-design/ui/collapsible";

const codeBlockVariants = cva(
  "group/code-block relative flex w-full min-w-0 flex-col overflow-hidden rounded-lg border bg-card text-[13px] data-[size=sm]:rounded-md data-[size=sm]:text-[12px] has-[>[data-slot=code-block-content]:focus-visible]:outline-2 has-[>[data-slot=code-block-content]:focus-visible]:outline-offset-2 has-[>[data-slot=code-block-content]:focus-visible]:outline-ring",
  {
    variants: {
      variant: {
        default: "border-line text-foreground",
        destructive: "border-danger/40 text-destructive",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

/**
 * The surface for code, terminal output, logs and diffs: a card with a thin
 * line, 12px corners, or 8px at `size="sm"` for tool output in a Trace.
 */
function CodeBlock({
  className,
  variant = "default",
  size = "default",
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof codeBlockVariants> & { size?: "default" | "sm" }) {
  return (
    <div
      data-slot="code-block"
      data-variant={variant}
      data-size={size}
      className={cn(codeBlockVariants({ variant }), className)}
      {...props}
    />
  );
}

function CodeBlockHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="code-block-header"
      className={cn(
        "flex min-h-5 min-w-0 shrink-0 items-center gap-2 px-4 pt-3 text-muted-foreground group-data-[size=sm]/code-block:min-h-4.5 group-data-[size=sm]/code-block:px-3 group-data-[size=sm]/code-block:pt-2 group-data-[variant=destructive]/code-block:text-destructive *:has-[>[data-slot=code-block-title]]:min-w-0",
        className,
      )}
      {...props}
    />
  );
}

/** A file name or a label, 13px at weight 550, with an optional icon. It truncates. */
function CodeBlockTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="code-block-title"
      className={cn(
        "min-w-0 truncate font-sans text-[13px] leading-5 font-[550] text-foreground group-data-[size=sm]/code-block:text-[12px] group-data-[size=sm]/code-block:leading-4.5 group-data-[variant=destructive]/code-block:text-destructive [&_svg]:pointer-events-none [&_svg]:inline-block [&_svg]:align-[-3px] [&_svg]:text-muted-foreground [&_svg:not([class*='size-'])]:size-4 group-data-[size=sm]/code-block:[&_svg]:align-[-2px] group-data-[size=sm]/code-block:[&_svg:not([class*='size-'])]:size-3.5 group-data-[variant=destructive]/code-block:[&_svg]:text-destructive *:[svg]:me-1.5",
        className,
      )}
      {...props}
    />
  );
}

/**
 * Buttons at the end of the header. As a direct child of `CodeBlock` it floats
 * at the top end and shows on hover or focus, and always on touch screens.
 */
function CodeBlockActions({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="code-block-actions"
      className={cn(
        "-my-1 ms-auto -me-1.5 flex shrink-0 items-center gap-1 [[data-slot=code-block]>&]:absolute [[data-slot=code-block]>&]:end-2 [[data-slot=code-block]>&]:top-2 [[data-slot=code-block]>&]:z-10 [[data-slot=code-block]>&]:m-0 [[data-slot=code-block]>&]:opacity-0 [[data-slot=code-block]>&]:group-focus-within/code-block:opacity-100 [[data-slot=code-block]>&]:group-hover/code-block:opacity-100 group-data-[size=sm]/code-block:[[data-slot=code-block]>&]:end-1.5 group-data-[size=sm]/code-block:[[data-slot=code-block]>&]:top-1.5 [[data-slot=code-block]>&]:pointer-coarse:opacity-100 [[data-slot=code-block]>&]:*:[button]:border [[data-slot=code-block]>&]:*:[button]:border-line [[data-slot=code-block]>&]:*:[button]:bg-card",
        className,
      )}
      {...props}
    />
  );
}

/** Copies through the clipboard API, or through a hidden selection where that API is missing or blocked. */
async function copyText(value: string) {
  try {
    await navigator.clipboard.writeText(value);
    return;
  } catch {
    const focused = document.activeElement as HTMLElement | null;
    const area = document.createElement("textarea");
    area.value = value;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.append(area);
    area.select();
    const copied = document.execCommand("copy");
    area.remove();
    focused?.focus({ preventScroll: true });
    if (!copied) throw new Error("Copy failed");
  }
}

/**
 * A ghost icon button that copies `value`. The copy icon swaps to a check on
 * the snappy spring with a short cross-fade, and swaps back after 2s. If the
 * clipboard refuses, an x shows instead. A polite live region announces
 * "Copied" or "Copy failed".
 */
function CodeBlockCopyButton({
  value,
  variant = "ghost",
  size = "icon-xs",
  className,
  onClick,
  ...props
}: React.ComponentProps<typeof Button> & { value: string }) {
  // `count` restarts the 2s timer when the button is pressed again.
  const [status, setStatus] = React.useState<{ state: "idle" | "copied" | "failed"; count: number }>({
    state: "idle",
    count: 0,
  });

  React.useEffect(() => {
    if (status.state === "idle") {
      return;
    }

    const timeout = setTimeout(() => setStatus({ state: "idle", count: 0 }), 2000);
    return () => clearTimeout(timeout);
  }, [status]);

  const copied = status.state === "copied";

  return (
    <>
      <Button
        data-slot="code-block-copy-button"
        data-copied={copied || undefined}
        data-failed={status.state === "failed" || undefined}
        variant={variant}
        size={size}
        aria-label={copied ? "Copied" : "Copy"}
        className={cn(className)}
        onClick={(event) => {
          onClick?.(event);
          if (event.defaultPrevented) return;
          copyText(value).then(
            () => setStatus((previous) => ({ state: "copied", count: previous.count + 1 })),
            () => setStatus((previous) => ({ state: "failed", count: previous.count + 1 })),
          );
        }}
        {...props}
      >
        <span data-slot="code-block-copy-icon" aria-hidden="true">
          <IconCopy data-icon="copy" />
          <IconCheck data-icon="check" />
          <IconX data-icon="failed" />
        </span>
      </Button>
      <span aria-live="polite" className="sr-only">
        {copied ? "Copied" : status.state === "failed" ? "Copy failed" : ""}
      </span>
    </>
  );
}

const cssLength = (value: string | number | undefined) => (typeof value === "number" ? `${value}px` : (value ?? ""));

/**
 * Springs the height of the content when it changes: a Show more toggle, a new
 * max height, wrapping, or lines that stream in. It grows on the smooth spring
 * and shrinks on the exit spring, and turns around from where it is. Inside a
 * kit disclosure (a Trace or Collapsible) the disclosure already springs to
 * its content's height, so the content does not animate twice. Reduced motion
 * changes height at once.
 */
function useSpringHeight(style: React.CSSProperties | undefined, deps: React.DependencyList) {
  const reduced = !!useReducedMotion();
  const inside = useInsideDisclosure();
  const pre = React.useRef<HTMLPreElement>(null);
  const code = React.useRef<HTMLElement>(null);
  const state = React.useRef<{
    target: number;
    // Counts animations, so a superseded one cannot reset the styles.
    run: number;
    still: boolean;
    style?: React.CSSProperties;
    value?: MotionValue<number>;
    animation?: AnimationPlaybackControls;
  }>({ target: -1, run: 0, still: false });
  state.current.still = reduced || inside;
  state.current.style = style;

  const sync = React.useCallback(() => {
    const element = pre.current;
    const current = state.current;
    if (!element) return;

    const inline = element.style;
    // The values React set from the style prop, restored when the content rests.
    const rest = () => {
      inline.height = cssLength(current.style?.height);
      inline.maxHeight = cssLength(current.style?.maxHeight);
      inline.overflowY = current.style?.overflowY ?? "";
    };
    const hold = (height: number) => {
      inline.height = `${height}px`;
      inline.maxHeight = "none";
      inline.overflowY = "hidden";
    };

    // Measure the height the content would have at rest.
    if (current.animation) rest();
    const natural = element.getBoundingClientRect().height;
    if (current.animation && current.value) hold(current.value.get());

    const previous = current.target;
    if (Math.abs(natural - previous) < 0.5) return;
    current.target = natural;

    // The first layout, a hidden block (an inactive tab), a font swap while the
    // page loads and reduced motion change at once.
    const hidden = element.getClientRects().length === 0;
    const fontsLoading = document.fonts?.status === "loading";
    if (current.still || previous <= 0 || natural <= 0 || hidden || fontsLoading) {
      current.run += 1;
      current.animation?.stop();
      current.animation = undefined;
      rest();
      return;
    }

    if (!current.value) {
      const value = motionValue(previous);
      value.on("change", (height) => {
        if (current.animation) pre.current?.style.setProperty("height", `${height}px`);
      });
      current.value = value;
    }

    const value = current.value;
    if (!current.animation) value.jump(previous);
    const from = value.get();
    hold(from);

    const run = ++current.run;
    current.animation = animate(value, natural, {
      ...(natural > from ? spring.smooth : spring.exit),
      onComplete: () => {
        if (current.run !== run) return;
        current.animation = undefined;
        rest();
      },
    });
  }, []);

  React.useLayoutEffect(sync, [sync, ...deps]);

  React.useLayoutEffect(() => {
    const element = code.current;
    if (!element) return;
    const observer = new ResizeObserver(() => sync());
    observer.observe(element);
    const current = state.current;
    return () => {
      observer.disconnect();
      current.run += 1;
      current.animation?.stop();
      current.animation = undefined;
    };
  }, [sync]);

  return { pre, code };
}

function assignRef<T>(ref: React.Ref<T> | undefined, value: T | null) {
  if (typeof ref === "function") ref(value);
  else if (ref) ref.current = value;
}

/**
 * The `pre` that scrolls or wraps. It is always `dir="ltr"`, focusable so it
 * can be scrolled by keyboard, and fades its edges while it scrolls.
 */
function CodeBlockContent({
  className,
  children,
  style,
  wrap = false,
  lineNumbers = false,
  startLine = 1,
  ref,
  ...props
}: React.ComponentProps<"pre"> & {
  wrap?: boolean;
  lineNumbers?: boolean;
  startLine?: number;
}) {
  const { pre, code } = useSpringHeight(style, [className, wrap, style ? JSON.stringify(style) : ""]);
  const setRef = React.useCallback(
    (node: HTMLPreElement | null) => {
      pre.current = node;
      assignRef(ref, node);
    },
    [pre, ref],
  );

  return (
    <pre
      ref={setRef}
      data-slot="code-block-content"
      data-wrap={wrap || undefined}
      data-numbered={lineNumbers || undefined}
      dir="ltr"
      tabIndex={0}
      style={{ counterReset: `line ${startLine - 1}`, ...style }}
      className={cn(
        "min-h-0 min-w-0 overflow-auto px-4 py-3 text-start font-mono text-[13px] leading-[21px] tabular-nums outline-none group-has-data-[slot=code-block-header]/code-block:pt-1.5 group-has-data-[slot=code-block-footer]/code-block:pb-1.5 group-data-[size=sm]/code-block:px-3 group-data-[size=sm]/code-block:py-2 group-data-[size=sm]/code-block:text-[12px] group-data-[size=sm]/code-block:leading-[18px] group-data-[size=sm]/code-block:group-has-data-[slot=code-block-header]/code-block:pt-1 data-wrap:wrap-break-word data-wrap:whitespace-pre-wrap",
        className,
      )}
      {...props}
    >
      <code
        ref={code}
        data-slot="code-block-code"
        className="grid min-h-lh min-w-max content-start in-data-numbered:grid-cols-[auto_1fr] in-data-wrap:min-w-0"
      >
        {lineNumbers && typeof children === "string"
          ? children
              .replace(/\n$/, "")
              .split("\n")
              .map((line, index) => <CodeBlockLine key={index}>{line}</CodeBlockLine>)
          : children}
      </code>
    </pre>
  );
}

const codeBlockLineVariants = cva(
  "relative -mx-4 block min-h-lh px-4 group-data-[size=sm]/code-block:-mx-3 group-data-[size=sm]/code-block:px-3 before:min-w-5 before:text-end before:text-muted-foreground after:absolute after:start-1 after:top-0 after:select-none group-data-[size=sm]/code-block:after:start-0.5 in-data-numbered:col-span-2 in-data-numbered:grid in-data-numbered:grid-cols-subgrid in-data-numbered:gap-x-4 in-data-numbered:[counter-increment:line] in-data-numbered:before:content-[counter(line)] in-data-numbered:before:select-none in-data-numbered:supports-[content:counter(line)_/_'']:before:content-[counter(line)_/_''] group-data-[size=sm]/code-block:in-data-numbered:gap-x-3",
  {
    variants: {
      variant: {
        default: "",
        added: "bg-good/10 after:text-good after:content-['+'] dark:bg-good/15",
        removed: "bg-danger/10 after:text-danger after:content-['−'] dark:bg-danger/15",
        highlighted: "bg-accent-soft shadow-[inset_2px_0_0_var(--accent)]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

/**
 * One line. `added` and `removed` tint the line with the kit good and danger
 * colors and add a + or − sign, so the change does not rely on color.
 * `highlighted` calls a line out with a wash and one accent bar.
 */
function CodeBlockLine({
  className,
  variant = "default",
  children,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof codeBlockLineVariants>) {
  // An empty line holds a newline so copying a selection keeps blank lines.
  const empty =
    children === undefined ||
    children === null ||
    children === "" ||
    (Array.isArray(children) && children.length === 0);

  return (
    <span
      data-slot="code-block-line"
      data-variant={variant}
      className={cn(codeBlockLineVariants({ variant }), className)}
      {...props}
    >
      <span data-slot="code-block-line-content" className="min-w-0">
        {empty ? "\n" : children}
      </span>
    </span>
  );
}

/** A row below the content, such as for a Show more button. */
function CodeBlockFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="code-block-footer"
      className={cn(
        "flex min-w-0 shrink-0 items-center gap-2 px-4 pb-2 text-muted-foreground group-data-[size=sm]/code-block:px-3 group-data-[size=sm]/code-block:pb-1.5",
        className,
      )}
      {...props}
    />
  );
}

export {
  CodeBlock,
  CodeBlockHeader,
  CodeBlockTitle,
  CodeBlockActions,
  CodeBlockCopyButton,
  CodeBlockContent,
  CodeBlockLine,
  CodeBlockFooter,
};
