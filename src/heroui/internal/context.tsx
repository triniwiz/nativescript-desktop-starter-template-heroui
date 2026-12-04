import * as React from 'react';
import type { View } from '@nativescript/core';
import { cn } from '@/lib/utils';

/* -------------------------------------------------------------------------------------------------
 * PressResponder
 *
 * Taps don't bubble, so a trigger hands its press to the Button (Link, Chip) inside it.
 * -----------------------------------------------------------------------------------------------*/

type PressResponderValue = {
  onPress: (event?: any) => void;
  claim: () => () => void;
};

const PressResponderContext = React.createContext<PressResponderValue | null>(null);

/** For pressable components: claims the surrounding trigger and returns its press handler. */
export function usePressResponder() {
  const responder = React.useContext(PressResponderContext);
  React.useEffect(() => responder?.claim(), [responder]);
  return responder?.onPress;
}

/** Stops pressables inside a pressable from responding to an outer trigger. */
export function ClearPressResponder({ children }: { children?: React.ReactNode }) {
  return <PressResponderContext.Provider value={null}>{children}</PressResponderContext.Provider>;
}

/** Makes `children` trigger `onPress`; the wrapper takes the tap when no pressable claims it. */
export function PressResponder({
  onPress,
  children,
  wrapper = true,
  anchorRef,
  className,
  ...props
}: Omit<React.ComponentProps<'div'>, 'onPress'> & {
  onPress: (event?: any) => void;
  wrapper?: boolean;
  anchorRef?: React.Ref<View | null>;
}) {
  const latest = React.useRef(onPress);
  latest.current = onPress;
  const [claims, setClaims] = React.useState(0);
  const value = React.useMemo<PressResponderValue>(
    () => ({
      onPress: (event) => latest.current(event),
      claim: () => {
        setClaims((c) => c + 1);
        return () => setClaims((c) => c - 1);
      },
    }),
    [],
  );
  const content = <PressResponderContext.Provider value={value}>{children}</PressResponderContext.Provider>;
  if (!wrapper) return content;
  return (
    <div
      ref={anchorRef as never}
      className={cn('flex flex-col self-start', className)}
      onClick={claims > 0 ? undefined : (event: any) => latest.current(event)}
      {...props}
    >
      {content}
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Surface
 *
 * No drop shadows here, so fields on a surface default to the `secondary` (gray) variant.
 * -----------------------------------------------------------------------------------------------*/

export type SurfaceVariant = 'transparent' | 'default' | 'secondary' | 'tertiary';
export const SurfaceContext = React.createContext<{ variant?: SurfaceVariant } | null>(null);

/** A field's variant: the one given, else `secondary` on a surface, else `primary`. */
export function useFieldVariant(variant?: 'primary' | 'secondary') {
  const surface = React.useContext(SurfaceContext);
  const field = React.useContext(FieldContext);
  return variant ?? field.variant ?? (surface && surface.variant !== 'transparent' ? 'secondary' : 'primary');
}

/* -------------------------------------------------------------------------------------------------
 * Fields
 *
 * Shared with Label, Description and FieldError.
 * -----------------------------------------------------------------------------------------------*/

export type FieldState = {
  isInvalid?: boolean;
  isRequired?: boolean;
  isDisabled?: boolean;
  isReadOnly?: boolean;
  variant?: 'primary' | 'secondary';
  /** Messages from the field's `validate`, shown by a FieldError without children. */
  validationErrors?: string[];
  /** What tapping the field's Label does: focus the input, toggle the checkbox, ... */
  activate?: () => void;
};

export const FieldContext = React.createContext<FieldState>({});

export function useField() {
  return React.useContext(FieldContext);
}

/* -------------------------------------------------------------------------------------------------
 * Label targets
 *
 * `<Label htmlFor>` has no native association, so controls register here.
 * -----------------------------------------------------------------------------------------------*/

const labelTargets = new Map<string, () => void>();

/** Lets a Label with `htmlFor={id}` activate this control. */
export function useLabelTarget(id: string | undefined, activate: () => void) {
  const latest = React.useRef(activate);
  latest.current = activate;
  React.useEffect(() => {
    if (!id) return;
    const run = () => latest.current();
    labelTargets.set(id, run);
    return () => {
      if (labelTargets.get(id) === run) labelTargets.delete(id);
    };
  }, [id]);
}

export function activateLabelTarget(id: string) {
  labelTargets.get(id)?.();
}

/* -------------------------------------------------------------------------------------------------
 * State helpers
 * -----------------------------------------------------------------------------------------------*/

/** React Aria-style controlled/uncontrolled state: `value` wins when it's set. */
export function useControlledState<T>(value: T | undefined, defaultValue: T, onChange?: (value: T) => void) {
  const [inner, setInner] = React.useState(defaultValue);
  const current = value !== undefined ? value : inner;
  const latest = React.useRef(current);
  latest.current = current;
  const set = React.useCallback(
    (next: T) => {
      if (value === undefined) setInner(next);
      if (!Object.is(next, latest.current)) onChange?.(next);
    },
    [value === undefined, onChange],
  );
  return [current, set] as const;
}

export type Key = string | number;
export type Selection = 'all' | Set<Key>;

/** `Iterable<Key>` (or `'all'`) → a Set, for React Aria's `selectedKeys`-style props. */
export function toKeySet(keys: Iterable<Key> | 'all' | undefined | null): Set<Key> | undefined {
  if (keys === undefined || keys === null) return undefined;
  if (keys === 'all') return new Set();
  return new Set(keys);
}

/* -------------------------------------------------------------------------------------------------
 * Text
 * -----------------------------------------------------------------------------------------------*/

/** Wraps string and number children in a <span>: text needs a text element to be styled. */
export function renderText(children: React.ReactNode, className?: string) {
  return React.Children.map(children, (child) =>
    typeof child === 'string' || typeof child === 'number' ? <span className={className}>{child}</span> : child,
  );
}

/** `children` minus elements of `types`, and those elements, in order. */
export function partitionChildren(children: React.ReactNode, types: React.ElementType[]) {
  const matched: React.ReactElement[] = [];
  const rest: React.ReactNode[] = [];
  React.Children.forEach(children, (child) => {
    if (React.isValidElement(child) && types.includes(child.type as React.ElementType)) matched.push(child);
    else rest.push(child);
  });
  return [matched, rest] as const;
}

/** A horizontal group: `type` children in a wrapping row, the rest stacked around it. */
export function rowOfType(children: React.ReactNode, type: React.ElementType, className = 'flex flex-row flex-wrap items-center gap-x-4 gap-y-2') {
  const out: React.ReactNode[] = [];
  let run: React.ReactNode[] = [];
  const flush = () => {
    if (run.length) out.push(<div key={`row-${out.length}`} className={className}>{run}</div>);
    run = [];
  };
  React.Children.forEach(children, (child) => {
    if (React.isValidElement(child) && child.type === type) run.push(child);
    else {
      flush();
      out.push(child);
    }
  });
  flush();
  return out;
}

/** Resolves HeroUI's render-prop children (`children={(values) => ...}`). */
export function resolveChildren<T>(children: React.ReactNode | ((values: T) => React.ReactNode), values: T) {
  return typeof children === 'function' ? (children as (values: T) => React.ReactNode)(values) : children;
}

/** Resolves HeroUI's render-prop class names (`className={(values) => ...}`). */
export function resolveClassName<T>(className: string | ((values: T) => string) | undefined, values: T) {
  return typeof className === 'function' ? className(values) : className;
}

/** Formats `value` (0-1) as a whole percent, without Intl (which Windows lacks). */
export function formatPercent(ratio: number) {
  return `${Math.round(ratio * 100)}%`;
}

/** Calls each ref with `value`. */
export function mergeRefs<T>(...refs: (React.Ref<T> | undefined)[]) {
  return (value: T) => {
    for (const ref of refs) {
      if (typeof ref === 'function') ref(value);
      else if (ref) (ref as React.RefObject<T>).current = value;
    }
  };
}

/* -------------------------------------------------------------------------------------------------
 * Overlay close
 *
 * A Button with `slot="close"` closes the overlay it's in.
 * -----------------------------------------------------------------------------------------------*/

export const OverlayCloseContext = React.createContext<(() => void) | null>(null);

export function useOverlayClose() {
  return React.useContext(OverlayCloseContext);
}

/** Set inside a ComboBox.InputGroup: an Input there renders this instead, typing into the combo box. */
export const ComboBoxInputContext = React.createContext<React.ComponentType<any> | null>(null);

/** Form provides this: Buttons with `type="submit"` / `type="reset"` call it. */
export const FormContext = React.createContext<{ submit: () => void; reset: () => void } | null>(null);

/** React Aria's `validate`, reported only once the value has changed. */
export function useValidation<T>(
  value: T,
  { validate, isInvalid, touched }: { validate?: (value: T) => string | string[] | true | null | undefined; isInvalid?: boolean; touched: boolean },
) {
  const result = validate && touched ? validate(value) : undefined;
  const errors = typeof result === 'string' ? [result] : Array.isArray(result) ? result : [];
  return { isInvalid: !!isInvalid || errors.length > 0, validationErrors: errors };
}
