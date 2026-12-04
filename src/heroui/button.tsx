import * as React from 'react';
import { tv, type VariantProps } from 'tailwind-variants';
import { cn } from '@/lib/utils';
import {
  ClearPressResponder,
  FormContext,
  resolveChildren,
  useControlledState,
  useOverlayClose,
  usePressResponder,
  type Key,
} from './internal/context';
import { GLYPHS } from './internal/icons';
import { Spinner } from './spinner';

/* -------------------------------------------------------------------------------------------------
 * Button
 *
 * A step larger on phones, as HeroUI is below `md:`; `active:` mirrors `hover:` for touch.
 * -----------------------------------------------------------------------------------------------*/

export const buttonVariants = tv({
  base: 'relative flex shrink-0 flex-row items-center justify-center gap-2 rounded-3xl text-center text-sm font-medium whitespace-nowrap',
  variants: {
    variant: {
      primary: 'bg-accent text-accent-foreground hover:bg-accent-hover active:bg-accent-hover',
      secondary: 'bg-default text-accent-soft-foreground hover:bg-default-hover active:bg-default-hover',
      tertiary: 'bg-default text-default-foreground hover:bg-default-hover active:bg-default-hover',
      outline: 'border border-border bg-transparent text-default-foreground hover:bg-default/60 active:bg-default/60',
      ghost: 'bg-transparent text-default-foreground hover:bg-default active:bg-default',
      danger: 'bg-danger text-danger-foreground hover:bg-danger-hover active:bg-danger-hover',
      'danger-soft': 'bg-danger-soft text-danger-soft-foreground hover:bg-danger-soft-hover active:bg-danger-soft-hover',
    },
    size: {
      sm: 'h-8 px-3 phone:h-9',
      md: 'h-9 px-4 phone:h-10',
      lg: 'h-10 px-4 text-base phone:h-11',
    },
    isIconOnly: { true: 'px-0', false: '' },
    fullWidth: { true: 'w-full', false: 'self-start' },
    isDisabled: { true: 'opacity-50', false: '' },
  },
  compoundVariants: [
    { isIconOnly: true, size: 'sm', class: 'w-8 phone:w-9' },
    { isIconOnly: true, size: 'md', class: 'w-9 phone:w-10' },
    { isIconOnly: true, size: 'lg', class: 'w-10 phone:w-11' },
  ],
  defaultVariants: { variant: 'primary', size: 'md', isIconOnly: false, fullWidth: false, isDisabled: false },
});

export type ButtonVariants = VariantProps<typeof buttonVariants>;

type ButtonRenderProps = { isPending: boolean; isPressed: boolean; isHovered: boolean; isFocused: boolean; isFocusVisible: boolean; isDisabled: boolean };

export type ButtonProps = Omit<React.ComponentProps<'button'>, 'children' | 'disabled'> &
  Omit<ButtonVariants, 'isDisabled'> & {
    isDisabled?: boolean;
    isPending?: boolean;
    /** React Aria's press handler; a NativeScript `tap`. */
    onPress?: (event: any) => void;
    /** `slot="close"` closes the Modal, AlertDialog, Drawer or Popover it's in. */
    slot?: string;
    children?: React.ReactNode | ((values: ButtonRenderProps) => React.ReactNode);
  };

type GroupValue = {
  variant?: ButtonVariants['variant'];
  size?: ButtonVariants['size'];
  isDisabled?: boolean;
  fullWidth?: boolean;
};
const ButtonGroupContext = React.createContext<GroupValue | null>(null);

type GroupPosition = { first: boolean; last: boolean; orientation: 'horizontal' | 'vertical'; fullWidth?: boolean };
const GroupPositionContext = React.createContext<GroupPosition | null>(null);

/** Button's variant, for a ButtonGroup.Separator inside it. */
const ButtonVariantContext = React.createContext<ButtonVariants['variant']>('primary');

/** Square corners inside a group, except the group's outer ones. */
export function groupItemClasses(position: GroupPosition | null, outline = false) {
  if (!position) return '';
  const horizontal = position.orientation === 'horizontal';
  return cn(
    'rounded-none',
    position.first && (horizontal ? 'rounded-l-3xl' : 'rounded-t-3xl'),
    position.last && (horizontal ? 'rounded-r-3xl' : 'rounded-b-3xl'),
    outline && !position.last && (horizontal ? 'border-r-0' : 'border-b-0'),
    position.fullWidth && 'flex-1',
  );
}

/** Text beside an element needs its own <span>; buttons are flex <div>s, as MasonKit's <button> lays children out inline. */
function buttonContent(content: React.ReactNode) {
  return React.Children.map(content, (n) =>
    typeof n === 'string' || typeof n === 'number' ? <span className="text-center whitespace-nowrap">{n}</span> : n,
  );
}

export function Button({
  className,
  variant: variantProp,
  size: sizeProp,
  isIconOnly,
  fullWidth: fullWidthProp,
  isDisabled: isDisabledProp,
  isPending = false,
  onPress,
  onClick,
  slot,
  type,
  children,
  ...props
}: ButtonProps) {
  const form = React.useContext(FormContext);
  const group = React.useContext(ButtonGroupContext);
  const position = React.useContext(GroupPositionContext);
  const responder = usePressResponder();
  const close = useOverlayClose();
  const variant = variantProp ?? group?.variant ?? 'primary';
  const size = sizeProp ?? group?.size ?? 'md';
  const isDisabled = isDisabledProp ?? group?.isDisabled ?? false;
  const fullWidth = fullWidthProp ?? group?.fullWidth ?? false;
  const interactive = !isDisabled && !isPending;

  const content = resolveChildren(children, {
    isPending,
    isPressed: false,
    isHovered: false,
    isFocused: false,
    isFocusVisible: false,
    isDisabled,
  });

  return (
    <div
      role="button"
      className={cn(
        buttonVariants({ variant, size, isIconOnly, fullWidth: fullWidth || !!position?.fullWidth, isDisabled }),
        groupItemClasses(position, variant === 'outline'),
        className,
      )}
      isEnabled={interactive}
      onClick={(event: any) => {
        if (!interactive) return;
        onPress?.(event);
        onClick?.(event);
        responder?.(event);
        if (slot === 'close') close?.();
        if (type === 'submit') form?.submit();
        if (type === 'reset') form?.reset();
      }}
      {...props}
    >
      <ButtonVariantContext.Provider value={variant}>
        <ClearPressResponder>
          {isPending && typeof children !== 'function' && <Spinner size="sm" color="current" />}
          {buttonContent(content)}
        </ClearPressResponder>
      </ButtonVariantContext.Provider>
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * ButtonGroup
 * -----------------------------------------------------------------------------------------------*/

export type ButtonGroupProps = React.ComponentProps<'div'> & {
  variant?: ButtonVariants['variant'];
  size?: ButtonVariants['size'];
  orientation?: 'horizontal' | 'vertical';
  fullWidth?: boolean;
  isDisabled?: boolean;
};

function ButtonGroupRoot({
  variant,
  size,
  orientation = 'horizontal',
  fullWidth = false,
  isDisabled,
  className,
  children,
  ...props
}: ButtonGroupProps) {
  const items = React.Children.toArray(children).filter(React.isValidElement);
  return (
    <ButtonGroupContext.Provider value={{ variant, size, isDisabled, fullWidth }}>
      <div
        className={cn(
          'flex items-center',
          orientation === 'horizontal' ? 'flex-row' : 'flex-col items-stretch',
          fullWidth ? 'w-full' : 'self-start',
          className,
        )}
        {...props}
      >
        {items.map((child, index) => (
          <GroupPositionContext.Provider
            key={child.key ?? index}
            value={{ first: index === 0, last: index === items.length - 1, orientation, fullWidth }}
          >
            {child}
          </GroupPositionContext.Provider>
        ))}
      </div>
    </ButtonGroupContext.Provider>
  );
}

const SEPARATOR_COLOR: Record<string, string> = {
  primary: 'bg-accent-foreground/25',
  danger: 'bg-danger-foreground/25',
};

/** A divider at the leading edge of a grouped button. */
function ButtonGroupSeparator({ className }: { className?: string }) {
  const variant = React.useContext(ButtonVariantContext) ?? 'primary';
  const position = React.useContext(GroupPositionContext);
  const vertical = position?.orientation === 'vertical';
  return (
    <div
      className={cn(
        'absolute',
        vertical ? 'top-0 right-3 left-3 h-[1]' : 'top-2 bottom-2 left-0 w-[1]',
        SEPARATOR_COLOR[variant] ?? 'bg-default-foreground/15',
        className,
      )}
    />
  );
}

export const ButtonGroup = Object.assign(ButtonGroupRoot, {
  Root: ButtonGroupRoot,
  Separator: ButtonGroupSeparator,
});

/* -------------------------------------------------------------------------------------------------
 * CloseButton
 * -----------------------------------------------------------------------------------------------*/

export type CloseButtonProps = Omit<React.ComponentProps<'div'>, 'children'> & {
  onPress?: (event: any) => void;
  isDisabled?: boolean;
  variant?: 'default';
  children?: React.ReactNode;
  slot?: string;
};

export function CloseButton({ className, onPress, onClick, isDisabled, children, slot, ...props }: CloseButtonProps) {
  const close = useOverlayClose();
  const responder = usePressResponder();
  return (
    <div
      className={cn(
        'flex size-6 shrink-0 items-center justify-center rounded-xl bg-default hover:bg-default-hover active:bg-default-hover',
        isDisabled && 'opacity-50',
        className,
      )}
      isEnabled={!isDisabled}
      onClick={(event: any) => {
        if (isDisabled) return;
        onPress?.(event);
        onClick?.(event);
        responder?.(event);
        if (slot === 'close') close?.();
      }}
      {...props}
    >
      {children ?? <span className="text-center text-xs text-muted">{GLYPHS.close}</span>}
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * ToggleButton / ToggleButtonGroup
 * -----------------------------------------------------------------------------------------------*/

export const toggleButtonVariants = tv({
  base: 'relative flex shrink-0 flex-row items-center justify-center gap-2 rounded-3xl text-center text-sm font-medium whitespace-nowrap',
  variants: {
    variant: {
      default: 'bg-default text-default-foreground hover:bg-default-hover active:bg-default-hover',
      ghost: 'bg-transparent text-default-foreground hover:bg-default active:bg-default',
    },
    isSelected: {
      true: 'bg-accent-soft text-accent-soft-foreground hover:bg-accent-soft-hover active:bg-accent-soft-hover',
      false: '',
    },
    size: {
      sm: 'h-8 px-3 phone:h-9',
      md: 'h-9 px-4 phone:h-10',
      lg: 'h-10 px-4 text-base phone:h-11',
    },
    isIconOnly: { true: 'px-0', false: '' },
    fullWidth: { true: 'w-full', false: 'self-start' },
    isDisabled: { true: 'opacity-50', false: '' },
  },
  compoundVariants: [
    { isIconOnly: true, size: 'sm', class: 'w-8 phone:w-9' },
    { isIconOnly: true, size: 'md', class: 'w-9 phone:w-10' },
    { isIconOnly: true, size: 'lg', class: 'w-10 phone:w-11' },
  ],
  defaultVariants: { variant: 'default', size: 'md', isIconOnly: false, fullWidth: false, isSelected: false, isDisabled: false },
});

type ToggleGroupValue = {
  isSelected: (id: Key) => boolean;
  toggle: (id: Key) => void;
  size?: 'sm' | 'md' | 'lg';
  isDisabled?: boolean;
  isDetached?: boolean;
};
const ToggleButtonGroupContext = React.createContext<ToggleGroupValue | null>(null);

export type ToggleButtonProps = Omit<React.ComponentProps<'button'>, 'children' | 'onChange' | 'id'> & {
  id?: Key;
  variant?: 'default' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isIconOnly?: boolean;
  fullWidth?: boolean;
  isSelected?: boolean;
  defaultSelected?: boolean;
  isDisabled?: boolean;
  onChange?: (isSelected: boolean) => void;
  onPress?: (event: any) => void;
  children?: React.ReactNode | ((values: { isSelected: boolean; isDisabled: boolean }) => React.ReactNode);
};

export function ToggleButton({
  id,
  className,
  variant,
  size: sizeProp,
  isIconOnly,
  fullWidth,
  isSelected: isSelectedProp,
  defaultSelected = false,
  isDisabled: isDisabledProp,
  onChange,
  onPress,
  children,
  ...props
}: ToggleButtonProps) {
  const group = React.useContext(ToggleButtonGroupContext);
  const position = React.useContext(GroupPositionContext);
  const [own, setOwn] = useControlledState(isSelectedProp, defaultSelected, onChange);
  const isSelected = group && id !== undefined ? group.isSelected(id) : own;
  const isDisabled = isDisabledProp ?? group?.isDisabled ?? false;
  const size = sizeProp ?? group?.size ?? 'md';
  return (
    <div
      role="button"
      className={cn(
        toggleButtonVariants({ variant, size, isIconOnly, fullWidth: fullWidth || !!position?.fullWidth, isSelected, isDisabled }),
        !group?.isDetached && groupItemClasses(position),
        className,
      )}
      isEnabled={!isDisabled}
      onClick={(event: any) => {
        if (isDisabled) return;
        onPress?.(event);
        if (group && id !== undefined) group.toggle(id);
        else setOwn(!own);
      }}
      {...props}
    >
      <ClearPressResponder>{buttonContent(resolveChildren(children, { isSelected, isDisabled }))}</ClearPressResponder>
    </div>
  );
}

export type ToggleButtonGroupProps = Omit<React.ComponentProps<'div'>, 'onChange'> & {
  selectionMode?: 'single' | 'multiple';
  selectedKeys?: Iterable<Key>;
  defaultSelectedKeys?: Iterable<Key>;
  onSelectionChange?: (keys: Set<Key>) => void;
  disallowEmptySelection?: boolean;
  orientation?: 'horizontal' | 'vertical';
  size?: 'sm' | 'md' | 'lg';
  isDetached?: boolean;
  fullWidth?: boolean;
  isDisabled?: boolean;
};

function ToggleButtonGroupRoot({
  selectionMode = 'single',
  selectedKeys,
  defaultSelectedKeys,
  onSelectionChange,
  disallowEmptySelection = false,
  orientation = 'horizontal',
  size,
  isDetached = false,
  fullWidth = false,
  isDisabled,
  className,
  children,
  ...props
}: ToggleButtonGroupProps) {
  const [keys, setKeys] = useControlledState<Set<Key>>(
    selectedKeys ? new Set(selectedKeys) : undefined,
    new Set(defaultSelectedKeys ?? []),
    onSelectionChange,
  );
  const toggle = (id: Key) => {
    const next = new Set(selectionMode === 'single' ? [] : keys);
    if (keys.has(id)) {
      if (disallowEmptySelection && keys.size === 1) return;
      next.delete(id);
    } else {
      next.add(id);
    }
    setKeys(next);
  };
  const items = React.Children.toArray(children).filter(React.isValidElement);
  return (
    <ToggleButtonGroupContext.Provider value={{ isSelected: (id) => keys.has(id), toggle, size, isDisabled, isDetached }}>
      <div
        className={cn(
          'flex items-center',
          orientation === 'horizontal' ? 'flex-row' : 'flex-col items-stretch',
          isDetached && 'gap-1',
          fullWidth ? 'w-full' : 'self-start',
          className,
        )}
        {...props}
      >
        {items.map((child, index) => (
          <GroupPositionContext.Provider
            key={child.key ?? index}
            value={{ first: index === 0, last: index === items.length - 1, orientation, fullWidth }}
          >
            {child}
          </GroupPositionContext.Provider>
        ))}
      </div>
    </ToggleButtonGroupContext.Provider>
  );
}

function ToggleButtonGroupSeparator({ className }: { className?: string }) {
  const position = React.useContext(GroupPositionContext);
  const vertical = position?.orientation === 'vertical';
  return (
    <div
      className={cn(
        'absolute bg-default-foreground/15',
        vertical ? 'top-0 right-3 left-3 h-[1]' : 'top-2 bottom-2 left-0 w-[1]',
        className,
      )}
    />
  );
}

export const ToggleButtonGroup = Object.assign(ToggleButtonGroupRoot, {
  Root: ToggleButtonGroupRoot,
  Separator: ToggleButtonGroupSeparator,
});
