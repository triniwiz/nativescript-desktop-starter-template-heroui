import * as React from 'react';
import { tv, type VariantProps } from 'tailwind-variants';
import { cn } from '@/lib/utils';
import { SurfaceContext } from './internal/context';

export const surfaceVariants = tv({
  base: 'relative',
  variants: {
    variant: {
      transparent: 'bg-transparent',
      default: 'bg-surface',
      secondary: 'bg-surface-secondary',
      tertiary: 'bg-surface-tertiary',
    },
  },
  defaultVariants: { variant: 'default' },
});

export type SurfaceProps = React.ComponentProps<'div'> & VariantProps<typeof surfaceVariants>;

/** A background for content; fields inside it switch to their `secondary` look. */
export function Surface({ variant = 'default', className, ...props }: SurfaceProps) {
  return (
    <SurfaceContext.Provider value={{ variant: variant ?? 'default' }}>
      <div className={cn(surfaceVariants({ variant }), className)} {...props} />
    </SurfaceContext.Provider>
  );
}
