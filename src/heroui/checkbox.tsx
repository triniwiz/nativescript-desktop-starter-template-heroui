import * as React from 'react';
import { cn } from '@/lib/utils';
import {
  FieldContext,
  resolveChildren,
  useControlledState,
  useFieldVariant,
  useLabelTarget,
  rowOfType,
} from './internal/context';
import { GLYPHS } from './internal/icons';

// Checkbox.Content is the pressable row; without one, the other children are wrapped in it.

type CheckboxState = {
  isSelected: boolean;
  isIndeterminate: boolean;
  isDisabled: boolean;
  isInvalid: boolean;
  isReadOnly: boolean;
  toggle: () => void;
  variant: 'primary' | 'secondary';
};

const CheckboxContext = React.createContext<CheckboxState | null>(null);

function useCheckbox() {
  const context = React.useContext(CheckboxContext);
  if (!context) throw new Error('Checkbox parts must be inside <Checkbox>.');
  return context;
}

type GroupState = {
  isSelected: (value: string) => boolean;
  toggle: (value: string) => void;
  isDisabled?: boolean;
  isInvalid?: boolean;
  isReadOnly?: boolean;
  variant?: 'primary' | 'secondary';
};

const CheckboxGroupContext = React.createContext<GroupState | null>(null);

export type CheckboxProps = Omit<React.ComponentProps<'div'>, 'onChange' | 'children'> & {
  isSelected?: boolean;
  defaultSelected?: boolean;
  isIndeterminate?: boolean;
  isDisabled?: boolean;
  isInvalid?: boolean;
  isReadOnly?: boolean;
  isRequired?: boolean;
  variant?: 'primary' | 'secondary';
  /** The value this checkbox adds to its CheckboxGroup. */
  value?: string;
  name?: string;
  onChange?: (isSelected: boolean) => void;
  children?: React.ReactNode | ((values: { isSelected: boolean; isIndeterminate: boolean; isDisabled: boolean }) => React.ReactNode);
};

function CheckboxRoot({
  isSelected: isSelectedProp,
  defaultSelected = false,
  isIndeterminate = false,
  isDisabled: isDisabledProp,
  isInvalid: isInvalidProp,
  isReadOnly: isReadOnlyProp,
  isRequired,
  variant: variantProp,
  value,
  name,
  onChange,
  id,
  className,
  children,
  ...props
}: CheckboxProps) {
  const group = React.useContext(CheckboxGroupContext);
  const [own, setOwn] = useControlledState(isSelectedProp, defaultSelected, onChange);
  const inGroup = !!group && value !== undefined;
  const isSelected = inGroup ? group.isSelected(value) : own;
  const isDisabled = isDisabledProp ?? group?.isDisabled ?? false;
  const isInvalid = isInvalidProp ?? group?.isInvalid ?? false;
  const isReadOnly = isReadOnlyProp ?? group?.isReadOnly ?? false;
  const variant = useFieldVariant(variantProp ?? group?.variant);
  const toggle = () => {
    if (isDisabled || isReadOnly) return;
    if (inGroup) group.toggle(value);
    else setOwn(!own);
  };
  useLabelTarget(id, toggle);

  const content = resolveChildren(children, { isSelected, isIndeterminate, isDisabled });
  const items = React.Children.toArray(content);
  const hasContent = items.some((c) => React.isValidElement(c) && c.type === CheckboxContent);
  // Description and FieldError line up with the label, past the 16dp box and its 12dp gap.
  const body = hasContent ? (
    items.map((c) =>
      React.isValidElement(c) && c.type === CheckboxContent ? c : <div key={(c as any).key ?? undefined} className="pl-7">{c}</div>,
    )
  ) : (
    <CheckboxContent>{content}</CheckboxContent>
  );

  return (
    <CheckboxContext.Provider value={{ isSelected, isIndeterminate, isDisabled, isInvalid, isReadOnly, toggle, variant }}>
      <FieldContext.Provider value={{ isInvalid, isDisabled, isRequired, isReadOnly }}>
        <div className={cn('flex flex-col items-start gap-1', isDisabled && 'opacity-50', className)} {...props}>
          {body}
        </div>
      </FieldContext.Provider>
    </CheckboxContext.Provider>
  );
}

/** The pressable row: the control and its label. */
function CheckboxContent({ className, children, ...props }: React.ComponentProps<'div'>) {
  const checkbox = useCheckbox();
  const items = React.Children.toArray(children);
  const hasControl = items.some((c) => React.isValidElement(c) && c.type === CheckboxControl);
  return (
    <div className={cn('flex flex-row items-center gap-3', className)} onClick={checkbox.toggle} {...props}>
      {!hasControl && (
        <CheckboxControl>
          <CheckboxIndicator />
        </CheckboxControl>
      )}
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

/** The 16dp box. */
function CheckboxControl({ className, children, ...props }: React.ComponentProps<'div'>) {
  const { isSelected, isIndeterminate, isInvalid, variant } = useCheckbox();
  const on = isSelected || isIndeterminate;
  return (
    <div
      className={cn(
        'flex size-4 shrink-0 items-center justify-center rounded-md border',
        on
          ? isInvalid
            ? 'border-danger bg-danger'
            : 'border-accent bg-accent'
          : cn(variant === 'secondary' ? 'border-transparent bg-default' : 'border-border bg-field', isInvalid && 'border-danger'),
        className,
      )}
      {...props}
    >
      {children ?? <CheckboxIndicator />}
    </div>
  );
}

/** The check (or dash, when indeterminate); `children` replaces it. */
function CheckboxIndicator({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode | ((values: { isSelected: boolean; isIndeterminate: boolean }) => React.ReactNode);
}) {
  const { isSelected, isIndeterminate, isInvalid } = useCheckbox();
  if (children !== undefined) return <>{resolveChildren(children, { isSelected, isIndeterminate })}</>;
  if (!isSelected && !isIndeterminate) return null;
  return (
    <span
      className={cn(
        'text-center text-[length:10] font-bold',
        isInvalid ? 'text-danger-foreground' : 'text-accent-foreground',
        className,
      )}
    >
      {isIndeterminate ? GLYPHS.minus : GLYPHS.check}
    </span>
  );
}

export const Checkbox = Object.assign(CheckboxRoot, {
  Root: CheckboxRoot,
  Content: CheckboxContent,
  Control: CheckboxControl,
  Indicator: CheckboxIndicator,
});

/* -------------------------------------------------------------------------------------------------
 * CheckboxGroup
 * -----------------------------------------------------------------------------------------------*/

export type CheckboxGroupProps = Omit<React.ComponentProps<'div'>, 'onChange' | 'defaultValue'> & {
  value?: string[];
  defaultValue?: string[];
  onChange?: (value: string[]) => void;
  isDisabled?: boolean;
  isRequired?: boolean;
  isReadOnly?: boolean;
  isInvalid?: boolean;
  variant?: 'primary' | 'secondary';
  orientation?: 'horizontal' | 'vertical';
  name?: string;
};

export function CheckboxGroup({
  value,
  defaultValue = [],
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
}: CheckboxGroupProps) {
  const [current, setCurrent] = useControlledState(value, defaultValue, onChange);
  const toggle = (item: string) =>
    setCurrent(current.includes(item) ? current.filter((v) => v !== item) : [...current, item]);
  return (
    <CheckboxGroupContext.Provider
      value={{ isSelected: (item) => current.includes(item), toggle, isDisabled, isInvalid, isReadOnly, variant }}
    >
      <FieldContext.Provider value={{ isInvalid, isDisabled, isRequired, isReadOnly }}>
        <div
          role="group"
          className={cn('flex flex-col gap-3', className)}
          {...props}
        >
          {orientation === 'horizontal' ? rowOfType(children, CheckboxRoot) : children}
        </div>
      </FieldContext.Provider>
    </CheckboxGroupContext.Provider>
  );
}

/** For custom controls: the enclosing Checkbox's state. */
export function useCheckboxState() {
  return useCheckbox();
}
