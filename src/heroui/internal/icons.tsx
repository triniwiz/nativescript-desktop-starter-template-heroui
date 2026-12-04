import * as React from 'react';
import { cn } from '@/lib/utils';

// Chevrons and search are drawn with borders (`border-*`), the rest are text glyphs (`text-*`).

const CHEVRON_ROTATION = { down: 45, up: -135, right: -45, left: 135 } as const;
// Nudges the rotated box so the chevron's visual center sits in the middle.
const CHEVRON_NUDGE = { down: [0, -2], up: [0, 2], right: [-2, 0], left: [2, 0] } as const;

export type ChevronDirection = keyof typeof CHEVRON_ROTATION;

/** A chevron in a 16dp box. `className` styles the stroke: `border-muted`, `size-[6]`, ... */
export function ChevronIcon({
  direction = 'down',
  className,
  boxClassName,
}: {
  direction?: ChevronDirection;
  className?: string;
  boxClassName?: string;
}) {
  const [x, y] = CHEVRON_NUDGE[direction];
  return (
    <div className={cn('flex size-4 shrink-0 items-center justify-center', boxClassName)}>
      <div
        // Joined, not cn(): tailwind-merge would read the bare widths as colors and drop them.
        className={`size-[7] border-r-[length:1.5] border-b-[length:1.5] ${className ?? 'border-muted'}`}
        rotate={CHEVRON_ROTATION[direction]}
        translateX={x}
        translateY={y}
      />
    </div>
  );
}

/** A magnifying glass in a 16dp box. `className` colors it (`border-muted`, `bg-muted`). */
export function SearchIcon({ className, color = 'muted' }: { className?: string; color?: 'muted' | 'foreground' }) {
  const border = color === 'muted' ? 'border-field-placeholder' : 'border-foreground';
  const fill = color === 'muted' ? 'bg-field-placeholder' : 'bg-foreground';
  return (
    <div className={cn('relative size-4 shrink-0', className)}>
      <div className={`absolute top-[1] left-[1] size-[10] rounded-full border-[length:1.5] ${border}`} />
      <div className={cn('absolute top-[9] left-[11] h-[6] w-[1.5] rounded-full', fill)} rotate={-45} />
    </div>
  );
}

/** A text glyph, centered in a box. */
export function Glyph({ children, className }: { children: string; className?: string }) {
  return <span className={cn('text-center text-sm', className)}>{children}</span>;
}

export const GLYPHS = {
  check: '✓',
  close: '✕',
  plus: '+',
  minus: '−',
  dot: '•',
  ellipsis: '…',
  external: '↗',
} as const;

export type Status = 'default' | 'accent' | 'success' | 'warning' | 'danger';

const STATUS_GLYPH: Record<Status, string> = {
  default: 'i',
  accent: 'i',
  success: '✓',
  warning: '!',
  danger: '!',
};

const STATUS_COLOR: Record<Status, { border: string; text: string }> = {
  default: { border: 'border-foreground', text: 'text-foreground' },
  accent: { border: 'border-accent-soft-foreground', text: 'text-accent-soft-foreground' },
  success: { border: 'border-success-soft-foreground', text: 'text-success-soft-foreground' },
  warning: { border: 'border-warning-soft-foreground', text: 'text-warning-soft-foreground' },
  danger: { border: 'border-danger-soft-foreground', text: 'text-danger-soft-foreground' },
};

/** Alert and Toast's default indicator: a ringed glyph in the status color. */
export function StatusIcon({ status = 'default', className }: { status?: Status; className?: string }) {
  const color = STATUS_COLOR[status];
  return (
    <div
      className={`flex size-[18] shrink-0 items-center justify-center rounded-full border-[length:1.5] ${color.border} ${className ?? ''}`}
    >
      <span className={`text-center text-[length:11] font-bold ${color.text}`}>{STATUS_GLYPH[status]}</span>
    </div>
  );
}
