import * as React from 'react';
import { cn } from '@/lib/utils';

/** Pulses: a gradient can't be animated here, so `shimmer` looks like `pulse`. */
export function Skeleton({
  animationType = 'shimmer',
  className,
  ...props
}: React.ComponentProps<'div'> & { animationType?: 'shimmer' | 'pulse' | 'none' }) {
  return (
    <div
      className={cn('rounded-lg bg-surface-tertiary', animationType !== 'none' && 'animate-pulse', className)}
      {...props}
    />
  );
}
