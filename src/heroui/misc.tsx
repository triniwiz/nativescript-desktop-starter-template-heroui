import * as React from 'react';
import { cn } from '@/lib/utils';
import { renderText } from './internal/context';

/* -------------------------------------------------------------------------------------------------
 * Toolbar
 * -----------------------------------------------------------------------------------------------*/

export function Toolbar({
  isAttached = false,
  orientation = 'horizontal',
  className,
  ...props
}: React.ComponentProps<'div'> & { isAttached?: boolean; orientation?: 'horizontal' | 'vertical' }) {
  return (
    <div
      role="toolbar"
      className={cn(
        'flex items-center self-start',
        orientation === 'horizontal' ? 'flex-row' : 'flex-col',
        isAttached ? 'gap-0 rounded-3xl bg-default p-0.5' : 'gap-2',
        className,
      )}
      {...props}
    />
  );
}

/* -------------------------------------------------------------------------------------------------
 * ScrollShadow
 *
 * A plain scroll view: no CSS masks, so the edges aren't faded.
 * -----------------------------------------------------------------------------------------------*/

export function ScrollShadow({
  orientation = 'vertical',
  hideScrollBar,
  size,
  offset,
  visibility,
  isEnabled,
  onVisibilityChange,
  className,
  ...props
}: React.ComponentProps<'div'> & {
  orientation?: 'vertical' | 'horizontal';
  hideScrollBar?: boolean;
  size?: number;
  offset?: number;
  visibility?: string;
  isEnabled?: boolean;
  variant?: 'fade';
  onVisibilityChange?: (visibility: string) => void;
}) {
  return (
    <scroll
      className={cn(orientation === 'horizontal' ? 'overflow-x-auto' : 'overflow-y-auto', 'min-h-0', className)}
      {...(props as any)}
    />
  );
}

/* -------------------------------------------------------------------------------------------------
 * EmptyState
 * -----------------------------------------------------------------------------------------------*/

export function EmptyState({ className, children, ...props }: React.ComponentProps<'div'>) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-2 p-6', className)} {...props}>
      {renderText(children, 'text-center text-sm text-muted')}
    </div>
  );
}
