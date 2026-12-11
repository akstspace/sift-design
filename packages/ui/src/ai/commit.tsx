import { Avatar, AvatarFallback } from "@sift-design/ui/avatar";
import { Button } from "@sift-design/ui/button";
import type { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@sift-design/ui/collapsible";
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@sift-design/ui/trace";
import {
  IconFile as FileIcon,
  IconFileArrowRight,
  IconFileMinus,
  IconFilePencil,
  IconFilePlus,
  IconGitCommit,
} from "@tabler/icons-react";
import { cn } from "cn";
import type { ComponentProps, HTMLAttributes } from "react";
import { Children, isValidElement, useCallback, useEffect, useRef, useState } from "react";
import { CopyStateIcon } from "./copy-icon";

export type CommitProps = ComponentProps<typeof Collapsible>;

/**
 * A commit as one Trace line that opens to the files it changed. Height comes
 * from the kit Collapsible: open on the smooth spring, close on the exit spring.
 */
export const Commit = ({
  className,
  children,
  open,
  defaultOpen,
  onOpenChange,
  disabled,
  asChild: _asChild,
  ...props
}: CommitProps) => (
  <Trace data-slot="commit" className={cn("not-prose", className)} {...props}>
    <TraceCollapsible
      disabled={disabled}
      {...(open !== undefined ? { open, onOpenChange: onOpenChange ?? (() => {}) } : { defaultOpen, onOpenChange })}
    >
      {children}
    </TraceCollapsible>
  </Trace>
);

export type CommitHeaderProps = ComponentProps<typeof CollapsibleTrigger>;

/**
 * The commit line. Its text goes inside the trigger; `CommitActions` sit next to
 * it, because buttons cannot sit inside a trigger. A `CommitAuthorAvatar` takes
 * the place of the commit icon. `asChild` is accepted and ignored.
 */
export const CommitHeader = ({ className, children, asChild: _asChild, ...props }: CommitHeaderProps) => {
  const items = Children.toArray(children);
  const actions = items.filter((child) => isValidElement(child) && child.type === CommitActions);
  const avatar = items.find((child) => isValidElement(child) && child.type === CommitAuthorAvatar);
  const line = items.filter((child) => !actions.includes(child) && child !== avatar);
  return (
    <div data-slot="commit-header" className="flex min-w-0 items-start gap-2">
      <TraceCollapsibleTrigger
        className={cn("items-start py-1 [&>[data-slot=trace-chevron]]:mt-0.5", className)}
        {...props}
      >
        <TraceLine className="items-start">
          {avatar ?? (
            <TraceIcon className="mt-0.5">
              <IconGitCommit />
            </TraceIcon>
          )}
          {line}
        </TraceLine>
      </TraceCollapsibleTrigger>
      {actions.length > 0 && <div className="ms-auto flex shrink-0 items-center">{actions}</div>}
    </div>
  );
};

export type CommitHashProps = HTMLAttributes<HTMLSpanElement>;

export const CommitHash = ({ className, children, ...props }: CommitHashProps) => (
  <span data-slot="commit-hash" className={cn("font-mono text-[12px] tabular-nums", className)} {...props}>
    {children}
  </span>
);

export type CommitMessageProps = HTMLAttributes<HTMLSpanElement>;

/** The title of the line. It truncates on one line. */
export const CommitMessage = ({ className, children, ...props }: CommitMessageProps) => (
  <TraceTitle data-slot="commit-message" className={cn("max-w-full", className)} {...props}>
    {children}
  </TraceTitle>
);

export type CommitMetadataProps = HTMLAttributes<HTMLDivElement>;

/** Quiet facts after the message: hash, author, time, diff size. They wrap below the message on a narrow row. */
export const CommitMetadata = ({ className, children, ...props }: CommitMetadataProps) => (
  <span
    data-slot="commit-metadata"
    className={cn("flex min-w-0 flex-wrap items-center gap-x-1.5 text-[12px] text-muted-foreground", className)}
    {...(props as HTMLAttributes<HTMLSpanElement>)}
  >
    {children}
  </span>
);

export type CommitSeparatorProps = HTMLAttributes<HTMLSpanElement>;

export const CommitSeparator = ({ className, children, ...props }: CommitSeparatorProps) => (
  <span aria-hidden="true" className={className} {...props}>
    {children ?? "·"}
  </span>
);

export type CommitInfoProps = HTMLAttributes<HTMLDivElement>;

/** The message and its metadata, on one line when they fit. */
export const CommitInfo = ({ className, children, ...props }: CommitInfoProps) => (
  <span
    data-slot="commit-info"
    className={cn("flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5", className)}
    {...(props as HTMLAttributes<HTMLSpanElement>)}
  >
    {children}
  </span>
);

export type CommitAuthorProps = HTMLAttributes<HTMLDivElement>;

export const CommitAuthor = ({ className, children, ...props }: CommitAuthorProps) => (
  <span
    data-slot="commit-author"
    className={cn("flex items-center gap-1.5", className)}
    {...(props as HTMLAttributes<HTMLSpanElement>)}
  >
    {children}
  </span>
);

export type CommitAuthorAvatarProps = ComponentProps<typeof Avatar> & {
  initials: string;
};

/** Initials in a 20px circle, in place of the commit icon. Decorative unless it has an `aria-label`. */
export const CommitAuthorAvatar = ({ initials, className, ...props }: CommitAuthorAvatarProps) => {
  const labelled = Boolean(props["aria-label"] || props["aria-labelledby"]);
  return (
    <Avatar
      data-slot="commit-avatar"
      role={labelled ? "img" : undefined}
      aria-hidden={labelled ? undefined : true}
      className={cn("size-5 bg-subtle", className)}
      {...props}
    >
      <AvatarFallback className="bg-subtle text-[12px] font-medium text-foreground">{initials}</AvatarFallback>
    </Avatar>
  );
};

export type CommitTimestampProps = HTMLAttributes<HTMLTimeElement> & {
  date: Date;
  /** Reference date for deterministic examples. Defaults to the current time. */
  now?: Date;
};

const relativeTimeFormat = new Intl.RelativeTimeFormat("en", {
  numeric: "auto",
});

const formatRelativeDate = (date: Date, now: Date) => {
  const day = (value: Date) => Date.UTC(value.getFullYear(), value.getMonth(), value.getDate());
  return relativeTimeFormat.format(Math.round((day(date) - day(now)) / 86400000), "day");
};

export const CommitTimestamp = ({ date, now = new Date(), className, children, ...props }: CommitTimestampProps) => (
  <time
    className={cn("tabular-nums", className)}
    dateTime={date.toISOString()}
    title={date.toLocaleString("en-GB")}
    {...props}
  >
    {children ?? formatRelativeDate(date, now)}
  </time>
);

export type CommitActionsProps = HTMLAttributes<HTMLDivElement>;

const handleActionsClick = (e: React.MouseEvent) => e.stopPropagation();
const handleActionsKeyDown = (e: React.KeyboardEvent) => e.stopPropagation();

export const CommitActions = ({ className, children, ...props }: CommitActionsProps) => (
  <div
    data-slot="commit-actions"
    className={cn("flex items-center gap-1", className)}
    onClick={handleActionsClick}
    onKeyDown={handleActionsKeyDown}
    role="group"
    {...props}
  >
    {children}
  </div>
);

export type CommitCopyButtonProps = ComponentProps<typeof Button> & {
  hash: string;
  onCopy?: () => void;
  onError?: (error: Error) => void;
  timeout?: number;
};

export const CommitCopyButton = ({
  hash,
  onCopy,
  onError,
  timeout = 2000,
  children,
  className,
  ...props
}: CommitCopyButtonProps) => {
  const [isCopied, setIsCopied] = useState(false);
  const timeoutRef = useRef<number>(0);

  const copyToClipboard = useCallback(async () => {
    if (typeof window === "undefined" || !navigator?.clipboard?.writeText) {
      onError?.(new Error("Clipboard API not available"));
      return;
    }

    try {
      if (!isCopied) {
        await navigator.clipboard.writeText(hash);
        setIsCopied(true);
        onCopy?.();
        timeoutRef.current = window.setTimeout(() => setIsCopied(false), timeout);
      }
    } catch (error) {
      onError?.(error as Error);
    }
  }, [hash, onCopy, onError, timeout, isCopied]);

  useEffect(
    () => () => {
      window.clearTimeout(timeoutRef.current);
    },
    [],
  );

  return (
    <>
      <Button
        type="button"
        aria-label={isCopied ? "Commit hash copied" : "Copy commit hash"}
        data-slot="commit-copy-button"
        data-copied={isCopied}
        className={cn("text-muted-foreground hover:text-foreground", className)}
        onClick={copyToClipboard}
        size="icon-sm"
        variant="ghost"
        {...props}
      >
        {children ?? <CopyStateIcon state={isCopied ? "copied" : "idle"} />}
      </Button>
      <span className="sr-only" aria-live="polite">
        {isCopied ? "Commit hash copied" : ""}
      </span>
    </>
  );
};

export type CommitContentProps = ComponentProps<typeof CollapsibleContent>;

export const CommitContent = ({ className, children, asChild: _asChild, ...props }: CommitContentProps) => (
  <TraceCollapsibleContent data-slot="commit-content" className={cn("flex flex-col gap-3", className)} {...props}>
    {children}
  </TraceCollapsibleContent>
);

export type CommitFilesProps = HTMLAttributes<HTMLDivElement>;

/** The changed files, as a Trace. Wrap a `CommitFile` in a link or a sheet trigger to open its diff. */
export const CommitFiles = ({ className, children, ...props }: CommitFilesProps) => (
  <Trace data-slot="commit-files" className={className} {...props}>
    {children}
  </Trace>
);

export type CommitFileProps = HTMLAttributes<HTMLDivElement>;

/** One changed file, as a Trace line: what changed, the path and the diff size. */
export const CommitFile = ({ className, children, ...props }: CommitFileProps) => (
  <TraceLine data-slot="commit-file" className={className} {...(props as HTMLAttributes<HTMLSpanElement>)}>
    {children}
  </TraceLine>
);

export type CommitFileInfoProps = HTMLAttributes<HTMLDivElement>;

export const CommitFileInfo = ({ className, children, ...props }: CommitFileInfoProps) => (
  <span
    data-slot="commit-file-info"
    className={cn("flex min-w-0 items-center gap-2", className)}
    {...(props as HTMLAttributes<HTMLSpanElement>)}
  >
    {children}
  </span>
);

const fileStatusLabels = {
  added: "Added",
  deleted: "Deleted",
  modified: "Edited",
  renamed: "Renamed",
};

const fileStatusIcons = {
  added: IconFilePlus,
  deleted: IconFileMinus,
  modified: IconFilePencil,
  renamed: IconFileArrowRight,
};

export type CommitFileStatusProps = HTMLAttributes<HTMLSpanElement> & {
  status: "added" | "modified" | "deleted" | "renamed";
};

/** An icon and a word: Added, Edited, Deleted or Renamed. Put it before the path. */
export const CommitFileStatus = ({ status, className, children, ...props }: CommitFileStatusProps) => {
  const Icon = fileStatusIcons[status];
  return (
    <span
      data-slot="commit-file-status"
      data-status={status}
      className={cn("flex shrink-0 items-center gap-2", className)}
      {...props}
    >
      <TraceIcon>
        <Icon />
      </TraceIcon>
      {children ?? fileStatusLabels[status]}
    </span>
  );
};

export type CommitFileIconProps = ComponentProps<typeof FileIcon>;

export const CommitFileIcon = ({ className, ...props }: CommitFileIconProps) => (
  <FileIcon aria-hidden="true" className={cn("size-4 shrink-0", className)} {...props} />
);

export type CommitFilePathProps = HTMLAttributes<HTMLSpanElement>;

/**
 * A file path in mono. When the path is a string, the folder part truncates
 * first, so a narrow row keeps the file name: "src/irriga…/zone-4-schedule.ts".
 */
export const CommitFilePath = ({ className, children, ...props }: CommitFilePathProps) => {
  const slash = typeof children === "string" ? children.lastIndexOf("/") : -1;
  return (
    <span
      data-slot="commit-file-path"
      className={cn("flex min-w-0 font-mono text-[12.5px] whitespace-nowrap", className)}
      {...props}
    >
      {slash > 0 ? (
        <>
          <span className="min-w-0 truncate">{(children as string).slice(0, slash + 1)}</span>
          <span className="max-w-full shrink-0 truncate">{(children as string).slice(slash + 1)}</span>
        </>
      ) : (
        <span className="min-w-0 truncate">{children}</span>
      )}
    </span>
  );
};

export type CommitFileChangesProps = HTMLAttributes<HTMLDivElement>;

/** The diff size, "+48 −12", in mono with tabular figures. */
export const CommitFileChanges = ({ className, children, ...props }: CommitFileChangesProps) => (
  <span
    data-slot="commit-file-changes"
    className={cn("flex shrink-0 items-center gap-1.5 font-mono text-[12px] tabular-nums", className)}
    {...(props as HTMLAttributes<HTMLSpanElement>)}
  >
    {children}
  </span>
);

export type CommitFileAdditionsProps = HTMLAttributes<HTMLSpanElement> & {
  count: number;
};

export const CommitFileAdditions = ({ count, className, children, ...props }: CommitFileAdditionsProps) => {
  if (count <= 0) {
    return null;
  }

  return (
    <span data-slot="commit-file-additions" className={className} {...props}>
      {children ?? (
        <>
          <span aria-hidden="true">+{count}</span>
          <span className="sr-only">
            {count} {count === 1 ? "addition" : "additions"}
          </span>
        </>
      )}
    </span>
  );
};

export type CommitFileDeletionsProps = HTMLAttributes<HTMLSpanElement> & {
  count: number;
};

export const CommitFileDeletions = ({ count, className, children, ...props }: CommitFileDeletionsProps) => {
  if (count <= 0) {
    return null;
  }

  return (
    <span data-slot="commit-file-deletions" className={className} {...props}>
      {children ?? (
        <>
          <span aria-hidden="true">−{count}</span>
          <span className="sr-only">
            {count} {count === 1 ? "deletion" : "deletions"}
          </span>
        </>
      )}
    </span>
  );
};
