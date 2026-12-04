import * as React from 'react';
import { tv, type VariantProps } from 'tailwind-variants';
import { cn } from '@/lib/utils';

// 1dp thick: `h-px` would be one physical pixel.
export const separatorVariants = tv({
  base: 'shrink-0 rounded-sm',
  variants: {
    orientation: { horizontal: 'h-[1] w-full', vertical: 'min-h-2 w-[1] self-stretch' },
    variant: { default: 'bg-separator', secondary: 'bg-separator-secondary', tertiary: 'bg-separator-tertiary' },
  },
  defaultVariants: { orientation: 'horizontal', variant: 'default' },
});

export type SeparatorProps = React.ComponentProps<'div'> &
  VariantProps<typeof separatorVariants> & { isDecorative?: boolean };

export function Separator({ orientation, variant, isDecorative, className, ...props }: SeparatorProps) {
  return <div className={cn(separatorVariants({ orientation, variant }), className)} {...props} />;
}
