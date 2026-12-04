import * as React from 'react';
import { tv, type VariantProps } from 'tailwind-variants';
import { cn } from '@/lib/utils';
import { chipColors } from './chip';

type Color = 'default' | 'accent' | 'success' | 'warning' | 'danger';

export const badgeVariants = tv({
  slots: {
    base: 'absolute flex flex-row items-center justify-center rounded-full border-2 border-background font-medium',
    label: 'px-0.5 text-center',
  },
  variants: {
    size: {
      sm: { base: 'min-h-4 min-w-4', label: 'text-[length:10]' },
      md: { base: 'min-h-5 min-w-5 px-0.5', label: 'text-xs' },
      lg: { base: 'min-h-6 min-w-6 px-1', label: 'text-sm' },
    },
    placement: {
      'top-right': { base: '-top-1 -right-1' },
      'top-left': { base: '-top-1 -left-1' },
      'bottom-right': { base: '-right-1 -bottom-1' },
      'bottom-left': { base: '-bottom-1 -left-1' },
    },
  },
  defaultVariants: { size: 'md', placement: 'top-right' },
});

const BadgeContext = React.createContext<{ fg: string; size: 'sm' | 'md' | 'lg' }>({ fg: '', size: 'md' });

export type BadgeProps = React.ComponentProps<'div'> &
  VariantProps<typeof badgeVariants> & {
    color?: Color;
    variant?: 'primary' | 'secondary' | 'soft';
  };

/** Sits on a corner of the element in its Badge.Anchor. With no children, it's a dot. */
function BadgeRoot({ color = 'default', variant = 'primary', size = 'md', placement, className, children, ...props }: BadgeProps) {
  const { bg, fg } = chipColors(color, variant ?? 'primary');
  const empty = children === undefined || children === null || children === '';
  return (
    <BadgeContext.Provider value={{ fg, size: size ?? 'md' }}>
      <div className={cn(badgeVariants({ size, placement }).base(), bg, empty && 'min-h-3 min-w-3 px-0', className)} {...props}>
        {React.Children.map(children, (child) =>
          typeof child === 'string' || typeof child === 'number' ? <BadgeLabel>{child}</BadgeLabel> : child,
        )}
      </div>
    </BadgeContext.Provider>
  );
}

function BadgeLabel({ className, ...props }: React.ComponentProps<'span'>) {
  const { fg, size } = React.useContext(BadgeContext);
  return <span className={cn(badgeVariants({ size }).label(), fg, className)} {...props} />;
}

/** The element a Badge is placed on. */
function BadgeAnchor({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('relative flex shrink-0 self-start', className)} {...props} />;
}

export const Badge = Object.assign(BadgeRoot, { Root: BadgeRoot, Anchor: BadgeAnchor, Label: BadgeLabel });
