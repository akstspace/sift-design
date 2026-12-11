import * as React from "react";
import { IconChevronRight } from "@tabler/icons-react";
import { cn } from "cn";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@sift-design/ui/collapsible";

/**
 * A list of lines for the steps an agent takes: reasoning, tool calls,
 * sources, plans and subagent runs. Each line has an icon, a title and an
 * optional description and status. A direct child that wraps a line (a link
 * or a button) gets the focus ring and the hover color.
 */
function Trace({ className, role, ...props }: React.ComponentProps<"div">) {
  // A plain div cannot carry a label. A labelled trace becomes a group of steps.
  const labelled = props["aria-label"] !== undefined || props["aria-labelledby"] !== undefined;
  return (
    <div
      data-slot="trace"
      role={role ?? (labelled ? "group" : undefined)}
      className={cn(
        "flex w-full min-w-0 flex-col gap-2 *:has-[>[data-slot=trace-line]]:flex *:has-[>[data-slot=trace-line]]:w-fit *:has-[>[data-slot=trace-line]]:max-w-full *:has-[>[data-slot=trace-line]]:min-w-0 *:has-[>[data-slot=trace-line]]:rounded-sm *:has-[>[data-slot=trace-line]]:text-left *:has-[>[data-slot=trace-line]]:outline-none *:has-[>[data-slot=trace-line]]:focus-visible:ring-2 *:has-[>[data-slot=trace-line]]:focus-visible:ring-ring *:has-[>[data-slot=trace-line]]:focus-visible:ring-offset-2 *:has-[>[data-slot=trace-line]]:focus-visible:ring-offset-background",
        className,
      )}
      {...props}
    />
  );
}

/**
 * One step. `status="running"` shimmers the title while the work runs; remove
 * it the moment the work stops. `error` uses the danger color, so pair it with
 * a title that says what failed. `pending` dims the icon of a step that has
 * not started.
 */
function TraceLine({
  className,
  status,
  ...props
}: React.ComponentProps<"span"> & {
  status?: "running" | "error" | "pending";
}) {
  return (
    <span
      data-slot="trace-line"
      data-status={status}
      className={cn(
        "flex w-fit max-w-full min-w-0 items-center gap-2 text-[13px] text-muted-foreground in-[a,button]:cursor-pointer in-[a:hover,button:hover]:text-foreground data-[status=error]:text-destructive data-[status=error]:in-[a:hover,button:hover]:text-destructive data-[status=pending]:*:data-[slot=trace-icon]:opacity-50 data-[status=running]:*:data-[slot=trace-title]:shimmer",
        className,
      )}
      {...props}
    />
  );
}

function TraceIcon({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="trace-icon"
      aria-hidden="true"
      className={cn(
        "flex size-4 shrink-0 items-center justify-center [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 [[data-slot=trace-title]~&]:-ml-1",
        className,
      )}
      {...props}
    />
  );
}

function TraceTitle({ className, ...props }: React.ComponentProps<"span">) {
  return <span data-slot="trace-title" className={cn("min-w-0 truncate", className)} {...props} />;
}

/** A short fact after the title: a duration, a count, a diff size. Mono, with tabular figures. */
function TraceDescription({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="trace-description"
      className={cn("shrink-0 font-mono text-[12px] text-muted-foreground tabular-nums", className)}
      {...props}
    />
  );
}

type CollapsibleProps = React.ComponentProps<typeof Collapsible>;

/** A line that opens to show more: the output of a tool, the text of a thought, nested steps. */
function TraceCollapsible({
  className,
  ...props
}: Omit<CollapsibleProps, "asChild" | "open"> &
  (
    | { open?: undefined }
    | {
        open: boolean;
        onOpenChange: NonNullable<CollapsibleProps["onOpenChange"]>;
      }
  )) {
  return (
    <Collapsible data-slot="trace-collapsible" className={cn("flex w-full min-w-0 flex-col", className)} {...props} />
  );
}

function TraceCollapsibleTrigger({
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof CollapsibleTrigger>, "asChild">) {
  return (
    <CollapsibleTrigger
      data-slot="trace-collapsible-trigger"
      className={cn(
        "group/trace-collapsible-trigger flex w-fit max-w-full min-w-0 cursor-pointer items-center gap-1 rounded-sm text-left text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background has-[[data-status=error]]:text-destructive",
        className,
      )}
      {...props}
    >
      {children}
      <TraceIcon data-slot="trace-chevron">
        <IconChevronRight />
      </TraceIcon>
    </CollapsibleTrigger>
  );
}

/**
 * The detail under a collapsible line, indented behind a thin rule. Its height
 * comes from the kit Collapsible: it opens on the smooth spring and closes on
 * the shorter exit spring.
 */
function TraceCollapsibleContent({
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof CollapsibleContent>, "asChild">) {
  return (
    // The spacing above and below the rule is padding on the measured box, not
    // margin on the rule, so the measured height is the same while the body
    // moves and after it settles.
    <CollapsibleContent data-slot="trace-collapsible-content" className="min-w-0 pt-2 pb-1" {...props}>
      <div
        data-slot="trace-collapsible-content-inner"
        className={cn(
          "ml-[7px] min-w-0 border-l border-line pr-1 pl-4 text-[13px] leading-relaxed wrap-break-word text-muted-foreground",
          className,
        )}
      >
        {children}
      </div>
    </CollapsibleContent>
  );
}

export {
  Trace,
  TraceLine,
  TraceIcon,
  TraceTitle,
  TraceDescription,
  TraceCollapsible,
  TraceCollapsibleTrigger,
  TraceCollapsibleContent,
};
