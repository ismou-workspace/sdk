import type { Tint } from '@ismou-workspace/contracts';
import { cn } from '../lib/cn.ts';

/** The colours a dot takes: a tint, or the pink of the platform's marks. */
export type DotTint = Tint | 'pink';

export interface DotProps {
  /** The tint it takes; the page's by default. */
  tint?: DotTint;
  /** 12, or 8 where it only says an answer waits. */
  size?: 8 | 12;
  /** What it says; nothing when it is said in words beside it. */
  label?: string;
  className?: string;
}

/** A dot of colour: never the only sign of what it says. */
export function Dot({ tint, size = 12, label, className }: DotProps) {
  return (
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: the role comes with the label.
    <span
      data-free-corners
      data-tint={tint}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn(
        'inline-block shrink-0 rounded-full bg-tint',
        size === 8 ? 'size-2' : 'size-3',
        className,
      )}
    />
  );
}
