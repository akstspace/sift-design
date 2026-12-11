import { Button } from "@sift-design/ui/button";
import { Collapsible } from "@sift-design/ui/collapsible";
import { duration, leave, selectionSpring, spring } from "@sift-design/tokens/motion";
import { IconChevronRight, IconFile, IconFolder, IconFolderOpen } from "@tabler/icons-react";
import { cn } from "cn";
import { LayoutGroup, motion, useReducedMotion } from "motion/react";
import type { HTMLAttributes, KeyboardEvent, ReactNode, Ref } from "react";
import {
  Children,
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

interface FileTreeContextType {
  expandedPaths: Set<string>;
  togglePath: (path: string) => void;
  selectedPath?: string;
  onSelect?: (path: string) => void;
  focusedPath?: string;
  setFocusedPath: (path: string) => void;
}
const FileTreeContext = createContext<FileTreeContextType>({
  expandedPaths: new Set(),
  togglePath: () => {},
  setFocusedPath: () => {},
});
const DepthContext = createContext(1);
const ParentContext = createContext<string | undefined>(undefined);

/** Rows inside a closed folder are inert, so they are not visible rows. */
const visibleItems = (root: HTMLElement | null) =>
  Array.from(root?.querySelectorAll<HTMLElement>('[role="treeitem"]') ?? []).filter((item) => !item.closest("[inert]"));

export type FileTreeProps = Omit<HTMLAttributes<HTMLDivElement>, "onSelect"> & {
  expanded?: Set<string>;
  defaultExpanded?: Set<string>;
  selectedPath?: string;
  onSelect?: (path: string) => void;
  onExpandedChange?: (expanded: Set<string>) => void;
};

/**
 * Files as a tree. Up and Down move between visible rows, Right opens a folder or
 * enters it, Left closes a folder or goes to its parent, Home and End jump, and
 * Enter or Space selects. One row is in the Tab order.
 */
export const FileTree = ({
  expanded: controlledExpanded,
  defaultExpanded = new Set(),
  selectedPath,
  onSelect,
  onExpandedChange,
  className,
  children,
  onKeyDown,
  ...props
}: FileTreeProps) => {
  const [internalExpanded, setInternalExpanded] = useState(defaultExpanded);
  const [focusedPath, setFocusedPath] = useState(selectedPath);
  const expandedPaths = controlledExpanded ?? internalExpanded;
  const root = useRef<HTMLDivElement>(null);
  const id = useId();
  const togglePath = useCallback(
    (path: string) => {
      const next = new Set(expandedPaths);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      setInternalExpanded(next);
      onExpandedChange?.(next);
    },
    [expandedPaths, onExpandedChange],
  );
  // Keep the Tab stop on a visible row, for example after its folder closes.
  useLayoutEffect(() => {
    const items = visibleItems(root.current);
    if (!items.some((item) => item.dataset.path === focusedPath)) {
      const selected = items.find((item) => item.dataset.path === selectedPath);
      setFocusedPath((selected ?? items[0])?.dataset.path);
    }
  }, [expandedPaths, focusedPath, selectedPath, children]);
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    const current = event.target as HTMLElement;
    if (event.defaultPrevented || current.getAttribute("role") !== "treeitem") return;
    const items = visibleItems(root.current);
    const index = items.indexOf(current);
    const path = current.dataset.path!;
    const folder = current.dataset.folder === "true";
    const byPath = (target?: string) => items.find((item) => item.dataset.path === target);
    let next: HTMLElement | undefined;
    switch (event.key) {
      case "ArrowDown":
        next = items[Math.min(index + 1, items.length - 1)];
        break;
      case "ArrowUp":
        next = items[Math.max(index - 1, 0)];
        break;
      case "Home":
        next = items[0];
        break;
      case "End":
        next = items[items.length - 1];
        break;
      case "ArrowRight":
        if (folder) {
          if (!expandedPaths.has(path)) togglePath(path);
          else next = items.find((item) => item.dataset.parentPath === path);
        }
        break;
      case "ArrowLeft":
        if (folder && expandedPaths.has(path)) togglePath(path);
        else next = byPath(current.dataset.parentPath);
        break;
      case "Enter":
      case " ":
        if (folder) togglePath(path);
        onSelect?.(path);
        break;
      default:
        return;
    }
    event.preventDefault();
    if (next) {
      setFocusedPath(next.dataset.path!);
      next.focus();
    }
  };
  const value = useMemo(
    () => ({ expandedPaths, togglePath, selectedPath, onSelect, focusedPath, setFocusedPath }),
    [expandedPaths, togglePath, selectedPath, onSelect, focusedPath],
  );
  return (
    <FileTreeContext.Provider value={value}>
      <LayoutGroup id={id}>
        <div
          ref={root}
          data-slot="file-tree"
          role="tree"
          aria-label="Files"
          className={cn("isolate flex min-w-0 flex-col font-mono text-[13px]", className)}
          onKeyDown={handleKeyDown}
          {...props}
        >
          {children}
        </div>
      </LayoutGroup>
    </FileTreeContext.Provider>
  );
};

export type FileTreeIconProps = HTMLAttributes<HTMLSpanElement>;
export const FileTreeIcon = ({ className, ...props }: FileTreeIconProps) => (
  <span
    aria-hidden="true"
    data-slot="file-tree-icon"
    className={cn("flex shrink-0 items-center text-muted-foreground [&_svg]:size-4", className)}
    {...props}
  />
);

export type FileTreeNameProps = HTMLAttributes<HTMLSpanElement>;
export const FileTreeName = ({ className, ...props }: FileTreeNameProps) => (
  <span data-slot="file-tree-name" className={cn("min-w-0 truncate", className)} {...props} />
);

/**
 * The selected row's wash. One shared layoutId moves it between rows on
 * selectionSpring. Rows do not form their own layers, so the wash passes under
 * the text of every row it crosses. It sits above the hover color and below
 * the text, which file-tree.css lifts to z-index 1.
 */
function Selection({ selected }: { selected: boolean }) {
  const reduced = useReducedMotion();
  return selected ? (
    <motion.span
      aria-hidden="true"
      data-slot="file-tree-selection"
      className="pointer-events-none absolute inset-0 z-0 rounded-md bg-accent-soft"
      layoutId={reduced ? undefined : "file-tree-selection"}
      initial={false}
      transition={reduced ? { duration: duration.instant } : selectionSpring}
    />
  ) : null;
}

type RowProps = HTMLAttributes<HTMLDivElement> & {
  ref?: Ref<HTMLDivElement>;
  path: string;
  folder?: boolean;
  expanded?: boolean;
  onActivate: () => void;
};

/**
 * One row: a ghost Button that is also the tree item. It owns focus, level,
 * selection and, for a folder, the expanded state.
 */
function Row({ path, folder, expanded, onActivate, className, children, onFocus, onClick, ref, ...props }: RowProps) {
  const { selectedPath, focusedPath, setFocusedPath } = useContext(FileTreeContext);
  const depth = useContext(DepthContext);
  const parentPath = useContext(ParentContext);
  const selected = selectedPath === path;
  return (
    <Button
      asChild
      variant="ghost"
      size="sm"
      className={cn(
        "w-full min-w-0 cursor-pointer justify-start gap-1.5 px-2 text-[13px] font-normal text-foreground has-[>svg]:px-2",
        className,
      )}
    >
      <div
        ref={ref}
        role="treeitem"
        data-slot="file-tree-row"
        data-path={path}
        data-parent-path={parentPath}
        data-folder={folder ? "true" : undefined}
        aria-level={depth}
        aria-expanded={folder ? expanded : undefined}
        aria-selected={selected}
        tabIndex={focusedPath === path ? 0 : -1}
        onFocus={(event) => {
          setFocusedPath(path);
          onFocus?.(event);
        }}
        onClick={(event) => {
          event.currentTarget.focus();
          onActivate();
          onClick?.(event);
        }}
        {...props}
      >
        <Selection selected={selected} />
        {children}
      </div>
    </Button>
  );
}

/**
 * A folder's children, in a group. This matches the kit Collapsible body: the
 * height springs to the measured content on spring.smooth, closes on
 * spring.exit, and the content fades. It is written here because a tree may
 * hold only tree items and groups, and the kit body always writes
 * `aria-hidden`, also `aria-hidden="false"` when open, which a tree does not allow.
 */
function FolderBody({ open, children }: { open: boolean; children: ReactNode }) {
  const reduced = useReducedMotion();
  const content = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);
  const previous = useRef(height);
  const shrinking = open && height < previous.current;
  useEffect(() => {
    previous.current = height;
  }, [height]);
  const [settled, setSettled] = useState(false);
  useLayoutEffect(() => setSettled(false), [open, height]);
  useLayoutEffect(() => {
    if (!content.current) return;
    const measure = () => setHeight(content.current?.getBoundingClientRect().height ?? 0);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(content.current);
    return () => observer.disconnect();
  }, []);
  return (
    <motion.div
      role="group"
      data-slot="file-tree-folder-body"
      initial={false}
      animate={{ height: open ? height : 0, opacity: open ? 1 : 0 }}
      transition={{
        height: reduced ? { duration: 0 } : open && !shrinking ? spring.smooth : spring.exit,
        opacity: { duration: open ? duration.quick : duration.instant, ease: open ? "linear" : leave },
      }}
      onAnimationComplete={() => setSettled(true)}
      style={{ overflow: open && settled ? "visible" : "hidden" }}
      inert={!open}
      aria-hidden={open ? undefined : true}
    >
      <div ref={content}>{children}</div>
    </motion.div>
  );
}

export type FileTreeFolderProps = HTMLAttributes<HTMLDivElement> & { path: string; name: string };

/**
 * A folder: a kit Collapsible. Its row toggles it, and its children open on the
 * smooth spring and close on the exit spring. `className` goes on the folder; other props go on
 * its row, the tree item.
 */
export const FileTreeFolder = ({ path, name, className, children, ...props }: FileTreeFolderProps) => {
  const { expandedPaths, togglePath, onSelect } = useContext(FileTreeContext);
  const depth = useContext(DepthContext);
  const expanded = expandedPaths.has(path);
  return (
    <Collapsible
      open={expanded}
      onOpenChange={() => togglePath(path)}
      data-slot="file-tree-folder"
      className={className}
    >
      <Row
        path={path}
        folder
        expanded={expanded}
        onActivate={() => {
          togglePath(path);
          onSelect?.(path);
        }}
        {...props}
      >
        <IconChevronRight aria-hidden="true" data-slot="file-tree-chevron" className="text-muted-foreground" />
        <FileTreeIcon>{expanded ? <IconFolderOpen /> : <IconFolder />}</FileTreeIcon>
        <FileTreeName>{name}</FileTreeName>
      </Row>
      <FolderBody open={expanded}>
        <div data-slot="file-tree-folder-content" className="ms-4 border-s border-line ps-[5px]">
          <DepthContext.Provider value={depth + 1}>
            <ParentContext.Provider value={path}>{children}</ParentContext.Provider>
          </DepthContext.Provider>
        </div>
      </FolderBody>
    </Collapsible>
  );
};

export type FileTreeFileProps = HTMLAttributes<HTMLDivElement> & { path: string; name: string; icon?: ReactNode };

/**
 * A file: a ghost Button row that selects it. `FileTreeActions` render next to
 * the row, not inside it. `className` goes on the file; other props go on its row.
 */
export const FileTreeFile = ({ path, name, icon, className, children, ...props }: FileTreeFileProps) => {
  const { onSelect } = useContext(FileTreeContext);
  const items = Children.toArray(children);
  const actions = items.filter((child) => isValidElement(child) && child.type === FileTreeActions);
  const content = items.filter((child) => !actions.includes(child));
  return (
    <div data-slot="file-tree-file" data-path={path} className={cn("flex min-w-0 items-center gap-1", className)}>
      <Row
        path={path}
        aria-label={content.length > 0 ? undefined : name}
        onActivate={() => onSelect?.(path)}
        {...props}
      >
        {content.length > 0 ? (
          content
        ) : (
          <>
            <span aria-hidden="true" className="size-4 shrink-0" />
            <FileTreeIcon>{icon ?? <IconFile />}</FileTreeIcon>
            <FileTreeName>{name}</FileTreeName>
          </>
        )}
      </Row>
      {actions}
    </div>
  );
};

export type FileTreeActionsProps = HTMLAttributes<HTMLDivElement>;
export const FileTreeActions = ({ className, onClick, onKeyDown, ...props }: FileTreeActionsProps) => (
  <div
    data-slot="file-tree-actions"
    role="group"
    className={cn("flex shrink-0 items-center gap-1", className)}
    onClick={(event) => {
      event.stopPropagation();
      onClick?.(event);
    }}
    onKeyDown={(event) => {
      event.stopPropagation();
      onKeyDown?.(event);
    }}
    {...props}
  />
);
