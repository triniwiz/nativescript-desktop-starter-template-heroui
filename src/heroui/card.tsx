import * as React from 'react';
import { tv, type VariantProps } from 'tailwind-variants';
import { cn } from '@/lib/utils';
import { SurfaceContext, renderText } from './internal/context';

export const cardVariants = tv({
  slots: {
    base: 'relative flex flex-col gap-3 rounded-3xl p-4',
    header: 'flex flex-col',
    title: 'text-sm font-medium text-foreground',
    description: 'text-sm text-muted',
    content: 'flex flex-1 flex-col gap-1',
    footer: 'flex flex-row items-center',
  },
  variants: {
    variant: {
      transparent: { base: 'bg-transparent' },
      default: { base: 'bg-surface' },
      secondary: { base: 'bg-surface-secondary' },
      tertiary: { base: 'bg-surface-tertiary' },
    },
  },
  defaultVariants: { variant: 'default' },
});

const slots = cardVariants();

export type CardProps = React.ComponentProps<'div'> & VariantProps<typeof cardVariants>;

function CardRoot({ variant = 'default', className, ...props }: CardProps) {
  const content = <div className={cn(cardVariants({ variant }).base(), className)} {...props} />;
  if (variant === 'transparent') return content;
  return <SurfaceContext.Provider value={{ variant: variant ?? 'default' }}>{content}</SurfaceContext.Provider>;
}

function CardHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn(slots.header(), className)} {...props} />;
}

function CardTitle({ className, ...props }: React.ComponentProps<'h3'>) {
  return <h3 className={cn(slots.title(), className)} {...props} />;
}

function CardDescription({ className, ...props }: React.ComponentProps<'p'>) {
  return <p className={cn(slots.description(), className)} {...props} />;
}

function CardContent({ className, children, ...props }: React.ComponentProps<'div'>) {
  return (
    <div className={cn(slots.content(), className)} {...props}>
      {renderText(children, 'text-sm text-foreground')}
    </div>
  );
}

function CardFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn(slots.footer(), className)} {...props} />;
}

export const Card = Object.assign(CardRoot, {
  Root: CardRoot,
  Header: CardHeader,
  Title: CardTitle,
  Description: CardDescription,
  Content: CardContent,
  Footer: CardFooter,
});
