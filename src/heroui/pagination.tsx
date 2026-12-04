import * as React from 'react';
import { cn } from '@/lib/utils';
import { renderText } from './internal/context';
import { ChevronIcon, GLYPHS } from './internal/icons';

type Size = 'sm' | 'md' | 'lg';
const SizeContext = React.createContext<Size>('md');

const LINK_SIZE: Record<Size, string> = { sm: 'size-7 phone:size-8', md: 'size-8 phone:size-9', lg: 'size-9 phone:size-10' };
const NAV_HEIGHT: Record<Size, string> = { sm: 'h-7 phone:h-8', md: 'h-8 phone:h-9', lg: 'h-9 phone:h-10' };

function PaginationRoot({ size = 'md', className, ...props }: React.ComponentProps<'div'> & { size?: Size }) {
  return (
    <SizeContext.Provider value={size}>
      <div className={cn('flex w-full flex-row flex-wrap items-center justify-between gap-4', className)} {...props} />
    </SizeContext.Provider>
  );
}

function PaginationSummary({ className, children, ...props }: React.ComponentProps<'div'>) {
  return (
    <div className={cn('flex flex-row items-center gap-2', className)} {...props}>
      {renderText(children, 'text-sm text-muted')}
    </div>
  );
}

function PaginationContent({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('flex flex-row items-center gap-1', className)} {...props} />;
}

function PaginationItem({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('flex', className)} {...props} />;
}

type PressProps = Omit<React.ComponentProps<'div'>, 'onClick'> & { isDisabled?: boolean; onPress?: (event: any) => void };

function PaginationLink({ isActive = false, isDisabled, onPress, className, children, ...props }: PressProps & { isActive?: boolean }) {
  const size = React.useContext(SizeContext);
  return (
    <div
      className={cn(
        'flex items-center justify-center rounded-3xl',
        LINK_SIZE[size],
        isActive ? 'bg-default' : 'bg-transparent hover:bg-default-hover active:bg-default-hover',
        isDisabled && 'opacity-50',
        className,
      )}
      onClick={(event: any) => !isDisabled && onPress?.(event)}
      {...props}
    >
      {renderText(children, 'text-center text-sm font-medium text-default-foreground')}
    </div>
  );
}

function NavLink({ isDisabled, onPress, className, children, ...props }: PressProps) {
  const size = React.useContext(SizeContext);
  return (
    <div
      className={cn(
        'flex flex-row items-center justify-center gap-1.5 rounded-3xl px-2.5 hover:bg-default-hover active:bg-default-hover',
        NAV_HEIGHT[size],
        isDisabled && 'opacity-50',
        className,
      )}
      onClick={(event: any) => !isDisabled && onPress?.(event)}
      {...props}
    >
      {renderText(children, 'text-sm font-medium text-default-foreground')}
    </div>
  );
}

function PaginationPreviousIcon({ className, children }: { className?: string; children?: React.ReactNode }) {
  return children ? <>{children}</> : <ChevronIcon direction="left" className={cn('border-default-foreground', className)} />;
}

function PaginationNextIcon({ className, children }: { className?: string; children?: React.ReactNode }) {
  return children ? <>{children}</> : <ChevronIcon direction="right" className={cn('border-default-foreground', className)} />;
}

function PaginationEllipsis({ className }: { className?: string }) {
  const size = React.useContext(SizeContext);
  return (
    <div className={cn('flex items-center justify-center', LINK_SIZE[size], className)}>
      <span className="text-center text-sm text-muted">{GLYPHS.ellipsis}</span>
    </div>
  );
}

export const Pagination = Object.assign(PaginationRoot, {
  Root: PaginationRoot,
  Summary: PaginationSummary,
  Content: PaginationContent,
  Item: PaginationItem,
  Link: PaginationLink,
  Previous: NavLink,
  Next: NavLink,
  PreviousIcon: PaginationPreviousIcon,
  NextIcon: PaginationNextIcon,
  Ellipsis: PaginationEllipsis,
});
