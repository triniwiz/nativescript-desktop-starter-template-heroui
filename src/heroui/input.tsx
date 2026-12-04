import * as React from 'react';
import { tv } from 'tailwind-variants';
import { cn } from '@/lib/utils';
import {
  ComboBoxInputContext,
  FieldContext,
  mergeRefs,
  useControlledState,
  useField,
  useFieldVariant,
  useLabelTarget,
  useValidation,
} from './internal/context';
import { GLYPHS, SearchIcon } from './internal/icons';

// `onChange` is wired to MasonKit's `input` event; the focus ring is a 2dp `--focus` border.

/** The text of an `input` event. */
export function eventValue(event: any): string {
  return String(event?.target?.value ?? event?.object?.value ?? event?.value ?? '');
}

export const inputVariants = tv({
  base: 'h-9 rounded-field border-2 border-transparent px-3 text-sm text-field-foreground placeholder:text-field-placeholder focus:border-focus phone:h-10 phone:text-base',
  variants: {
    variant: { primary: 'bg-field', secondary: 'bg-default' },
    fullWidth: { true: 'w-full', false: '' },
    isInvalid: { true: 'border-danger', false: '' },
    isDisabled: { true: 'opacity-50', false: '' },
  },
  defaultVariants: { variant: 'primary', fullWidth: false, isInvalid: false, isDisabled: false },
});

/* -------------------------------------------------------------------------------------------------
 * TextField
 * -----------------------------------------------------------------------------------------------*/

type TextFieldValue = {
  value: string;
  setValue: (value: string) => void;
  inputRef: React.RefObject<any>;
  fullWidth?: boolean;
  id?: string;
};

const TextFieldContext = React.createContext<TextFieldValue | null>(null);

export type TextFieldProps = Omit<React.ComponentProps<'div'>, 'onChange' | 'defaultValue'> & {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  isRequired?: boolean;
  isInvalid?: boolean;
  isDisabled?: boolean;
  isReadOnly?: boolean;
  validate?: (value: string) => string | string[] | true | null | undefined;
  validationBehavior?: 'native' | 'aria';
  fullWidth?: boolean;
  variant?: 'primary' | 'secondary';
  name?: string;
  autoFocus?: boolean;
};

/** A Label, an Input (or TextArea), a Description and a FieldError, sharing one value. */
export function TextField({
  value,
  defaultValue = '',
  onChange,
  isRequired,
  isInvalid,
  isDisabled,
  isReadOnly,
  validate,
  validationBehavior,
  fullWidth = false,
  variant,
  name,
  autoFocus,
  id,
  className,
  children,
  ...props
}: TextFieldProps) {
  const [current, setCurrent] = useControlledState(value, defaultValue, onChange);
  const [touched, setTouched] = React.useState(false);
  const inputRef = React.useRef<any>(null);
  const validation = useValidation(current, { validate, isInvalid, touched });
  const setValue = (next: string) => {
    setTouched(true);
    setCurrent(next);
  };
  return (
    <FieldContext.Provider
      value={{
        ...validation,
        isRequired,
        isDisabled,
        isReadOnly,
        variant,
        activate: () => inputRef.current?.focus?.(),
      }}
    >
      <TextFieldContext.Provider value={{ value: current, setValue, inputRef, fullWidth, id }}>
        <div className={cn('flex flex-col gap-1', fullWidth ? 'w-full' : 'self-stretch', className)} {...props}>
          {children}
        </div>
      </TextFieldContext.Provider>
    </FieldContext.Provider>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Input / TextArea
 * -----------------------------------------------------------------------------------------------*/

export type InputProps = Omit<React.ComponentProps<'input'>, 'onChange'> & {
  variant?: 'primary' | 'secondary';
  fullWidth?: boolean;
  onChange?: (event: { target: { value: string } }) => void;
};

function useTextInput({ id, ref, onChange, value, defaultValue }: Pick<InputProps, 'id' | 'ref' | 'onChange' | 'value' | 'defaultValue'>) {
  const field = useField();
  const textField = React.useContext(TextFieldContext);
  const native = React.useRef<any>(null);
  useLabelTarget(id ?? textField?.id, () => native.current?.focus?.());
  const controlled = value !== undefined ? value : textField ? textField.value : undefined;
  return {
    field,
    textField,
    ref: mergeRefs(native, ref as React.Ref<any>, textField?.inputRef),
    value: controlled,
    defaultValue: controlled === undefined ? defaultValue : undefined,
    onInput: (event: any) => {
      onChange?.(event);
      textField?.setValue(eventValue(event));
    },
  };
}

export function Input(props: InputProps) {
  // Inside a ComboBox.InputGroup, typing goes to the combo box.
  const ComboBoxInput = React.useContext(ComboBoxInputContext);
  return ComboBoxInput ? <ComboBoxInput {...props} /> : <TextInput {...props} />;
}

function TextInput({ className, variant, fullWidth, onChange, value, defaultValue, ref, id, disabled, ...props }: InputProps) {
  const input = useTextInput({ id, ref, onChange, value, defaultValue });
  const resolved = useFieldVariant(variant);
  const isDisabled = disabled || input.field.isDisabled;
  return (
    <input
      ref={input.ref}
      className={cn(
        inputVariants({
          variant: resolved,
          fullWidth: fullWidth ?? input.textField?.fullWidth ?? !!input.textField,
          isInvalid: !!input.field.isInvalid,
          isDisabled: !!isDisabled,
        }),
        className,
      )}
      value={input.value as any}
      defaultValue={input.defaultValue as any}
      isEnabled={!isDisabled && !input.field.isReadOnly}
      onInput={input.onInput}
      {...props}
    />
  );
}

export type TextAreaProps = Omit<React.ComponentProps<'textarea'>, 'onChange'> & {
  variant?: 'primary' | 'secondary';
  fullWidth?: boolean;
  onChange?: (event: { target: { value: string } }) => void;
};

export function TextArea({ className, variant, fullWidth, onChange, value, defaultValue, ref, id, rows = 3, disabled, ...props }: TextAreaProps) {
  const input = useTextInput({ id, ref: ref as any, onChange, value: value as any, defaultValue: defaultValue as any });
  const resolved = useFieldVariant(variant);
  const isDisabled = disabled || input.field.isDisabled;
  return (
    <textarea
      ref={input.ref}
      className={cn(
        inputVariants({
          variant: resolved,
          fullWidth: fullWidth ?? input.textField?.fullWidth ?? !!input.textField,
          isInvalid: !!input.field.isInvalid,
          isDisabled: !!isDisabled,
        }),
        'h-auto py-2 phone:h-auto',
        className,
      )}
      style={{ minHeight: rows * 20 + 20 }}
      value={input.value as any}
      defaultValue={input.defaultValue as any}
      isEnabled={!isDisabled && !input.field.isReadOnly}
      onInput={input.onInput}
      {...props}
    />
  );
}

/* -------------------------------------------------------------------------------------------------
 * InputGroup
 *
 * No `:focus-within`, so the group tracks its input's focus to draw the ring.
 * -----------------------------------------------------------------------------------------------*/

type GroupValue = { setFocused: (focused: boolean) => void; variant: 'primary' | 'secondary' };
const InputGroupContext = React.createContext<GroupValue | null>(null);

export const inputGroupVariants = tv({
  slots: {
    base: 'flex min-h-9 flex-row items-center rounded-field border-2 phone:min-h-10',
    input: 'h-9 flex-1 border-0 bg-transparent px-3 text-sm text-field-foreground placeholder:text-field-placeholder phone:h-10 phone:text-base',
    prefix: 'flex flex-row items-center justify-center pl-3',
    suffix: 'flex flex-row items-center justify-center pr-3',
  },
  variants: {
    variant: { primary: { base: 'bg-field' }, secondary: { base: 'bg-default' } },
    fullWidth: { true: { base: 'w-full' }, false: { base: 'self-stretch' } },
  },
  defaultVariants: { variant: 'primary', fullWidth: false },
});

export type InputGroupProps = React.ComponentProps<'div'> & {
  variant?: 'primary' | 'secondary';
  fullWidth?: boolean;
};

function InputGroupRoot({ className, variant, fullWidth, children, ...props }: InputGroupProps) {
  const field = useField();
  const resolved = useFieldVariant(variant);
  const [focused, setFocused] = React.useState(false);
  return (
    <InputGroupContext.Provider value={{ setFocused, variant: resolved }}>
      <div
        className={cn(
          inputGroupVariants({ variant: resolved, fullWidth }).base(),
          field.isInvalid ? 'border-danger' : focused ? 'border-focus' : 'border-transparent',
          field.isDisabled && 'opacity-50',
          className,
        )}
        {...props}
      >
        {children}
      </div>
    </InputGroupContext.Provider>
  );
}

function InputGroupInput({ className, variant, fullWidth, onChange, value, defaultValue, ref, id, ...props }: InputProps) {
  const input = useTextInput({ id, ref, onChange, value, defaultValue });
  const group = React.useContext(InputGroupContext);
  return (
    <input
      ref={input.ref}
      className={cn(inputGroupVariants().input(), className)}
      value={input.value as any}
      defaultValue={input.defaultValue as any}
      isEnabled={!input.field.isDisabled && !input.field.isReadOnly}
      onInput={input.onInput}
      onFocus={() => group?.setFocused(true)}
      onBlur={() => group?.setFocused(false)}
      {...props}
    />
  );
}

function InputGroupTextArea({ className, onChange, value, defaultValue, ref, id, rows = 3, ...props }: TextAreaProps) {
  const input = useTextInput({ id, ref: ref as any, onChange, value: value as any, defaultValue: defaultValue as any });
  const group = React.useContext(InputGroupContext);
  return (
    <textarea
      ref={input.ref}
      className={cn(inputGroupVariants().input(), 'h-auto py-2 phone:h-auto', className)}
      style={{ minHeight: rows * 20 + 16 }}
      value={input.value as any}
      defaultValue={input.defaultValue as any}
      isEnabled={!input.field.isDisabled && !input.field.isReadOnly}
      onInput={input.onInput}
      onFocus={() => group?.setFocused(true)}
      onBlur={() => group?.setFocused(false)}
      {...props}
    />
  );
}

function InputGroupPrefix({ className, children, ...props }: React.ComponentProps<'div'>) {
  return (
    <div className={cn(inputGroupVariants().prefix(), className)} {...props}>
      {typeof children === 'string' ? <span className="text-sm text-field-placeholder">{children}</span> : children}
    </div>
  );
}

function InputGroupSuffix({ className, children, ...props }: React.ComponentProps<'div'>) {
  return (
    <div className={cn(inputGroupVariants().suffix(), className)} {...props}>
      {typeof children === 'string' ? <span className="text-sm text-field-placeholder">{children}</span> : children}
    </div>
  );
}

export const InputGroup = Object.assign(InputGroupRoot, {
  Root: InputGroupRoot,
  Input: InputGroupInput,
  TextArea: InputGroupTextArea,
  Prefix: InputGroupPrefix,
  Suffix: InputGroupSuffix,
});

/* -------------------------------------------------------------------------------------------------
 * SearchField
 * -----------------------------------------------------------------------------------------------*/

type SearchValue = { value: string; setValue: (value: string) => void; onSubmit?: (value: string) => void; onClear?: () => void };
const SearchFieldContext = React.createContext<SearchValue | null>(null);

export type SearchFieldProps = Omit<TextFieldProps, 'validate'> & {
  onSubmit?: (value: string) => void;
  onClear?: () => void;
  validate?: (value: string) => string | string[] | true | null | undefined;
};

function SearchFieldRoot({ onSubmit, onClear, value, defaultValue = '', onChange, children, ...props }: SearchFieldProps) {
  const [current, setCurrent] = useControlledState(value, defaultValue, onChange);
  return (
    <SearchFieldContext.Provider value={{ value: current, setValue: setCurrent, onSubmit, onClear }}>
      <TextField value={current} onChange={setCurrent} {...props}>
        {children}
      </TextField>
    </SearchFieldContext.Provider>
  );
}

function SearchFieldGroup(props: InputGroupProps) {
  return <InputGroupRoot {...props} />;
}

function SearchFieldInput({ placeholder = 'Search', ...props }: InputProps) {
  const search = React.useContext(SearchFieldContext);
  // MasonKit fires `keydown`; the renderer turns `onKeydown` into a listener for it.
  const submit = { onKeydown: (event: any) => event?.key === 'Enter' && search?.onSubmit?.(search.value) };
  return <InputGroupInput placeholder={placeholder} className="pl-2" {...submit} {...props} />;
}

function SearchFieldSearchIcon({ className, children }: { className?: string; children?: React.ReactNode }) {
  return <div className={cn('flex pl-3', className)}>{children ?? <SearchIcon />}</div>;
}

function SearchFieldClearButton({ className, children }: { className?: string; children?: React.ReactNode }) {
  const search = React.useContext(SearchFieldContext);
  if (!search?.value) return null;
  return (
    <div
      className={cn('mr-2 flex size-5 shrink-0 items-center justify-center rounded-xl bg-default active:bg-default-hover', className)}
      onClick={() => {
        search.setValue('');
        search.onClear?.();
      }}
    >
      {children ?? <span className="text-center text-[length:10] text-muted">{GLYPHS.close}</span>}
    </div>
  );
}

export const SearchField = Object.assign(SearchFieldRoot, {
  Root: SearchFieldRoot,
  Group: SearchFieldGroup,
  Input: SearchFieldInput,
  SearchIcon: SearchFieldSearchIcon,
  ClearButton: SearchFieldClearButton,
});

/* -------------------------------------------------------------------------------------------------
 * NumberField
 * -----------------------------------------------------------------------------------------------*/

type NumberValue = {
  value: number | undefined;
  text: string;
  setText: (text: string) => void;
  commit: () => void;
  step: (direction: 1 | -1) => void;
  canStep: (direction: 1 | -1) => boolean;
  inputRef: React.RefObject<any>;
};
const NumberFieldContext = React.createContext<NumberValue | null>(null);

export type NumberFieldProps = Omit<React.ComponentProps<'div'>, 'onChange' | 'defaultValue'> & {
  value?: number;
  defaultValue?: number;
  onChange?: (value: number | undefined) => void;
  minValue?: number;
  maxValue?: number;
  step?: number;
  /** Only `minimumFractionDigits`/`maximumFractionDigits`, `style: 'percent'` and a `currency` prefix are applied. */
  formatOptions?: { style?: 'decimal' | 'percent' | 'currency'; currency?: string; minimumFractionDigits?: number; maximumFractionDigits?: number };
  isRequired?: boolean;
  isInvalid?: boolean;
  isDisabled?: boolean;
  isReadOnly?: boolean;
  validate?: (value: number) => string | string[] | true | null | undefined;
  fullWidth?: boolean;
  variant?: 'primary' | 'secondary';
  name?: string;
};

const CURRENCY_SYMBOLS: Record<string, string> = { USD: '$', EUR: '€', GBP: '£', JPY: '¥' };

/** Formats without Intl, which NativeScript for Windows lacks. */
function formatNumberValue(value: number | undefined, options: NumberFieldProps['formatOptions'] = {}) {
  if (value === undefined || Number.isNaN(value)) return '';
  const shown = options.style === 'percent' ? value * 100 : value;
  const digits = options.maximumFractionDigits ?? (options.style === 'currency' ? 2 : 3);
  let text = String(Math.round(shown * 10 ** digits) / 10 ** digits);
  if (options.minimumFractionDigits) {
    const [whole, fraction = ''] = text.split('.');
    text = `${whole}.${fraction.padEnd(options.minimumFractionDigits, '0')}`;
  }
  if (options.style === 'percent') return `${text}%`;
  if (options.style === 'currency') return `${CURRENCY_SYMBOLS[options.currency ?? 'USD'] ?? ''}${text}`;
  return text;
}

function parseNumberValue(text: string, options: NumberFieldProps['formatOptions'] = {}) {
  const parsed = parseFloat(text.replace(/[^\d.-]/g, ''));
  if (Number.isNaN(parsed)) return undefined;
  return options.style === 'percent' ? parsed / 100 : parsed;
}

function NumberFieldRoot({
  value,
  defaultValue,
  onChange,
  minValue = -Infinity,
  maxValue = Infinity,
  step = 1,
  formatOptions,
  isRequired,
  isInvalid,
  isDisabled,
  isReadOnly,
  validate,
  fullWidth = false,
  variant,
  name,
  className,
  children,
  ...props
}: NumberFieldProps) {
  const [current, setCurrent] = useControlledState<number | undefined>(value, defaultValue, onChange);
  const [text, setText] = React.useState(() => formatNumberValue(current, formatOptions));
  const [touched, setTouched] = React.useState(false);
  const inputRef = React.useRef<any>(null);
  const validation = useValidation(current as number, { validate, isInvalid, touched });

  // Follow outside changes to a controlled value.
  React.useEffect(() => setText(formatNumberValue(current, formatOptions)), [current]);

  const clamp = (n: number) => Math.min(maxValue, Math.max(minValue, n));
  const commit = () => {
    const parsed = parseNumberValue(text, formatOptions);
    const next = parsed === undefined ? undefined : clamp(parsed);
    setTouched(true);
    setCurrent(next);
    setText(formatNumberValue(next, formatOptions));
  };
  const stepBy = (direction: 1 | -1) => {
    const base = current ?? (direction > 0 ? Math.max(0, minValue) : Math.min(0, maxValue));
    const next = clamp(Math.round((base + direction * step) / step) * step);
    setTouched(true);
    setCurrent(next);
  };
  const canStep = (direction: 1 | -1) =>
    !isDisabled && !isReadOnly && (current === undefined || (direction > 0 ? current < maxValue : current > minValue));

  return (
    <FieldContext.Provider
      value={{ ...validation, isRequired, isDisabled, isReadOnly, variant, activate: () => inputRef.current?.focus?.() }}
    >
      <NumberFieldContext.Provider value={{ value: current, text, setText, commit, step: stepBy, canStep, inputRef }}>
        <div className={cn('flex flex-col gap-1', fullWidth ? 'w-full' : 'self-start', className)} {...props}>
          {children}
        </div>
      </NumberFieldContext.Provider>
    </FieldContext.Provider>
  );
}

function NumberFieldGroup({ className, ...props }: React.ComponentProps<'div'>) {
  const field = useField();
  const resolved = useFieldVariant();
  return (
    <div
      className={cn(
        'flex h-9 flex-row items-center overflow-hidden rounded-field border-2 phone:h-10',
        resolved === 'secondary' ? 'bg-default' : 'bg-field',
        field.isInvalid ? 'border-danger' : 'border-transparent',
        field.isDisabled && 'opacity-50',
        className,
      )}
      {...props}
    />
  );
}

function NumberFieldInput({ className, ...props }: Omit<React.ComponentProps<'input'>, 'value' | 'onChange'>) {
  const number = React.useContext(NumberFieldContext)!;
  const field = useField();
  return (
    <input
      ref={number.inputRef}
      className={cn('h-full min-w-16 flex-1 bg-transparent px-3 text-center text-sm text-field-foreground', className)}
      value={number.text}
      isEnabled={!field.isDisabled && !field.isReadOnly}
      onInput={(event: any) => number.setText(eventValue(event))}
      onBlur={number.commit}
      {...{ onKeydown: (event: any) => event?.key === 'Enter' && number.commit() }}
      {...props}
    />
  );
}

function StepButton({ direction, className, children }: { direction: 1 | -1; className?: string; children?: React.ReactNode }) {
  const number = React.useContext(NumberFieldContext)!;
  const enabled = number.canStep(direction);
  return (
    <div
      className={cn(
        'flex h-full w-10 items-center justify-center active:bg-default-hover',
        direction > 0 ? 'border-l border-field-placeholder/15' : 'border-r border-field-placeholder/15',
        !enabled && 'opacity-50',
        className,
      )}
      onClick={() => enabled && number.step(direction)}
    >
      {children ?? <span className="text-center text-base text-field-foreground">{direction > 0 ? GLYPHS.plus : GLYPHS.minus}</span>}
    </div>
  );
}

function NumberFieldIncrementButton(props: { className?: string; children?: React.ReactNode }) {
  return <StepButton direction={1} {...props} />;
}

function NumberFieldDecrementButton(props: { className?: string; children?: React.ReactNode }) {
  return <StepButton direction={-1} {...props} />;
}

export const NumberField = Object.assign(NumberFieldRoot, {
  Root: NumberFieldRoot,
  Group: NumberFieldGroup,
  Input: NumberFieldInput,
  IncrementButton: NumberFieldIncrementButton,
  DecrementButton: NumberFieldDecrementButton,
});
