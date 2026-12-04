import * as React from 'react';
import { cn } from '@/lib/utils';
import { partitionChildren, renderText, resolveChildren, toKeySet, useControlledState, type Key } from './internal/context';
import { GLYPHS } from './internal/icons';

type TagGroupState = {
  mode: 'none' | 'single' | 'multiple';
  isSelected: (key: Key) => boolean;
  isDisabled: (key: Key) => boolean;
  toggle: (key: Key) => void;
  onRemove?: (keys: Set<Key>) => void;
  size: 'sm' | 'md' | 'lg';
  variant: 'default' | 'surface';
};

const TagGroupContext = React.createContext<TagGroupState | null>(null);

function useTagGroup() {
  const context = React.useContext(TagGroupContext);
  if (!context) throw new Error('Tags must be inside a <TagGroup>.');
  return context;
}

export type TagGroupProps = Omit<React.ComponentProps<'div'>, 'children'> & {
  selectionMode?: 'none' | 'single' | 'multiple';
  selectedKeys?: Iterable<Key> | 'all';
  defaultSelectedKeys?: Iterable<Key> | 'all';
  onSelectionChange?: (keys: Set<Key>) => void;
  disabledKeys?: Iterable<Key>;
  isDisabled?: boolean;
  onRemove?: (keys: Set<Key>) => void;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'default' | 'surface';
  children?: React.ReactNode;
};

function TagGroupRoot({
  selectionMode = 'none',
  selectedKeys,
  defaultSelectedKeys,
  onSelectionChange,
  disabledKeys,
  isDisabled,
  onRemove,
  size = 'md',
  variant = 'default',
  className,
  children,
  ...props
}: TagGroupProps) {
  const [keys, setKeys] = useControlledState<Set<Key>>(toKeySet(selectedKeys), toKeySet(defaultSelectedKeys) ?? new Set(), onSelectionChange);
  const disabled = toKeySet(disabledKeys) ?? new Set<Key>();
  return (
    <TagGroupContext.Provider
      value={{
        mode: selectionMode,
        isSelected: (key) => keys.has(key),
        isDisabled: (key) => !!isDisabled || disabled.has(key),
        toggle: (key) => {
          if (selectionMode === 'none') return;
          const next = new Set(selectionMode === 'single' ? [] : keys);
          if (keys.has(key)) next.delete(key);
          else next.add(key);
          setKeys(next);
        },
        onRemove,
        size,
        variant,
      }}
    >
      <div className={cn('relative flex flex-col gap-1', className)} {...props}>
        {children}
      </div>
    </TagGroupContext.Provider>
  );
}

function TagGroupList<T>({
  items,
  renderEmptyState,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<'div'>, 'children'> & {
  items?: T[];
  renderEmptyState?: () => React.ReactNode;
  children?: React.ReactNode | ((item: T) => React.ReactNode);
}) {
  const content = items && typeof children === 'function' ? items.map(children as (item: T) => React.ReactNode) : (children as React.ReactNode);
  const empty = React.Children.count(content) === 0;
  return (
    <div role="grid" className={cn('relative flex flex-row flex-wrap gap-1.5', className)} {...props}>
      {empty && renderEmptyState ? renderText(renderEmptyState(), 'text-sm text-muted') : content}
    </div>
  );
}

const SIZE: Record<TagGroupState['size'], { box: string; text: string }> = {
  sm: { box: 'rounded-xl px-2 py-0.5', text: 'text-xs' },
  md: { box: 'rounded-xl px-2 py-1', text: 'text-xs' },
  lg: { box: 'rounded-2xl px-2.5 py-1.5', text: 'text-sm' },
};

type TagRenderProps = { isSelected: boolean; isDisabled: boolean; allowsRemoving: boolean };
const TagContext = React.createContext<{ remove: () => void; text: string } | null>(null);

function TagRoot({
  id: idProp,
  textValue,
  isDisabled: isDisabledProp,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<'div'>, 'id' | 'children'> & {
  id?: Key;
  textValue?: string;
  isDisabled?: boolean;
  children?: React.ReactNode | ((values: TagRenderProps) => React.ReactNode);
}) {
  const group = useTagGroup();
  const id = idProp ?? (typeof children === 'string' ? children : (textValue ?? ''));
  const isSelected = group.isSelected(id);
  const isDisabled = isDisabledProp ?? group.isDisabled(id);
  const allowsRemoving = !!group.onRemove;
  const content = resolveChildren(children, { isSelected, isDisabled, allowsRemoving });
  const [removeButtons, rest] = partitionChildren(content, [TagRemoveButton]);
  const size = SIZE[group.size];
  const text = isSelected ? 'text-accent-soft-foreground' : group.variant === 'surface' ? 'text-surface-foreground' : 'text-default-foreground';
  return (
    <TagContext.Provider value={{ remove: () => group.onRemove?.(new Set([id])), text }}>
      <div
        role="row"
        className={cn(
          'relative flex flex-row items-center gap-1',
          size.box,
          isSelected ? 'bg-accent-soft active:bg-accent-soft-hover' : group.variant === 'surface' ? 'bg-surface active:bg-surface-hover' : 'bg-default active:bg-default-hover',
          isDisabled && 'opacity-50',
          className,
        )}
        isEnabled={!isDisabled}
        onClick={group.mode === 'none' ? undefined : () => !isDisabled && group.toggle(id)}
        {...props}
      >
        {renderText(rest, cn('font-medium', size.text, text))}
        {removeButtons.length ? removeButtons : allowsRemoving && typeof children !== 'function' && <TagRemoveButton />}
      </div>
    </TagContext.Provider>
  );
}

function TagRemoveButton({ className, children }: { className?: string; children?: React.ReactNode }) {
  const tag = React.useContext(TagContext);
  return (
    // Padded out to a usable touch target.
    <div className={cn('-my-1 -mr-1 flex items-center justify-center p-1', className)} onClick={() => tag?.remove()}>
      {children ?? <span className={cn('text-center text-[length:10]', tag?.text)}>{GLYPHS.close}</span>}
    </div>
  );
}

export const TagGroup = Object.assign(TagGroupRoot, { Root: TagGroupRoot, List: TagGroupList });
export const Tag = Object.assign(TagRoot, { Root: TagRoot, RemoveButton: TagRemoveButton });
