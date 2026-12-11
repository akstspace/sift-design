import { cn } from "cn";
import { type CSSProperties, type ElementType, memo } from "react";

export type TextShimmerProps = {
  children: string;
  as?: ElementType;
  className?: string;
  /** Seconds for one sweep. Leave it out for the shared 2s sweep. */
  duration?: number;
  /** Pixels of highlight per character. Leave it out for the shared band width. */
  spread?: number;
};

const ShimmerComponent = ({ children, as: Component = "p", className, duration, spread }: TextShimmerProps) => (
  <Component
    data-slot="ai-shimmer"
    className={cn("shimmer inline-block text-[14px] text-muted-foreground", className)}
    style={
      {
        "--shimmer-duration": duration === undefined ? undefined : `${Math.max(0.1, duration)}s`,
        "--shimmer-spread": spread === undefined ? undefined : `${Math.max(0, children.length * spread)}px`,
      } as CSSProperties
    }
  >
    {children}
  </Component>
);

// The element type stays stable while streamed text changes, so the sweep never restarts.
export const Shimmer = memo(ShimmerComponent);
