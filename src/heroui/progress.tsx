import * as React from 'react';
import { CoreTypes, type View } from '@nativescript/core';
import { tv } from 'tailwind-variants';
import { cn } from '@/lib/utils';
import { formatPercent, partitionChildren, resolveChildren } from './internal/context';
import { useResolvedColors } from './internal/colors';

// The Label and Output sit in a row above the track.

type Color = 'default' | 'accent' | 'success' | 'warning' | 'danger';
type Size = 'sm' | 'md' | 'lg';

const FILL: Record<Color, string> = {
  default: 'bg-default-foreground',
  accent: 'bg-accent',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
};

const STROKE: Record<Color, string> = {
  default: 'var(--default-foreground)',
  accent: 'var(--accent)',
  success: 'var(--success)',
  warning: 'var(--warning)',
  danger: 'var(--danger)',
};

export const progressBarVariants = tv({
  slots: {
    track: 'relative w-full overflow-hidden bg-default',
    fill: 'absolute top-0 bottom-0 left-0',
  },
  variants: {
    size: {
      sm: { track: 'h-1 rounded-xs', fill: 'rounded-xs' },
      md: { track: 'h-2 rounded-sm', fill: 'rounded-sm' },
      lg: { track: 'h-3 rounded-md', fill: 'rounded-md' },
    },
  },
  defaultVariants: { size: 'md' },
});

type BarState = { ratio: number; isIndeterminate: boolean; color: Color; size: Size; valueText: React.ReactNode };
const BarContext = React.createContext<BarState | null>(null);

function useBar() {
  const context = React.useContext(BarContext);
  if (!context) throw new Error('ProgressBar and Meter parts must be inside their root.');
  return context;
}

type Formatting = { style?: 'percent' | 'decimal'; maximumFractionDigits?: number };

export type ProgressBarProps = Omit<React.ComponentProps<'div'>, 'children'> & {
  value?: number;
  minValue?: number;
  maxValue?: number;
  isIndeterminate?: boolean;
  size?: Size;
  color?: Color;
  /** Only `style: 'percent'` (the default) and `'decimal'` are applied. */
  formatOptions?: Formatting;
  valueLabel?: React.ReactNode;
  children?: React.ReactNode | ((values: { percentage: number; valueText: string; isIndeterminate: boolean }) => React.ReactNode);
};

function barState({ value = 0, minValue = 0, maxValue = 100, isIndeterminate = false, color = 'accent', size = 'md', formatOptions, valueLabel }: ProgressBarProps) {
  const ratio = maxValue === minValue ? 0 : Math.min(1, Math.max(0, (value - minValue) / (maxValue - minValue)));
  const text = formatOptions?.style === 'decimal' ? String(value) : formatPercent(ratio);
  return { ratio, isIndeterminate, color, size, valueText: valueLabel ?? text, text };
}

function BarRoot({ role, props }: { role: 'progressbar' | 'meter'; props: ProgressBarProps }) {
  const { value, minValue, maxValue, isIndeterminate, size, color, formatOptions, valueLabel, className, children, ...rest } = props;
  const state = barState(props);
  const content = resolveChildren(children, { percentage: state.ratio * 100, valueText: state.text, isIndeterminate: state.isIndeterminate });
  const [below, header] = partitionChildren(content, [ProgressBarTrack]);
  return (
    <BarContext.Provider value={state}>
      <div role={role} className={cn('flex w-full flex-col gap-1', className)} {...rest}>
        {header.length > 0 && <div className="flex flex-row items-center justify-between gap-2">{header}</div>}
        {below}
      </div>
    </BarContext.Provider>
  );
}

function ProgressBarRoot(props: ProgressBarProps) {
  return <BarRoot role="progressbar" props={props} />;
}

function ProgressBarOutput({ className, children }: { className?: string; children?: React.ReactNode }) {
  const bar = useBar();
  if (bar.isIndeterminate && children === undefined) return null;
  return <span className={cn('text-sm font-medium text-foreground', className)}>{children ?? bar.valueText}</span>;
}

function ProgressBarTrack({ className, children }: { className?: string; children?: React.ReactNode }) {
  const bar = useBar();
  return <div className={cn(progressBarVariants({ size: bar.size }).track(), className)}>{children}</div>;
}

function ProgressBarFill({ className, style }: { className?: string; style?: React.CSSProperties }) {
  const bar = useBar();
  const ref = React.useRef<View>(null);
  const [trackWidth, setTrackWidth] = React.useState(0);

  // Indeterminate: a 40% bar sweeping across, forever.
  React.useEffect(() => {
    const view = ref.current;
    if (!bar.isIndeterminate || !view || !trackWidth) return;
    view.translateX = -trackWidth * 0.4;
    const animation = view.createAnimation({
      translate: { x: trackWidth, y: 0 },
      duration: 1400,
      iterations: Number.POSITIVE_INFINITY,
      curve: CoreTypes.AnimationCurve.easeInOut,
    });
    animation.play().catch(() => {});
    return () => animation.cancel();
  }, [bar.isIndeterminate, trackWidth]);

  return (
    <div
      ref={ref as never}
      className={cn(progressBarVariants({ size: bar.size }).fill(), FILL[bar.color], className)}
      style={{ width: bar.isIndeterminate ? '40%' : `${bar.ratio * 100}%`, ...style }}
      onLayoutChanged={(event: any) => {
        const parent = event.object.parent as View | undefined;
        const width = parent?.getActualSize().width ?? 0;
        if (width && width !== trackWidth) setTrackWidth(width);
      }}
    />
  );
}

export const ProgressBar = Object.assign(ProgressBarRoot, {
  Root: ProgressBarRoot,
  Output: ProgressBarOutput,
  Track: ProgressBarTrack,
  Fill: ProgressBarFill,
});

export type MeterProps = Omit<ProgressBarProps, 'isIndeterminate'>;

function MeterRoot(props: MeterProps) {
  return <BarRoot role="meter" props={props} />;
}

export const Meter = Object.assign(MeterRoot, {
  Root: MeterRoot,
  Output: ProgressBarOutput,
  Track: ProgressBarTrack,
  Fill: ProgressBarFill,
});

/* -------------------------------------------------------------------------------------------------
 * ProgressCircle
 *
 * Drawn as SVG with @nativescript/canvas-svg, in theme colors.
 * -----------------------------------------------------------------------------------------------*/

const CIRCLE_SIZE: Record<Size, { box: number; stroke: number }> = {
  sm: { box: 16, stroke: 2 },
  md: { box: 24, stroke: 3 },
  lg: { box: 32, stroke: 3.5 },
};

type CircleState = { ratio: number; isIndeterminate: boolean; color: Color; size: Size };
const CircleContext = React.createContext<CircleState | null>(null);

export type ProgressCircleProps = Omit<ProgressBarProps, 'valueLabel'>;

function ProgressCircleRoot({ className, children, ...props }: ProgressCircleProps) {
  const state = barState(props);
  const ref = React.useRef<View>(null);

  // Indeterminate: a quarter arc, spinning.
  React.useEffect(() => {
    const view = ref.current;
    if (!state.isIndeterminate || !view) return;
    const animation = view.createAnimation({
      rotate: 360,
      duration: 900,
      iterations: Number.POSITIVE_INFINITY,
      curve: CoreTypes.AnimationCurve.linear,
    });
    const start = () => animation.play().catch(() => {});
    if (view.isLoaded) start();
    else view.once('loaded', start);
    return () => animation.cancel();
  }, [state.isIndeterminate]);

  const { box } = CIRCLE_SIZE[state.size];
  return (
    <CircleContext.Provider value={state}>
      <div ref={ref as never} role="progressbar" className={cn('relative shrink-0', className)} style={{ width: box, height: box }}>
        {resolveChildren(children, { percentage: state.ratio * 100, valueText: state.text, isIndeterminate: state.isIndeterminate }) ?? (
          <ProgressCircleTrack>
            <ProgressCircleTrackCircle />
            <ProgressCircleFillCircle />
          </ProgressCircleTrack>
        )}
      </div>
    </CircleContext.Provider>
  );
}

/** Collects which circles are drawn; the SVG is one view. */
function ProgressCircleTrack({ children, className }: { children?: React.ReactNode; className?: string }) {
  const state = React.useContext(CircleContext)!;
  const ref = React.useRef<View>(null);
  const [parts] = partitionChildren(children, [ProgressCircleTrackCircle, ProgressCircleFillCircle]);
  const showTrack = parts.some((p) => p.type === ProgressCircleTrackCircle);
  const showFill = parts.some((p) => p.type === ProgressCircleFillCircle);
  const colors = useResolvedColors(ref, { track: 'var(--default)', fill: STROKE[state.color] }, 'transparent');
  const { box, stroke } = CIRCLE_SIZE[state.size];
  const r = (box - stroke) / 2;
  const c = 2 * Math.PI * r;
  const ratio = state.isIndeterminate ? 0.25 : state.ratio;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${box}" height="${box}" viewBox="0 0 ${box} ${box}">` +
    (showTrack ? `<circle cx="${box / 2}" cy="${box / 2}" r="${r}" fill="none" stroke="${colors.track}" stroke-width="${stroke}"/>` : '') +
    (showFill && ratio > 0
      ? `<circle cx="${box / 2}" cy="${box / 2}" r="${r}" fill="none" stroke="${colors.fill}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${c * ratio} ${c}" transform="rotate(-90 ${box / 2} ${box / 2})"/>`
      : '') +
    `</svg>`;
  return (
    <div ref={ref as never} className={cn('absolute inset-0', className)}>
      <svg src={svg} style={{ width: box, height: box }} />
    </div>
  );
}

function ProgressCircleTrackCircle(_: { className?: string }) {
  return null;
}

function ProgressCircleFillCircle(_: { className?: string }) {
  return null;
}

export const ProgressCircle = Object.assign(ProgressCircleRoot, {
  Root: ProgressCircleRoot,
  Track: ProgressCircleTrack,
  TrackCircle: ProgressCircleTrackCircle,
  FillCircle: ProgressCircleFillCircle,
});
