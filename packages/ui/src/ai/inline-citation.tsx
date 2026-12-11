import type { Badge } from "@sift-design/ui/badge";
import { Button } from "@sift-design/ui/button";
import { Carousel, type CarouselApi, CarouselContent, CarouselItem } from "@sift-design/ui/carousel";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@sift-design/ui/hover-card";
import { IconArrowLeft, IconArrowRight, IconArrowUpRight } from "@tabler/icons-react";
import { cn } from "cn";
import {
  type ComponentProps,
  type FocusEvent as ReactFocusEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

export type InlineCitationProps = ComponentProps<"span">;
export const InlineCitation = ({ className, ...props }: InlineCitationProps) => (
  // No wrap at the boundary keeps the citation on the line of the word before it. The text still wraps.
  <span data-slot="inline-citation" className={cn("group inline whitespace-nowrap", className)} {...props} />
);
export type InlineCitationTextProps = ComponentProps<"span">;
export const InlineCitationText = ({ className, ...props }: InlineCitationTextProps) => (
  <span
    className={cn(
      "ai-citation-text rounded-[3px] whitespace-normal group-focus-within:bg-tint group-hover:bg-tint group-has-[[aria-expanded=true]]:bg-tint",
      className,
    )}
    {...props}
  />
);

type CitationContextValue = {
  open: boolean;
  setOpen: (open: boolean) => void;
  /** A click, tap or Enter keeps the card open until a second press, Escape, or a press or focus outside. */
  pinned: RefObject<boolean>;
  trigger: RefObject<HTMLButtonElement | null>;
  body: RefObject<HTMLDivElement | null>;
  id: string;
};
const CitationContext = createContext<CitationContextValue | null>(null);
export type InlineCitationCardProps = ComponentProps<typeof HoverCard>;
export const InlineCitationCard = ({
  open: controlled,
  defaultOpen = false,
  onOpenChange,
  children,
  ...props
}: InlineCitationCardProps) => {
  const [internal, setInternal] = useState(defaultOpen);
  const open = controlled ?? internal;
  const pinned = useRef(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const id = useId();
  const setOpen = (value: boolean) => {
    if (!value) pinned.current = false;
    setInternal(value);
    onOpenChange?.(value);
  };
  useEffect(() => {
    if (!open) return;
    const inside = (target: EventTarget | null) =>
      target instanceof Node && (trigger.current?.contains(target) || body.current?.contains(target));
    const dismiss = (event: PointerEvent | FocusEvent) => {
      if (!inside(event.target)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      trigger.current?.focus();
      setOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [open, onOpenChange]);
  return (
    <CitationContext.Provider value={{ open, setOpen, pinned, trigger, body, id }}>
      <HoverCard
        openDelay={0}
        closeDelay={120}
        {...props}
        open={open}
        onOpenChange={(value) => {
          // The pointer leaving closes a hover preview, but not a pinned card, a card that holds
          // focus, or the preview of a trigger reached with the keyboard.
          if (
            !value &&
            (pinned.current ||
              trigger.current?.matches(":focus-visible") ||
              body.current?.contains(document.activeElement))
          )
            return;
          setOpen(value);
        }}
      >
        {children}
      </HoverCard>
    </CitationContext.Provider>
  );
};

export type InlineCitationCardTriggerProps = ComponentProps<typeof Badge> & { sources: string[]; number?: number };
/** A compact secondary button in the sentence. Hover and keyboard focus preview the card; a click, tap or Enter keeps it open. */
export const InlineCitationCardTrigger = ({
  sources,
  number,
  children,
  className,
  asChild: _asChild,
  variant = "secondary",
  onClick,
  onFocus,
  onPointerDown,
  onKeyDown,
  ...props
}: InlineCitationCardTriggerProps) => {
  const context = useContext(CitationContext);
  const wasPinned = useRef(false);
  let label = "Source";
  try {
    if (sources[0]) label = new URL(sources[0]).hostname.replace(/^www\./, "");
  } catch {
    /* Invalid URLs keep a readable fallback. */
  }
  const count = `${sources.length} ${sources.length === 1 ? "source" : "sources"}`;
  const more = sources.length > 1 ? ` +${sources.length - 1}` : "";
  // The name starts with the visible label (WCAG 2.5.3, label in name). A custom label that
  // leaves the visible text out gets it in front. Custom children name themselves.
  const visible = children == null ? (number ? String(number) : `${label}${more}`) : undefined;
  const given = props["aria-label"];
  const name =
    given == null
      ? visible === undefined
        ? undefined
        : number
          ? `Citation ${number}, ${count}`
          : `${label}${more}, ${count}`
      : visible && !given.toLowerCase().includes(visible.toLowerCase())
        ? `${visible}, ${given}`
        : given;
  return (
    <HoverCardTrigger asChild>
      <Button
        {...(props as ComponentProps<typeof Button>)}
        ref={context?.trigger}
        type="button"
        variant={variant === "outline" || variant === "ghost" || variant === "link" ? variant : "secondary"}
        size="xs"
        data-citation-trigger=""
        className={cn(
          "ai-citation-trigger relative ml-1 h-[18px] min-w-[18px] rounded-full px-1.5 align-[1px] text-[12px] leading-none font-normal aria-expanded:bg-accent after:absolute after:-inset-x-1 after:-inset-y-1.5 after:content-['']",
          number && children == null && "font-mono tabular-nums",
          className,
        )}
        aria-label={name}
        aria-expanded={context?.open}
        aria-controls={context?.open ? context.id : undefined}
        aria-haspopup="dialog"
        onPointerDown={(event) => {
          wasPinned.current = (context?.open && context.pinned.current) ?? false;
          onPointerDown?.(event as unknown as ReactPointerEvent<HTMLSpanElement>);
        }}
        onFocus={(event) => {
          onFocus?.(event as unknown as ReactFocusEvent<HTMLSpanElement>);
          if (!event.defaultPrevented) context?.setOpen(true);
        }}
        onClick={(event) => {
          onClick?.(event as unknown as ReactMouseEvent<HTMLSpanElement>);
          if (event.defaultPrevented || !context) return;
          // A press on a hover preview pins it. A second press closes it. Enter (detail 0) only opens.
          if (event.detail !== 0 && wasPinned.current) return context.setOpen(false);
          context.pinned.current = true;
          context.setOpen(true);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event as unknown as ReactKeyboardEvent<HTMLSpanElement>);
          if (event.defaultPrevented || event.key !== "Tab" || event.shiftKey || !context?.open) return;
          const first = context.body.current?.querySelector<HTMLElement>("button:not(:disabled), a[href]");
          if (first) {
            event.preventDefault();
            first.focus();
          }
        }}
      >
        {children ??
          (number ? (
            number
          ) : (
            <>
              {label}
              {sources.length > 1 && <span className="text-muted-foreground"> +{sources.length - 1}</span>}
            </>
          ))}
      </Button>
    </HoverCardTrigger>
  );
};

export type InlineCitationCardBodyProps = ComponentProps<"div">;
export const InlineCitationCardBody = ({ className, onKeyDown, ...props }: InlineCitationCardBodyProps) => {
  const context = useContext(CitationContext);
  useEffect(() => {
    // Portalled content mounts after the wrapper effect. Wait for its DOM node.
    let observer: MutationObserver | undefined;
    const frame = requestAnimationFrame(() => {
      const body = context?.body.current;
      if (!body) return;
      // The hover-card primitive removes tab stops. Interactive citations restore them.
      const restore = () =>
        body.querySelectorAll<HTMLElement>("button:not(:disabled), a[href]").forEach((node) => {
          if (node.getAttribute("tabindex") === "-1") node.setAttribute("tabindex", "0");
        });
      restore();
      observer = new MutationObserver(restore);
      observer.observe(body, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ["tabindex", "disabled"],
      });
    });
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
    };
  }, [context?.open]);
  return (
    <HoverCardContent
      ref={context?.body}
      id={context?.id}
      role="dialog"
      aria-label="Citation sources"
      collisionPadding={16}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented || event.key !== "Tab") return;
        const items = [...event.currentTarget.querySelectorAll<HTMLElement>("button:not(:disabled), a[href]")].filter(
          (node) => !node.closest("[inert]"),
        );
        const index = items.indexOf(document.activeElement as HTMLElement);
        const next = items[index + (event.shiftKey ? -1 : 1)];
        if (next) {
          event.preventDefault();
          next.focus();
        } else if (event.shiftKey) {
          event.preventDefault();
          context?.trigger.current?.focus();
        } else {
          event.preventDefault();
          const trigger = context?.trigger.current;
          const following = [
            ...document.querySelectorAll<HTMLElement>(
              "button:not(:disabled), a[href], input, select, textarea, [tabindex='0']",
            ),
          ].find(
            (node) =>
              trigger &&
              !event.currentTarget.contains(node) &&
              !node.closest("[inert]") &&
              node.getClientRects().length > 0 &&
              trigger.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING,
          );
          following?.focus();
          context?.setOpen(false);
        }
      }}
      data-citation-card=""
      className={cn(
        "ai-citation-card relative w-80 max-w-[calc(100vw-2rem)] overflow-hidden p-0 text-[13px]",
        className,
      )}
      {...props}
    />
  );
};

type CitationCarouselContext = { api: CarouselApi; current: number; count: number };
const CarouselApiContext = createContext<CitationCarouselContext>({ api: undefined, current: 0, count: 0 });
export type InlineCitationCarouselProps = ComponentProps<typeof Carousel>;
export const InlineCitationCarousel = ({
  className,
  children,
  setApi: onApi,
  ...props
}: InlineCitationCarouselProps) => {
  const [api, setApi] = useState<CarouselApi>();
  const [selection, setSelection] = useState({ current: 0, count: 0 });
  useEffect(() => {
    if (!api) return;
    const update = () => {
      const root = api.rootNode().closest('[data-slot="carousel"]') ?? api.rootNode();
      const focused = document.activeElement;
      const previous = root.querySelector<HTMLButtonElement>('[aria-label="Previous source"]');
      const next = root.querySelector<HTMLButtonElement>('[aria-label="Next source"]');
      const current = api.selectedScrollSnap();
      const count = api.scrollSnapList().length;
      setSelection({ current, count });
      // A boundary button becomes disabled. Keep focus inside the active card.
      requestAnimationFrame(() => {
        if (focused === next && current === count - 1) previous?.focus();
        else if (focused === previous && current === 0) next?.focus();
        else if (focused instanceof HTMLElement && focused.closest('[data-citation-active="false"]')) {
          root.querySelector<HTMLElement>('[data-citation-active="true"] a[href]')?.focus();
        }
      });
    };
    update();
    api.on("select", update);
    api.on("reInit", update);
    return () => {
      api.off("select", update);
      api.off("reInit", update);
    };
  }, [api]);
  return (
    <CarouselApiContext.Provider value={{ api, ...selection }}>
      <Carousel
        aria-label="Citation sources"
        className={cn("ai-citation-carousel w-full", className)}
        setApi={(value) => {
          setApi(value);
          onApi?.(value);
        }}
        {...props}
      >
        {children}
      </Carousel>
    </CarouselApiContext.Provider>
  );
};
export type InlineCitationCarouselContentProps = ComponentProps<"div">;
export const InlineCitationCarouselContent = ({ className, ...props }: InlineCitationCarouselContentProps) => (
  <CarouselContent className={cn("ai-citation-track ml-0", className)} {...props} />
);
export type InlineCitationCarouselItemProps = ComponentProps<"div">;
export const InlineCitationCarouselItem = ({ className, style, ...props }: InlineCitationCarouselItemProps) => {
  const { api, current } = useContext(CarouselApiContext);
  const ref = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (api && ref.current) setIndex(api.slideNodes().indexOf(ref.current));
  }, [api]);
  const active = current === index;
  return (
    <CarouselItem
      ref={ref}
      data-citation-active={active}
      aria-hidden={!active}
      inert={!active}
      className={cn("ai-citation-slide space-y-3 p-4", className)}
      style={{ ...style, transform: `translateX(-${index * 100}%)` }}
      {...props}
    />
  );
};
export type InlineCitationCarouselHeaderProps = ComponentProps<"div">;
export const InlineCitationCarouselHeader = ({ className, ...props }: InlineCitationCarouselHeaderProps) => (
  <div className={cn("flex items-center gap-0.5 border-b bg-tint py-1 pr-1 pl-3", className)} {...props} />
);
export type InlineCitationCarouselIndexProps = ComponentProps<"div">;
export const InlineCitationCarouselIndex = ({ children, className, ...props }: InlineCitationCarouselIndexProps) => {
  const { current, count } = useContext(CarouselApiContext);
  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className={cn("flex-1 px-2 text-right font-mono text-[12px] text-muted-foreground tabular-nums", className)}
      {...props}
    >
      {children ?? `${count ? current + 1 : 0}/${count}`}
    </div>
  );
};
export type InlineCitationCarouselPrevProps = ComponentProps<"button">;
export const InlineCitationCarouselPrev = ({
  className,
  onClick,
  disabled,
  ...props
}: InlineCitationCarouselPrevProps) => {
  const { api, current } = useContext(CarouselApiContext);
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label="Previous source"
      disabled={disabled ?? current === 0}
      className={cn("ai-citation-nav text-muted-foreground", className)}
      {...props}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) api?.scrollPrev(true);
      }}
    >
      <IconArrowLeft aria-hidden />
    </Button>
  );
};
export type InlineCitationCarouselNextProps = ComponentProps<"button">;
export const InlineCitationCarouselNext = ({
  className,
  onClick,
  disabled,
  ...props
}: InlineCitationCarouselNextProps) => {
  const { api, current, count } = useContext(CarouselApiContext);
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label="Next source"
      disabled={disabled ?? current >= count - 1}
      className={cn("ai-citation-nav text-muted-foreground", className)}
      {...props}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) api?.scrollNext(true);
      }}
    >
      <IconArrowRight aria-hidden />
    </Button>
  );
};
export type InlineCitationSourceProps = ComponentProps<"div"> & { title?: string; url?: string; description?: string };
/** The title, a short description and a link to the page. The link opens in a new tab. */
export const InlineCitationSource = ({
  title,
  url,
  description,
  className,
  children,
  ...props
}: InlineCitationSourceProps) => {
  let address = url;
  try {
    if (url) {
      const parsed = new URL(url);
      address = `${parsed.hostname.replace(/^www\./, "")}${parsed.pathname === "/" ? "" : parsed.pathname}`;
    }
  } catch {
    /* Keep the address as written. */
  }
  return (
    <div className={cn("flex min-w-0 flex-col gap-1", className)} {...props}>
      {title && <h4 className="text-[14px] leading-snug font-medium tracking-[-0.01em]">{title}</h4>}
      {description && <p className="text-[13px] leading-relaxed text-muted-foreground">{description}</p>}
      {url && (
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="flex w-fit max-w-full min-w-0 items-center gap-1 rounded-sm font-mono text-[12px] text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <span className="truncate">{address}</span>
          <IconArrowUpRight aria-hidden className="size-3.5 shrink-0" />
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      )}
      {children}
    </div>
  );
};
export type InlineCitationQuoteProps = ComponentProps<"blockquote">;
export const InlineCitationQuote = ({ className, ...props }: InlineCitationQuoteProps) => (
  <blockquote
    className={cn("border-l border-line pl-3 text-[13px] leading-relaxed text-muted-foreground", className)}
    {...props}
  />
);
