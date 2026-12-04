import * as React from 'react';
import type { View } from '@nativescript/core';
import { useTheme } from '@/lib/theme';

/** A `var(--token)` read off `view` (SVG markup can't use CSS variables). Other values pass through. */
export function resolveColor(view: View, value: string): string {
  const match = /^var\((--[\w-]+)\)$/.exec(value.trim());
  if (!match) return value;
  return ((view.style as any).getCssVariable?.(match[1]) as string | undefined)?.trim() || value;
}

/** `colors` (`var(--token)` allowed) as literal values, re-read when the theme changes. */
export function useResolvedColors<T extends Record<string, string>>(ref: React.RefObject<View | null>, colors: T, fallback: string) {
  const { appearance } = useTheme();
  const key = JSON.stringify(colors);
  const [resolved, setResolved] = React.useState<Record<keyof T, string>>(
    () => Object.fromEntries(Object.keys(colors).map((k) => [k, fallback])) as Record<keyof T, string>,
  );
  React.useEffect(() => {
    // After the view has its styles (and the theme class has been swapped).
    const timer = setTimeout(() => {
      const view = ref.current;
      if (!view) return;
      setResolved(Object.fromEntries(Object.entries(colors).map(([k, c]) => [k, resolveColor(view, c)])) as Record<keyof T, string>);
    }, 0);
    return () => clearTimeout(timer);
  }, [appearance, key]);
  return resolved;
}
