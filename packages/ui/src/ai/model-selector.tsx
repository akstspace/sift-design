import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@sift-design/ui/command";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@sift-design/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@sift-design/ui/dropdown-menu";
import { IconCheck } from "@tabler/icons-react";
import { useCommandState } from "cmdk";
import { cn } from "cn";
import {
  Children,
  type ComponentProps,
  type ReactNode,
  createContext,
  isValidElement,
  useContext,
  useId,
  useMemo,
} from "react";

/**
 * Model Selector renders the shadcn/ui pattern: a dropdown menu with a radio group, one menu for the
 * model and one for the effort. A selector that contains `ModelSelectorInput` or `ModelSelectorEmpty`
 * keeps the searchable command dialog, because a menu has no search field. Every part reads the mode
 * from its root, so the same parts work in both.
 */
type Mode = "menu" | "search";
const ModeContext = createContext<Mode>("menu");
const useMode = () => useContext(ModeContext);

type ListValue = { value?: string; onValueChange?: (value: string) => void };
const ListValueContext = createContext<ListValue>({});

/** Parts that only make sense with search. Filled in after they are defined. */
const searchParts = new Set<unknown>();
const usesSearch = (node: ReactNode, depth = 0): boolean =>
  depth < 12 &&
  Children.toArray(node).some(
    (child) =>
      isValidElement<{ children?: ReactNode }>(child) &&
      (searchParts.has(child.type) || usesSearch(child.props.children, depth + 1)),
  );

export type ModelSelectorProps = ComponentProps<typeof DropdownMenu> & {
  /** Force the searchable dialog (`true`) or the menu (`false`). By default a selector with `ModelSelectorInput` searches. */
  searchable?: boolean;
};

export const ModelSelector = ({ searchable, dir, children, ...props }: ModelSelectorProps) => {
  const mode: Mode = (searchable ?? usesSearch(children)) ? "search" : "menu";
  return (
    <ModeContext.Provider value={mode}>
      {mode === "search" ? (
        <Dialog {...props}>{children}</Dialog>
      ) : (
        <DropdownMenu dir={dir} {...props}>
          {children}
        </DropdownMenu>
      )}
    </ModeContext.Provider>
  );
};

export type ModelSelectorTriggerProps = ComponentProps<typeof DropdownMenuTrigger>;

export const ModelSelectorTrigger = (props: ModelSelectorTriggerProps) =>
  useMode() === "search" ? <DialogTrigger {...props} /> : <DropdownMenuTrigger {...props} />;

export type ModelSelectorContentProps = ComponentProps<typeof DropdownMenuContent> & {
  /** The menu's accessible name, or the search dialog's title. The dialog defaults to "Choose a model". */
  title?: ReactNode;
  /** Search dialog only: show the close button. */
  showCloseButton?: boolean;
  /** Search dialog only. */
  onOpenAutoFocus?: ComponentProps<typeof DialogContent>["onOpenAutoFocus"];
};

export const ModelSelectorContent = ({
  className,
  children,
  title,
  showCloseButton,
  onOpenAutoFocus,
  ...props
}: ModelSelectorContentProps) => {
  const mode = useMode();
  if (mode === "search") {
    const {
      side: _side,
      sideOffset: _sideOffset,
      align: _align,
      alignOffset: _alignOffset,
      arrowPadding: _arrowPadding,
      avoidCollisions: _avoidCollisions,
      collisionBoundary: _collisionBoundary,
      collisionPadding: _collisionPadding,
      sticky: _sticky,
      hideWhenDetached: _hideWhenDetached,
      updatePositionStrategy: _updatePositionStrategy,
      loop: _loop,
      ...dialogProps
    } = props;
    return (
      <DialogContent
        className={cn("ai-model-selector gap-0 overflow-hidden p-0", className)}
        showCloseButton={showCloseButton}
        onOpenAutoFocus={onOpenAutoFocus}
        {...dialogProps}
      >
        <DialogTitle className="sr-only">{title ?? "Choose a model"}</DialogTitle>
        <DialogDescription className="sr-only">
          Search models by name or provider. Use arrow keys to choose a model.
        </DialogDescription>
        <Command className="**:data-[slot=command-input-wrapper]:h-auto">{children}</Command>
      </DialogContent>
    );
  }
  return (
    <DropdownMenuContent
      align="start"
      aria-label={typeof title === "string" ? title : undefined}
      className={cn("ai-model-selector min-w-48", className)}
      {...props}
    >
      {children}
    </DropdownMenuContent>
  );
};

export type ModelSelectorDialogProps = ComponentProps<typeof CommandDialog>;

/** The searchable command dialog on its own root. Use the same input, list, group and item parts inside it. */
export const ModelSelectorDialog = ({ className, ...props }: ModelSelectorDialogProps) => (
  <ModeContext.Provider value="search">
    <CommandDialog
      title="Choose a model"
      description="Search models by name or provider."
      className={cn("ai-model-selector", className)}
      {...props}
    />
  </ModeContext.Provider>
);

export type ModelSelectorInputProps = ComponentProps<typeof CommandInput>;

/** Search field. It needs the search dialog, so a menu renders nothing here. */
export const ModelSelectorInput = ({ className, ...props }: ModelSelectorInputProps) =>
  useMode() === "search" ? (
    <CommandInput className={cn("-ml-1 h-12 py-3 pr-2 pl-2 text-[13px]", className)} {...props} />
  ) : null;

export type ModelSelectorListProps = ComponentProps<typeof CommandList> & {
  /** The selected model. In the menu it checks the radio item; in the search dialog it marks the item. */
  value?: string;
  onValueChange?: (value: string) => void;
};

export const ModelSelectorList = ({ value, onValueChange, label, ...props }: ModelSelectorListProps) => {
  const mode = useMode();
  const list = useMemo(() => ({ value, onValueChange }), [value, onValueChange]);
  if (mode === "search")
    return (
      <ListValueContext.Provider value={list}>
        <CommandList label={label} {...props} />
      </ListValueContext.Provider>
    );
  return <DropdownMenuRadioGroup value={value} onValueChange={onValueChange} aria-label={label} {...props} />;
};

export type ModelSelectorEmptyProps = ComponentProps<typeof CommandEmpty>;

/** Shown when a search matches nothing. A menu is never filtered, so it renders nothing there. */
export const ModelSelectorEmpty = (props: ModelSelectorEmptyProps) =>
  useMode() === "search" ? <CommandEmpty {...props} /> : null;

export type ModelSelectorGroupProps = ComponentProps<typeof CommandGroup>;

export const ModelSelectorGroup = ({ heading, value, forceMount, children, ...props }: ModelSelectorGroupProps) => {
  const mode = useMode();
  const labelId = useId();
  if (mode === "search")
    return (
      <CommandGroup heading={heading} value={value} forceMount={forceMount} {...props}>
        {children}
      </CommandGroup>
    );
  return (
    <DropdownMenuGroup aria-labelledby={heading != null ? labelId : undefined} {...props}>
      {heading != null && (
        <DropdownMenuLabel id={labelId} className="pt-2 pb-1 text-[12px] font-medium text-muted-foreground">
          {heading}
        </DropdownMenuLabel>
      )}
      {children}
    </DropdownMenuGroup>
  );
};

export type ModelSelectorItemProps = ComponentProps<typeof CommandItem>;

/**
 * One model. In the menu it is a radio item: picking it sets the list value and closes the menu.
 * `onSelect` receives the item's `value` in both modes.
 */
export const ModelSelectorItem = ({
  value,
  keywords,
  forceMount,
  onSelect,
  disabled,
  className,
  children,
  ...props
}: ModelSelectorItemProps) => {
  const mode = useMode();
  const list = useContext(ListValueContext);
  const fallback = useId();
  if (mode === "search") {
    const checked = list.value !== undefined && value !== undefined && list.value === value;
    return (
      <CommandItem
        value={value}
        keywords={keywords}
        forceMount={forceMount}
        disabled={disabled}
        aria-current={checked || undefined}
        className={className}
        onSelect={(selected) => {
          onSelect?.(selected);
          list.onValueChange?.(value ?? selected);
        }}
        {...props}
      >
        {children}
        {checked && <IconCheck aria-hidden className="ml-auto size-4 text-foreground" />}
      </CommandItem>
    );
  }
  return (
    <DropdownMenuRadioItem
      value={value ?? fallback}
      disabled={disabled}
      className={cn("min-h-9 gap-2.5", className)}
      onSelect={() => onSelect?.(value ?? "")}
      {...props}
    >
      {children}
    </DropdownMenuRadioItem>
  );
};

export type ModelSelectorShortcutProps = ComponentProps<typeof CommandShortcut>;

export const ModelSelectorShortcut = (props: ModelSelectorShortcutProps) =>
  useMode() === "search" ? <CommandShortcut {...props} /> : <DropdownMenuShortcut {...props} />;

export type ModelSelectorSeparatorProps = ComponentProps<typeof CommandSeparator>;

/**
 * In the search list the line is only decoration. A listbox may own only options and groups, so
 * it renders a plain hidden line, not the cmdk separator role. Like cmdk, it hides while a search
 * is typed unless `alwaysRender` is set.
 */
const SearchSeparator = ({ alwaysRender, className, ...props }: ModelSelectorSeparatorProps) => {
  const searching = useCommandState((state) => state.search !== "");
  if (searching && !alwaysRender) return null;
  return (
    <div
      data-slot="command-separator"
      aria-hidden
      className={cn("-mx-1 h-px bg-border", className)}
      {...(props as ComponentProps<"div">)}
    />
  );
};

export const ModelSelectorSeparator = ({ alwaysRender, ...props }: ModelSelectorSeparatorProps) =>
  useMode() === "search" ? (
    <SearchSeparator alwaysRender={alwaysRender} {...props} />
  ) : (
    <DropdownMenuSeparator {...props} />
  );

searchParts.add(ModelSelectorInput);
searchParts.add(ModelSelectorEmpty);

/** Local generated mark: the provider's first letter on a neutral tile. No image or network request. */
export type ModelSelectorLogoProps = Omit<ComponentProps<"span">, "children"> & {
  provider: string;
};

export const ModelSelectorLogo = ({ provider, className, ...props }: ModelSelectorLogoProps) => (
  <span
    aria-hidden="true"
    data-provider={provider.toLowerCase()}
    className={cn(
      "ai-model-logo inline-flex size-6 shrink-0 items-center justify-center rounded-md border bg-subtle font-mono text-[12px] leading-none font-medium text-foreground",
      className,
    )}
    {...props}
  >
    {provider.trim().slice(0, 1).toUpperCase() || "?"}
  </span>
);

export type ModelSelectorLogoGroupProps = ComponentProps<"div">;

export const ModelSelectorLogoGroup = ({ className, ...props }: ModelSelectorLogoGroupProps) => (
  <div
    className={cn(
      "isolate flex shrink-0 items-center -space-x-1 [&>.ai-model-logo]:rounded-full [&>.ai-model-logo]:ring-2 [&>.ai-model-logo]:ring-card",
      className,
    )}
    {...props}
  />
);

export type ModelSelectorNameProps = ComponentProps<"span">;

export const ModelSelectorName = ({ className, ...props }: ModelSelectorNameProps) => (
  <span className={cn("min-w-0 flex-1 truncate text-left", className)} {...props} />
);
