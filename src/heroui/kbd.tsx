import * as React from 'react';
import { cn } from '@/lib/utils';

const KEYS: Record<string, string> = {
  command: '⌘',
  shift: '⇧',
  ctrl: '⌃',
  option: '⌥',
  alt: '⌥',
  win: '⊞',
  enter: '↵',
  delete: '⌫',
  escape: 'Esc',
  tab: '⇥',
  space: 'Space',
  capslock: '⇪',
  help: '?',
  up: '↑',
  down: '↓',
  left: '←',
  right: '→',
  pageup: 'PgUp',
  pagedown: 'PgDn',
  home: 'Home',
  end: 'End',
};

export type KbdKey = keyof typeof KEYS;

function KbdRoot({ className, variant = 'default', children, ...props }: React.ComponentProps<'div'> & { variant?: 'default' | 'light' }) {
  return (
    <div
      className={cn(
        'flex h-6 shrink-0 flex-row items-center gap-0.5 self-start rounded-lg px-2',
        variant === 'light' ? 'bg-transparent' : 'bg-default',
        className,
      )}
      {...props}
    >
      {React.Children.map(children, (child) =>
        typeof child === 'string' || typeof child === 'number' ? <KbdContent>{child}</KbdContent> : child,
      )}
    </div>
  );
}

/** A modifier key, from `keyValue` (`command`, `shift`, ...) or its children. */
function KbdAbbr({ className, keyValue, title, children, ...props }: React.ComponentProps<'span'> & { keyValue?: KbdKey }) {
  return (
    <span className={cn('text-sm font-medium text-muted', className)} {...props}>
      {children ?? (keyValue ? KEYS[keyValue] : null)}
    </span>
  );
}

function KbdContent({ className, ...props }: React.ComponentProps<'span'>) {
  return <span className={cn('text-sm font-medium text-muted', className)} {...props} />;
}

export const Kbd = Object.assign(KbdRoot, { Root: KbdRoot, Abbr: KbdAbbr, Content: KbdContent, Key: KbdContent });
