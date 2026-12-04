import * as React from 'react';
import { Screen, type View } from '@nativescript/core';
import { cn } from '@/lib/utils';
import {
  ClearPressResponder,
  OverlayCloseContext,
  PressResponder,
  SurfaceContext,
  renderText,
  useControlledState,
} from './internal/context';
import { StatusIcon, type Status } from './internal/icons';
import { ModalLayer, Portal, Scrim, useAnchorPosition, useEnter, type Placement } from './internal/overlay';
import { CloseButton } from './button';

/* -------------------------------------------------------------------------------------------------
 * useOverlayState
 * -----------------------------------------------------------------------------------------------*/

export type OverlayState = {
  isOpen: boolean;
  setOpen: (isOpen: boolean) => void;
  open: () => void;
  close: () => void;
  toggle: () => void;
};

export function useOverlayState({
  isOpen,
  defaultOpen = false,
  onOpenChange,
}: { isOpen?: boolean; defaultOpen?: boolean; onOpenChange?: (isOpen: boolean) => void } = {}): OverlayState {
  const [open, setOpen] = useControlledState(isOpen, defaultOpen, onOpenChange);
  return {
    isOpen: open,
    setOpen,
    open: () => setOpen(true),
    close: () => setOpen(false),
    toggle: () => setOpen(!open),
  };
}

/* -------------------------------------------------------------------------------------------------
 * Dialog roots (Modal, AlertDialog, Drawer, Sheet)
 *
 * A Button among the root's children opens it; a controlled Backdrop's props win.
 * -----------------------------------------------------------------------------------------------*/

type Controlled = { isOpen?: boolean; onOpenChange?: (isOpen: boolean) => void };

type DialogRootValue = {
  state: OverlayState;
  control: React.RefObject<Controlled>;
  kind: 'modal' | 'alert' | 'drawer' | 'sheet';
  /** Sheet keeps these on the root. */
  placement?: DrawerPlacement;
  isDismissable?: boolean;
};

const DialogRootContext = React.createContext<DialogRootValue | null>(null);

function useDialogRoot() {
  const context = React.useContext(DialogRootContext);
  if (!context) throw new Error('Overlay parts must be inside their root (<Modal>, <AlertDialog>, <Drawer>, <Sheet>).');
  return context;
}

/** The open state, as Backdrop sees it: its own `isOpen` wins. */
function useBackdropState(isOpen?: boolean, onOpenChange?: (isOpen: boolean) => void) {
  const root = useDialogRoot();
  root.control.current = { isOpen, onOpenChange };
  const open = isOpen ?? root.state.isOpen;
  const setOpen = (next: boolean) => {
    onOpenChange?.(next);
    if (isOpen === undefined) root.state.setOpen(next);
  };
  return { open, setOpen };
}

function createDialogRoot(kind: DialogRootValue['kind']) {
  return function DialogRoot({
    state: external,
    isOpen,
    defaultOpen,
    onOpenChange,
    placement,
    isDismissable,
    children,
  }: {
    state?: OverlayState;
    isOpen?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (isOpen: boolean) => void;
    placement?: DrawerPlacement;
    isDismissable?: boolean;
    isDetached?: boolean;
    snapPoints?: (number | string)[];
    children?: React.ReactNode;
  }) {
    const own = useOverlayState({ isOpen, defaultOpen, onOpenChange });
    const control = React.useRef<Controlled>({});
    const base = external ?? own;
    // Route opening through a controlled Backdrop's onOpenChange.
    const state: OverlayState = {
      ...base,
      setOpen: (next) => {
        const c = control.current;
        if (c.onOpenChange) c.onOpenChange(next);
        if (c.isOpen === undefined) base.setOpen(next);
      },
      open: () => state.setOpen(true),
      close: () => state.setOpen(false),
      toggle: () => state.setOpen(!(control.current.isOpen ?? base.isOpen)),
    };
    return (
      <DialogRootContext.Provider value={{ state, control, kind, placement, isDismissable }}>
        <PressResponder wrapper={false} onPress={state.open}>
          {children}
        </PressResponder>
      </DialogRootContext.Provider>
    );
  };
}

/** Wraps a non-Button trigger (an Avatar, a Card, ...) so pressing it opens the overlay. */
function DialogTrigger({ className, children }: { className?: string; children?: React.ReactNode }) {
  const root = useDialogRoot();
  return (
    <PressResponder onPress={root.state.open} className={className}>
      {children}
    </PressResponder>
  );
}

/** Wraps a pressable child so pressing it closes the overlay (Sheet.Close). */
function DialogClose({ children }: { children?: React.ReactNode }) {
  const root = useDialogRoot();
  return (
    <PressResponder onPress={root.state.close} wrapper={false}>
      {children}
    </PressResponder>
  );
}

type BackdropProps = {
  variant?: 'opaque' | 'blur' | 'transparent';
  isDismissable?: boolean;
  isKeyboardDismissDisabled?: boolean;
  isOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  className?: string;
  children?: React.ReactNode;
};

const PanelContext = React.createContext<{ panelRef: React.RefObject<View | null>; close: () => void } | null>(null);

function createBackdrop(defaultDismissable: boolean) {
  return function Backdrop({ variant = 'opaque', isDismissable, isOpen, onOpenChange, className, children }: BackdropProps) {
    const root = useDialogRoot();
    const { open, setOpen } = useBackdropState(isOpen, onOpenChange);
    const panelRef = React.useRef<View>(null);
    if (!open) return null;
    const close = () => setOpen(false);
    return (
      <Portal>
        <OverlayCloseContext.Provider value={close}>
          <ClearPressResponder>
            <PanelContext.Provider value={{ panelRef, close }}>
              <ModalLayer
                panelRef={panelRef}
                dismissible={isDismissable ?? root.isDismissable ?? defaultDismissable}
                onDismiss={close}
              >
                <Scrim variant={variant} className={className} />
                {children}
              </ModalLayer>
            </PanelContext.Provider>
          </ClearPressResponder>
        </OverlayCloseContext.Provider>
      </Portal>
    );
  };
}

function usePanel() {
  const context = React.useContext(PanelContext);
  if (!context) throw new Error('Dialog parts must be inside a Backdrop.');
  return context;
}

/* -------------------------------------------------------------------------------------------------
 * Modal / AlertDialog
 * -----------------------------------------------------------------------------------------------*/

type ModalSize = 'xs' | 'sm' | 'md' | 'lg' | 'cover' | 'full';

const ModalLayout = React.createContext<{ size: ModalSize }>({ size: 'md' });

const MAX_WIDTH: Record<ModalSize, string> = {
  xs: 'max-w-xs',
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  cover: 'h-full',
  full: 'h-full',
};

function ModalContainer({
  placement = 'auto',
  size = 'md',
  scroll,
  className,
  children,
}: {
  placement?: 'auto' | 'center' | 'top' | 'bottom';
  size?: ModalSize;
  scroll?: 'inside' | 'outside';
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <ModalLayout.Provider value={{ size }}>
      <div
        className={cn(
          'absolute inset-0 flex flex-col items-center',
          size === 'full' ? 'p-0' : 'p-4',
          placement === 'top' ? 'justify-start' : placement === 'bottom' ? 'justify-end' : 'justify-center',
          className,
        )}
      >
        {children}
      </div>
    </ModalLayout.Provider>
  );
}

function ModalDialog({
  className,
  children,
  ...props
}: Omit<React.ComponentProps<'div'>, 'children'> & { children?: React.ReactNode | ((values: { close: () => void }) => React.ReactNode) }) {
  const { panelRef, close } = usePanel();
  const { size } = React.useContext(ModalLayout);
  useEnter(panelRef, { opacity: 0, scale: 0.96 });
  return (
    <SurfaceContext.Provider value={{ variant: 'default' }}>
      <div
        ref={panelRef as never}
        className={cn(
          'relative flex w-full flex-col bg-overlay p-6',
          size === 'full' ? 'rounded-none' : 'rounded-3xl border border-border',
          MAX_WIDTH[size],
          className,
        )}
        {...props}
      >
        {typeof children === 'function' ? children({ close }) : children}
      </div>
    </SurfaceContext.Provider>
  );
}

function ModalHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('flex flex-col gap-3', className)} {...props} />;
}

function ModalHeading({ className, ...props }: React.ComponentProps<'h2'>) {
  return <h2 className={cn('text-base font-medium text-foreground', className)} {...props} />;
}

function ModalIcon({ className, children }: { className?: string; children?: React.ReactNode }) {
  return <div className={cn('flex size-10 shrink-0 items-center justify-center rounded-3xl bg-default', className)}>{children}</div>;
}

function ModalBody({ className, children, ...props }: React.ComponentProps<'div'>) {
  return (
    <div className={cn('mt-2 flex flex-col gap-2', className)} {...props}>
      {renderText(children, 'text-sm text-muted')}
    </div>
  );
}

function ModalFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('mt-5 flex flex-row flex-wrap items-center justify-end gap-2', className)} {...props} />;
}

function ModalCloseTrigger({ className, ...props }: React.ComponentProps<typeof CloseButton>) {
  return <CloseButton slot="close" className={cn('absolute top-4 right-4', className)} {...props} />;
}

export const Modal = Object.assign(createDialogRoot('modal'), {
  Root: createDialogRoot('modal'),
  Trigger: DialogTrigger,
  Backdrop: createBackdrop(true),
  Container: ModalContainer,
  Dialog: ModalDialog,
  Header: ModalHeader,
  Heading: ModalHeading,
  Icon: ModalIcon,
  Body: ModalBody,
  Footer: ModalFooter,
  CloseTrigger: ModalCloseTrigger,
});

const STATUS_BG: Record<Status, string> = {
  default: 'bg-default',
  accent: 'bg-accent-soft',
  success: 'bg-success-soft',
  warning: 'bg-warning-soft',
  danger: 'bg-danger-soft',
};

function AlertDialogIcon({ status = 'danger', className, children }: { status?: Status; className?: string; children?: React.ReactNode }) {
  return (
    <div className={cn('flex size-10 shrink-0 items-center justify-center rounded-3xl', STATUS_BG[status], className)}>
      {children ?? <StatusIcon status={status} />}
    </div>
  );
}

function AlertDialogDialog(props: React.ComponentProps<typeof ModalDialog>) {
  return <ModalDialog role="alertdialog" {...props} />;
}

export const AlertDialog = Object.assign(createDialogRoot('alert'), {
  Root: createDialogRoot('alert'),
  Trigger: DialogTrigger,
  // Not dismissed by tapping outside (or Android's back button) unless `isDismissable`.
  Backdrop: createBackdrop(false),
  Container: ModalContainer,
  Dialog: AlertDialogDialog,
  Header: ModalHeader,
  Heading: ModalHeading,
  Icon: AlertDialogIcon,
  Body: ModalBody,
  Footer: ModalFooter,
  CloseTrigger: ModalCloseTrigger,
});

/* -------------------------------------------------------------------------------------------------
 * Drawer / Sheet
 * -----------------------------------------------------------------------------------------------*/

type DrawerPlacement = 'top' | 'bottom' | 'left' | 'right';
const DrawerLayout = React.createContext<{ placement: DrawerPlacement }>({ placement: 'bottom' });

const DRAWER_POSITION: Record<DrawerPlacement, string> = {
  bottom: 'right-0 bottom-0 left-0 rounded-t-3xl border-t',
  top: 'top-0 right-0 left-0 rounded-b-3xl border-b',
  left: 'top-0 bottom-0 left-0 w-80 max-w-[85%] rounded-r-3xl border-r',
  right: 'top-0 right-0 bottom-0 w-80 max-w-[85%] rounded-l-3xl border-l',
};

function DrawerContent({ placement: placementProp, className, children }: { placement?: DrawerPlacement; className?: string; children?: React.ReactNode }) {
  const root = useDialogRoot();
  const placement = placementProp ?? root.placement ?? 'bottom';
  return (
    <DrawerLayout.Provider value={{ placement }}>
      <div className={cn('absolute inset-0', className)}>{children}</div>
    </DrawerLayout.Provider>
  );
}

function DrawerDialog({ className, children, ...props }: Omit<React.ComponentProps<'div'>, 'children'> & { children?: React.ReactNode | ((values: { close: () => void }) => React.ReactNode) }) {
  const { panelRef, close } = usePanel();
  const { placement } = React.useContext(DrawerLayout);
  const width = Screen.mainScreen.widthDIPs;
  const height = Screen.mainScreen.heightDIPs;
  useEnter(panelRef, {
    x: placement === 'right' ? width : placement === 'left' ? -width : 0,
    y: placement === 'bottom' ? height : placement === 'top' ? -height : 0,
  });
  return (
    <SurfaceContext.Provider value={{ variant: 'default' }}>
      <div
        ref={panelRef as never}
        className={cn('absolute flex flex-col border-border bg-overlay p-6', DRAWER_POSITION[placement], placement === 'top' && 'pb-2', className)}
        {...props}
      >
        {typeof children === 'function' ? children({ close }) : children}
      </div>
    </SurfaceContext.Provider>
  );
}

function DrawerHandle({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center justify-center pb-2', className)}>
      <div className="h-1 w-9 rounded-full bg-default" />
    </div>
  );
}

const drawerParts = {
  Trigger: DialogTrigger,
  Backdrop: createBackdrop(true),
  Content: DrawerContent,
  Dialog: DrawerDialog,
  Handle: DrawerHandle,
  Header: ModalHeader,
  Heading: ModalHeading,
  Body: ModalBody,
  Footer: ModalFooter,
  CloseTrigger: ModalCloseTrigger,
};

export const Drawer = Object.assign(createDialogRoot('drawer'), { Root: createDialogRoot('drawer'), ...drawerParts });

/** HeroUI's swipeable Sheet, without the swiping and snap points: a Drawer with `placement` on the root. */
export const Sheet = Object.assign(createDialogRoot('sheet'), {
  Root: createDialogRoot('sheet'),
  NestedRoot: createDialogRoot('sheet'),
  Close: DialogClose,
  ...drawerParts,
});

/* -------------------------------------------------------------------------------------------------
 * Popover
 * -----------------------------------------------------------------------------------------------*/

type PopoverValue = { state: OverlayState; anchor: React.RefObject<View | null> };
const PopoverContext = React.createContext<PopoverValue | null>(null);

export function usePopoverContext() {
  const context = React.useContext(PopoverContext);
  if (!context) throw new Error('Popover parts must be inside <Popover>.');
  return context;
}

function PopoverRoot({
  isOpen,
  defaultOpen,
  onOpenChange,
  children,
}: {
  isOpen?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  children?: React.ReactNode;
}) {
  const state = useOverlayState({ isOpen, defaultOpen, onOpenChange });
  const anchor = React.useRef<View>(null);
  return <PopoverContext.Provider value={{ state, anchor }}>{children}</PopoverContext.Provider>;
}

/** Opens the popover when its child is pressed; the popover is placed against it. */
function PopoverTrigger({ className, children }: { className?: string; children?: React.ReactNode }) {
  const { state, anchor } = usePopoverContext();
  return (
    <PressResponder anchorRef={anchor} onPress={state.toggle} className={className}>
      {children}
    </PressResponder>
  );
}

/** A panel placed against `anchor`; a tap outside closes it. */
export function FloatingPanel({
  anchor,
  onClose,
  placement = 'bottom',
  offset = 8,
  matchWidth = false,
  className,
  children,
}: {
  anchor: React.RefObject<View | null>;
  onClose: () => void;
  placement?: Placement;
  offset?: number;
  matchWidth?: boolean;
  className?: string;
  children?: React.ReactNode;
}) {
  const panel = React.useRef<View>(null);
  const position = useAnchorPosition(anchor, { placement, offset, matchWidth });
  useEnter(panel, { opacity: 0, scale: 0.96 });
  return (
    <Portal>
      <OverlayCloseContext.Provider value={onClose}>
        <ClearPressResponder>
          <SurfaceContext.Provider value={{ variant: 'default' }}>
            <ModalLayer panelRef={panel} onDismiss={onClose}>
              <div
                ref={panel as never}
                className={cn(
                  'absolute flex flex-col rounded-3xl border border-border bg-overlay',
                  !position.isPositioned && 'opacity-0',
                  className,
                )}
                style={position.style ?? undefined}
                onLayoutChanged={position.onPanelLayout}
              >
                {children}
              </div>
            </ModalLayer>
          </SurfaceContext.Provider>
        </ClearPressResponder>
      </OverlayCloseContext.Provider>
    </Portal>
  );
}

function PopoverContent({
  placement = 'bottom',
  offset = 8,
  className,
  children,
}: {
  placement?: Placement;
  offset?: number;
  shouldFlip?: boolean;
  className?: string;
  children?: React.ReactNode;
}) {
  const { state, anchor } = usePopoverContext();
  if (!state.isOpen) return null;
  return (
    <FloatingPanel anchor={anchor} onClose={state.close} placement={placement} offset={offset} className={className}>
      {children}
    </FloatingPanel>
  );
}

function PopoverDialog({ className, children, ...props }: React.ComponentProps<'div'>) {
  return (
    <div className={cn('flex flex-col gap-2 p-4', className)} {...props}>
      {renderText(children, 'text-sm text-overlay-foreground')}
    </div>
  );
}

function PopoverHeading({ className, ...props }: React.ComponentProps<'h3'>) {
  return <h3 className={cn('text-sm font-medium text-overlay-foreground', className)} {...props} />;
}

/** HeroUI's arrow; not drawn here. */
function PopoverArrow(_: { className?: string; children?: React.ReactNode }) {
  return null;
}

export const Popover = Object.assign(PopoverRoot, {
  Root: PopoverRoot,
  Trigger: PopoverTrigger,
  Content: PopoverContent,
  Dialog: PopoverDialog,
  Heading: PopoverHeading,
  Arrow: PopoverArrow,
});

/* -------------------------------------------------------------------------------------------------
 * Tooltip
 *
 * Opens on hover where the platform reports it, and on long-press with touch.
 * -----------------------------------------------------------------------------------------------*/

type TooltipValue = {
  open: boolean;
  show: (immediate?: boolean) => void;
  hide: () => void;
  anchor: React.RefObject<View | null>;
};
const TooltipContext = React.createContext<TooltipValue | null>(null);

function TooltipRoot({
  delay = 1500,
  closeDelay = 500,
  isDisabled = false,
  isOpen,
  defaultOpen = false,
  onOpenChange,
  children,
}: {
  delay?: number;
  closeDelay?: number;
  trigger?: 'hover' | 'focus';
  isDisabled?: boolean;
  isOpen?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  shouldSkipAnimation?: boolean;
  children?: React.ReactNode;
}) {
  const [open, setOpen] = useControlledState(isOpen, defaultOpen, onOpenChange);
  const anchor = React.useRef<View>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const schedule = (fn: () => void, ms: number) => {
    clearTimeout(timer.current);
    timer.current = ms > 0 ? setTimeout(fn, ms) : (fn(), undefined);
  };
  React.useEffect(() => () => clearTimeout(timer.current), []);
  const value: TooltipValue = {
    open: open && !isDisabled,
    show: (immediate) => !isDisabled && schedule(() => setOpen(true), immediate ? 0 : delay),
    hide: () => schedule(() => setOpen(false), closeDelay),
    anchor,
  };
  return <TooltipContext.Provider value={value}>{children}</TooltipContext.Provider>;
}

function useTooltip() {
  const context = React.useContext(TooltipContext);
  if (!context) throw new Error('Tooltip parts must be inside <Tooltip>.');
  return context;
}

function TooltipTrigger({ className, children }: { className?: string; children?: React.ReactNode }) {
  const tooltip = useTooltip();
  const handlers = {
    onMouseEnter: () => tooltip.show(),
    onMouseLeave: () => tooltip.hide(),
    onLongPress: () => tooltip.show(true),
  };
  // The handlers go on the child too: a button takes the touch, so the
  // wrapper (there to be measured) wouldn't see the long-press.
  const child = React.isValidElement(children) ? React.cloneElement(children as React.ReactElement<any>, handlers) : children;
  return (
    <div ref={tooltip.anchor as never} className={cn('flex flex-col self-start', className)} {...handlers}>
      {child}
    </div>
  );
}

function TooltipBubble({ placement, offset, className, children }: { placement: Placement; offset: number; className?: string; children?: React.ReactNode }) {
  const tooltip = useTooltip();
  const ref = React.useRef<View>(null);
  const position = useAnchorPosition(tooltip.anchor, { placement, offset });
  useEnter(ref, { opacity: 0, scale: 0.96 });
  React.useEffect(() => {
    // Long-press has no "leave"; close after a moment. Hover keeps it open.
    const timer = setTimeout(() => tooltip.hide(), 3000);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div
      ref={ref as never}
      className={cn(
        'absolute max-w-xs rounded-xl border border-border bg-overlay px-2 py-1',
        !position.isPositioned && 'opacity-0',
        className,
      )}
      style={position.style ?? undefined}
      onLayoutChanged={position.onPanelLayout}
    >
      {/* The floating layer is zero-size, so a shrink-to-fit bubble would wrap every word. */}
      {renderText(children, 'text-xs whitespace-nowrap text-overlay-foreground')}
    </div>
  );
}

function TooltipContent({
  placement = 'top',
  offset,
  showArrow = false,
  className,
  children,
}: {
  placement?: Placement;
  offset?: number;
  showArrow?: boolean;
  className?: string;
  children?: React.ReactNode;
}) {
  const tooltip = useTooltip();
  if (!tooltip.open) return null;
  return (
    <Portal floating>
      <TooltipBubble placement={placement} offset={offset ?? (showArrow ? 7 : 3)} className={className}>
        {children}
      </TooltipBubble>
    </Portal>
  );
}

export const Tooltip = Object.assign(TooltipRoot, {
  Root: TooltipRoot,
  Trigger: TooltipTrigger,
  Content: TooltipContent,
  Arrow: PopoverArrow,
});
