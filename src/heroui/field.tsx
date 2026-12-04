import * as React from 'react';
import { cn } from '@/lib/utils';
import { FormContext, activateLabelTarget, renderText, useField } from './internal/context';

/* -------------------------------------------------------------------------------------------------
 * Label
 * -----------------------------------------------------------------------------------------------*/

export type LabelProps = React.ComponentProps<'label'> & {
  isRequired?: boolean;
  isDisabled?: boolean;
  isInvalid?: boolean;
};

/** Tapping it activates its field (focus, toggle); `htmlFor` targets a control by `id`. */
export function Label({ className, htmlFor, isRequired, isDisabled, isInvalid, onClick, children, ...props }: LabelProps) {
  const field = useField();
  const required = isRequired ?? field.isRequired;
  const invalid = isInvalid ?? field.isInvalid;
  const disabled = isDisabled ?? field.isDisabled;
  return (
    <label
      className={cn('text-sm font-medium', invalid ? 'text-danger' : 'text-foreground', disabled && 'opacity-50', className)}
      // Only when there's something to do: inside a pressable row (a Switch, a
      // Checkbox.Content) the row takes the tap, and a handler here would swallow it.
      onClick={
        onClick || htmlFor || field.activate
          ? (event: any) => {
              onClick?.(event);
              if (disabled) return;
              if (htmlFor) activateLabelTarget(htmlFor);
              else field.activate?.();
            }
          : undefined
      }
      {...props}
    >
      {children}
      {required && <span className="text-danger"> *</span>}
    </label>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Description / FieldError / ErrorMessage
 * -----------------------------------------------------------------------------------------------*/

/** Help text for a field. Hidden while the field is invalid, when its FieldError shows instead. */
export function Description({ className, ...props }: React.ComponentProps<'p'>) {
  const field = useField();
  if (field.isInvalid) return null;
  return <p className={cn('text-xs text-muted', className)} {...props} />;
}

/** The field's error message, shown while the field is invalid. */
export function FieldError({
  className,
  children,
  ...props
}: Omit<React.ComponentProps<'p'>, 'children'> & {
  children?: React.ReactNode | ((validation: { isInvalid: boolean }) => React.ReactNode);
}) {
  const field = useField();
  if (!field.isInvalid) return null;
  const content =
    typeof children === 'function' ? children({ isInvalid: true }) : (children ?? field.validationErrors?.join(' '));
  return (
    <p className={cn('px-1 text-xs text-danger', className)} {...props}>
      {content}
    </p>
  );
}

/** An error message that's always shown (FieldError shows only while its field is invalid). */
export function ErrorMessage({ className, ...props }: React.ComponentProps<'p'>) {
  return <p className={cn('px-1 text-xs text-danger', className)} {...props} />;
}

/** A section heading in a ListBox, Dropdown or Select. */
export function Header({ className, ...props }: React.ComponentProps<'span'>) {
  return <span className={cn('w-full px-2 pt-1.5 pb-1 text-xs font-medium text-muted', className)} {...props} />;
}

/* -------------------------------------------------------------------------------------------------
 * Fieldset
 * -----------------------------------------------------------------------------------------------*/

function FieldsetRoot({ className, disabled, ...props }: React.ComponentProps<'div'> & { disabled?: boolean }) {
  return <div className={cn('flex flex-col gap-6', disabled && 'opacity-50', className)} isEnabled={!disabled} {...props} />;
}

function FieldsetLegend({ className, ...props }: React.ComponentProps<'span'>) {
  return <span className={cn('text-base font-medium text-foreground', className)} {...props} />;
}

function FieldsetGroup({ className, children, ...props }: React.ComponentProps<'div'>) {
  return (
    <div className={cn('flex w-full flex-col gap-4', className)} {...props}>
      {renderText(children, 'text-sm text-muted')}
    </div>
  );
}

function FieldsetActions({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('flex flex-row flex-wrap items-center gap-2 pt-1', className)} {...props} />;
}

export const Fieldset = Object.assign(FieldsetRoot, {
  Root: FieldsetRoot,
  Legend: FieldsetLegend,
  Group: FieldsetGroup,
  Actions: FieldsetActions,
});

/* -------------------------------------------------------------------------------------------------
 * Form
 *
 * No FormData: submit/reset Buttons call `onSubmit`/`onReset`; read values from state.
 * -----------------------------------------------------------------------------------------------*/

export function Form({
  className,
  onSubmit,
  onReset,
  validationBehavior,
  ...props
}: Omit<React.ComponentProps<'div'>, 'onSubmit' | 'onReset'> & {
  onSubmit?: (event: { preventDefault: () => void }) => void;
  onReset?: (event: { preventDefault: () => void }) => void;
  validationBehavior?: 'native' | 'aria';
}) {
  const event = { preventDefault: () => {} };
  return (
    <FormContext.Provider value={{ submit: () => onSubmit?.(event), reset: () => onReset?.(event) }}>
      <div className={cn('flex flex-col gap-4', className)} {...props} />
    </FormContext.Provider>
  );
}
