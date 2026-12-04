import * as React from 'react';
import { tv, type VariantProps } from 'tailwind-variants';
import { cn } from '@/lib/utils';
import { usePressResponder } from './internal/context';

type Color = 'default' | 'accent' | 'success' | 'warning' | 'danger';

const SOFT_FG: Record<Color, string> = {
  default: 'text-default-foreground',
  accent: 'text-accent-soft-foreground',
  success: 'text-success-soft-foreground',
  warning: 'text-warning-soft-foreground',
  danger: 'text-danger-soft-foreground',
};

const SOLID: Record<Color, string> = {
  default: 'bg-default',
  accent: 'bg-accent',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
};

const SOLID_FG: Record<Color, string> = {
  default: 'text-default-foreground',
  accent: 'text-accent-foreground',
  success: 'text-success-foreground',
  warning: 'text-warning-foreground',
  danger: 'text-danger-foreground',
};

const SOFT: Record<Color, string> = {
  default: 'bg-default-soft',
  accent: 'bg-accent-soft',
  success: 'bg-success-soft',
  warning: 'bg-warning-soft',
  danger: 'bg-danger-soft',
};

/** Background and text classes for HeroUI's color × variant matrix (Chip, Badge). */
export function chipColors(color: Color, variant: 'primary' | 'secondary' | 'tertiary' | 'soft') {
  if (variant === 'primary') return { bg: SOLID[color], fg: SOLID_FG[color] };
  if (variant === 'soft') return { bg: SOFT[color], fg: SOFT_FG[color] };
  if (variant === 'tertiary') return { bg: 'bg-transparent', fg: SOFT_FG[color] };
  return { bg: 'bg-default', fg: SOFT_FG[color] };
}

export const chipVariants = tv({
  slots: {
    base: 'flex shrink-0 flex-row items-center gap-0.5 self-start rounded-2xl font-medium',
    label: 'px-0.5',
  },
  variants: {
    size: {
      sm: { base: 'px-1', label: 'text-xs' },
      md: { base: 'px-2 py-0.5', label: 'text-xs' },
      lg: { base: 'px-3 py-1', label: 'text-sm' },
    },
  },
  defaultVariants: { size: 'md' },
});

const ChipContext = React.createContext<{ fg: string; size: 'sm' | 'md' | 'lg' }>({ fg: '', size: 'md' });

export type ChipProps = React.ComponentProps<'div'> &
  VariantProps<typeof chipVariants> & {
    color?: Color;
    variant?: 'primary' | 'secondary' | 'tertiary' | 'soft';
    onPress?: (event: any) => void;
  };

function ChipRoot({ color = 'default', variant = 'secondary', size = 'md', className, children, onPress, ...props }: ChipProps) {
  const { bg, fg } = chipColors(color, variant);
  const responder = usePressResponder();
  const pressable = onPress || responder;
  return (
    <ChipContext.Provider value={{ fg, size: size ?? 'md' }}>
      <div
        className={cn(chipVariants({ size }).base(), bg, className)}
        onClick={
          pressable
            ? (event: any) => {
                onPress?.(event);
                responder?.(event);
              }
            : undefined
        }
        {...props}
      >
        {React.Children.map(children, (child) =>
          typeof child === 'string' || typeof child === 'number' ? <ChipLabel>{child}</ChipLabel> : child,
        )}
      </div>
    </ChipContext.Provider>
  );
}

function ChipLabel({ className, ...props }: React.ComponentProps<'span'>) {
  const { fg, size } = React.useContext(ChipContext);
  return <span className={cn(chipVariants({ size }).label(), fg, className)} {...props} />;
}

export const Chip = Object.assign(ChipRoot, { Root: ChipRoot, Label: ChipLabel });
