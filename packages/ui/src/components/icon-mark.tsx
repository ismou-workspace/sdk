import type * as React from 'react';
import { cn } from '../lib/cn.ts';

export interface IconMarkProps {
  /** A Phosphor icon, or a `ColorDot` (a calendar, a label). */
  children: React.ReactNode;
  className?: string;
}

/**
 * The picture of something that has none of its own (a conversation, an event): its icon on a
 * quiet round tile, the size of a row's avatar (40px), so it lines up with avatars and file
 * icons in a list or the search's results.
 */
export function IconMark({ children, className }: IconMarkProps) {
  return (
    <span
      aria-hidden
      data-slot="icon-mark"
      className={cn(
        'flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground',
        "[&_svg:not([class*='size-'])]:size-5 *:data-[slot=color-dot]:size-3.5",
        className,
      )}
    >
      {children}
    </span>
  );
}
