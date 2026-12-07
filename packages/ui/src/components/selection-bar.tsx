import { useSharedMessages } from '@ismou-workspace/translations/react';
import { XIcon } from '@phosphor-icons/react';
import type * as React from 'react';
import { cn } from '../lib/cn.ts';
import { Button } from './button.tsx';

export interface SelectionBarProps {
  /** How many entities are picked; the bar shows from one. */
  count: number;
  /** What they are, e.g. `3 items selected`. */
  label: React.ReactNode;
  /** Unpicks them all (also on Escape, handled by the list). */
  onClear: () => void;
  /** The actions on all of them: `Button`s (`variant="ghost" size="sm"`) or menus. */
  children?: React.ReactNode;
  className?: string;
}

/**
 * The actions on the entities picked in a list (move, download, delete): floats at the bottom of
 * the list's panel, like the `Fab`, while some are picked.
 */
export function SelectionBar({ count, label, onClear, children, className }: SelectionBarProps) {
  const t = useSharedMessages().ui.selectionBar;
  if (count === 0) return null;
  return (
    <div
      role="toolbar"
      aria-label={t.label}
      data-slot="selection-bar"
      className={cn(
        'fade-in-0 slide-in-from-bottom-2 absolute bottom-(--frame-floor) left-1/2 z-30 flex max-w-11/12 -translate-x-1/2 animate-in items-center gap-1 rounded-xl border bg-popover p-1.5 text-popover-foreground shadow-lg duration-150',
        className,
      )}
    >
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t.clear}
        title={t.clear}
        className="text-muted-foreground"
        onClick={onClear}
      >
        <XIcon />
      </Button>
      <span aria-live="polite" className="whitespace-nowrap pr-2 font-medium text-sm tabular-nums">
        {label}
      </span>
      {children && <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-border" />}
      <div className="flex min-w-0 items-center gap-1 overflow-x-auto">{children}</div>
    </div>
  );
}
