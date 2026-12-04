import * as React from 'react';
import { cn } from '@/lib/utils';
import { FieldContext, resolveChildren, rowOfType, useControlledState, useFieldVariant, useLabelTarget } from './internal/context';

// Radio.Content is the pressable row; without one, the other children are wrapped in it.

type GroupState = {
  value: string;
  select: (value: string) => void;
  isDisabled?: boolean;
  isInvalid?: boolean;
  isReadOnly?: boolean;
  variant: 'primary' | 'secondary';
};

const RadioGroupContext = React.createContext<GroupState | null>(null);

type RadioState = { isSelected: boolean; isDisabled: boolean; isInvalid: boolean; select: () => void; variant: 'primary' | 'secondary' };
const RadioContext = React.createContext<RadioState | null>(null);

function useRadio() {
  const context = React.useContext(RadioContext);
  if (!context) throw new Error('Radio parts must be inside <Radio>.');
  return context;
}

export type RadioGroupProps = Omit<React.ComponentProps<'div'>, 'onChange' | 'defaultValue'> & {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  isDisabled?: boolean;
  isRequired?: boolean;
  isReadOnly?: boolean;
  isInvalid?: boolean;
  variant?: 'primary' | 'secondary';
  orientation?: 'horizontal' | 'vertical';
  name?: string;
};

export function RadioGroup({
  value,
  defaultValue = '',
  onChange,
  isDisabled,
  isRequired,
  isReadOnly,
  isInvalid,
  variant,
  orientation = 'vertical',
  name,
  className,
  children,
  ...props
}: RadioGroupProps) {
  const [current, setCurrent] = useControlledState(value, defaultValue, onChange);
  const resolved = useFieldVariant(variant);
  return (
    <RadioGroupContext.Provider
      value={{ value: current, select: setCurrent, isDisabled, isInvalid, isReadOnly, variant: resolved }}
    >
      <FieldContext.Provider value={{ isInvalid, isDisabled, isRequired, isReadOnly }}>
        <div
          role="radiogroup"
          className={cn('flex flex-col gap-3', className)}
          {...props}
        >
          {orientation === 'horizontal' ? rowOfType(children, RadioRoot) : children}
        </div>
      </FieldContext.Provider>
    </RadioGroupContext.Provider>
  );
}

export type RadioProps = Omit<React.ComponentProps<'div'>, 'children'> & {
  value: string;
  isDisabled?: boolean;
  name?: string;
  children?: React.ReactNode | ((values: { isSelected: boolean; isDisabled: boolean }) => React.ReactNode);
};

function RadioRoot({ value, isDisabled: isDisabledProp, name, id, className, children, ...props }: RadioProps) {
  const group = React.useContext(RadioGroupContext);
  if (!group) throw new Error('Radio must be inside <RadioGroup>.');
  const isSelected = group.value === value;
  const isDisabled = isDisabledProp ?? group.isDisabled ?? false;
  const select = () => !isDisabled && !group.isReadOnly && group.select(value);
  useLabelTarget(id, select);

  const content = resolveChildren(children, { isSelected, isDisabled });
  const items = React.Children.toArray(content);
  const hasContent = items.some((c) => React.isValidElement(c) && c.type === RadioContent);
  const body = hasContent ? (
    items.map((c) =>
      React.isValidElement(c) && c.type === RadioContent ? c : <div key={(c as any).key ?? undefined} className="pl-7">{c}</div>,
    )
  ) : (
    <RadioContent>{content}</RadioContent>
  );

  return (
    <RadioContext.Provider value={{ isSelected, isDisabled, isInvalid: !!group.isInvalid, select, variant: group.variant }}>
      <FieldContext.Provider value={{ isInvalid: group.isInvalid, isDisabled }}>
        <div className={cn('flex flex-col items-start gap-1', isDisabled && 'opacity-50', className)} {...props}>
          {body}
        </div>
      </FieldContext.Provider>
    </RadioContext.Provider>
  );
}

function RadioContent({ className, children, ...props }: React.ComponentProps<'div'>) {
  const radio = useRadio();
  const items = React.Children.toArray(children);
  const hasControl = items.some((c) => React.isValidElement(c) && c.type === RadioControl);
  return (
    <div className={cn('flex flex-row items-center gap-3', className)} onClick={radio.select} {...props}>
      {!hasControl && <RadioControl />}
      {React.Children.map(children, (child) =>
        typeof child === 'string' || typeof child === 'number' ? (
          <span className="text-sm font-medium text-foreground">{child}</span>
        ) : (
          child
        ),
      )}
    </div>
  );
}

function RadioControl({ className, children, ...props }: React.ComponentProps<'div'>) {
  const { isSelected, isInvalid, variant } = useRadio();
  return (
    <div
      className={cn(
        'flex size-4 shrink-0 items-center justify-center rounded-full border',
        isSelected
          ? 'border-accent bg-accent'
          : variant === 'secondary'
            ? 'border-transparent bg-default'
            : 'border-border bg-field',
        isInvalid && 'border-danger',
        className,
      )}
      {...props}
    >
      {children ?? <RadioIndicator />}
    </div>
  );
}

/** The dot of a selected radio; `children` replaces it. */
function RadioIndicator({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode | ((values: { isSelected: boolean }) => React.ReactNode);
}) {
  const { isSelected } = useRadio();
  if (children !== undefined) return <>{resolveChildren(children, { isSelected })}</>;
  if (!isSelected) return null;
  return <div className={cn('size-[7] rounded-full bg-accent-foreground', className)} />;
}

export const Radio = Object.assign(RadioRoot, {
  Root: RadioRoot,
  Content: RadioContent,
  Control: RadioControl,
  Indicator: RadioIndicator,
});
