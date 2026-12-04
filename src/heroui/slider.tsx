import * as React from 'react';
import { cn } from '@/lib/utils';
import { FieldContext, partitionChildren, resolveChildren, useControlledState } from './internal/context';

// A number is one thumb, an array a range (a Slider.Thumb with `index` per value). Horizontal only.

const THUMB_WIDTH = 28;

type SliderState = {
  values: number[];
  min: number;
  max: number;
  step: number;
  isDisabled: boolean;
  trackWidth: number;
  setTrackWidth: (width: number) => void;
  /** The x (dp, in the track) of a thumb's center for `value`. */
  centerOf: (value: number) => number;
  update: (index: number, value: number) => void;
  end: () => void;
  format: (value: number) => string;
};

const SliderContext = React.createContext<SliderState | null>(null);

function useSlider() {
  const context = React.useContext(SliderContext);
  if (!context) throw new Error('Slider parts must be inside <Slider>.');
  return context;
}

export type SliderProps = Omit<React.ComponentProps<'div'>, 'onChange' | 'defaultValue' | 'children'> & {
  value?: number | number[];
  defaultValue?: number | number[];
  onChange?: (value: number | number[]) => void;
  onChangeEnd?: (value: number | number[]) => void;
  minValue?: number;
  maxValue?: number;
  step?: number;
  /** Only `style: 'percent'` and `maximumFractionDigits` are applied. */
  formatOptions?: { style?: 'decimal' | 'percent'; maximumFractionDigits?: number };
  orientation?: 'horizontal';
  isDisabled?: boolean;
  children?: React.ReactNode | ((values: { state: { values: number[] } }) => React.ReactNode);
};

function SliderRoot({
  value,
  defaultValue,
  onChange,
  onChangeEnd,
  minValue = 0,
  maxValue = 100,
  step = 1,
  formatOptions,
  orientation,
  isDisabled = false,
  className,
  children,
  ...props
}: SliderProps) {
  const initial = defaultValue ?? value ?? minValue;
  const [current, setCurrent] = useControlledState<number | number[]>(value, initial, onChange);
  const values = Array.isArray(current) ? current : [current];
  const [trackWidth, setTrackWidth] = React.useState(0);
  const latest = React.useRef(current);
  latest.current = current;

  const ratio = (v: number) => (maxValue === minValue ? 0 : (v - minValue) / (maxValue - minValue));
  const centerOf = (v: number) => THUMB_WIDTH / 2 + ratio(v) * Math.max(0, trackWidth - THUMB_WIDTH);
  const update = (index: number, next: number) => {
    const snapped = Math.min(maxValue, Math.max(minValue, Math.round((next - minValue) / step) * step + minValue));
    const list = [...values];
    // Range thumbs don't cross.
    const low = index > 0 ? list[index - 1] : minValue;
    const high = index < list.length - 1 ? list[index + 1] : maxValue;
    list[index] = Math.min(high, Math.max(low, Number(snapped.toFixed(10))));
    if (list[index] === values[index]) return;
    setCurrent(Array.isArray(current) ? list : list[0]);
  };
  const digits = formatOptions?.maximumFractionDigits ?? (step < 1 ? String(step).split('.')[1]?.length ?? 2 : 0);
  const format = (v: number) =>
    formatOptions?.style === 'percent' ? `${Math.round(v * 100)}%` : String(Number(v.toFixed(digits)));

  const [below, header] = partitionChildren(resolveChildren(children, { state: { values } }), [SliderTrack, SliderMarks]);

  return (
    <SliderContext.Provider
      value={{
        values,
        min: minValue,
        max: maxValue,
        step,
        isDisabled,
        trackWidth,
        setTrackWidth,
        centerOf,
        update,
        end: () => onChangeEnd?.(latest.current),
        format,
      }}
    >
      <FieldContext.Provider value={{ isDisabled }}>
        <div className={cn('flex w-full flex-col gap-1', isDisabled && 'opacity-50', className)} {...props}>
          {header.length > 0 && <div className="flex flex-row items-center justify-between gap-2">{header}</div>}
          {below}
        </div>
      </FieldContext.Provider>
    </SliderContext.Provider>
  );
}

/** The current value (or `low – high` for a range). */
function SliderOutput({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode | ((values: { state: { values: number[]; getThumbValueLabel: (i: number) => string } }) => React.ReactNode);
}) {
  const slider = useSlider();
  const label = slider.values.map(slider.format).join(' – ');
  const content =
    children === undefined
      ? label
      : resolveChildren(children, { state: { values: slider.values, getThumbValueLabel: (i) => slider.format(slider.values[i]) } });
  return <span className={cn('text-sm font-medium text-foreground', className)}>{content}</span>;
}

function SliderTrack({ className, children, ...props }: React.ComponentProps<'div'>) {
  const slider = useSlider();
  const active = React.useRef(0);
  const valueAt = (x: number) => {
    const usable = Math.max(1, slider.trackWidth - THUMB_WIDTH);
    const r = Math.min(1, Math.max(0, (x - THUMB_WIDTH / 2) / usable));
    return slider.min + r * (slider.max - slider.min);
  };
  return (
    <div
      // touch-none keeps the drag from the scroll view around it, as on the web.
      className={cn('relative h-5 w-full touch-none rounded-xl bg-default', className)}
      onLayoutChanged={(event: any) => {
        const width = event.object.getActualSize().width;
        if (width && width !== slider.trackWidth) slider.setTrackWidth(width);
      }}
      onTouch={(event: any) => {
        if (slider.isDisabled) return;
        const x = event.getX();
        if (event.action === 'down') {
          // The nearest thumb moves.
          let best = 0;
          slider.values.forEach((v, i) => {
            if (Math.abs(slider.centerOf(v) - x) < Math.abs(slider.centerOf(slider.values[best]) - x)) best = i;
          });
          active.current = best;
        }
        if (event.action === 'up' || event.action === 'cancel') {
          slider.end();
          return;
        }
        slider.update(active.current, valueAt(x));
      }}
      {...props}
    >
      {children}
    </div>
  );
}

/** The accent bar: from the start to the thumb, or between a range's thumbs. */
function SliderFill({ className, style }: { className?: string; style?: React.CSSProperties }) {
  const slider = useSlider();
  if (!slider.trackWidth) return null;
  const range = slider.values.length > 1;
  const left = range ? slider.centerOf(slider.values[0]) : 0;
  const right = slider.centerOf(slider.values[slider.values.length - 1]);
  return (
    <div
      className={cn('absolute top-0 bottom-0 bg-accent', range ? '' : 'rounded-l-xl', className)}
      style={{ left, width: Math.max(0, right - left), ...style }}
    />
  );
}

function SliderThumb({ index = 0, className, children }: { index?: number; className?: string; children?: React.ReactNode; isDisabled?: boolean; name?: string }) {
  const slider = useSlider();
  if (!slider.trackWidth || index >= slider.values.length) return null;
  const center = slider.centerOf(slider.values[index]);
  return (
    <div
      className={cn('absolute top-0 flex h-5 items-center justify-center rounded-xl bg-accent', className)}
      style={{ left: center - THUMB_WIDTH / 2, width: THUMB_WIDTH }}
    >
      {children ?? <div className="h-4 w-6 rounded-lg bg-accent-foreground" />}
    </div>
  );
}

/** A dot at each step (when there are at most 50). */
function SliderSteps({ className }: { className?: string }) {
  const slider = useSlider();
  const count = Math.round((slider.max - slider.min) / slider.step);
  if (!slider.trackWidth || count > 50) return null;
  return (
    <>
      {Array.from({ length: count + 1 }, (_, i) => {
        const v = slider.min + i * slider.step;
        const filled = slider.values.length > 1 ? v >= slider.values[0] && v <= slider.values[slider.values.length - 1] : v <= slider.values[0];
        return (
          <div
            key={i}
            className={cn('absolute top-[8.5] size-[3] rounded-full', filled ? 'bg-accent-foreground/25' : 'bg-muted/25', className)}
            style={{ left: slider.centerOf(v) - 1.5 }}
          />
        );
      })}
    </>
  );
}

function SliderMarks({ className, children }: { className?: string; children?: React.ReactNode }) {
  return <div className={cn('relative h-5 w-full', className)}>{children}</div>;
}

/** A label under the track at `value`. */
function SliderMark({ value, className, children }: { value: number; className?: string; children?: React.ReactNode }) {
  const slider = useSlider();
  if (!slider.trackWidth) return null;
  const selected = slider.values.includes(value);
  return (
    <span
      className={cn('absolute top-0 w-12 text-center text-xs', selected ? 'text-foreground' : 'text-muted', className)}
      style={{ left: slider.centerOf(value) - 24 }}
    >
      {children ?? slider.format(value)}
    </span>
  );
}

export const Slider = Object.assign(SliderRoot, {
  Root: SliderRoot,
  Output: SliderOutput,
  Track: SliderTrack,
  Fill: SliderFill,
  Thumb: SliderThumb,
  Steps: SliderSteps,
  Marks: SliderMarks,
  Mark: SliderMark,
});
