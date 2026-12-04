import * as React from 'react';
import type { View } from '@nativescript/core';
import { cn } from '@/lib/utils';
import { FieldContext, PressResponder, renderText, resolveChildren, useControlledState, useField, useFieldVariant } from './internal/context';
import { ChevronIcon } from './internal/icons';
import {
  CalendarDate,
  MONTH_NAMES,
  WEEKDAY_NAMES,
  isSameDay,
  isSameMonth,
  startOfMonth,
  today,
  type DateValue,
} from './internal/date';
import { FloatingPanel, useOverlayState, type OverlayState } from './overlays';
import { inputGroupVariants } from './input';
import type { Placement } from './internal/overlay';

// Dates are CalendarDates from ./internal/date; month and weekday names are English.

const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;

type CalendarState = {
  value: DateValue | null;
  select: (date: DateValue) => void;
  /** The first of the visible month. */
  visible: DateValue;
  setVisible: (date: DateValue) => void;
  firstDayOfWeek: number;
  isDisabled: boolean;
  isReadOnly: boolean;
  isInvalid: boolean;
  isUnavailable: (date: DateValue) => boolean;
  isOutOfRange: (date: DateValue) => boolean;
  yearPickerOpen: boolean;
  setYearPickerOpen: (open: boolean) => void;
};

const CalendarContext = React.createContext<CalendarState | null>(null);

function useCalendar() {
  const context = React.useContext(CalendarContext);
  if (!context) throw new Error('Calendar parts must be inside <Calendar>.');
  return context;
}

/** What a DatePicker tells the Calendar in its popover. */
const CalendarOverride = React.createContext<{ value: DateValue | null; onChange: (date: DateValue) => void } | null>(null);

export type CalendarProps = Omit<React.ComponentProps<'div'>, 'onChange' | 'defaultValue' | 'children'> & {
  value?: DateValue | null;
  defaultValue?: DateValue | null;
  onChange?: (value: DateValue) => void;
  focusedValue?: DateValue;
  defaultFocusedValue?: DateValue;
  onFocusChange?: (value: DateValue) => void;
  minValue?: DateValue;
  maxValue?: DateValue;
  isDateUnavailable?: (date: DateValue) => boolean;
  firstDayOfWeek?: (typeof DAY_KEYS)[number];
  isDisabled?: boolean;
  isReadOnly?: boolean;
  isInvalid?: boolean;
  isYearPickerOpen?: boolean;
  defaultYearPickerOpen?: boolean;
  onYearPickerOpenChange?: (isOpen: boolean) => void;
  children?: React.ReactNode;
};

function CalendarRoot({
  value: valueProp,
  defaultValue = null,
  onChange,
  focusedValue,
  defaultFocusedValue,
  onFocusChange,
  minValue,
  maxValue,
  isDateUnavailable,
  firstDayOfWeek = 'sun',
  isDisabled = false,
  isReadOnly = false,
  isInvalid = false,
  isYearPickerOpen,
  defaultYearPickerOpen = false,
  onYearPickerOpenChange,
  className,
  children,
  ...props
}: CalendarProps) {
  const override = React.useContext(CalendarOverride);
  const [value, setValue] = useControlledState<DateValue | null>(
    override ? override.value : valueProp,
    defaultValue,
    (next) => next && (override?.onChange ?? onChange)?.(next),
  );
  const [visible, setVisible] = useControlledState<DateValue>(
    focusedValue && startOfMonth(focusedValue),
    startOfMonth(defaultFocusedValue ?? value ?? today()),
    onFocusChange,
  );
  const [yearPickerOpen, setYearPickerOpen] = useControlledState(isYearPickerOpen, defaultYearPickerOpen, onYearPickerOpenChange);
  const isOutOfRange = (date: DateValue) => (!!minValue && date.compare(minValue) < 0) || (!!maxValue && date.compare(maxValue) > 0);
  return (
    <CalendarContext.Provider
      value={{
        value,
        select: (date) => {
          if (isDisabled || isReadOnly) return;
          setValue(date);
          if (!isSameMonth(date, visible)) setVisible(startOfMonth(date));
        },
        visible,
        setVisible,
        firstDayOfWeek: DAY_KEYS.indexOf(firstDayOfWeek),
        isDisabled,
        isReadOnly,
        isInvalid,
        isUnavailable: (date) => !!isDateUnavailable?.(date),
        isOutOfRange,
        yearPickerOpen,
        setYearPickerOpen,
      }}
    >
      <div className={cn('relative flex w-63 flex-col', isDisabled && 'opacity-50', className)} {...props}>
        {children ?? <DefaultCalendarLayout />}
      </div>
    </CalendarContext.Provider>
  );
}

function DefaultCalendarLayout() {
  return (
    <>
      <CalendarHeader>
        <CalendarYearPickerTrigger />
        <CalendarNavButton slot="previous" />
        <CalendarNavButton slot="next" />
      </CalendarHeader>
      <CalendarGrid>
        <CalendarGridHeader>{(day) => <CalendarHeaderCell>{day}</CalendarHeaderCell>}</CalendarGridHeader>
        <CalendarGridBody>{(date) => <CalendarCell date={date} />}</CalendarGridBody>
      </CalendarGrid>
      <CalendarYearPickerGrid />
    </>
  );
}

function CalendarHeader({ className, children }: { className?: string; children?: React.ReactNode }) {
  return <div className={cn('flex flex-row items-center justify-between gap-1 px-0.5 pb-4', className)}>{children}</div>;
}

function headingText(visible: DateValue, offset = 0) {
  const month = visible.add({ months: offset });
  return `${MONTH_NAMES[month.month - 1]} ${month.year}`;
}

function CalendarHeading({ offset, className }: { offset?: { months?: number }; className?: string }) {
  const calendar = useCalendar();
  return <span className={cn('flex-1 text-sm font-medium text-foreground', className)}>{headingText(calendar.visible, offset?.months)}</span>;
}

function CalendarNavButton({ slot, className, children }: { slot: 'previous' | 'next'; className?: string; children?: React.ReactNode }) {
  const calendar = useCalendar();
  if (calendar.yearPickerOpen) return <div className="size-6" />;
  return (
    <div
      className={cn('flex size-6 items-center justify-center rounded-2xl hover:bg-default active:bg-default', className)}
      isEnabled={!calendar.isDisabled}
      onClick={() => calendar.setVisible(calendar.visible.add({ months: slot === 'next' ? 1 : -1 }))}
    >
      {children ?? <ChevronIcon direction={slot === 'next' ? 'right' : 'left'} className="border-accent-soft-foreground" />}
    </div>
  );
}

function CalendarGrid({ offset, className, children }: { offset?: { months?: number }; className?: string; children?: React.ReactNode }) {
  const calendar = useCalendar();
  if (calendar.yearPickerOpen) return null;
  return (
    <GridOffset.Provider value={offset?.months ?? 0}>
      <div role="grid" className={cn('flex w-full flex-col', className)}>
        {children}
      </div>
    </GridOffset.Provider>
  );
}

const GridOffset = React.createContext(0);

function CalendarGridHeader({ className, children }: { className?: string; children: (day: string) => React.ReactNode }) {
  const calendar = useCalendar();
  const days = Array.from({ length: 7 }, (_, i) => WEEKDAY_NAMES[(i + calendar.firstDayOfWeek) % 7].slice(0, 2));
  return (
    <div className={cn('flex flex-row', className)}>
      {days.map((day) => (
        <React.Fragment key={day}>{children(day)}</React.Fragment>
      ))}
    </div>
  );
}

function CalendarHeaderCell({ className, children }: { className?: string; children?: React.ReactNode }) {
  return <div className={cn('flex flex-1 basis-0 items-center pb-2', className)}>{renderText(children, 'text-center text-xs font-medium text-muted')}</div>;
}

function CalendarGridBody({ className, children }: { className?: string; children: (date: DateValue) => React.ReactNode }) {
  const calendar = useCalendar();
  const offset = React.useContext(GridOffset);
  const month = calendar.visible.add({ months: offset });
  const lead = (month.dayOfWeek - calendar.firstDayOfWeek + 7) % 7;
  const start = month.subtract({ days: lead });
  const daysInMonth = month.add({ months: 1 }).subtract({ days: 1 }).day;
  const weeks = Math.ceil((lead + daysInMonth) / 7);
  return (
    <MonthContext.Provider value={month}>
      <div className={cn('mt-1 flex flex-col gap-0.5', className)}>
        {Array.from({ length: weeks }, (_, week) => (
          <div key={week} className="flex flex-row">
            {Array.from({ length: 7 }, (_, day) => {
              const date = start.add({ days: week * 7 + day });
              return (
                <div key={date.toString()} className="flex flex-1 basis-0 items-center justify-center">
                  {children(date)}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </MonthContext.Provider>
  );
}

const MonthContext = React.createContext<DateValue | null>(null);

type CellRenderProps = { formattedDate: string; isSelected: boolean; isToday: boolean; isOutsideMonth: boolean; isUnavailable: boolean; isDisabled: boolean };

function CalendarCell({ date, className, children }: { date: DateValue; className?: string; children?: React.ReactNode | ((values: CellRenderProps) => React.ReactNode) }) {
  const calendar = useCalendar();
  const month = React.useContext(MonthContext) ?? calendar.visible;
  const isSelected = isSameDay(date, calendar.value);
  const isToday = isSameDay(date, today());
  const isOutsideMonth = !isSameMonth(date, month);
  const isUnavailable = calendar.isUnavailable(date);
  const isDisabled = calendar.isDisabled || calendar.isOutOfRange(date);
  const values = { formattedDate: String(date.day), isSelected, isToday, isOutsideMonth, isUnavailable, isDisabled };
  const content = resolveChildren(children, values);
  return (
    <div
      role="gridcell"
      className={cn(
        'relative flex size-9 items-center justify-center rounded-3xl',
        isSelected ? (isOutsideMonth ? 'bg-default' : 'bg-accent') : isToday ? 'bg-accent-soft' : 'active:bg-default',
        isOutsideMonth && !isSelected && 'opacity-50',
        (isUnavailable || (isDisabled && !isOutsideMonth)) && 'opacity-40',
        className,
      )}
      isEnabled={!isDisabled && !isUnavailable && !calendar.isReadOnly}
      onClick={() => !isDisabled && !isUnavailable && calendar.select(date)}
    >
      {content === undefined || content === null ? (
        <span
          className={cn(
            'text-center text-sm font-medium',
            isSelected && !isOutsideMonth
              ? 'text-accent-foreground'
              : isToday
                ? 'text-accent-soft-foreground'
                : isOutsideMonth
                  ? 'text-muted'
                  : 'text-foreground',
            isUnavailable && 'line-through',
          )}
        >
          {date.day}
        </span>
      ) : (
        renderText(content, 'text-center text-sm font-medium text-foreground')
      )}
    </div>
  );
}

function CalendarCellIndicator({ className }: { className?: string }) {
  return <div className={cn('absolute bottom-1 size-[3] rounded-xs bg-muted', className)} />;
}

/* Year picker */

function CalendarYearPickerTrigger({ className, children }: { className?: string; children?: React.ReactNode }) {
  const calendar = useCalendar();
  return (
    <div
      className={cn('flex flex-1 flex-row items-center gap-1 self-start rounded-xl py-0.5', className)}
      onClick={() => calendar.setYearPickerOpen(!calendar.yearPickerOpen)}
    >
      {children ?? (
        <>
          <CalendarYearPickerTriggerHeading />
          <CalendarYearPickerTriggerIndicator />
        </>
      )}
    </div>
  );
}

function CalendarYearPickerTriggerHeading({ className }: { className?: string; offset?: { months?: number } }) {
  const calendar = useCalendar();
  return <span className={cn('text-sm font-medium text-foreground', className)}>{headingText(calendar.visible)}</span>;
}

function CalendarYearPickerTriggerIndicator({ className }: { className?: string }) {
  const calendar = useCalendar();
  return <ChevronIcon direction={calendar.yearPickerOpen ? 'up' : 'down'} boxClassName={className} className="border-foreground" />;
}

function CalendarYearPickerGrid({ visibleYears = 20, className, children }: { visibleYears?: number; className?: string; children?: React.ReactNode }) {
  const calendar = useCalendar();
  if (!calendar.yearPickerOpen) return null;
  const year = calendar.visible.year;
  const first = year - Math.floor(visibleYears / 2);
  const years = Array.from({ length: visibleYears }, (_, i) => first + i);
  return (
    <scroll className={cn('max-h-64', className)}>
      <div className="flex flex-row flex-wrap">
        {children ?? years.map((y) => <CalendarYearPickerCell key={y} year={y} />)}
      </div>
    </scroll>
  );
}

function CalendarYearPickerCell({ year, className }: { year: number; className?: string }) {
  const calendar = useCalendar();
  const isSelected = year === calendar.visible.year;
  return (
    <div
      className={cn('flex h-9 w-1/4 items-center justify-center rounded-3xl', isSelected ? 'bg-accent' : 'active:bg-default', className)}
      onClick={() => {
        calendar.setVisible(new CalendarDate(year, calendar.visible.month, 1));
        calendar.setYearPickerOpen(false);
      }}
    >
      <span className={cn('text-center text-sm font-medium', isSelected ? 'text-accent-foreground' : 'text-foreground')}>{year}</span>
    </div>
  );
}

export const Calendar = Object.assign(CalendarRoot, {
  Root: CalendarRoot,
  Header: CalendarHeader,
  Heading: CalendarHeading,
  NavButton: CalendarNavButton,
  Grid: CalendarGrid,
  GridHeader: CalendarGridHeader,
  GridBody: CalendarGridBody,
  HeaderCell: CalendarHeaderCell,
  Cell: CalendarCell,
  CellIndicator: CalendarCellIndicator,
  YearPickerTrigger: CalendarYearPickerTrigger,
  YearPickerTriggerHeading: CalendarYearPickerTriggerHeading,
  YearPickerTriggerIndicator: CalendarYearPickerTriggerIndicator,
  YearPickerGrid: CalendarYearPickerGrid,
  YearPickerCell: CalendarYearPickerCell,
});

/* -------------------------------------------------------------------------------------------------
 * DateField / DatePicker
 *
 * Segments are shown, not typed into; pressing a DatePicker's field opens the calendar.
 * -----------------------------------------------------------------------------------------------*/

type DateFieldState = { value: DateValue | null; placeholder: string; variant: 'primary' | 'secondary'; isInvalid: boolean; isDisabled: boolean };
const DateFieldContext = React.createContext<DateFieldState | null>(null);

type Segment = { type: 'month' | 'day' | 'year' | 'literal'; text: string; isPlaceholder: boolean };

function segmentsOf(value: DateValue | null): Segment[] {
  const pad = (n: number, w: number) => String(n).padStart(w, '0');
  return [
    { type: 'month', text: value ? pad(value.month, 2) : 'mm', isPlaceholder: !value },
    { type: 'literal', text: '/', isPlaceholder: !value },
    { type: 'day', text: value ? pad(value.day, 2) : 'dd', isPlaceholder: !value },
    { type: 'literal', text: '/', isPlaceholder: !value },
    { type: 'year', text: value ? pad(value.year, 4) : 'yyyy', isPlaceholder: !value },
  ];
}

function DateFieldRoot({
  value,
  defaultValue = null,
  isInvalid = false,
  isDisabled = false,
  isRequired,
  variant,
  className,
  children,
}: {
  value?: DateValue | null;
  defaultValue?: DateValue | null;
  onChange?: (value: DateValue | null) => void;
  isInvalid?: boolean;
  isDisabled?: boolean;
  isRequired?: boolean;
  variant?: 'primary' | 'secondary';
  className?: string;
  children?: React.ReactNode;
}) {
  const resolved = useFieldVariant(variant);
  return (
    <DateFieldContext.Provider value={{ value: value ?? defaultValue, placeholder: '', variant: resolved, isInvalid, isDisabled }}>
      <FieldContext.Provider value={{ isInvalid, isDisabled, isRequired, variant: resolved }}>
        <div className={cn('flex flex-col gap-1', className)}>{children}</div>
      </FieldContext.Provider>
    </DateFieldContext.Provider>
  );
}

function useDateField() {
  const picker = React.useContext(DatePickerContext);
  const field = React.useContext(DateFieldContext);
  const outer = useField();
  const variant = useFieldVariant();
  return (
    field ??
    (picker
      ? { value: picker.value, placeholder: '', variant, isInvalid: !!outer.isInvalid, isDisabled: !!outer.isDisabled }
      : { value: null, placeholder: '', variant, isInvalid: false, isDisabled: false })
  );
}

function DateFieldGroup({ className, children }: { className?: string; children?: React.ReactNode }) {
  const field = useDateField();
  const picker = React.useContext(DatePickerContext);
  const group = (
    <div
      ref={picker?.anchor as never}
      className={cn(
        inputGroupVariants({ variant: field.variant }).base(),
        'min-w-48',
        field.isInvalid ? 'border-danger' : picker?.state.isOpen ? 'border-focus' : 'border-transparent',
        field.isDisabled && 'opacity-50',
        className,
      )}
    >
      {children}
    </div>
  );
  if (!picker) return group;
  // The whole field opens the calendar, the Trigger in it included.
  return (
    <PressResponder onPress={() => !field.isDisabled && picker.state.toggle()} className="self-stretch">
      <InFieldGroup.Provider value={true}>{group}</InFieldGroup.Provider>
    </PressResponder>
  );
}

function DateFieldInput({ className, children }: { className?: string; children?: (segment: Segment) => React.ReactNode }) {
  const field = useDateField();
  const segments = segmentsOf(field.value);
  return (
    <div className={cn('flex h-9 flex-1 flex-row items-center px-3 phone:h-10', className)}>
      {segments.map((segment, index) => (
        <React.Fragment key={index}>{children ? children(segment) : <DateFieldSegment segment={segment} />}</React.Fragment>
      ))}
    </div>
  );
}

function DateFieldSegment({ segment, className }: { segment: Segment; className?: string }) {
  return (
    <span className={cn('text-sm', segment.isPlaceholder ? 'text-field-placeholder' : 'text-field-foreground', segment.type === 'literal' && 'px-0.5', className)}>
      {segment.text}
    </span>
  );
}

function DateFieldPrefix({ className, children }: { className?: string; children?: React.ReactNode }) {
  return <div className={cn('flex flex-row items-center pl-3', className)}>{children}</div>;
}

function DateFieldSuffix({ className, children }: { className?: string; children?: React.ReactNode }) {
  return <div className={cn('flex flex-row items-center pr-2', className)}>{children}</div>;
}

export const DateField = Object.assign(DateFieldRoot, {
  Root: DateFieldRoot,
  Group: DateFieldGroup,
  Input: DateFieldInput,
  Segment: DateFieldSegment,
  Prefix: DateFieldPrefix,
  Suffix: DateFieldSuffix,
});

type DatePickerState = { state: OverlayState; anchor: React.RefObject<View | null>; value: DateValue | null; setValue: (value: DateValue) => void };
const DatePickerContext = React.createContext<DatePickerState | null>(null);

function useDatePicker() {
  const context = React.useContext(DatePickerContext);
  if (!context) throw new Error('DatePicker parts must be inside <DatePicker>.');
  return context;
}

function DatePickerRoot({
  value: valueProp,
  defaultValue = null,
  onChange,
  isOpen,
  defaultOpen,
  onOpenChange,
  isDisabled = false,
  isInvalid = false,
  isRequired,
  className,
  children,
}: {
  value?: DateValue | null;
  defaultValue?: DateValue | null;
  onChange?: (value: DateValue | null) => void;
  isOpen?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  isDisabled?: boolean;
  isInvalid?: boolean;
  isRequired?: boolean;
  minValue?: DateValue;
  maxValue?: DateValue;
  name?: string;
  className?: string;
  children?: React.ReactNode | ((values: { isOpen: boolean }) => React.ReactNode);
}) {
  const state = useOverlayState({ isOpen, defaultOpen, onOpenChange });
  const anchor = React.useRef<View>(null);
  const [value, setValue] = useControlledState<DateValue | null>(valueProp, defaultValue, onChange);
  return (
    <DatePickerContext.Provider value={{ state, anchor, value, setValue }}>
      <FieldContext.Provider value={{ isInvalid, isDisabled, isRequired, activate: () => !isDisabled && state.open() }}>
        <div className={cn('flex flex-col gap-1 self-start', className)}>{resolveChildren(children, { isOpen: state.isOpen })}</div>
      </FieldContext.Provider>
    </DatePickerContext.Provider>
  );
}

/** Set inside a DatePicker's DateField.Group, which takes the press for the Trigger. */
const InFieldGroup = React.createContext(false);

function DatePickerTrigger({ className, children }: { className?: string; children?: React.ReactNode }) {
  const picker = useDatePicker();
  // A handler here too would toggle twice on iOS, where the group's also fires.
  const inGroup = React.useContext(InFieldGroup);
  return (
    <div
      className={cn('flex size-7 items-center justify-center rounded-xl active:bg-default', className)}
      onClick={inGroup ? undefined : () => picker.state.toggle()}
    >
      {children ?? <DatePickerTriggerIndicator />}
    </div>
  );
}

/** A small calendar glyph. */
function DatePickerTriggerIndicator({ className, children }: { className?: string; children?: React.ReactNode }) {
  if (children) return <>{children}</>;
  return (
    <div className={cn('flex h-3.5 w-4 flex-col overflow-hidden rounded-xs border-[length:1.5] border-muted', className)}>
      <div className="h-1 w-full bg-muted" />
    </div>
  );
}

function DatePickerPopover({ placement = 'bottom start', className, children }: { placement?: Placement; className?: string; children?: React.ReactNode }) {
  const picker = useDatePicker();
  if (!picker.state.isOpen) return null;
  return (
    <FloatingPanel anchor={picker.anchor} onClose={picker.state.close} placement={placement} offset={4} className={cn('p-3', className)}>
      <CalendarOverride.Provider
        value={{
          value: picker.value,
          onChange: (date) => {
            picker.setValue(date);
            picker.state.close();
          },
        }}
      >
        {children ?? <Calendar aria-label="Choose date" />}
      </CalendarOverride.Provider>
    </FloatingPanel>
  );
}

export const DatePicker = Object.assign(DatePickerRoot, {
  Root: DatePickerRoot,
  Trigger: DatePickerTrigger,
  TriggerIndicator: DatePickerTriggerIndicator,
  Popover: DatePickerPopover,
});
