import * as React from 'react';
import { tv, type VariantProps } from 'tailwind-variants';
import { cn } from '@/lib/utils';

export const spinnerVariants = tv({
  base: 'shrink-0',
  variants: {
    size: { sm: 'size-4', md: 'size-6', lg: 'size-8', xl: 'size-10' },
    // `current` sets no color, so the spinner inherits its parent's.
    color: { current: '', accent: 'text-accent', success: 'text-success', warning: 'text-warning', danger: 'text-danger' },
  },
  defaultVariants: { size: 'md', color: 'accent' },
});

export type SpinnerProps = VariantProps<typeof spinnerVariants> & { className?: string };

/** The platform's own activity indicator, in HeroUI's sizes and colors. */
export function Spinner({ size, color, className }: SpinnerProps) {
  return <activityindicator busy className={cn(spinnerVariants({ size, color }), className)} />;
}
