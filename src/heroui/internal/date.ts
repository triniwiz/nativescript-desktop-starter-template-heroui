// The part of @internationalized/date Calendar uses, without Intl (missing on Windows).

export type DateDuration = { years?: number; months?: number; weeks?: number; days?: number };

export class CalendarDate {
  readonly year: number;
  readonly month: number;
  readonly day: number;

  constructor(year: number, month: number, day: number) {
    // Normalized through Date, so `new CalendarDate(2025, 13, 1)` is 2026-01-01.
    const d = new Date(year, month - 1, day);
    this.year = d.getFullYear();
    this.month = d.getMonth() + 1;
    this.day = d.getDate();
  }

  add({ years = 0, months = 0, weeks = 0, days = 0 }: DateDuration): CalendarDate {
    if (years || months) {
      // Clamp the day, as @internationalized/date does: Jan 31 + 1 month is Feb 28.
      const first = new Date(this.year + years, this.month - 1 + months, 1);
      const last = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
      return new CalendarDate(first.getFullYear(), first.getMonth() + 1, Math.min(this.day, last)).add({ weeks, days });
    }
    return new CalendarDate(this.year, this.month, this.day + weeks * 7 + days);
  }

  subtract({ years = 0, months = 0, weeks = 0, days = 0 }: DateDuration): CalendarDate {
    return this.add({ years: -years, months: -months, weeks: -weeks, days: -days });
  }

  set(fields: { year?: number; month?: number; day?: number }) {
    return new CalendarDate(fields.year ?? this.year, fields.month ?? this.month, fields.day ?? this.day);
  }

  /** Negative when this is earlier than `other`. */
  compare(other: CalendarDate) {
    return this.year - other.year || this.month - other.month || this.day - other.day;
  }

  /** 0 = Sunday. */
  get dayOfWeek() {
    return this.toDate().getDay();
  }

  toDate(_timeZone?: string) {
    return new Date(this.year, this.month - 1, this.day);
  }

  toString() {
    const pad = (n: number, w = 2) => String(n).padStart(w, '0');
    return `${pad(this.year, 4)}-${pad(this.month)}-${pad(this.day)}`;
  }
}

export type DateValue = CalendarDate;

/** `'2025-02-03'` → a CalendarDate. */
export function parseDate(value: string) {
  const [year, month, day] = value.split('T')[0].split('-').map(Number);
  return new CalendarDate(year, month, day);
}

export function fromDate(date: Date, _timeZone?: string) {
  return new CalendarDate(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

export function getLocalTimeZone() {
  return 'local';
}

export function today(_timeZone?: string) {
  return fromDate(new Date());
}

export function isSameDay(a: CalendarDate | null | undefined, b: CalendarDate | null | undefined) {
  return !!a && !!b && a.compare(b) === 0;
}

export function isSameMonth(a: CalendarDate, b: CalendarDate) {
  return a.year === b.year && a.month === b.month;
}

export function startOfMonth(date: CalendarDate) {
  return date.set({ day: 1 });
}

export function endOfMonth(date: CalendarDate) {
  return startOfMonth(date).add({ months: 1 }).subtract({ days: 1 });
}

// Spelled out: toLocaleString throws on NativeScript for Windows.
export const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
