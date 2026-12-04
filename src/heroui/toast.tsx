import * as React from 'react';
import type { View } from '@nativescript/core';
import { cn } from '@/lib/utils';
import { StatusIcon } from './internal/icons';
import { Portal, useEnter, useOverlay, type ToastPlacement } from './internal/overlay';
import { Button, CloseButton, type ButtonProps } from './button';
import { Spinner } from './spinner';

// Render <Toast.Provider /> per screen, then call `toast()` from anywhere. Toasts stack as a column.

type ToastVariant = 'default' | 'accent' | 'success' | 'warning' | 'danger';

export type ToastOptions = {
  title?: React.ReactNode;
  description?: React.ReactNode;
  variant?: ToastVariant;
  indicator?: React.ReactNode;
  actionProps?: ButtonProps;
  isLoading?: boolean;
  /** Milliseconds before it closes on its own; 0 keeps it open. */
  timeout?: number;
  onClose?: () => void;
};

export type QueuedToast = { key: string; content: ToastOptions & { title: React.ReactNode } };

/** The queue behind a Toast.Provider; `toast` uses a shared one. */
export class ToastQueue {
  private toasts: QueuedToast[] = [];
  private timers = new Map<string, ReturnType<typeof setTimeout>>();
  private listeners = new Set<() => void>();
  private paused = false;
  private next = 1;
  maxVisibleToasts: number;

  constructor({ maxVisibleToasts = 3 }: { maxVisibleToasts?: number; exitDuration?: number } = {}) {
    this.maxVisibleToasts = maxVisibleToasts;
  }

  get visibleToasts() {
    return this.toasts.slice(-this.maxVisibleToasts);
  }

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };

  private emit() {
    this.toasts = [...this.toasts];
    this.listeners.forEach((fn) => fn());
  }

  private schedule(key: string, timeout: number | undefined) {
    clearTimeout(this.timers.get(key));
    this.timers.delete(key);
    const ms = timeout ?? 4000;
    if (ms > 0 && !this.paused) this.timers.set(key, setTimeout(() => this.close(key), ms));
  }

  add(content: QueuedToast['content'], options: { timeout?: number; onClose?: () => void } = {}) {
    const key = `toast-${this.next++}`;
    const merged = { ...content, ...options };
    this.toasts.push({ key, content: merged });
    this.schedule(key, merged.timeout);
    this.emit();
    return key;
  }

  update(key: string, content: Partial<QueuedToast['content']>, options: { timeout?: number; onClose?: () => void } = {}) {
    const toast = this.toasts.find((t) => t.key === key);
    if (!toast) return false;
    toast.content = { ...toast.content, ...content, ...options };
    if ('timeout' in options || 'timeout' in content) this.schedule(key, toast.content.timeout);
    this.emit();
    return true;
  }

  close(key: string) {
    const toast = this.toasts.find((t) => t.key === key);
    if (!toast) return;
    clearTimeout(this.timers.get(key));
    this.timers.delete(key);
    this.toasts = this.toasts.filter((t) => t.key !== key);
    toast.content.onClose?.();
    this.emit();
  }

  clear() {
    for (const toast of [...this.toasts]) this.close(toast.key);
  }

  pauseAll() {
    this.paused = true;
    this.timers.forEach((timer) => clearTimeout(timer));
    this.timers.clear();
  }

  resumeAll() {
    this.paused = false;
    for (const toast of this.toasts) this.schedule(toast.key, toast.content.timeout);
  }

  getSnapshot = () => this.toasts;
}

const defaultQueue = new ToastQueue();

function show(title: React.ReactNode, options: ToastOptions = {}, variant?: ToastVariant) {
  return defaultQueue.add({ ...options, title: options.title ?? title, variant: variant ?? options.variant });
}

function update(key: string, title: React.ReactNode, options: ToastOptions = {}) {
  return defaultQueue.update(key, { isLoading: false, ...options, title });
}

export const toast = Object.assign(show, {
  success: (title: React.ReactNode, options?: ToastOptions) => show(title, options, 'success'),
  info: (title: React.ReactNode, options?: ToastOptions) => show(title, options, 'accent'),
  warning: (title: React.ReactNode, options?: ToastOptions) => show(title, options, 'warning'),
  danger: (title: React.ReactNode, options?: ToastOptions) => show(title, options, 'danger'),
  update,
  close: (key: string) => defaultQueue.close(key),
  clear: () => defaultQueue.clear(),
  pauseAll: () => defaultQueue.pauseAll(),
  resumeAll: () => defaultQueue.resumeAll(),
  promise<T>(
    promise: Promise<T> | (() => Promise<T>),
    messages: {
      loading: React.ReactNode;
      success: React.ReactNode | ((data: T) => React.ReactNode);
      error: React.ReactNode | ((error: Error) => React.ReactNode);
    },
  ) {
    const key = show(messages.loading, { isLoading: true, timeout: 0 });
    const run = typeof promise === 'function' ? promise() : promise;
    run.then(
      (data) => update(key, typeof messages.success === 'function' ? (messages.success as (d: T) => React.ReactNode)(data) : messages.success, { variant: 'success', timeout: 4000 }),
      (error) => update(key, typeof messages.error === 'function' ? (messages.error as (e: Error) => React.ReactNode)(error) : messages.error, { variant: 'danger', timeout: 4000 }),
    );
    return run;
  },
});

/* -------------------------------------------------------------------------------------------------
 * Parts
 * -----------------------------------------------------------------------------------------------*/

const TITLE: Record<ToastVariant, string> = {
  default: 'text-overlay-foreground',
  accent: 'text-accent-soft-foreground',
  success: 'text-success-soft-foreground',
  warning: 'text-warning-soft-foreground',
  danger: 'text-danger-soft-foreground',
};

type ToastValue = { toast?: QueuedToast; variant: ToastVariant; close: () => void };
const ToastContext = React.createContext<ToastValue>({ variant: 'default', close: () => {} });
const QueueContext = React.createContext<ToastQueue>(defaultQueue);

function ToastRoot({
  toast: queued,
  variant: variantProp,
  className,
  children,
}: {
  toast?: QueuedToast;
  variant?: ToastVariant;
  placement?: ToastPlacement;
  scaleFactor?: number;
  className?: string;
  children?: React.ReactNode;
}) {
  const queue = React.useContext(QueueContext);
  const ref = React.useRef<View>(null);
  const variant = variantProp ?? queued?.content.variant ?? 'default';
  useEnter(ref, { opacity: 0, y: 16 });
  return (
    <ToastContext.Provider value={{ toast: queued, variant, close: () => queued && queue.close(queued.key) }}>
      <div
        ref={ref as never}
        role="alert"
        className={cn('relative flex w-full max-w-[460] flex-row items-start gap-2 rounded-3xl border border-border bg-surface px-4 py-3', className)}
      >
        {children}
      </div>
    </ToastContext.Provider>
  );
}

function ToastIndicator({ variant: variantProp, className, children }: { variant?: ToastVariant; className?: string; children?: React.ReactNode }) {
  const toast = React.useContext(ToastContext);
  const variant = variantProp ?? toast.variant;
  return (
    <div className={cn('flex shrink-0 items-center justify-center p-1', className)}>
      {children ?? <StatusIcon status={variant} className="size-4" />}
    </div>
  );
}

function ToastContent({ className, children }: { className?: string; children?: React.ReactNode }) {
  return <div className={cn('flex min-w-0 flex-1 flex-col self-center', className)}>{children}</div>;
}

function ToastTitle({ className, children }: { className?: string; children?: React.ReactNode }) {
  const toast = React.useContext(ToastContext);
  return <span className={cn('text-sm font-medium', TITLE[toast.variant], className)}>{children}</span>;
}

function ToastDescription({ className, children }: { className?: string; children?: React.ReactNode }) {
  return <span className={cn('text-sm text-muted', className)}>{children}</span>;
}

function ToastActionButton({ className, size = 'sm', variant = 'tertiary', ...props }: ButtonProps) {
  return <Button size={size} variant={variant} className={cn('self-center', className)} {...props} />;
}

/** Closes the toast. Always visible: there's no hover to reveal it with touch. */
function ToastCloseButton({ className, ...props }: React.ComponentProps<typeof CloseButton>) {
  const toast = React.useContext(ToastContext);
  return <CloseButton className={cn('size-5 self-center', className)} onPress={toast.close} {...props} />;
}

/** The toast `toast()` shows. */
function DefaultToast({ toast: queued }: { toast: QueuedToast }) {
  const { title, description, indicator, actionProps, isLoading, variant = 'default' } = queued.content;
  return (
    <ToastRoot toast={queued}>
      {(isLoading || indicator || variant !== 'default') && (
        <ToastIndicator>{isLoading ? <Spinner size="sm" /> : indicator}</ToastIndicator>
      )}
      <ToastContent>
        <ToastTitle>{title}</ToastTitle>
        {description && <ToastDescription>{description}</ToastDescription>}
      </ToastContent>
      {actionProps && <ToastActionButton {...actionProps} />}
      <ToastCloseButton />
    </ToastRoot>
  );
}

function ToastProvider({
  placement = 'bottom',
  gap = 12,
  maxVisibleToasts = 3,
  width = 460,
  queue = defaultQueue,
  className,
  children,
}: {
  placement?: ToastPlacement;
  gap?: number;
  isExpanded?: boolean;
  maxVisibleToasts?: number;
  scaleFactor?: number;
  width?: number | string;
  queue?: ToastQueue;
  className?: string;
  children?: (props: { toast: QueuedToast }) => React.ReactNode;
}) {
  const { setToastPlacement } = useOverlay();
  React.useEffect(() => setToastPlacement(placement), [placement]);
  queue.maxVisibleToasts = maxVisibleToasts;
  const all = React.useSyncExternalStore(queue.subscribe, queue.getSnapshot);
  const visible = all.slice(-maxVisibleToasts);
  // Newest nearest the edge the toasts come from.
  const ordered = placement.startsWith('top') ? [...visible].reverse() : visible;
  return (
    <QueueContext.Provider value={queue}>
      <Portal toast>
        {ordered.map((queued) => (
          <div key={queued.key} className={cn('flex w-full flex-col items-center', className)} style={{ maxWidth: typeof width === 'number' ? width : undefined, marginBottom: gap - 12 }}>
            {children ? children({ toast: queued }) : <DefaultToast toast={queued} />}
          </div>
        ))}
      </Portal>
    </QueueContext.Provider>
  );
}

export const Toast = Object.assign(ToastRoot, {
  Root: ToastRoot,
  Provider: ToastProvider,
  Indicator: ToastIndicator,
  Content: ToastContent,
  Title: ToastTitle,
  Description: ToastDescription,
  ActionButton: ToastActionButton,
  CloseButton: ToastCloseButton,
});
