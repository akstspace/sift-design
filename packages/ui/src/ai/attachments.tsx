import {
  Attachment as KitAttachment,
  AttachmentAction as KitAttachmentAction,
  AttachmentActions as KitAttachmentActions,
  AttachmentContent as KitAttachmentContent,
  AttachmentDescription as KitAttachmentDescription,
  AttachmentMedia as KitAttachmentMedia,
  AttachmentTitle as KitAttachmentTitle,
} from "@sift-design/ui/attachment";
import type { Button } from "@sift-design/ui/button";
import { useInsideDisclosure } from "@sift-design/ui/collapsible";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@sift-design/ui/hover-card";
import { cn } from "cn";
import type { FileUIPart, SourceDocumentUIPart } from "ai";
import {
  IconFileText as FileTextIcon,
  IconWorld as GlobeIcon,
  IconPhoto as ImageIcon,
  IconMusic as Music2Icon,
  IconPaperclip as PaperclipIcon,
  IconVideo as VideoIcon,
  IconX as XIcon,
} from "@tabler/icons-react";
import { AnimatePresence, type HTMLMotionProps, motion, useReducedMotion } from "motion/react";
import { arrivalMotion, duration, leave, reflowTransition } from "@sift-design/tokens/motion";
import {
  type ComponentProps,
  type HTMLAttributes,
  type MouseEvent,
  type ReactNode,
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

// ============================================================================
// Types
// ============================================================================

const MotionAttachment = motion.create(KitAttachment);

export type AttachmentData = (FileUIPart & { id: string }) | (SourceDocumentUIPart & { id: string });

export type AttachmentMediaCategory = "image" | "video" | "audio" | "document" | "source" | "unknown";

export type AttachmentVariant = "grid" | "inline" | "list";

const mediaCategoryIcons: Record<AttachmentMediaCategory, typeof ImageIcon> = {
  audio: Music2Icon,
  document: FileTextIcon,
  image: ImageIcon,
  source: GlobeIcon,
  unknown: PaperclipIcon,
  video: VideoIcon,
};

// ============================================================================
// Utility Functions
// ============================================================================

export const getMediaCategory = (data: AttachmentData): AttachmentMediaCategory => {
  if (data.type === "source-document") {
    return "source";
  }

  const mediaType = data.mediaType ?? "";

  if (mediaType.startsWith("image/")) {
    return "image";
  }
  if (mediaType.startsWith("video/")) {
    return "video";
  }
  if (mediaType.startsWith("audio/")) {
    return "audio";
  }
  if (mediaType.startsWith("application/") || mediaType.startsWith("text/")) {
    return "document";
  }

  return "unknown";
};

export const getAttachmentLabel = (data: AttachmentData): string => {
  if (data.type === "source-document") {
    return data.title || data.filename || "Source";
  }

  const category = getMediaCategory(data);
  return data.filename || (category === "image" ? "Image" : "Attachment");
};

// ============================================================================
// Contexts
// ============================================================================

interface AttachmentsContextValue {
  variant: AttachmentVariant;
}

const AttachmentsContext = createContext<AttachmentsContextValue | null>(null);

interface AttachmentContextValue {
  data: AttachmentData;
  mediaCategory: AttachmentMediaCategory;
  onRemove?: () => void;
  variant: AttachmentVariant;
}

const AttachmentContext = createContext<AttachmentContextValue | null>(null);

// ============================================================================
// Hooks
// ============================================================================

export const useAttachmentsContext = () => useContext(AttachmentsContext) ?? { variant: "grid" as const };

export const useAttachmentContext = () => {
  const ctx = useContext(AttachmentContext);
  if (!ctx) {
    throw new Error("Attachment components must be used within <Attachment>");
  }
  return ctx;
};

/**
 * The container springs to its content's height, so the content below glides when a file wraps
 * onto a new row or the last one leaves. It uses reflowTransition, like the items. Inside a kit
 * disclosure the disclosure already moves the space, so this stays still.
 */
function useFrameHeight(reduced: boolean) {
  const content = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | "auto">("auto");
  const measured = useRef(false);
  useLayoutEffect(() => {
    const node = content.current;
    if (!node) return;
    const observer = new ResizeObserver(() => setHeight(node.offsetHeight));
    observer.observe(node, { box: "border-box" });
    return () => observer.disconnect();
  }, []);
  // The first measurement only replaces "auto"; it does not animate.
  const first = !measured.current;
  useEffect(() => {
    if (height !== "auto") measured.current = true;
  }, [height]);
  return {
    content,
    // The frame moves on the same spring as the items inside it, in both directions, so a
    // row that closes a gap is never clipped by a frame that shrinks faster.
    transition: first ? { duration: 0 } : reflowTransition(reduced),
    height,
  };
}

// ============================================================================
// Attachments - Container
// ============================================================================

export type AttachmentsProps = HTMLAttributes<HTMLDivElement> & {
  variant?: AttachmentVariant;
};

/**
 * A wrapping row (grid, inline) or a column (list) of kit Attachments. New items arrive on
 * `arrivalMotion`, removed items leave on the shorter exit, and the rest close the gap with
 * `reflowTransition`.
 */
export const Attachments = ({ variant = "grid", className, children, style, ...props }: AttachmentsProps) => {
  const contextValue = useMemo(() => ({ variant }), [variant]);
  const reduced = !!useReducedMotion();
  const nested = useInsideDisclosure();
  const frame = useFrameHeight(reduced);

  return (
    <AttachmentsContext.Provider value={contextValue}>
      <motion.div
        data-slot="ai-attachments"
        data-variant={variant}
        className="ai-attachments-frame w-full min-w-0"
        initial={false}
        animate={nested ? undefined : { height: frame.height }}
        transition={frame.transition}
        style={style}
        {...(props as HTMLMotionProps<"div">)}
      >
        <div
          ref={frame.content}
          className={cn(
            "ai-attachments relative flex max-w-full min-w-0",
            variant === "list" ? "w-full flex-col gap-2" : "flex-wrap items-start gap-2",
            className,
          )}
        >
          <AnimatePresence initial={false} mode="popLayout">
            {children}
          </AnimatePresence>
        </div>
      </motion.div>
    </AttachmentsContext.Provider>
  );
};

// ============================================================================
// Attachment - Item
// ============================================================================

export type AttachmentProps = HTMLAttributes<HTMLDivElement> & {
  data: AttachmentData;
  onRemove?: () => void;
};

/** One file or source, rendered as a kit Attachment: vertical in a grid, a pill inline, a row in a list. */
export const Attachment = ({ data, onRemove, className, children, ...props }: AttachmentProps) => {
  const { variant } = useAttachmentsContext();
  const reduced = !!useReducedMotion();
  const arrival = arrivalMotion(reduced);
  const mediaCategory = getMediaCategory(data);

  const contextValue = useMemo<AttachmentContextValue>(
    () => ({ data, mediaCategory, onRemove, variant }),
    [data, mediaCategory, onRemove, variant],
  );

  return (
    <AttachmentContext.Provider value={contextValue}>
      <MotionAttachment
        orientation={variant === "grid" ? "vertical" : "horizontal"}
        size={variant === "inline" ? "xs" : "default"}
        data-variant={variant}
        data-media={mediaCategory}
        role="group"
        aria-label={getAttachmentLabel(data)}
        className={cn(
          "ai-attachment",
          variant === "inline" && "h-8 min-w-0 gap-1.5 pr-1",
          variant === "list" && "w-full min-w-0",
          className,
        )}
        {...(props as HTMLMotionProps<"div">)}
        layout={reduced ? false : "position"}
        initial={arrival.initial}
        animate={arrival.animate}
        exit={arrival.exit}
        transition={{ layout: reflowTransition(reduced) }}
      >
        {children}
      </MotionAttachment>
    </AttachmentContext.Provider>
  );
};

// ============================================================================
// AttachmentPreview - Media preview
// ============================================================================

export type AttachmentPreviewProps = HTMLAttributes<HTMLDivElement> & {
  fallbackIcon?: ReactNode;
};

export const AttachmentPreview = ({ fallbackIcon, className, ...props }: AttachmentPreviewProps) => {
  const { data, mediaCategory, variant } = useAttachmentContext();

  const renderContent = () => {
    if (mediaCategory === "image" && data.type === "file" && data.url) {
      return (
        <img
          alt={data.filename || "Image"}
          className="size-full object-cover"
          height={variant === "grid" ? 96 : 40}
          src={data.url}
          width={variant === "grid" ? 96 : 40}
        />
      );
    }

    if (mediaCategory === "video" && data.type === "file" && data.url) {
      return <video aria-hidden className="size-full object-cover" muted src={data.url} />;
    }

    const Icon = mediaCategoryIcons[mediaCategory];
    return fallbackIcon ?? <Icon aria-hidden className="text-muted-foreground" />;
  };

  return (
    <KitAttachmentMedia
      variant={mediaCategory === "image" || mediaCategory === "video" ? "image" : "icon"}
      className={cn(variant === "inline" && "size-6 w-6! rounded-full!", className)}
      {...props}
    >
      {renderContent()}
    </KitAttachmentMedia>
  );
};

// ============================================================================
// AttachmentInfo - Name and type display
// ============================================================================

export type AttachmentInfoProps = HTMLAttributes<HTMLDivElement> & {
  showMediaType?: boolean;
};

export const AttachmentInfo = ({ showMediaType = false, className, ...props }: AttachmentInfoProps) => {
  const { data, variant } = useAttachmentContext();
  const label = getAttachmentLabel(data);

  return (
    <KitAttachmentContent className={cn(variant === "inline" && "pr-0.5", className)} {...props}>
      <KitAttachmentTitle className={cn(variant === "inline" ? "text-[13px] font-normal" : "text-[13px]")}>
        {label}
      </KitAttachmentTitle>
      {showMediaType && data.mediaType && (
        <KitAttachmentDescription className="text-[12px]">{data.mediaType}</KitAttachmentDescription>
      )}
    </KitAttachmentContent>
  );
};

// ============================================================================
// AttachmentRemove - Remove button
// ============================================================================

export type AttachmentRemoveProps = ComponentProps<typeof Button> & {
  label?: string;
};

/** The kit attachment action: a ghost icon button that removes the file. It is always visible. */
export const AttachmentRemove = ({
  label = "Remove",
  className,
  children,
  onClick,
  ...props
}: AttachmentRemoveProps) => {
  const { onRemove, variant } = useAttachmentContext();

  if (!onRemove) {
    return null;
  }

  return (
    <KitAttachmentActions>
      <KitAttachmentAction
        aria-label={label}
        className={cn(
          "ai-attachment-remove text-muted-foreground hover:text-foreground",
          variant === "grid" && "rounded-full border bg-card hover:bg-card",
          variant === "inline" && "size-[24px] rounded-full",
          className,
        )}
        onClick={(event: MouseEvent<HTMLButtonElement>) => {
          event.stopPropagation();
          onClick?.(event);
          if (!event.defaultPrevented) onRemove();
        }}
        type="button"
        {...props}
      >
        {children ?? <XIcon aria-hidden />}
      </KitAttachmentAction>
    </KitAttachmentActions>
  );
};

// ============================================================================
// AttachmentHoverCard - Hover preview
// ============================================================================

export type AttachmentHoverCardProps = ComponentProps<typeof HoverCard>;

export const AttachmentHoverCard = ({ openDelay = 0, closeDelay = 0, ...props }: AttachmentHoverCardProps) => (
  <HoverCard closeDelay={closeDelay} openDelay={openDelay} {...props} />
);

export type AttachmentHoverCardTriggerProps = ComponentProps<typeof HoverCardTrigger>;

export const AttachmentHoverCardTrigger = (props: AttachmentHoverCardTriggerProps) => <HoverCardTrigger {...props} />;

export type AttachmentHoverCardContentProps = ComponentProps<typeof HoverCardContent>;

export const AttachmentHoverCardContent = ({
  align = "start",
  className,
  ...props
}: AttachmentHoverCardContentProps) => (
  <HoverCardContent
    align={align}
    className={cn("w-auto max-w-[calc(100vw-2rem)] p-3 text-[13px]", className)}
    {...props}
  />
);

// ============================================================================
// AttachmentEmpty - Empty state
// ============================================================================

export type AttachmentEmptyProps = HTMLAttributes<HTMLDivElement>;

/**
 * A calm sentence in a dashed frame, the kit idle attachment line. It fades in and out. When the
 * last files leave, it waits for their 0.12s exit fade, so the two do not overlap.
 */
export const AttachmentEmpty = ({ className, children, ...props }: AttachmentEmptyProps) => {
  const reduced = useReducedMotion();
  return (
    <motion.div
      data-slot="ai-attachments-empty"
      className={cn(
        "w-full rounded-lg border border-dashed px-4 py-5 text-center text-[13px] text-muted-foreground",
        className,
      )}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: duration.quick, ease: "linear", delay: reduced ? 0.06 : 0.1 } }}
      exit={{ opacity: 0, transition: { duration: duration.instant, ease: leave } }}
      {...(props as HTMLMotionProps<"div">)}
    >
      {children ?? "No attachments"}
    </motion.div>
  );
};
