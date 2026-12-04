import * as React from 'react';
import { reconciler } from '@nativescript-community/react';
import { Application, CoreTypes, Screen, isAndroid, type View } from '@nativescript/core';
import { cn } from '@/lib/utils';

// The layer overlays render into, standing in for portals and `position: fixed`.

type OverlayContextValue = {
  /** The provider's own view: always laid out, the layers' coordinate space. */
  root: View | null;
  host: View | null;
  toastHost: View | null;
  floatingHost: View | null;
  register: () => () => void;
  setToastPlacement: (placement: ToastPlacement) => void;
};

export type ToastPlacement = 'top start' | 'top' | 'top end' | 'bottom start' | 'bottom' | 'bottom end';

// Where the toast layer sits; it's sized by its toasts, so it only covers what it shows.
const toastPlacementClasses: Record<ToastPlacement, string> = {
  'top start': 'top-4 items-start',
  top: 'top-4 items-center',
  'top end': 'top-4 items-end',
  'bottom start': 'bottom-6 items-start',
  bottom: 'bottom-6 items-center',
  'bottom end': 'bottom-6 items-end',
};

const OverlayContext = React.createContext<OverlayContextValue | null>(null);

function useOverlay() {
  const context = React.useContext(OverlayContext);
  if (!context) throw new Error('Overlays need an <OverlayProvider> around the screen.');
  return context;
}

function OverlayProvider({ className, children, ...props }: React.ComponentProps<'div'>) {
  const [root, setRoot] = React.useState<View | null>(null);
  const [host, setHost] = React.useState<View | null>(null);
  const [toastHost, setToastHost] = React.useState<View | null>(null);
  const [floatingHost, setFloatingHost] = React.useState<View | null>(null);
  const [count, setCount] = React.useState(0);
  const [toastPlacement, setToastPlacement] = React.useState<ToastPlacement>('bottom');
  const register = React.useCallback(() => {
    setCount((c) => c + 1);
    return () => setCount((c) => c - 1);
  }, []);
  const value = React.useMemo(
    () => ({ root, host, toastHost, floatingHost, register, setToastPlacement }),
    [root, host, toastHost, floatingHost, register],
  );

  return (
    <OverlayContext.Provider value={value}>
      <div ref={setRoot as never} className={cn('relative flex size-full flex-col', className)} {...props}>
        {children}
        {/* Only there while something is open: even hidden, it would take taps. */}
        {count > 0 && <div ref={setHost as never} className="absolute inset-0" />}
        {/* Above everything else, so toasts stay visible over a modal. */}
        <div
          ref={setToastHost as never}
          className={cn('absolute right-4 left-4 flex flex-col gap-3', toastPlacementClasses[toastPlacement])}
        />
        {/* Zero-size, at the top-left: tooltips position themselves in it
            without covering (and taking the pointer from) what they point at. */}
        <div ref={setFloatingHost as never} className="absolute top-0 left-0" />
      </div>
    </OverlayContext.Provider>
  );
}

/** Renders into the overlay layer, or the toast or floating layers, which don't cover the screen. */
function Portal({
  children,
  toast = false,
  floating = false,
}: {
  children: React.ReactNode;
  toast?: boolean;
  floating?: boolean;
}) {
  const { host, toastHost, floatingHost, register } = useOverlay();
  const modal = !toast && !floating;
  React.useLayoutEffect(() => (modal ? register() : undefined), [modal, register]);
  const container = toast ? toastHost : floating ? floatingHost : host;
  if (!container) return null;
  return reconciler.createPortal(children, container, null, null);
}

/** Calls `onBack` instead of leaving the screen when Android's back button is pressed. */
function useBackButton(onBack: () => void) {
  const latest = React.useRef(onBack);
  latest.current = onBack;
  React.useEffect(() => {
    if (!isAndroid) return;
    const handler = (args: any) => {
      args.cancel = true;
      latest.current();
    };
    Application.android.on('activityBackPressed', handler);
    return () => Application.android.off('activityBackPressed', handler);
  }, []);
}

type Enter = { opacity?: number; x?: number; y?: number; scale?: number };

/** Animates a view in from `from` when it mounts. */
function useEnter(ref: React.RefObject<View | null>, from: Enter) {
  React.useLayoutEffect(() => {
    const view = ref.current;
    if (!view) return;
    view.opacity = from.opacity ?? 1;
    view.translateX = from.x ?? 0;
    view.translateY = from.y ?? 0;
    view.scaleX = view.scaleY = from.scale ?? 1;
    const settle = () => {
      view.opacity = view.scaleX = view.scaleY = 1;
      view.translateX = view.translateY = 0;
    };
    const run = () =>
      view
        .animate({
          opacity: 1,
          translate: { x: 0, y: 0 },
          scale: { x: 1, y: 1 },
          duration: 180,
          curve: CoreTypes.AnimationCurve.easeOut,
        })
        .catch(settle);
    // Views that open with the screen aren't loaded yet, and animate() rejects.
    if (view.isLoaded) run();
    else view.once('loaded', run);
  }, []);
}

/** Bounds of `view` in `container`'s coordinates (dp). */
function boundsIn(view: View, container: View) {
  const point = view.getLocationRelativeTo(container);
  const size = view.getActualSize();
  return point ? { x: point.x, y: point.y, width: size.width, height: size.height } : null;
}

/** A full-screen layer; a touch that starts and ends outside `panelRef` dismisses it. */
function ModalLayer({
  className,
  panelRef,
  onDismiss,
  dismissible = true,
  children,
}: {
  className?: string;
  panelRef: React.RefObject<View | null>;
  onDismiss: () => void;
  dismissible?: boolean;
  children: React.ReactNode;
}) {
  const ref = React.useRef<View>(null);
  const startedOutside = React.useRef(false);
  useBackButton(() => dismissible && onDismiss());

  const outside = (event: any) => {
    const panel = panelRef.current;
    const layer = ref.current;
    if (!panel || !layer) return true;
    const b = boundsIn(panel, layer);
    if (!b) return true;
    const x = event.getX();
    const y = event.getY();
    return x < b.x || x > b.x + b.width || y < b.y || y > b.y + b.height;
  };

  return (
    <div
      ref={ref as never}
      className={cn('absolute inset-0', className)}
      onTouch={(event: any) => {
        if (event.action === 'down') startedOutside.current = outside(event);
        if (event.action === 'up' && dismissible && startedOutside.current && outside(event)) {
          onDismiss();
        }
      }}
    >
      {children}
    </div>
  );
}

/** The backdrop; `blur` looks like `opaque`, as there's no backdrop blur. */
function Scrim({ variant = 'opaque', className }: { variant?: 'opaque' | 'blur' | 'transparent'; className?: string }) {
  const ref = React.useRef<View>(null);
  useEnter(ref, { opacity: 0 });
  return (
    <div
      ref={ref as never}
      className={cn('absolute inset-0', variant === 'transparent' ? 'bg-transparent' : 'bg-backdrop', className)}
    />
  );
}

export type Placement =
  | 'top'
  | 'top start'
  | 'top end'
  | 'bottom'
  | 'bottom start'
  | 'bottom end'
  | 'left'
  | 'left top'
  | 'left bottom'
  | 'right'
  | 'right top'
  | 'right bottom'
  | 'start'
  | 'end';

type Side = 'top' | 'bottom' | 'left' | 'right';

/** React Aria's `placement`/`offset`: flips when it doesn't fit, stays on screen, hidden until measured. */
function useAnchorPosition(
  anchor: React.RefObject<View | null>,
  { placement = 'bottom', offset = 8, matchWidth = false }: { placement?: Placement; offset?: number; matchWidth?: boolean } = {},
) {
  const { root } = useOverlay();
  const [anchorBounds, setAnchorBounds] = React.useState<ReturnType<typeof boundsIn>>(null);
  const [style, setStyle] = React.useState<Record<string, number> | null>(null);
  const [side, setSide] = React.useState<Side>('bottom');

  React.useLayoutEffect(() => {
    if (!anchor.current || !root) return;
    setAnchorBounds(boundsIn(anchor.current, root));
  }, [root]);

  const onPanelLayout = React.useCallback(
    (event: any) => {
      if (!root) return;
      // Measured again here: a popover open from the start (`defaultOpen`)
      // mounts before its anchor is laid out.
      const fresh = anchor.current ? boundsIn(anchor.current, root) : null;
      const b = fresh && (fresh.width || fresh.height) ? fresh : anchorBounds;
      if (!b) return;
      if (b !== anchorBounds && (!anchorBounds || b.x !== anchorBounds.x || b.y !== anchorBounds.y || b.width !== anchorBounds.width)) {
        setAnchorBounds(b);
      }
      const { width: w, height: h } = (event.object as View).getActualSize();
      if (!w || !h) return;
      const screen = root.getActualSize();
      const W = screen.width || Screen.mainScreen.widthDIPs;
      const H = screen.height || Screen.mainScreen.heightDIPs;
      const margin = 8;
      const [first, align] = placement.split(' ') as [string, string | undefined];
      let preferred: Side = first === 'start' ? 'left' : first === 'end' ? 'right' : (first as Side);

      const fits = (s: Side) =>
        s === 'bottom'
          ? b.y + b.height + offset + h <= H - margin
          : s === 'top'
            ? b.y - offset - h >= margin
            : s === 'left'
              ? b.x - offset - w >= margin
              : b.x + b.width + offset + w <= W - margin;
      const opposite: Record<Side, Side> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };
      if (!fits(preferred) && fits(opposite[preferred])) preferred = opposite[preferred];

      let left: number;
      let top: number;
      if (preferred === 'top' || preferred === 'bottom') {
        left = align === 'start' ? b.x : align === 'end' ? b.x + b.width - w : b.x + b.width / 2 - w / 2;
        top = preferred === 'bottom' ? b.y + b.height + offset : b.y - offset - h;
      } else {
        top = align === 'top' ? b.y : align === 'bottom' ? b.y + b.height - h : b.y + b.height / 2 - h / 2;
        left = preferred === 'right' ? b.x + b.width + offset : b.x - offset - w;
      }
      left = Math.round(Math.max(margin, Math.min(left, W - w - margin)));
      top = Math.round(Math.max(margin, Math.min(top, H - h - margin)));
      setSide(preferred);
      setStyle((current) => (current && current.left === left && current.top === top ? current : { left, top }));
    },
    [root, anchorBounds, placement, offset],
  );

  const minWidth = matchWidth && anchorBounds ? anchorBounds.width : undefined;
  return {
    /** Position the panel absolutely with this; null until it's measured. */
    style: style ? { ...style, ...(minWidth ? { minWidth } : {}) } : minWidth ? { minWidth } : null,
    isPositioned: style !== null,
    onPanelLayout,
    side,
    anchorBounds,
  };
}

export {
  OverlayProvider,
  Portal,
  ModalLayer,
  Scrim,
  useOverlay,
  useBackButton,
  useEnter,
  useAnchorPosition,
};
