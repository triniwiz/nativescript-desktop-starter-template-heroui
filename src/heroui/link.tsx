import * as React from 'react';
import { Utils } from '@nativescript/core';
import { cn } from '@/lib/utils';
import { usePressResponder } from './internal/context';
import { GLYPHS } from './internal/icons';

export type LinkProps = Omit<React.ComponentProps<'div'>, 'children'> & {
  /** Opened in the system browser when pressed (unless `onPress` handles it). */
  href?: string;
  target?: string;
  rel?: string;
  isDisabled?: boolean;
  onPress?: (event: any) => void;
  children?: React.ReactNode;
};

function LinkRoot({ href, target, rel, isDisabled, onPress, className, children, ...props }: LinkProps) {
  const responder = usePressResponder();
  return (
    <div
      className={cn('flex shrink-0 flex-row items-center gap-1 self-start', isDisabled && 'opacity-50', className)}
      onClick={(event: any) => {
        if (isDisabled) return;
        if (onPress) onPress(event);
        else if (href && /^[a-z][a-z\d+.-]*:/i.test(href)) Utils.openUrl(href);
        responder?.(event);
      }}
      {...props}
    >
      {React.Children.map(children, (child) =>
        typeof child === 'string' || typeof child === 'number' ? (
          <span className="text-sm font-medium text-link underline">{child}</span>
        ) : (
          child
        ),
      )}
    </div>
  );
}

function LinkIcon({ className, children }: { className?: string; children?: React.ReactNode }) {
  return children ? <>{children}</> : <span className={cn('text-xs text-link', className)}>{GLYPHS.external}</span>;
}

export const Link = Object.assign(LinkRoot, { Root: LinkRoot, Icon: LinkIcon });
