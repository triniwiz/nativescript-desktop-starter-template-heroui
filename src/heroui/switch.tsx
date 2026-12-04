import * as React from 'react';
import { tv } from 'tailwind-variants';
import { cn } from '@/lib/utils';
import { FieldContext, resolveChildren, useControlledState, useLabelTarget } from './internal/context';

// The whole switch is pressable; without a Switch.Control, one is added.

export const switchVariants = tv({
  slots: {
    control: 'flex shrink-0 flex-row items-center overflow-hidden px-0.5',
    thumb: 'flex items-center justify-center',
  },
  variants: {
    size: {
      sm: { control: 'h-4 w-8 rounded-lg', thumb: 'h-3 w-[16.5] rounded-md' },
      md: { control: 'h-5 w-10 rounded-xl', thumb: 'h-4 w-[22] rounded-lg' },
      lg: { control: 'h-6 w-12 rounded-xl', thumb: 'h-5 w-[27.5] rounded-xl' },
    },
    isSelected: {
      true: { control: 'justify-end bg-accent', thumb: 'bg-accent-foreground' },
      false: { control: 'justify-start bg-default', thumb: 'bg-white' },
    },
  },
  defaultVariants: { size: 'md', isSelected: false },
});

type SwitchState = { isSelected: boolean; isDisabled: boolean; size: 'sm' | 'md' | 'lg' };
const SwitchContext = React.createContext<SwitchState>({ isSelected: false, isDisabled: false, size: 'md' });

export type SwitchProps = Omit<React.ComponentProps<'div'>, 'onChange' | 'children'> & {
  size?: 'sm' | 'md' | 'lg';
  isSelected?: boolean;
  defaultSelected?: boolean;
  isDisabled?: boolean;
  isInvalid?: boolean;
  isReadOnly?: boolean;
  isRequired?: boolean;
  name?: string;
  value?: string;
  onChange?: (isSelected: boolean) => void;
  onPress?: (event: any) => void;
  children?: React.ReactNode | ((values: { isSelected: boolean; isDisabled: boolean }) => React.ReactNode);
};

function SwitchRoot({
  size = 'md',
  isSelected: isSelectedProp,
  defaultSelected = false,
  isDisabled = false,
  isInvalid,
  isReadOnly,
  isRequired,
  name,
  value,
  onChange,
  onPress,
  id,
  className,
  children,
  ...props
}: SwitchProps) {
  const [isSelected, setSelected] = useControlledState(isSelectedProp, defaultSelected, onChange);
  const toggle = () => !isDisabled && !isReadOnly && setSelected(!isSelected);
  useLabelTarget(id, toggle);
  const content = resolveChildren(children, { isSelected, isDisabled });
  const hasControl = React.Children.toArray(content).some((c) => React.isValidElement(c) && c.type === SwitchControl);
  return (
    <SwitchContext.Provider value={{ isSelected, isDisabled, size }}>
      <FieldContext.Provider value={{ isInvalid, isDisabled, isRequired, isReadOnly }}>
        <div
          className={cn('flex flex-row items-center gap-3 self-start', isDisabled && 'opacity-50', className)}
          onClick={(event: any) => {
            onPress?.(event);
            toggle();
          }}
          {...props}
        >
          {!hasControl && (
            <SwitchControl>
              <SwitchThumb />
            </SwitchControl>
          )}
          {React.Children.map(content, (child) =>
            typeof child === 'string' || typeof child === 'number' ? (
              <span className="text-sm font-medium text-foreground">{child}</span>
            ) : (
              child
            ),
          )}
        </div>
      </FieldContext.Provider>
    </SwitchContext.Provider>
  );
}

function SwitchControl({ className, children, ...props }: React.ComponentProps<'div'>) {
  const { isSelected, size } = React.useContext(SwitchContext);
  return (
    <div className={cn(switchVariants({ size, isSelected }).control(), className)} {...props}>
      {children ?? <SwitchThumb />}
    </div>
  );
}

function SwitchThumb({ className, children, ...props }: React.ComponentProps<'div'>) {
  const { isSelected, isDisabled, size } = React.useContext(SwitchContext);
  return (
    <div className={cn(switchVariants({ size, isSelected }).thumb(), isDisabled && isSelected && 'opacity-40', className)} {...props}>
      {children}
    </div>
  );
}

/** An icon inside the thumb; pass it a glyph or element. */
function SwitchIcon({ className, children }: { className?: string; children?: React.ReactNode }) {
  const { isSelected } = React.useContext(SwitchContext);
  if (typeof children === 'string') {
    return <span className={cn('text-center text-[length:10]', isSelected ? 'text-accent' : 'text-black', className)}>{children}</span>;
  }
  return <>{children}</>;
}

/** The label and description beside the control. */
function SwitchContent({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('flex flex-col gap-0.5', className)} {...props} />;
}

export const Switch = Object.assign(SwitchRoot, {
  Root: SwitchRoot,
  Control: SwitchControl,
  Thumb: SwitchThumb,
  Icon: SwitchIcon,
  Content: SwitchContent,
});

export function SwitchGroup({
  orientation = 'vertical',
  className,
  ...props
}: React.ComponentProps<'div'> & { orientation?: 'horizontal' | 'vertical' }) {
  return (
    <div
      className={cn('flex gap-4', orientation === 'vertical' ? 'flex-col' : 'flex-row flex-wrap items-center', className)}
      {...props}
    />
  );
}
