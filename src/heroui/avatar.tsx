import * as React from 'react';
import { tv, type VariantProps } from 'tailwind-variants';
import { cn } from '@/lib/utils';

type Color = 'default' | 'accent' | 'success' | 'warning' | 'danger';

export const avatarVariants = tv({
  slots: {
    base: 'relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-default',
    image: 'absolute inset-0 size-full object-cover',
    fallback: 'flex size-full items-center justify-center rounded-full',
  },
  variants: {
    size: { sm: { base: 'size-8' }, md: { base: 'size-10' }, lg: { base: 'size-12' } },
    variant: { default: {}, soft: { base: 'bg-transparent' } },
  },
  defaultVariants: { size: 'md', variant: 'default' },
});

const FALLBACK_TEXT: Record<Color, string> = {
  default: 'text-default-soft-foreground',
  accent: 'text-accent-soft-foreground',
  success: 'text-success-soft-foreground',
  warning: 'text-warning-soft-foreground',
  danger: 'text-danger-soft-foreground',
};

const SOFT_BG: Record<Color, string> = {
  default: 'bg-default-soft',
  accent: 'bg-accent-soft',
  success: 'bg-success-soft',
  warning: 'bg-warning-soft',
  danger: 'bg-danger-soft',
};

const AvatarContext = React.createContext<{ color: Color; variant: 'default' | 'soft'; size: 'sm' | 'md' | 'lg' }>({
  color: 'default',
  variant: 'default',
  size: 'md',
});

export type AvatarProps = React.ComponentProps<'div'> & VariantProps<typeof avatarVariants> & { color?: Color };

function AvatarRoot({ size = 'md', color = 'default', variant = 'default', className, children, ...props }: AvatarProps) {
  // The fallback renders first, so the image (once it loads) covers it.
  const items = React.Children.toArray(children);
  const ordered = [
    ...items.filter((c) => React.isValidElement(c) && c.type === AvatarFallback),
    ...items.filter((c) => !(React.isValidElement(c) && c.type === AvatarFallback)),
  ];
  return (
    <AvatarContext.Provider value={{ color, variant: variant ?? 'default', size: size ?? 'md' }}>
      <div className={cn(avatarVariants({ size, variant }).base(), className)} {...props}>
        {ordered}
      </div>
    </AvatarContext.Provider>
  );
}

function AvatarImage({ className, alt, ...props }: React.ComponentProps<'img'>) {
  return <img className={cn(avatarVariants().image(), className)} {...props} />;
}

function AvatarFallback({
  className,
  color: colorProp,
  delayMs,
  children,
  ...props
}: React.ComponentProps<'div'> & { color?: Color; delayMs?: number }) {
  const avatar = React.useContext(AvatarContext);
  const color = colorProp ?? avatar.color;
  const text = avatar.size === 'sm' ? 'text-xs' : avatar.size === 'lg' ? 'text-base' : 'text-sm';
  return (
    <div className={cn(avatarVariants().fallback(), avatar.variant === 'soft' ? SOFT_BG[color] : 'bg-default', className)} {...props}>
      {typeof children === 'string' ? (
        <span className={cn('text-center font-medium', text, FALLBACK_TEXT[color])}>{children}</span>
      ) : (
        children
      )}
    </div>
  );
}

export const Avatar = Object.assign(AvatarRoot, { Root: AvatarRoot, Image: AvatarImage, Fallback: AvatarFallback });
