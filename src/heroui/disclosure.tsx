import * as React from 'react';
import { cn } from '@/lib/utils';
import { PressResponder, SurfaceContext, renderText, resolveChildren, toKeySet, useControlledState, type Key } from './internal/context';
import { ChevronIcon } from './internal/icons';
import { Separator } from './separator';

/* -------------------------------------------------------------------------------------------------
 * Expansion state shared by Accordion and DisclosureGroup
 * -----------------------------------------------------------------------------------------------*/

type GroupState = {
  isExpanded: (id: Key) => boolean;
  toggle: (id: Key) => void;
  isDisabled?: boolean;
};

const ExpansionGroupContext = React.createContext<GroupState | null>(null);

function useExpansionGroup({
  expandedKeys,
  defaultExpandedKeys,
  onExpandedChange,
  allowsMultipleExpanded = false,
}: {
  expandedKeys?: Iterable<Key>;
  defaultExpandedKeys?: Iterable<Key>;
  onExpandedChange?: (keys: Set<Key>) => void;
  allowsMultipleExpanded?: boolean;
}) {
  const [keys, setKeys] = useControlledState<Set<Key>>(
    toKeySet(expandedKeys),
    toKeySet(defaultExpandedKeys) ?? new Set(),
    onExpandedChange,
  );
  return {
    isExpanded: (id: Key) => keys.has(id),
    toggle: (id: Key) => {
      const next = new Set(allowsMultipleExpanded ? keys : []);
      if (keys.has(id)) next.delete(id);
      else next.add(id);
      setKeys(next);
    },
  };
}

type ItemState = { isExpanded: boolean; toggle: () => void; isDisabled: boolean };
const ItemContext = React.createContext<ItemState | null>(null);

function useItem() {
  const context = React.useContext(ItemContext);
  if (!context) throw new Error('Disclosure parts must be inside <Disclosure> or <Accordion.Item>.');
  return context;
}

/** One expandable section: standalone, or keyed by `id` in a group. */
function useExpandable({
  id,
  isExpanded,
  defaultExpanded = false,
  onExpandedChange,
  isDisabled,
}: {
  id?: Key;
  isExpanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (isExpanded: boolean) => void;
  isDisabled?: boolean;
}): ItemState {
  const group = React.useContext(ExpansionGroupContext);
  const autoId = React.useId();
  const key = id ?? autoId;
  const [own, setOwn] = useControlledState(isExpanded, defaultExpanded, onExpandedChange);
  const disabled = isDisabled ?? group?.isDisabled ?? false;
  if (group) {
    return {
      isExpanded: group.isExpanded(key),
      toggle: () => {
        if (disabled) return;
        group.toggle(key);
        onExpandedChange?.(!group.isExpanded(key));
      },
      isDisabled: disabled,
    };
  }
  return { isExpanded: own, toggle: () => !disabled && setOwn(!own), isDisabled: disabled };
}

/** The chevron, turned up while expanded. */
function ExpandIndicator({ className, children }: { className?: string; children?: React.ReactNode }) {
  const item = useItem();
  if (children) return <>{children}</>;
  return <ChevronIcon direction={item.isExpanded ? 'up' : 'down'} boxClassName={cn('ml-auto', className)} />;
}

/* -------------------------------------------------------------------------------------------------
 * Accordion
 * -----------------------------------------------------------------------------------------------*/

type AccordionStyle = { variant: 'default' | 'surface'; hideSeparator: boolean };
const AccordionStyleContext = React.createContext<AccordionStyle>({ variant: 'default', hideSeparator: false });
const ItemIndexContext = React.createContext<{ last: boolean }>({ last: false });

export type AccordionProps = Omit<React.ComponentProps<'div'>, 'children'> & {
  allowsMultipleExpanded?: boolean;
  defaultExpandedKeys?: Iterable<Key>;
  expandedKeys?: Iterable<Key>;
  onExpandedChange?: (keys: Set<Key>) => void;
  isDisabled?: boolean;
  variant?: 'default' | 'surface';
  hideSeparator?: boolean;
  children?: React.ReactNode;
};

function AccordionRoot({
  allowsMultipleExpanded,
  defaultExpandedKeys,
  expandedKeys,
  onExpandedChange,
  isDisabled,
  variant = 'default',
  hideSeparator = false,
  className,
  children,
  ...props
}: AccordionProps) {
  const group = useExpansionGroup({ expandedKeys, defaultExpandedKeys, onExpandedChange, allowsMultipleExpanded });
  const items = React.Children.toArray(children).filter(React.isValidElement);
  const root = (
    <div
      className={cn('flex w-full flex-col', variant === 'surface' && 'overflow-hidden rounded-3xl bg-surface', className)}
      {...props}
    >
      {items.map((child, index) => (
        <ItemIndexContext.Provider key={child.key ?? index} value={{ last: index === items.length - 1 }}>
          {child}
        </ItemIndexContext.Provider>
      ))}
    </div>
  );
  return (
    <ExpansionGroupContext.Provider value={{ ...group, isDisabled }}>
      <AccordionStyleContext.Provider value={{ variant, hideSeparator }}>
        {variant === 'surface' ? <SurfaceContext.Provider value={{ variant: 'default' }}>{root}</SurfaceContext.Provider> : root}
      </AccordionStyleContext.Provider>
    </ExpansionGroupContext.Provider>
  );
}

function AccordionItem({
  id,
  isDisabled,
  defaultExpanded,
  isExpanded,
  onExpandedChange,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<'div'>, 'id' | 'children'> & {
  id?: Key;
  isDisabled?: boolean;
  defaultExpanded?: boolean;
  isExpanded?: boolean;
  onExpandedChange?: (isExpanded: boolean) => void;
  children?: React.ReactNode | ((values: { isExpanded: boolean }) => React.ReactNode);
}) {
  const state = useExpandable({ id, isExpanded, defaultExpanded, onExpandedChange, isDisabled });
  const style = React.useContext(AccordionStyleContext);
  const { last } = React.useContext(ItemIndexContext);
  return (
    <ItemContext.Provider value={state}>
      <div className={cn('flex flex-col', state.isDisabled && 'opacity-50', className)} {...props}>
        {resolveChildren(children, { isExpanded: state.isExpanded })}
        {!style.hideSeparator && !last && <Separator />}
      </div>
    </ItemContext.Provider>
  );
}

function AccordionHeading({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('flex flex-row', className)} {...props} />;
}

function AccordionTrigger({
  className,
  children,
  onPress,
  ...props
}: Omit<React.ComponentProps<'div'>, 'children'> & {
  onPress?: () => void;
  isDisabled?: boolean;
  children?: React.ReactNode | ((values: { isExpanded: boolean }) => React.ReactNode);
}) {
  const item = useItem();
  const content = resolveChildren(children, { isExpanded: item.isExpanded });
  return (
    <PressResponder
      className={cn('flex-1 flex-row items-center justify-between gap-2 self-stretch px-4 py-4 active:bg-default/40', className)}
      onPress={() => {
        onPress?.();
        item.toggle();
      }}
      {...props}
    >
      {renderText(content, 'flex-1 text-sm font-medium text-foreground')}
    </PressResponder>
  );
}

function AccordionPanel({ className, children, ...props }: React.ComponentProps<'div'>) {
  const item = useItem();
  if (!item.isExpanded) return null;
  return (
    <div className={cn('flex flex-col', className)} {...props}>
      {children}
    </div>
  );
}

function AccordionBody({ className, children, ...props }: React.ComponentProps<'div'>) {
  return (
    <div className={cn('flex flex-col px-4 pt-0 pb-4', className)} {...props}>
      {renderText(children, 'text-sm text-muted')}
    </div>
  );
}

export const Accordion = Object.assign(AccordionRoot, {
  Root: AccordionRoot,
  Item: AccordionItem,
  Heading: AccordionHeading,
  Trigger: AccordionTrigger,
  Indicator: ExpandIndicator,
  Panel: AccordionPanel,
  Body: AccordionBody,
});

/* -------------------------------------------------------------------------------------------------
 * Disclosure / DisclosureGroup
 * -----------------------------------------------------------------------------------------------*/

export type DisclosureProps = Omit<React.ComponentProps<'div'>, 'id' | 'children'> & {
  id?: Key;
  isExpanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (isExpanded: boolean) => void;
  isDisabled?: boolean;
  children?: React.ReactNode | ((values: { isExpanded: boolean }) => React.ReactNode);
};

function DisclosureRoot({ id, isExpanded, defaultExpanded, onExpandedChange, isDisabled, className, children, ...props }: DisclosureProps) {
  const state = useExpandable({ id, isExpanded, defaultExpanded, onExpandedChange, isDisabled });
  return (
    <ItemContext.Provider value={state}>
      <div className={cn('relative flex flex-col', state.isDisabled && 'opacity-50', className)} {...props}>
        {resolveChildren(children, { isExpanded: state.isExpanded })}
      </div>
    </ItemContext.Provider>
  );
}

function DisclosureHeading({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('flex flex-row', className)} {...props} />;
}

function DisclosureTrigger({
  className,
  children,
  ...props
}: Omit<React.ComponentProps<'div'>, 'children'> & {
  children?: React.ReactNode | ((values: { isExpanded: boolean }) => React.ReactNode);
}) {
  const item = useItem();
  const content = resolveChildren(children, { isExpanded: item.isExpanded });
  return (
    // A Button inside takes the press (and toggles); otherwise the row does.
    <PressResponder className={cn('flex-1 flex-row items-center gap-2 self-stretch py-2', className)} onPress={item.toggle} {...props}>
      {renderText(content, 'flex-1 text-sm font-medium text-foreground')}
    </PressResponder>
  );
}

function DisclosureContent({ className, children, ...props }: React.ComponentProps<'div'>) {
  const item = useItem();
  if (!item.isExpanded) return null;
  return (
    <div className={cn('flex flex-col', className)} {...props}>
      {renderText(children, 'text-sm text-muted')}
    </div>
  );
}

function DisclosureBody({ className, children, ...props }: React.ComponentProps<'div'>) {
  return (
    <div className={cn('flex flex-col p-2', className)} {...props}>
      {renderText(children, 'text-sm text-muted')}
    </div>
  );
}

export const Disclosure = Object.assign(DisclosureRoot, {
  Root: DisclosureRoot,
  Heading: DisclosureHeading,
  Trigger: DisclosureTrigger,
  Indicator: ExpandIndicator,
  Content: DisclosureContent,
  Body: DisclosureBody,
});

export function DisclosureGroup({
  expandedKeys,
  defaultExpandedKeys,
  onExpandedChange,
  allowsMultipleExpanded,
  isDisabled,
  className,
  ...props
}: React.ComponentProps<'div'> & {
  expandedKeys?: Iterable<Key>;
  defaultExpandedKeys?: Iterable<Key>;
  onExpandedChange?: (keys: Set<Key>) => void;
  allowsMultipleExpanded?: boolean;
  isDisabled?: boolean;
}) {
  const group = useExpansionGroup({ expandedKeys, defaultExpandedKeys, onExpandedChange, allowsMultipleExpanded });
  return (
    <ExpansionGroupContext.Provider value={{ ...group, isDisabled }}>
      <div className={cn('flex flex-col gap-2', className)} {...props} />
    </ExpansionGroupContext.Provider>
  );
}
