import type { CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@sift-design/ui/card";
import { Collapsible, CollapsibleTrigger } from "@sift-design/ui/collapsible";
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@sift-design/ui/trace";
import { IconRoute } from "@tabler/icons-react";
import { cn } from "cn";
import type { ComponentProps } from "react";
import { Children, createContext, isValidElement, useContext, useMemo } from "react";

interface PlanContextValue {
  isStreaming: boolean;
}

const PlanContext = createContext<PlanContextValue | null>(null);

const usePlan = () => {
  const context = useContext(PlanContext);
  if (!context) {
    throw new Error("Plan components must be used within Plan");
  }
  return context;
};

export type PlanProps = ComponentProps<typeof Collapsible> & {
  isStreaming?: boolean;
};

/**
 * The steps an agent decided on before it started, under one Trace line that
 * opens and closes. `isStreaming` makes the line shimmer while the agent
 * works on the plan. Set it to false the moment the work stops.
 */
export const Plan = ({ className, isStreaming = false, children, asChild: _asChild, ...props }: PlanProps) => {
  const contextValue = useMemo(() => ({ isStreaming }), [isStreaming]);

  return (
    <PlanContext.Provider value={contextValue}>
      <Trace
        data-slot="plan"
        data-streaming={isStreaming}
        aria-busy={isStreaming}
        className={cn("not-prose", className)}
      >
        <TraceCollapsible {...(props as ComponentProps<typeof TraceCollapsible>)}>{children}</TraceCollapsible>
      </Trace>
    </PlanContext.Provider>
  );
};

export type PlanHeaderProps = ComponentProps<typeof CardHeader>;

/**
 * The line that opens the plan: a route icon, the title and the progress.
 * A button cannot sit inside the line, so any `PlanAction` child renders
 * beside it instead.
 */
export const PlanHeader = ({ className, children, ...props }: PlanHeaderProps) => {
  const { isStreaming } = usePlan();
  const parts = Children.toArray(children);
  const isAction = (child: (typeof parts)[number]) => isValidElement(child) && child.type === PlanAction;
  const actions = parts.filter(isAction);
  const labels = parts.filter((child) => !isAction(child));
  return (
    <div data-slot="plan-header" className={cn("flex w-full min-w-0 items-center gap-2", className)} {...props}>
      <TraceCollapsibleTrigger>
        <TraceLine status={isStreaming ? "running" : undefined}>
          <TraceIcon>
            <IconRoute />
          </TraceIcon>
          {labels}
        </TraceLine>
      </TraceCollapsibleTrigger>
      {actions}
    </div>
  );
};

export type PlanTitleProps = Omit<ComponentProps<typeof CardTitle>, "children"> & {
  children: string;
};

/** The plan's goal. It shimmers while the plan streams. */
export const PlanTitle = ({ children, className, ...props }: PlanTitleProps) => (
  <TraceTitle className={className} {...(props as ComponentProps<typeof TraceTitle>)}>
    {children}
  </TraceTitle>
);

export type PlanDescriptionProps = Omit<ComponentProps<typeof CardDescription>, "children"> & {
  children: string;
};

/** A short fact after the title, such as "2 of 4 done". Mono, with tabular figures. */
export const PlanDescription = ({ className, children, ...props }: PlanDescriptionProps) => (
  <TraceDescription className={className} {...(props as ComponentProps<typeof TraceDescription>)}>
    {children}
  </TraceDescription>
);

export type PlanActionProps = ComponentProps<typeof CardAction>;

/**
 * Controls for the plan. They sit at the end of the header row, outside the line that opens it. The negative margin
 * lets an extra-small button fit the line without making it taller, so a control can come and go without a jump.
 */
export const PlanAction = ({ className, ...props }: PlanActionProps) => (
  <div data-slot="plan-action" className={cn("-my-1 ml-auto flex shrink-0 items-center gap-1", className)} {...props} />
);

export type PlanContentProps = ComponentProps<typeof CardContent>;

/** The steps, in a Trace behind the Trace rule. Put a short paragraph first for details. */
export const PlanContent = ({ className, children, ...props }: PlanContentProps) => (
  <TraceCollapsibleContent className={className} {...(props as ComponentProps<typeof TraceCollapsibleContent>)}>
    <Trace>{children}</Trace>
  </TraceCollapsibleContent>
);

export type PlanFooterProps = ComponentProps<"div">;

/** A plain row under the plan for its actions, such as "Approve plan". */
export const PlanFooter = ({ className, ...props }: PlanFooterProps) => (
  <div data-slot="plan-footer" className={cn("mt-3 flex flex-wrap items-center gap-2", className)} {...props} />
);

export type PlanTriggerProps = ComponentProps<typeof CollapsibleTrigger>;

/** The whole header line opens the plan, so the trigger renders only its children. */
export const PlanTrigger = ({ children }: PlanTriggerProps) => <>{children}</>;
