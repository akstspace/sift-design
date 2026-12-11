import { Button } from "@sift-design/ui/button";
import { Marker, MarkerContent, MarkerIcon } from "@sift-design/ui/marker";
import { Tooltip, TooltipContent, TooltipTrigger } from "@sift-design/ui/tooltip";
import { cn } from "cn";
import { IconBookmark, type IconProps } from "@tabler/icons-react";
import type { ComponentProps, HTMLAttributes } from "react";

/** A separator Marker after a turn. Its content (an icon, a label and the restore button) sits between two lines. */
export type CheckpointProps = HTMLAttributes<HTMLDivElement>;
export const Checkpoint = ({ className, children, ...props }: CheckpointProps) => (
  <Marker
    variant="separator"
    data-slot="checkpoint"
    className={cn("min-w-0 py-1 text-[13px] text-muted-foreground", className)}
    {...props}
  >
    <MarkerContent className="inline-flex min-w-0 flex-wrap items-center justify-center gap-x-2 gap-y-1">
      {children}
    </MarkerContent>
  </Marker>
);

export type CheckpointIconProps = IconProps;
export const CheckpointIcon = ({ className, children, ...props }: CheckpointIconProps) => (
  <MarkerIcon>
    {children ?? <IconBookmark aria-hidden="true" className={cn("size-4 shrink-0", className)} {...props} />}
  </MarkerIcon>
);

/** The restore action: a small outline Button. Name it after the checkpoint, for example "Restore to bench 4". */
export type CheckpointTriggerProps = ComponentProps<typeof Button> & { tooltip?: string };
export const CheckpointTrigger = ({
  children,
  className,
  variant = "outline",
  size = "xs",
  tooltip,
  ...props
}: CheckpointTriggerProps) => {
  const button = (
    <Button
      data-slot="checkpoint-trigger"
      className={cn("shrink-0 text-[12px]", className)}
      size={size}
      type="button"
      variant={variant}
      {...props}
    >
      {children ?? "Restore"}
    </Button>
  );
  return tooltip ? (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent align="center" side="bottom">
        {tooltip}
      </TooltipContent>
    </Tooltip>
  ) : (
    button
  );
};
