import * as React from 'react';
import { cn } from '@/lib/utils';
import { useControlledState, useField, useFieldVariant } from './internal/context';
import { eventValue } from './input';

/** input-otp's patterns, as HeroUI re-exports them. */
export const REGEXP_ONLY_DIGITS = '^\\d+$';
export const REGEXP_ONLY_CHARS = '^[a-zA-Z]+$';
export const REGEXP_ONLY_DIGITS_AND_CHARS = '^[a-zA-Z0-9]+$';

type OTPState = {
  value: string;
  maxLength: number;
  focused: boolean;
  isInvalid: boolean;
  isDisabled: boolean;
  variant: 'primary' | 'secondary';
  placeholder?: string;
};

const OTPContext = React.createContext<OTPState | null>(null);

function useOTP() {
  const context = React.useContext(OTPContext);
  if (!context) throw new Error('InputOTP parts must be inside <InputOTP>.');
  return context;
}

export type InputOTPProps = {
  maxLength: number;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  onComplete?: (value: string) => void;
  className?: string;
  containerClassName?: string;
  variant?: 'primary' | 'secondary';
  isDisabled?: boolean;
  isInvalid?: boolean;
  validationErrors?: string[];
  pattern?: string;
  inputMode?: 'numeric' | 'text' | 'decimal' | 'tel' | 'search' | 'email' | 'url';
  placeholder?: string;
  pasteTransformer?: (text: string) => string;
  name?: string;
  autoFocus?: boolean;
  children?: React.ReactNode;
};

/** A transparent <input> over the slots takes the typing; the slots show its characters. */
function InputOTPRoot({
  maxLength,
  value: valueProp,
  defaultValue = '',
  onChange,
  onComplete,
  className,
  containerClassName,
  variant,
  isDisabled: isDisabledProp,
  isInvalid: isInvalidProp,
  pattern,
  inputMode = 'numeric',
  placeholder,
  pasteTransformer,
  autoFocus,
  children,
}: InputOTPProps) {
  const field = useField();
  const resolved = useFieldVariant(variant);
  const isDisabled = isDisabledProp ?? field.isDisabled ?? false;
  const isInvalid = isInvalidProp ?? field.isInvalid ?? false;
  const [value, setValue] = useControlledState(valueProp, defaultValue, onChange);
  const [focused, setFocused] = React.useState(false);
  const input = React.useRef<any>(null);
  const regex = pattern ? new RegExp(pattern) : null;

  React.useEffect(() => {
    if (autoFocus) setTimeout(() => input.current?.focus?.(), 100);
  }, []);

  const update = (event: any) => {
    let next = eventValue(event);
    if (pasteTransformer && next.length > value.length + 1) next = pasteTransformer(next);
    next = next.slice(0, maxLength);
    if (next && regex && !regex.test(next)) {
      // Rejected: put the native text back.
      if (input.current) input.current.value = value;
      return;
    }
    setValue(next);
    if (next.length === maxLength && value.length !== maxLength) onComplete?.(next);
  };

  return (
    <OTPContext.Provider value={{ value, maxLength, focused, isInvalid, isDisabled, variant: resolved, placeholder }}>
      <div className={cn('relative flex flex-row items-center gap-2 self-start', isDisabled && 'opacity-50', containerClassName, className)}>
        {children}
        <input
          ref={input}
          className="absolute inset-0 text-transparent opacity-0"
          value={value as any}
          {...({ keyboardType: inputMode === 'numeric' || inputMode === 'tel' ? 'number' : undefined } as object)}
          isEnabled={!isDisabled}
          onInput={update}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
      </div>
    </OTPContext.Provider>
  );
}

function InputOTPGroup({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('flex flex-row items-center gap-2', className)} {...props} />;
}

function InputOTPSlot({ index, className }: { index: number; className?: string }) {
  const otp = useOTP();
  const char = otp.value[index];
  const isActive = otp.focused && index === Math.min(otp.value.length, otp.maxLength - 1);
  const filled = char !== undefined;
  return (
    <div
      className={cn(
        'relative flex h-10 w-9.5 items-center justify-center rounded-field border-2',
        otp.variant === 'secondary' ? 'bg-default' : filled || isActive ? 'bg-field-focus' : 'bg-field',
        otp.isInvalid ? 'border-danger' : isActive ? 'border-focus' : 'border-transparent',
        className,
      )}
    >
      {filled ? (
        <span className="text-center text-lg font-semibold text-field-foreground">{char}</span>
      ) : isActive ? (
        <div className="h-4 w-0.5 animate-pulse rounded-sm bg-field-placeholder" />
      ) : otp.placeholder ? (
        <span className="text-center text-lg text-field-placeholder">{otp.placeholder[index] ?? otp.placeholder[0]}</span>
      ) : null}
    </div>
  );
}

function InputOTPSeparator({ className }: { className?: string }) {
  return <div role="separator" className={cn('h-0.5 w-1.5 shrink-0 rounded-sm bg-separator', className)} />;
}

export const InputOTP = Object.assign(InputOTPRoot, {
  Root: InputOTPRoot,
  Group: InputOTPGroup,
  Slot: InputOTPSlot,
  Separator: InputOTPSeparator,
});
