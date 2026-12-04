import * as React from 'react';
import type { View } from '@nativescript/core';
import { cn } from '@/lib/utils';
import {
  ComboBoxInputContext,
  FieldContext,
  PressResponder,
  partitionChildren,
  renderText,
  resolveChildren,
  toKeySet,
  useControlledState,
  useField,
  useFieldVariant,
  type Key,
} from './internal/context';
import { ChevronIcon, GLYPHS } from './internal/icons';
import { FloatingPanel, useOverlayState, type OverlayState } from './overlays';
import { Description, Label } from './field';
import { inputGroupVariants, eventValue } from './input';
import type { Placement } from './internal/overlay';

// ListBox, Dropdown, Select and ComboBox: React Aria's selection props, without keyboard navigation.

/* -------------------------------------------------------------------------------------------------
 * Selection shared by ListBox, Dropdown.Menu and their sections
 * -----------------------------------------------------------------------------------------------*/

type SelectionMode = 'none' | 'single' | 'multiple';

type CollectionState = {
  kind: 'listbox' | 'menu';
  mode: SelectionMode;
  variant: 'default' | 'danger';
  isSelected: (key: Key) => boolean;
  isDisabled: (key: Key) => boolean;
  /** An item was pressed: select it, report the action, close the menu or select. */
  press: (key: Key) => void;
  /** ComboBox's filter: whether an item with this text is shown. */
  isShown?: (text: string) => boolean;
};

const CollectionContext = React.createContext<CollectionState | null>(null);

function useCollection() {
  const context = React.useContext(CollectionContext);
  if (!context) throw new Error('Items must be inside a <ListBox> or <Dropdown.Menu>.');
  return context;
}

type SelectionProps = {
  selectionMode?: SelectionMode;
  selectedKeys?: Iterable<Key> | 'all';
  defaultSelectedKeys?: Iterable<Key> | 'all';
  onSelectionChange?: (keys: Set<Key>) => void;
  disabledKeys?: Iterable<Key>;
};

function useSelection({ selectionMode = 'none', selectedKeys, defaultSelectedKeys, onSelectionChange, disabledKeys }: SelectionProps) {
  const [keys, setKeys] = useControlledState<Set<Key>>(toKeySet(selectedKeys), toKeySet(defaultSelectedKeys) ?? new Set(), onSelectionChange);
  const disabled = toKeySet(disabledKeys) ?? new Set<Key>();
  return {
    mode: selectionMode,
    isSelected: (key: Key) => keys.has(key),
    isDisabled: (key: Key) => disabled.has(key),
    toggle: (key: Key) => {
      if (selectionMode === 'none') return;
      const next = new Set(selectionMode === 'single' ? [] : keys);
      if (keys.has(key)) next.delete(key);
      else next.add(key);
      setKeys(next);
    },
  };
}

/** What a Select or ComboBox tells the ListBox inside its popover. */
type ListBoxOverride = SelectionProps & { onPressed?: (key: Key) => void; isShown?: (text: string) => boolean };
const ListBoxOverrideContext = React.createContext<ListBoxOverride | null>(null);

/** An item's text: its `textValue`, else the text in its children (not a Description's). */
function textOf(node: React.ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).filter(Boolean).join(' ');
  if (React.isValidElement(node)) {
    if (node.type === Description || node.type === ListBoxItemIndicator || node.type === DropdownItemIndicator) return '';
    const props = node.props as { children?: React.ReactNode };
    return typeof props.children === 'function' ? '' : textOf(props.children);
  }
  return '';
}

function itemText(props: { textValue?: string; children?: unknown }) {
  return props.textValue ?? (typeof props.children === 'function' ? '' : textOf(props.children as React.ReactNode));
}

/** Every ListBox.Item under `children`, with its text: for Select.Value while the popover is closed. */
function collectItems(children: React.ReactNode, out = new Map<Key, string>()) {
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return;
    const props = child.props as { id?: Key; textValue?: string; items?: unknown[]; children?: unknown };
    if (child.type === ListBoxItem) {
      if (props.id !== undefined) out.set(props.id, itemText(props));
      return;
    }
    if (Array.isArray(props.items) && typeof props.children === 'function') {
      collectItems(props.items.map(props.children as (item: unknown) => React.ReactNode), out);
    } else if (props.children && typeof props.children !== 'function') {
      collectItems(props.children as React.ReactNode, out);
    }
  });
  return out;
}

type ItemRenderProps = { isSelected: boolean; isDisabled: boolean; isPressed: boolean; isHovered: boolean; isFocused: boolean; selectionMode: SelectionMode };

/** One row. The indicator sits after the label in a ListBox, before it in a menu. */
function CollectionItem({
  id: idProp,
  textValue,
  isDisabled: isDisabledProp,
  variant: variantProp,
  onAction,
  onPress,
  className,
  itemRef,
  trailing,
  children,
  ...props
}: Omit<React.ComponentProps<'div'>, 'id' | 'children'> & {
  id?: Key;
  textValue?: string;
  isDisabled?: boolean;
  variant?: 'default' | 'danger';
  onAction?: () => void;
  onPress?: () => void;
  itemRef?: React.Ref<View | null>;
  trailing?: React.ReactNode;
  children?: React.ReactNode | ((values: ItemRenderProps) => React.ReactNode);
}) {
  const collection = useCollection();
  const autoId = React.useId();
  const id = idProp ?? (typeof children === 'string' ? children : autoId);
  const isSelected = collection.isSelected(id);
  const isDisabled = isDisabledProp ?? collection.isDisabled(id);
  const variant = variantProp ?? collection.variant;
  if (collection.isShown && !collection.isShown(itemText({ textValue, children }))) return null;
  const content = resolveChildren(children, {
    isSelected,
    isDisabled,
    isPressed: false,
    isHovered: false,
    isFocused: false,
    selectionMode: collection.mode,
  });
  const [indicators, rest] = partitionChildren(content, [ListBoxItemIndicator, DropdownItemIndicator]);
  const menu = collection.kind === 'menu';
  return (
    <ItemStateContext.Provider value={{ isSelected, variant, mode: collection.mode }}>
      <div
        ref={itemRef as never}
        role={menu ? 'menuitem' : 'option'}
        className={cn(
          'relative flex min-h-9 w-full flex-row items-center gap-3 rounded-2xl px-2 py-1.5 hover:bg-default active:bg-default',
          indicators.length > 0 && (menu ? 'pl-7' : 'pr-7'),
          trailing && 'pr-7',
          isDisabled && 'opacity-50',
          className,
        )}
        isEnabled={!isDisabled}
        onClick={() => {
          if (isDisabled) return;
          onPress?.();
          onAction?.();
          collection.press(id);
        }}
        {...props}
      >
        {/* A plain string is the label; Label and Description stack in a column. */}
        <ItemText variant={variant}>{rest}</ItemText>
        {indicators}
        {trailing}
      </div>
    </ItemStateContext.Provider>
  );
}

/** Stacks an item's Label and Description, leaving icons, Kbd and the like beside them. */
function ItemText({ variant, children }: { variant: 'default' | 'danger'; children: React.ReactNode }) {
  const text = variant === 'danger' ? 'text-danger' : 'text-overlay-foreground';
  const nodes = React.Children.toArray(children);
  const isText = (n: React.ReactNode) =>
    typeof n === 'string' || typeof n === 'number' || (React.isValidElement(n) && (n.type === Label || n.type === Description));
  if (!nodes.some(isText)) return <>{children}</>;
  const before: React.ReactNode[] = [];
  const column: React.ReactNode[] = [];
  const after: React.ReactNode[] = [];
  for (const node of nodes) {
    if (isText(node)) column.push(node);
    else (column.length ? after : before).push(node);
  }
  return (
    <>
      {before}
      <div className="flex min-w-0 flex-1 flex-col">
          {column.map((node, index) =>
            typeof node === 'string' || typeof node === 'number' ? (
              <span key={index} className={cn('text-sm', text)}>
                {node}
              </span>
            ) : React.isValidElement(node) && node.type === Label ? (
              React.cloneElement(node as React.ReactElement<{ className?: string }>, {
                className: cn('font-normal', text, (node.props as { className?: string }).className),
              })
            ) : (
              node
            ),
          )}
      </div>
      {after}
    </>
  );
}

const ItemStateContext = React.createContext<{ isSelected: boolean; variant: 'default' | 'danger'; mode: SelectionMode }>({
  isSelected: false,
  variant: 'default',
  mode: 'none',
});

/* -------------------------------------------------------------------------------------------------
 * ListBox
 * -----------------------------------------------------------------------------------------------*/

export type ListBoxProps<T> = Omit<React.ComponentProps<'div'>, 'children'> &
  SelectionProps & {
    onAction?: (key: Key) => void;
    variant?: 'default' | 'danger';
    items?: T[];
    renderEmptyState?: () => React.ReactNode;
    children?: React.ReactNode | ((item: T) => React.ReactNode);
  };

function ListBoxRoot<T>({
  selectionMode,
  selectedKeys,
  defaultSelectedKeys,
  onSelectionChange,
  disabledKeys,
  onAction,
  variant = 'default',
  items,
  renderEmptyState,
  className,
  children,
  ...props
}: ListBoxProps<T>) {
  const override = React.useContext(ListBoxOverrideContext);
  const selection = useSelection({
    selectionMode: override?.selectionMode ?? selectionMode ?? 'single',
    selectedKeys: override?.selectedKeys ?? selectedKeys,
    defaultSelectedKeys,
    onSelectionChange: override?.onSelectionChange ?? onSelectionChange,
    disabledKeys: override?.disabledKeys ?? disabledKeys,
  });
  const content = items && typeof children === 'function' ? items.map(children as (item: T) => React.ReactNode) : (children as React.ReactNode);
  const empty = React.Children.count(content) === 0;
  return (
    <CollectionContext.Provider
      value={{
        kind: 'listbox',
        mode: selection.mode,
        variant,
        isSelected: selection.isSelected,
        isDisabled: selection.isDisabled,
        isShown: override?.isShown,
        press: (key) => {
          selection.toggle(key);
          onAction?.(key);
          override?.onPressed?.(key);
        },
      }}
    >
      <div role="listbox" className={cn('relative flex w-full flex-col p-1', className)} {...props}>
        {empty && renderEmptyState ? renderText(renderEmptyState(), 'p-2 text-center text-sm text-muted') : content}
      </div>
    </CollectionContext.Provider>
  );
}

function ListBoxItem(props: React.ComponentProps<typeof CollectionItem>) {
  return <CollectionItem {...props} />;
}

/** The checkmark shown on a selected item. */
function ListBoxItemIndicator({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode | ((values: { isSelected: boolean }) => React.ReactNode);
}) {
  const item = React.useContext(ItemStateContext);
  const content = resolveChildren(children, { isSelected: item.isSelected });
  if (!item.isSelected && typeof children !== 'function') return null;
  return (
    <div className={cn('absolute top-0 right-2 bottom-0 flex w-4 items-center justify-center', className)}>
      {content ?? (
        <span className={cn('text-center text-xs', item.variant === 'danger' ? 'text-danger' : 'text-default-foreground')}>{GLYPHS.check}</span>
      )}
    </div>
  );
}

function ListBoxSection({ className, children, ...props }: React.ComponentProps<'div'>) {
  return (
    <div role="group" className={cn('mt-1 flex w-full flex-col first:mt-0', className)} {...props}>
      {children}
    </div>
  );
}

export const ListBox = Object.assign(ListBoxRoot, {
  Root: ListBoxRoot,
  Item: ListBoxItem,
  ItemIndicator: ListBoxItemIndicator,
  Section: ListBoxSection,
});

/* -------------------------------------------------------------------------------------------------
 * Dropdown
 * -----------------------------------------------------------------------------------------------*/

type DropdownValue = { state: OverlayState; anchor: React.RefObject<View | null> };
const DropdownContext = React.createContext<DropdownValue | null>(null);
/** Set inside a SubmenuTrigger: its item opens, and its popover places against, the submenu. */
const SubmenuContext = React.createContext<DropdownValue | null>(null);

function useDropdown() {
  const context = React.useContext(DropdownContext);
  if (!context) throw new Error('Dropdown parts must be inside <Dropdown>.');
  return context;
}

function DropdownRoot({
  isOpen,
  defaultOpen,
  onOpenChange,
  className,
  children,
}: {
  isOpen?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  trigger?: 'press' | 'longPress';
  className?: string;
  children?: React.ReactNode;
}) {
  const state = useOverlayState({ isOpen, defaultOpen, onOpenChange });
  const anchor = React.useRef<View>(null);
  return (
    <DropdownContext.Provider value={{ state, anchor }}>
      <SubmenuContext.Provider value={null}>
        {className ? <div className={cn('flex flex-col gap-1', className)}>{children}</div> : children}
      </SubmenuContext.Provider>
    </DropdownContext.Provider>
  );
}

function DropdownTrigger({ className, children }: { className?: string; children?: React.ReactNode }) {
  const { state, anchor } = useDropdown();
  return (
    <PressResponder anchorRef={anchor} onPress={state.toggle} className={className}>
      {children}
    </PressResponder>
  );
}

function DropdownPopover({
  placement,
  offset,
  className,
  children,
}: {
  placement?: Placement;
  offset?: number;
  className?: string;
  children?: React.ReactNode;
}) {
  const root = useDropdown();
  const submenu = React.useContext(SubmenuContext);
  const { state, anchor } = submenu ?? root;
  if (!state.isOpen) return null;
  return (
    <FloatingPanel
      anchor={anchor}
      onClose={state.close}
      placement={placement ?? (submenu ? 'right top' : 'bottom start')}
      offset={offset ?? (submenu ? 4 : 8)}
      className={cn('min-w-48', className)}
    >
      <SubmenuContext.Provider value={null}>{children}</SubmenuContext.Provider>
    </FloatingPanel>
  );
}

const SectionSelectionContext = React.createContext<ReturnType<typeof useSelection> | null>(null);

function DropdownMenu<T>({
  selectionMode,
  selectedKeys,
  defaultSelectedKeys,
  onSelectionChange,
  disabledKeys,
  onAction,
  onClose,
  items,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<'div'>, 'children'> &
  SelectionProps & {
    onAction?: (key: Key) => void;
    onClose?: () => void;
    items?: T[];
    children?: React.ReactNode | ((item: T) => React.ReactNode);
  }) {
  const root = useDropdown();
  const selection = useSelection({ selectionMode, selectedKeys, defaultSelectedKeys, onSelectionChange, disabledKeys });
  const content = items && typeof children === 'function' ? items.map(children as (item: T) => React.ReactNode) : (children as React.ReactNode);
  return (
    <CollectionContext.Provider
      value={{
        kind: 'menu',
        mode: selection.mode,
        variant: 'default',
        isSelected: selection.isSelected,
        isDisabled: selection.isDisabled,
        press: (key) => {
          selection.toggle(key);
          onAction?.(key);
          // As in React Aria: a multiple-selection menu stays open.
          if (selection.mode !== 'multiple') {
            root.state.close();
            onClose?.();
          }
        },
      }}
    >
      <SectionSelectionContext.Provider value={null}>
        <div role="menu" className={cn('relative flex w-full flex-col gap-1 p-1', className)} {...props}>
          {content}
        </div>
      </SectionSelectionContext.Provider>
    </CollectionContext.Provider>
  );
}

/** A group of items, with its own selection when it has a `selectionMode`. */
function DropdownSection({
  selectionMode,
  selectedKeys,
  defaultSelectedKeys,
  onSelectionChange,
  disabledKeys,
  className,
  children,
  ...props
}: React.ComponentProps<'div'> & SelectionProps) {
  const parent = useCollection();
  const selection = useSelection({ selectionMode, selectedKeys, defaultSelectedKeys, onSelectionChange, disabledKeys });
  const group = (
    <div role="group" className={cn('flex w-full flex-col', className)} {...props}>
      {children}
    </div>
  );
  if (!selectionMode) return group;
  return (
    <CollectionContext.Provider
      value={{
        ...parent,
        mode: selection.mode,
        isSelected: selection.isSelected,
        isDisabled: (key) => selection.isDisabled(key) || parent.isDisabled(key),
        press: (key) => {
          selection.toggle(key);
          // The menu's own selection doesn't apply; its onAction and closing do.
          if (selection.mode === 'multiple') return;
          parent.press(key);
        },
      }}
    >
      {group}
    </CollectionContext.Provider>
  );
}

function DropdownItem({ onAction, ...props }: React.ComponentProps<typeof CollectionItem>) {
  const submenu = React.useContext(SubmenuItemContext);
  if (submenu) {
    // Opens the submenu instead of acting.
    return (
      <SubmenuItemContext.Provider value={null}>
        <SubmenuOpener {...props} submenu={submenu} />
      </SubmenuItemContext.Provider>
    );
  }
  return <CollectionItem onAction={onAction} {...props} />;
}

function SubmenuOpener({
  submenu,
  className,
  children,
  ...props
}: React.ComponentProps<typeof CollectionItem> & { submenu: DropdownValue }) {
  const collection = useCollection();
  return (
    <CollectionContext.Provider value={{ ...collection, press: () => submenu.state.open(), isSelected: () => false }}>
      <CollectionItem
        {...props}
        itemRef={submenu.anchor as React.Ref<View | null> as never}
        className={className}
        trailing={
          <div className="absolute top-0 right-2 bottom-0 flex items-center justify-center">
            <ChevronIcon direction="right" boxClassName="size-3" className="size-[6]" />
          </div>
        }
      >
        {children}
      </CollectionItem>
    </CollectionContext.Provider>
  );
}

const SubmenuItemContext = React.createContext<DropdownValue | null>(null);

/** `<Dropdown.SubmenuTrigger><Dropdown.Item>...</Dropdown.Item><Dropdown.Popover>...</Dropdown.Popover></...>` */
function DropdownSubmenuTrigger({ children }: { className?: string; children?: React.ReactNode }) {
  const state = useOverlayState();
  const anchor = React.useRef<View>(null);
  const value = { state, anchor };
  const [popovers, rest] = partitionChildren(children, [DropdownPopover]);
  return (
    <>
      <SubmenuItemContext.Provider value={value}>{rest}</SubmenuItemContext.Provider>
      <SubmenuContext.Provider value={value}>{popovers}</SubmenuContext.Provider>
    </>
  );
}

/** HeroUI draws the chevron itself in a submenu item; kept for the API. */
function DropdownSubmenuIndicator(_: { className?: string; children?: React.ReactNode }) {
  return null;
}

/** The checkmark (or dot) before a selected item. */
function DropdownItemIndicator({
  type = 'checkmark',
  isSelected: isSelectedProp,
  className,
  children,
}: {
  type?: 'checkmark' | 'dot';
  isSelected?: boolean;
  isIndeterminate?: boolean;
  className?: string;
  children?: React.ReactNode | ((values: { isSelected: boolean }) => React.ReactNode);
}) {
  const item = React.useContext(ItemStateContext);
  const isSelected = isSelectedProp ?? item.isSelected;
  const content = resolveChildren(children, { isSelected });
  return (
    <div className={cn('absolute top-0 bottom-0 left-2 flex w-4 items-center justify-center', className)}>
      {content ??
        (isSelected &&
          (type === 'dot' ? (
            <div className="size-2 rounded-full bg-muted" />
          ) : (
            <span className={cn('text-center text-xs', item.variant === 'danger' ? 'text-danger' : 'text-muted')}>{GLYPHS.check}</span>
          )))}
    </div>
  );
}

export const Dropdown = Object.assign(DropdownRoot, {
  Root: DropdownRoot,
  Trigger: DropdownTrigger,
  Popover: DropdownPopover,
  Menu: DropdownMenu,
  Section: DropdownSection,
  Item: DropdownItem,
  ItemIndicator: DropdownItemIndicator,
  SubmenuTrigger: DropdownSubmenuTrigger,
  SubmenuIndicator: DropdownSubmenuIndicator,
});

/* -------------------------------------------------------------------------------------------------
 * Select
 * -----------------------------------------------------------------------------------------------*/

type SelectValue = Key | Key[] | null;

type SelectState = {
  state: OverlayState;
  anchor: React.RefObject<View | null>;
  keys: Key[];
  setKeys: (keys: Key[]) => void;
  mode: 'single' | 'multiple';
  labels: Map<Key, string>;
  placeholder: string;
  variant: 'primary' | 'secondary';
  isDisabled: boolean;
  isInvalid: boolean;
  fullWidth: boolean;
  disabledKeys?: Iterable<Key>;
  onClear?: () => void;
  /** When ClearButton was last pressed: the trigger's tap also fires on iOS. */
  cleared: React.RefObject<number>;
};

const SelectContext = React.createContext<SelectState | null>(null);

function useSelect() {
  const context = React.useContext(SelectContext);
  if (!context) throw new Error('Select parts must be inside <Select>.');
  return context;
}

const toArray = (value: SelectValue | undefined) => (value === undefined ? undefined : value === null ? [] : Array.isArray(value) ? value : [value]);

export type SelectProps = Omit<React.ComponentProps<'div'>, 'onChange' | 'defaultValue' | 'children'> & {
  placeholder?: string;
  selectionMode?: 'single' | 'multiple';
  isOpen?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  disabledKeys?: Iterable<Key>;
  isDisabled?: boolean;
  value?: SelectValue;
  defaultValue?: SelectValue;
  onChange?: (value: SelectValue) => void;
  /** React Aria's older single-selection props. */
  selectedKey?: Key | null;
  defaultSelectedKey?: Key | null;
  onSelectionChange?: (key: Key | null) => void;
  onClear?: () => void;
  isRequired?: boolean;
  isInvalid?: boolean;
  name?: string;
  fullWidth?: boolean;
  variant?: 'primary' | 'secondary';
  children?: React.ReactNode | ((values: { isOpen: boolean; isDisabled: boolean; isInvalid: boolean }) => React.ReactNode);
};

function SelectRoot({
  placeholder = 'Select an item',
  selectionMode = 'single',
  isOpen,
  defaultOpen,
  onOpenChange,
  disabledKeys,
  isDisabled = false,
  value,
  defaultValue,
  onChange,
  selectedKey,
  defaultSelectedKey,
  onSelectionChange,
  onClear,
  isRequired,
  isInvalid = false,
  name,
  fullWidth = false,
  variant,
  className,
  children,
  ...props
}: SelectProps) {
  const state = useOverlayState({ isOpen, defaultOpen, onOpenChange });
  const anchor = React.useRef<View>(null);
  const cleared = React.useRef(0);
  const resolvedVariant = useFieldVariant(variant);
  const [keys, setKeysState] = useControlledState<Key[]>(
    toArray(value) ?? toArray(selectedKey),
    toArray(defaultValue) ?? toArray(defaultSelectedKey) ?? [],
    (next) => {
      const single = next[0] ?? null;
      onChange?.(selectionMode === 'multiple' ? next : single);
      onSelectionChange?.(single);
    },
  );
  const content = resolveChildren(children, { isOpen: state.isOpen, isDisabled, isInvalid });
  const labels = collectItems(content);
  return (
    <SelectContext.Provider
      value={{
        state,
        anchor,
        keys,
        setKeys: setKeysState,
        mode: selectionMode,
        labels,
        placeholder,
        variant: resolvedVariant,
        isDisabled,
        isInvalid,
        fullWidth,
        disabledKeys,
        onClear,
        cleared,
      }}
    >
      <FieldContext.Provider value={{ isInvalid, isRequired, isDisabled, variant: resolvedVariant, activate: () => !isDisabled && state.open() }}>
        <div className={cn('flex flex-col gap-1', fullWidth ? 'w-full' : 'self-start', className)} {...props}>
          {content}
        </div>
      </FieldContext.Provider>
    </SelectContext.Provider>
  );
}

function SelectTrigger({ className, children }: { className?: string; children?: React.ReactNode | ((values: { isOpen: boolean }) => React.ReactNode) }) {
  const select = useSelect();
  const content = resolveChildren(children, { isOpen: select.state.isOpen });
  return (
    <div
      ref={select.anchor as never}
      role="button"
      className={cn(
        'relative flex min-h-9 flex-row items-center gap-2 rounded-field border-2 py-1.5 pr-8 pl-3 phone:min-h-10',
        select.variant === 'secondary' ? 'bg-default' : 'bg-field hover:bg-field-hover',
        select.isInvalid ? 'border-danger' : select.state.isOpen ? 'border-focus' : 'border-transparent',
        select.isDisabled && 'opacity-50',
        select.fullWidth ? 'w-full' : 'min-w-48',
        className,
      )}
      isEnabled={!select.isDisabled}
      onClick={() =>
        // After the ClearButton's own handler, which runs too on iOS.
        setTimeout(() => {
          if (Date.now() - select.cleared.current < 400) return;
          select.state.toggle();
        })
      }
    >
      {content ?? (
        <>
          <SelectValueView />
          <SelectIndicator />
        </>
      )}
    </div>
  );
}

function SelectValueView({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode | ((values: { isPlaceholder: boolean; selectedText: string; selectedKeys: Key[]; defaultChildren: React.ReactNode }) => React.ReactNode);
}) {
  const select = useSelect();
  const isPlaceholder = select.keys.length === 0;
  const selectedText = select.keys.map((key) => select.labels.get(key) ?? String(key)).join(', ');
  const defaultChildren = isPlaceholder ? select.placeholder : selectedText;
  const content = resolveChildren(children, { isPlaceholder, selectedText, selectedKeys: select.keys, defaultChildren });
  return (
    <div className={cn('flex min-w-0 flex-1 flex-row items-center', className)}>
      {renderText(content ?? defaultChildren, cn('flex-1 text-sm', isPlaceholder ? 'text-field-placeholder' : 'text-field-foreground'))}
    </div>
  );
}

function SelectIndicator({ className, children }: { className?: string; children?: React.ReactNode }) {
  const select = useSelect();
  return (
    <div className={cn('absolute top-0 right-2 bottom-0 flex w-4 items-center justify-center', className)}>
      {children ?? <ChevronIcon direction={select.state.isOpen ? 'up' : 'down'} className="border-field-placeholder" />}
    </div>
  );
}

function SelectClearButton({ className, children, onClick }: { className?: string; children?: React.ReactNode; onClick?: (event: any) => void }) {
  const select = useSelect();
  if (select.keys.length === 0) return null;
  return (
    <div
      className={cn('flex size-5 shrink-0 items-center justify-center rounded-xl active:bg-default-hover', className)}
      onClick={(event: any) => {
        select.cleared.current = Date.now();
        onClick?.(event);
        select.setKeys([]);
        select.onClear?.();
      }}
    >
      {children ?? <span className="text-center text-xs text-muted">{GLYPHS.close}</span>}
    </div>
  );
}

function SelectPopover({ placement = 'bottom', className, children }: { placement?: Placement; className?: string; children?: React.ReactNode }) {
  const select = useSelect();
  if (!select.state.isOpen) return null;
  return (
    <FloatingPanel anchor={select.anchor} onClose={select.state.close} placement={placement} offset={4} matchWidth className={cn('p-0', className)}>
      <ListBoxOverrideContext.Provider
        value={{
          selectionMode: select.mode,
          selectedKeys: select.keys,
          disabledKeys: select.disabledKeys,
          onSelectionChange: (keys) => select.setKeys([...keys]),
          onPressed: () => select.mode === 'single' && select.state.close(),
        }}
      >
        <scroll className="max-h-72">
          <div className="flex flex-col p-0.5">{children}</div>
        </scroll>
      </ListBoxOverrideContext.Provider>
    </FloatingPanel>
  );
}

export const Select = Object.assign(SelectRoot, {
  Root: SelectRoot,
  Trigger: SelectTrigger,
  Value: SelectValueView,
  Indicator: SelectIndicator,
  ClearButton: SelectClearButton,
  Popover: SelectPopover,
});

/* -------------------------------------------------------------------------------------------------
 * ComboBox
 *
 * Typing filters the items and opens the popover; choosing one fills the input.
 * -----------------------------------------------------------------------------------------------*/

type ComboBoxState = {
  state: OverlayState;
  anchor: React.RefObject<View | null>;
  inputValue: string;
  setInputValue: (value: string) => void;
  /** Whether the user typed since choosing: filter only then, else show everything. */
  filtering: boolean;
  showAll: () => void;
  selectedKey: Key | null;
  select: (key: Key) => void;
  filter: (text: string, input: string) => boolean;
  disabledKeys?: Iterable<Key>;
  variant: 'primary' | 'secondary';
  isDisabled: boolean;
  isInvalid: boolean;
  fullWidth: boolean;
  focused: boolean;
  setFocused: (focused: boolean) => void;
  menuTrigger: 'focus' | 'input' | 'manual';
};

const ComboBoxContext = React.createContext<ComboBoxState | null>(null);

function useComboBox() {
  const context = React.useContext(ComboBoxContext);
  if (!context) throw new Error('ComboBox parts must be inside <ComboBox>.');
  return context;
}

export type ComboBoxProps = Omit<React.ComponentProps<'div'>, 'onChange' | 'defaultValue' | 'children'> & {
  inputValue?: string;
  defaultInputValue?: string;
  onInputChange?: (value: string) => void;
  selectedKey?: Key | null;
  defaultSelectedKey?: Key | null;
  onSelectionChange?: (key: Key | null) => void;
  value?: Key | null;
  defaultValue?: Key | null;
  onChange?: (value: Key | null) => void;
  disabledKeys?: Iterable<Key>;
  defaultFilter?: (text: string, inputValue: string) => boolean;
  isDisabled?: boolean;
  isReadOnly?: boolean;
  isRequired?: boolean;
  isInvalid?: boolean;
  allowsCustomValue?: boolean;
  menuTrigger?: 'focus' | 'input' | 'manual';
  isOpen?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  fullWidth?: boolean;
  variant?: 'primary' | 'secondary';
  name?: string;
  children?: React.ReactNode;
};

const contains = (text: string, input: string) => text.toLowerCase().includes(input.trim().toLowerCase());

function ComboBoxRoot({
  inputValue: inputValueProp,
  defaultInputValue,
  onInputChange,
  selectedKey,
  defaultSelectedKey,
  onSelectionChange,
  value,
  defaultValue,
  onChange,
  disabledKeys,
  defaultFilter = contains,
  isDisabled = false,
  isReadOnly,
  isRequired,
  isInvalid = false,
  allowsCustomValue,
  menuTrigger = 'input',
  isOpen,
  defaultOpen,
  onOpenChange,
  fullWidth = false,
  variant,
  className,
  children,
  ...props
}: ComboBoxProps) {
  const state = useOverlayState({ isOpen, defaultOpen, onOpenChange });
  const anchor = React.useRef<View>(null);
  const labels = collectItems(children);
  const resolvedVariant = useFieldVariant(variant);
  const [key, setKey] = useControlledState<Key | null>(
    value !== undefined ? value : selectedKey,
    (defaultValue !== undefined ? defaultValue : defaultSelectedKey) ?? null,
    (next) => {
      onChange?.(next);
      onSelectionChange?.(next);
    },
  );
  const initialText = defaultInputValue ?? (key !== null ? (labels.get(key) ?? '') : '');
  const [inputValue, setInputValueState] = useControlledState(inputValueProp, initialText, onInputChange);
  const [filtering, setFiltering] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  return (
    <ComboBoxContext.Provider
      value={{
        state,
        anchor,
        inputValue,
        setInputValue: (text) => {
          setInputValueState(text);
          setFiltering(true);
          if (!allowsCustomValue && key !== null && text !== labels.get(key)) setKey(null);
          if (menuTrigger !== 'manual') state.open();
        },
        filtering,
        showAll: () => setFiltering(false),
        selectedKey: key,
        select: (next) => {
          setKey(next);
          setInputValueState(labels.get(next) ?? String(next));
          setFiltering(false);
          state.close();
        },
        filter: defaultFilter,
        disabledKeys,
        variant: resolvedVariant,
        isDisabled,
        isInvalid,
        fullWidth,
        focused,
        setFocused: (next) => {
          setFocused(next);
          if (next && menuTrigger === 'focus') state.open();
        },
        menuTrigger,
      }}
    >
      <FieldContext.Provider value={{ isInvalid, isRequired, isDisabled, isReadOnly, variant: resolvedVariant }}>
        <div className={cn('flex flex-col gap-1', fullWidth ? 'w-full' : 'self-start', className)} {...props}>
          {children}
        </div>
      </FieldContext.Provider>
    </ComboBoxContext.Provider>
  );
}

/** The field: an Input and a Trigger. Inputs inside it type into the combo box. */
function ComboBoxInputGroup({ className, children }: { className?: string; children?: React.ReactNode }) {
  const combo = useComboBox();
  return (
    <div
      ref={combo.anchor as never}
      className={cn(
        inputGroupVariants({ variant: combo.variant }).base(),
        combo.isInvalid ? 'border-danger' : combo.focused || combo.state.isOpen ? 'border-focus' : 'border-transparent',
        combo.isDisabled && 'opacity-50',
        combo.fullWidth ? 'w-full' : 'min-w-56',
        className,
      )}
    >
      <ComboBoxInputContext.Provider value={ComboBoxInput}>{children}</ComboBoxInputContext.Provider>
    </div>
  );
}

/** What an Input renders inside a ComboBox.InputGroup. */
function ComboBoxInput({ className, placeholder, ...props }: React.ComponentProps<'input'>) {
  const combo = useComboBox();
  const field = useField();
  return (
    <input
      className={cn(inputGroupVariants().input(), className)}
      value={combo.inputValue as any}
      placeholder={placeholder}
      isEnabled={!field.isDisabled && !field.isReadOnly}
      onInput={(event: any) => combo.setInputValue(eventValue(event))}
      onFocus={() => combo.setFocused(true)}
      onBlur={() => combo.setFocused(false)}
      {...(props as any)}
    />
  );
}

function ComboBoxTrigger({ className, children }: { className?: string; children?: React.ReactNode }) {
  const combo = useComboBox();
  return (
    <div
      className={cn('flex h-full w-8 items-center justify-center', className)}
      onClick={() => {
        if (combo.isDisabled) return;
        if (!combo.state.isOpen) combo.showAll();
        combo.state.toggle();
      }}
    >
      {children ?? <ChevronIcon direction={combo.state.isOpen ? 'up' : 'down'} className="border-field-placeholder" />}
    </div>
  );
}

function ComboBoxValue({ placeholder, className, children }: { placeholder?: React.ReactNode; className?: string; children?: React.ReactNode | ((values: { selectedKey: Key | null; isPlaceholder: boolean }) => React.ReactNode) }) {
  const combo = useComboBox();
  const isPlaceholder = combo.selectedKey === null;
  const content = resolveChildren(children, { selectedKey: combo.selectedKey, isPlaceholder });
  if (content === undefined && isPlaceholder && !placeholder) return null;
  return (
    <div className={cn('flex flex-row', className)}>
      {renderText(content ?? (isPlaceholder ? placeholder : combo.inputValue), cn('text-sm', isPlaceholder ? 'text-field-placeholder' : 'text-foreground'))}
    </div>
  );
}

function ComboBoxPopover({ placement = 'bottom', className, children }: { placement?: Placement; className?: string; children?: React.ReactNode }) {
  const combo = useComboBox();
  if (!combo.state.isOpen) return null;
  return (
    <FloatingPanel anchor={combo.anchor} onClose={combo.state.close} placement={placement} offset={4} matchWidth className={cn('p-0', className)}>
      <ListBoxOverrideContext.Provider
        value={{
          selectionMode: 'single',
          selectedKeys: combo.selectedKey === null ? [] : [combo.selectedKey],
          disabledKeys: combo.disabledKeys,
          onSelectionChange: () => {},
          onPressed: combo.select,
          isShown: combo.filtering && combo.inputValue ? (text) => combo.filter(text, combo.inputValue) : undefined,
        }}
      >
        <scroll className="max-h-72">
          <div className="flex flex-col p-0.5">{children}</div>
        </scroll>
      </ListBoxOverrideContext.Provider>
    </FloatingPanel>
  );
}

export const ComboBox = Object.assign(ComboBoxRoot, {
  Root: ComboBoxRoot,
  InputGroup: ComboBoxInputGroup,
  Input: ComboBoxInput,
  Trigger: ComboBoxTrigger,
  Value: ComboBoxValue,
  Popover: ComboBoxPopover,
});

