import * as React from 'react';
import { tv, type VariantProps } from 'tailwind-variants';
import { cn } from '@/lib/utils';
import { SurfaceContext, renderText } from './internal/context';
import { StatusIcon, type Status } from './internal/icons';

export const alertVariants = tv({
  slots: {
    base: 'flex w-full flex-row items-start gap-4 rounded-3xl bg-surface px-4 py-3',
    indicator: 'flex items-center justify-center p-1',
    content: 'flex flex-1 flex-col',
    title: 'text-sm font-medium',
    description: 'text-sm text-muted',
  },
  variants: {
    status: {
      default: { title: 'text-foreground' },
      accent: { title: 'text-accent-soft-foreground' },
      success: { title: 'text-success-soft-foreground' },
      warning: { title: 'text-warning-soft-foreground' },
      danger: { title: 'text-danger-soft-foreground' },
    },
  },
  defaultVariants: { status: 'default' },
});

const AlertContext = React.createContext<Status>('default');

export type AlertProps = React.ComponentProps<'div'> & VariantProps<typeof alertVariants>;

function AlertRoot({ status = 'default', className, ...props }: AlertProps) {
  return (
    <AlertContext.Provider value={status ?? 'default'}>
      <SurfaceContext.Provider value={{ variant: 'default' }}>
        <div role="alert" className={cn(alertVariants({ status }).base(), className)} {...props} />
      </SurfaceContext.Provider>
    </AlertContext.Provider>
  );
}

/** The status icon, or `children` in its place. */
function AlertIndicator({ className, children }: { className?: string; children?: React.ReactNode }) {
  const status = React.useContext(AlertContext);
  return <div className={cn(alertVariants().indicator(), className)}>{children ?? <StatusIcon status={status} />}</div>;
}

function AlertContent({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn(alertVariants().content(), className)} {...props} />;
}

function AlertTitle({ className, ...props }: React.ComponentProps<'span'>) {
  const status = React.useContext(AlertContext);
  return <span className={cn(alertVariants({ status }).title(), className)} {...props} />;
}

function AlertDescription({ className, children, ...props }: React.ComponentProps<'div'>) {
  return (
    <div className={cn('flex flex-col', className)} {...props}>
      {renderText(children, alertVariants().description())}
    </div>
  );
}

export const Alert = Object.assign(AlertRoot, {
  Root: AlertRoot,
  Indicator: AlertIndicator,
  Content: AlertContent,
  Title: AlertTitle,
  Description: AlertDescription,
});
