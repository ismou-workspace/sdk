import type * as React from 'react';
import { cn } from '../lib/cn.ts';
import { MARK_TILE_CLASS_NAME } from './letter-mark.tsx';

export interface IconMarkProps {
  /** A Phosphor icon, or a `ColorDot` (a calendar, a label). */
  children: React.ReactNode;
  /**
   * `round` (the default) beside avatars; `tile` among `LetterMark`s, on their square tile with
   * their corners.
   */
  shape?: 'round' | 'tile';
  /**
   * `muted` (the default): quiet grey. `primary`: the icon in the app's colour on its pale tint,
   * outlined in it, so things without a picture of their own still carry colour in a list of
   * pictures (a password manager's cards among its sites' icons).
   */
  tone?: 'muted' | 'primary';
  className?: string;
}

const TONES = {
  muted: 'bg-muted text-muted-foreground',
  primary: 'border border-primary bg-primary/10 text-primary',
} as const;

/**
 * The picture of something that has none of its own (a conversation, an event): its icon on a
 * quiet round tile, the size of a row's avatar (40px), so it lines up with avatars and file
 * icons in a list or the search's results.
 */
export function IconMark({ children, shape = 'round', tone = 'muted', className }: IconMarkProps) {
  return (
    <span
      aria-hidden
      data-slot="icon-mark"
      className={cn(
        'flex size-10 shrink-0 items-center justify-center',
        shape === 'round' ? 'rounded-full' : MARK_TILE_CLASS_NAME,
        TONES[tone],
        "[&_svg:not([class*='size-'])]:size-5 *:data-[slot=color-dot]:size-3.5",
        className,
      )}
    >
      {children}
    </span>
  );
}
