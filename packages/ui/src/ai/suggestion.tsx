import { Button } from "@sift-design/ui/button";
import { cn } from "cn";
import type { ComponentProps, KeyboardEvent } from "react";
import { useCallback } from "react";

export type SuggestionsProps = ComponentProps<"div">;

const FOCUS_KEYS = new Set(["ArrowLeft", "ArrowRight", "Home", "End"]);

// Arrow keys move between suggestions, so a long row does not take a Tab press per prompt to cross.
function moveFocus(event: KeyboardEvent<HTMLDivElement>) {
  if (!FOCUS_KEYS.has(event.key) || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const items = Array.from(
    event.currentTarget.querySelectorAll<HTMLButtonElement>('[data-slot="suggestion"]:not(:disabled)'),
  );
  const current = items.indexOf(event.target as HTMLButtonElement);
  if (current === -1) return;
  const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
  const step = event.key === "ArrowRight" ? (rtl ? -1 : 1) : event.key === "ArrowLeft" ? (rtl ? 1 : -1) : 0;
  const next =
    event.key === "Home"
      ? 0
      : event.key === "End"
        ? items.length - 1
        : Math.min(items.length - 1, Math.max(0, current + step));
  if (next === current) return;
  event.preventDefault();
  items[next].focus();
}

export const Suggestions = ({ className, children, onKeyDown, ...props }: SuggestionsProps) => (
  <div
    data-slot="suggestions"
    role="group"
    aria-label="Suggested messages"
    className={cn("-m-1 flex min-w-0 gap-2 overflow-x-auto overscroll-x-contain p-1", className)}
    onKeyDown={(event) => {
      onKeyDown?.(event);
      if (!event.defaultPrevented) moveFocus(event);
    }}
    {...props}
  >
    {children}
  </div>
);

export type SuggestionProps = Omit<ComponentProps<typeof Button>, "onClick"> & {
  suggestion: string;
  onClick?: (suggestion: string) => void;
};

export const Suggestion = ({
  suggestion,
  onClick,
  className,
  variant = "outline",
  size = "sm",
  children,
  ...props
}: SuggestionProps) => {
  const handleClick = useCallback(() => {
    onClick?.(suggestion);
  }, [onClick, suggestion]);

  return (
    <Button
      data-slot="suggestion"
      className={cn("shrink-0 rounded-full px-3 text-[13px]", className)}
      onClick={handleClick}
      size={size}
      type="button"
      variant={variant}
      {...props}
    >
      {children || suggestion}
    </Button>
  );
};
