import * as React from 'react';
import { cn } from '@/lib/utils';
import { SurfaceContext, renderText, resolveChildren, toKeySet, useControlledState, type Key } from './internal/context';
import { ChevronIcon } from './internal/icons';

// Flex rows: columns share the width; give a Column and its Cells the same `className` to size them.

export type SortDirection = 'ascending' | 'descending';
export type SortDescriptor = { column: Key; direction: SortDirection };

type TableState = {
  variant: 'primary' | 'secondary';
  sort?: SortDescriptor;
  onSortChange?: (descriptor: SortDescriptor) => void;
  selectionMode: 'none' | 'single' | 'multiple';
  isSelected: (key: Key) => boolean;
  toggle: (key: Key) => void;
};

const TableContext = React.createContext<TableState>({
  variant: 'primary',
  selectionMode: 'none',
  isSelected: () => false,
  toggle: () => {},
});

const VariantContext = React.createContext<'primary' | 'secondary'>('primary');

function TableRoot({ variant = 'primary', className, ...props }: React.ComponentProps<'div'> & { variant?: 'primary' | 'secondary' }) {
  return (
    <VariantContext.Provider value={variant}>
      <SurfaceContext.Provider value={{ variant: 'secondary' }}>
        <div
          className={cn('flex w-full flex-col', variant === 'primary' && 'rounded-[20] bg-surface-secondary px-1 pb-1', className)}
          {...props}
        />
      </SurfaceContext.Provider>
    </VariantContext.Provider>
  );
}

function TableScrollContainer({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('flex w-full flex-col', className)} {...props} />;
}

export type TableContentProps = Omit<React.ComponentProps<'div'>, 'onSelect'> & {
  sortDescriptor?: SortDescriptor;
  onSortChange?: (descriptor: SortDescriptor) => void;
  selectionMode?: 'none' | 'single' | 'multiple';
  selectedKeys?: Iterable<Key> | 'all';
  defaultSelectedKeys?: Iterable<Key> | 'all';
  onSelectionChange?: (keys: Set<Key>) => void;
};

function TableContent({
  sortDescriptor,
  onSortChange,
  selectionMode = 'none',
  selectedKeys,
  defaultSelectedKeys,
  onSelectionChange,
  className,
  ...props
}: TableContentProps) {
  const variant = React.useContext(VariantContext);
  const [keys, setKeys] = useControlledState<Set<Key>>(toKeySet(selectedKeys), toKeySet(defaultSelectedKeys) ?? new Set(), onSelectionChange);
  const toggle = (key: Key) => {
    if (selectionMode === 'none') return;
    const next = new Set(selectionMode === 'single' ? [] : keys);
    if (keys.has(key)) next.delete(key);
    else next.add(key);
    setKeys(next);
  };
  return (
    <TableContext.Provider
      value={{ variant, sort: sortDescriptor, onSortChange, selectionMode, isSelected: (k) => keys.has(k), toggle }}
    >
      <div role="grid" className={cn('flex w-full flex-col', className)} {...props} />
    </TableContext.Provider>
  );
}

function TableHeader<T>({
  columns,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<'div'>, 'children'> & { columns?: T[]; children?: React.ReactNode | ((column: T) => React.ReactNode) }) {
  const table = React.useContext(TableContext);
  const content = columns && typeof children === 'function' ? columns.map((c) => (children as (column: T) => React.ReactNode)(c)) : (children as React.ReactNode);
  return (
    <div
      className={cn('flex flex-row items-center', table.variant === 'secondary' && 'rounded-xl bg-surface-secondary', className)}
      {...props}
    >
      {content}
    </div>
  );
}

function TableColumn({
  id,
  allowsSorting,
  isRowHeader,
  defaultWidth,
  minWidth,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<'div'>, 'id' | 'children'> & {
  id?: Key;
  allowsSorting?: boolean;
  isRowHeader?: boolean;
  defaultWidth?: number | string;
  minWidth?: number;
  children?: React.ReactNode | ((values: { sortDirection?: SortDirection; allowsSorting: boolean }) => React.ReactNode);
}) {
  const table = React.useContext(TableContext);
  const sortDirection = table.sort && id !== undefined && table.sort.column === id ? table.sort.direction : undefined;
  const content = resolveChildren(children, { sortDirection, allowsSorting: !!allowsSorting });
  return (
    <div
      role="columnheader"
      className={cn('flex flex-1 basis-0 flex-row items-center gap-1 px-4 py-2.5', className)}
      style={typeof defaultWidth === 'number' ? { flexGrow: 0, flexBasis: defaultWidth, minWidth } : minWidth ? { minWidth } : undefined}
      onClick={
        allowsSorting && id !== undefined
          ? () => table.onSortChange?.({ column: id, direction: sortDirection === 'ascending' ? 'descending' : 'ascending' })
          : undefined
      }
      {...props}
    >
      {renderText(content, 'flex-1 text-xs font-medium text-muted')}
    </div>
  );
}

/** A column label with an up/down indicator, for a Column's render function. */
function TableSortableColumnHeader({
  sortDirection,
  showIndicator = true,
  indicator,
  className,
  children,
}: {
  sortDirection?: SortDirection;
  showIndicator?: boolean;
  indicator?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={cn('flex flex-1 flex-row items-center justify-between gap-1', className)}>
      {renderText(children, 'text-xs font-medium text-muted')}
      {showIndicator &&
        sortDirection &&
        (indicator ?? (
          <ChevronIcon direction={sortDirection === 'ascending' ? 'up' : 'down'} className="size-[6] border-muted" boxClassName="size-3" />
        ))}
    </div>
  );
}

const RowPosition = React.createContext<{ last: boolean }>({ last: false });

function TableBody<T>({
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
  const table = React.useContext(TableContext);
  const content = items && typeof children === 'function' ? items.map((item) => (children as (item: T) => React.ReactNode)(item)) : (children as React.ReactNode);
  const rows = React.Children.toArray(content).filter(React.isValidElement);
  return (
    <div
      role="rowgroup"
      className={cn('flex flex-col', table.variant === 'primary' && 'overflow-hidden rounded-2xl bg-surface', className)}
      {...props}
    >
      {rows.length === 0 && renderEmptyState ? (
        <div className="flex items-center justify-center p-6">{renderText(renderEmptyState(), 'text-center text-sm text-muted')}</div>
      ) : (
        rows.map((row, index) => (
          <RowPosition.Provider key={row.key ?? index} value={{ last: index === rows.length - 1 }}>
            {row}
          </RowPosition.Provider>
        ))
      )}
    </div>
  );
}

function TableRow({
  id,
  className,
  onAction,
  ...props
}: Omit<React.ComponentProps<'div'>, 'id'> & { id?: Key; onAction?: () => void }) {
  const table = React.useContext(TableContext);
  const { last } = React.useContext(RowPosition);
  const selectable = table.selectionMode !== 'none' && id !== undefined;
  const selected = id !== undefined && table.isSelected(id);
  return (
    <div
      role="row"
      className={cn(
        'flex flex-row items-center',
        !last && 'border-b border-separator/50',
        selected && 'bg-default',
        (selectable || onAction) && 'active:bg-default-hover',
        className,
      )}
      onClick={
        selectable || onAction
          ? () => {
              if (selectable) table.toggle(id!);
              onAction?.();
            }
          : undefined
      }
      {...props}
    />
  );
}

function TableCell({ className, children, ...props }: React.ComponentProps<'div'>) {
  return (
    <div role="gridcell" className={cn('flex flex-1 basis-0 flex-col justify-center px-4 py-3', className)} {...props}>
      {renderText(children, 'text-sm text-foreground')}
    </div>
  );
}

function TableFooter({ className, children, ...props }: React.ComponentProps<'div'>) {
  return (
    <div className={cn('flex flex-row items-center px-4 py-2.5', className)} {...props}>
      {renderText(children, 'text-sm text-muted')}
    </div>
  );
}

export const Table = Object.assign(TableRoot, {
  Root: TableRoot,
  ScrollContainer: TableScrollContainer,
  Content: TableContent,
  Header: TableHeader,
  Column: TableColumn,
  SortableColumnHeader: TableSortableColumnHeader,
  Body: TableBody,
  Row: TableRow,
  Cell: TableCell,
  Footer: TableFooter,
});
