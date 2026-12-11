import { type CollapsibleContent, CollapsibleTrigger } from "@sift-design/ui/collapsible";
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@sift-design/ui/trace";
import { IconArrowUpRight, IconWorld } from "@tabler/icons-react";
import { cn } from "cn";
import type { ComponentProps } from "react";

const hostname = (href?: string) => {
  if (!href) return undefined;
  try {
    return new URL(href).hostname.replace(/^www\./, "");
  } catch {
    return undefined;
  }
};

export type SourcesProps = ComponentProps<"div"> & {
  /** Controls the list. Pair with `onOpenChange`. */
  open?: boolean;
  /** Opens the list on first render. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
};

/** A Trace with one collapsible line: "Used 4 sources", which opens into a link for each source. */
export const Sources = ({ className, children, open, defaultOpen, onOpenChange, ...props }: SourcesProps) => (
  <Trace data-slot="sources" className={cn("not-prose", className)} {...props}>
    {open === undefined ? (
      <TraceCollapsible defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
        {children}
      </TraceCollapsible>
    ) : (
      <TraceCollapsible open={open} onOpenChange={onOpenChange ?? (() => {})}>
        {children}
      </TraceCollapsible>
    )}
  </Trace>
);

export type SourcesTriggerProps = ComponentProps<typeof CollapsibleTrigger> & { count: number };

export const SourcesTrigger = ({ className, count, children, asChild, ...props }: SourcesTriggerProps) => {
  // A custom trigger element keeps the disclosure behavior and brings its own look.
  if (asChild)
    return (
      <CollapsibleTrigger asChild className={className} {...props}>
        {children}
      </CollapsibleTrigger>
    );
  return (
    <TraceCollapsibleTrigger className={className} {...props}>
      <TraceLine>
        <TraceIcon>
          <IconWorld />
        </TraceIcon>
        <TraceTitle>
          {children ?? (
            <>
              Used <span className="font-mono tabular-nums">{count}</span> {count === 1 ? "source" : "sources"}
            </>
          )}
        </TraceTitle>
      </TraceLine>
    </TraceCollapsibleTrigger>
  );
};

export type SourcesContentProps = ComponentProps<typeof CollapsibleContent>;

export const SourcesContent = ({ className, children, asChild: _asChild, ...props }: SourcesContentProps) => (
  <TraceCollapsibleContent className={className} {...props}>
    <Trace>{children}</Trace>
  </TraceCollapsibleContent>
);

export type SourceProps = ComponentProps<"a">;

/** One link in the list. `title` is the visible name; without it the hostname is used. Children replace the name. */
export const Source = ({ href, title, children, className, target = "_blank", rel, ...props }: SourceProps) => (
  <a
    data-slot="source"
    className={className}
    href={href}
    target={target}
    rel={rel ?? (target === "_blank" ? "noreferrer" : undefined)}
    {...props}
  >
    <TraceLine>
      <TraceIcon>
        <IconWorld />
      </TraceIcon>
      <TraceTitle>
        {children ?? title ?? hostname(href) ?? href}
        {target === "_blank" && <span className="sr-only"> (opens in a new tab)</span>}
      </TraceTitle>
      <TraceIcon>
        <IconArrowUpRight />
      </TraceIcon>
    </TraceLine>
  </a>
);
