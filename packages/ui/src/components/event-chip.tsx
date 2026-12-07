import type * as React from 'react';
import type { PaletteColor } from '../brand/app-brands.ts';
import { cn } from '../lib/cn.ts';

const TONES: Readonly<Record<PaletteColor, string>> = {
  blue: 'bg-blue-soft text-blue-foreground before:bg-blue',
  cyan: 'bg-cyan-soft text-cyan-foreground before:bg-cyan',
  green: 'bg-green-soft text-green-foreground before:bg-green',
  violet: 'bg-violet-soft text-violet-foreground before:bg-violet',
  pink: 'bg-pink-soft text-pink-foreground before:bg-pink',
  yellow: 'bg-yellow-soft text-yellow-foreground before:bg-yellow',
  orange: 'bg-orange-soft text-orange-foreground before:bg-orange',
  red: 'bg-red-soft text-red-foreground before:bg-red',
};

export interface EventChipProps extends Omit<React.ComponentProps<'button'>, 'title'> {
  /** The colour of its calendar. */
  color: PaletteColor;
  title: React.ReactNode;
  /** A short line with it: its time, its place. */
  meta?: React.ReactNode;
  /**
   * - `line` (default): one line, in a day of a month, or in an all-day row;
   * - `block`: fills the box a time grid gives it, the title over its time.
   */
  variant?: 'line' | 'block';
}

/**
 * An event in a calendar view: a tinted chip of its calendar's colour, marked with that colour:
 * a dot before a line, a rounded bar inside a block.
 */
export function EventChip({
  color,
  title,
  meta,
  variant = 'line',
  className,
  ...props
}: EventChipProps) {
  return (
    <button
      type="button"
      data-slot="event-chip"
      data-variant={variant}
      className={cn(
        'relative flex min-w-0 overflow-hidden text-left text-xs outline-none transition-[filter] before:rounded-full hover:brightness-95 focus-ring',
        TONES[color],
        variant === 'line'
          ? 'h-5 w-full shrink-0 items-center gap-1.5 rounded-md px-2 before:size-1.5 before:shrink-0'
          : 'size-full flex-col gap-0.5 rounded-lg py-1 pr-1 pl-4 shadow-xs ring-1 ring-panel before:absolute before:inset-y-2 before:left-1.5 before:w-1',
        className,
      )}
      {...props}
    >
      <span className="truncate font-medium">{title}</span>
      {meta && <span className="truncate opacity-80">{meta}</span>}
    </button>
  );
}
