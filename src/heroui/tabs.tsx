import * as React from 'react';
import { cn } from '@/lib/utils';
import { partitionChildren, resolveChildren, useControlledState, type Key } from './internal/context';

// Without a selected key, the first tab is selected; a tab without an Indicator gets one.

type TabsState = {
  selected: Key | undefined;
  select: (key: Key) => void;
  register: (key: Key) => void;
  variant: 'primary' | 'secondary';
  orientation: 'horizontal' | 'vertical';
  align: 'start' | 'center' | 'end';
};

const TabsContext = React.createContext<TabsState | null>(null);

function useTabs() {
  const context = React.useContext(TabsContext);
  if (!context) throw new Error('Tabs parts must be inside <Tabs>.');
  return context;
}

export type TabsProps = Omit<React.ComponentProps<'div'>, 'children'> & {
  variant?: 'primary' | 'secondary';
  orientation?: 'horizontal' | 'vertical';
  align?: 'start' | 'center' | 'end';
  selectedKey?: Key;
  defaultSelectedKey?: Key;
  onSelectionChange?: (key: Key) => void;
  isDisabled?: boolean;
  children?: React.ReactNode;
};

function TabsRoot({
  variant = 'primary',
  orientation = 'horizontal',
  align = 'center',
  selectedKey,
  defaultSelectedKey,
  onSelectionChange,
  className,
  children,
  ...props
}: TabsProps) {
  const [selected, select] = useControlledState<Key | undefined>(selectedKey, defaultSelectedKey, onSelectionChange as any);
  const [first, setFirst] = React.useState<Key | undefined>(undefined);
  const register = React.useCallback((key: Key) => setFirst((current) => current ?? key), []);
  return (
    <TabsContext.Provider value={{ selected: selected ?? first, select, register, variant, orientation, align }}>
      <div className={cn('flex gap-2', orientation === 'horizontal' ? 'flex-col' : 'flex-row', className)} {...props}>
        {children}
      </div>
    </TabsContext.Provider>
  );
}

function TabsListContainer({ className, ...props }: React.ComponentProps<'div'>) {
  const tabs = useTabs();
  return (
    <div
      className={cn(
        'relative flex flex-row',
        tabs.variant === 'primary' ? 'self-start rounded-[20] bg-default' : 'self-stretch border-b border-separator',
        className,
      )}
      {...props}
    />
  );
}

function TabsList({ className, ...props }: React.ComponentProps<'div'>) {
  const tabs = useTabs();
  return (
    <div
      role="tablist"
      className={cn(
        'flex',
        tabs.orientation === 'horizontal' ? 'flex-row' : 'flex-col',
        tabs.variant === 'primary' ? 'p-1' : 'gap-1',
        className,
      )}
      {...props}
    />
  );
}

function TabsIndicator({ className }: { className?: string }) {
  const tabs = useTabs();
  return (
    <div
      className={cn(
        'absolute',
        tabs.variant === 'primary' ? 'inset-0 rounded-3xl bg-segment' : 'right-0 bottom-0 left-0 h-0.5 rounded-full bg-accent',
        className,
      )}
    />
  );
}

const TabIndexContext = React.createContext<{ isSelected: boolean }>({ isSelected: false });

/** A line before a tab, hidden next to the selected one. */
function TabsSeparator({ className }: { className?: string }) {
  const { isSelected } = React.useContext(TabIndexContext);
  if (isSelected) return null;
  return <div className={cn('absolute top-2 bottom-2 left-0 w-[1] bg-muted/25', className)} />;
}

function TabsTab({
  id,
  isDisabled,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<'div'>, 'id' | 'children'> & {
  id: Key;
  isDisabled?: boolean;
  children?: React.ReactNode | ((values: { isSelected: boolean; isDisabled: boolean }) => React.ReactNode);
}) {
  const tabs = useTabs();
  React.useLayoutEffect(() => tabs.register(id), [id]);
  const isSelected = tabs.selected === id;
  const content = resolveChildren(children, { isSelected, isDisabled: !!isDisabled });
  // The indicator draws under the label, so it goes first.
  const [indicators, rest] = partitionChildren(content, [TabsIndicator]);
  const [separators, label] = partitionChildren(rest, [TabsSeparator]);
  return (
    <TabIndexContext.Provider value={{ isSelected }}>
      <div
        role="tab"
        className={cn(
          'relative flex flex-row items-center gap-2',
          tabs.variant === 'primary' ? 'h-8 rounded-3xl px-4' : 'h-9 px-3',
          tabs.align === 'start' ? 'justify-start' : tabs.align === 'end' ? 'justify-end' : 'justify-center',
          tabs.orientation === 'horizontal' && 'flex-1',
          isDisabled && 'opacity-50',
          className,
        )}
        onClick={() => !isDisabled && tabs.select(id)}
        {...props}
      >
        {separators}
        {isSelected && (indicators.length ? indicators : <TabsIndicator />)}
        {React.Children.map(label, (child) =>
          typeof child === 'string' || typeof child === 'number' ? (
            <span className={cn('text-center text-sm font-medium', isSelected ? 'text-foreground' : 'text-muted')}>{child}</span>
          ) : (
            child
          ),
        )}
      </div>
    </TabIndexContext.Provider>
  );
}

function TabsPanel({ id, className, ...props }: Omit<React.ComponentProps<'div'>, 'id'> & { id: Key }) {
  const tabs = useTabs();
  if (tabs.selected !== id) return null;
  return <div role="tabpanel" className={cn('flex w-full flex-col p-2', className)} {...props} />;
}

export const Tabs = Object.assign(TabsRoot, {
  Root: TabsRoot,
  ListContainer: TabsListContainer,
  List: TabsList,
  Tab: TabsTab,
  Indicator: TabsIndicator,
  Separator: TabsSeparator,
  Panel: TabsPanel,
});
