import * as React from 'react';
import { cn } from '../lib/cn.ts';
import { isApplePlatform } from '../lib/keyboard.ts';

export interface ShortcutHintProps {
  /** The letter pressed with ⌘ (Apple's systems) or Ctrl. */
  letter: string;
  className?: string;
}

/**
 * The keyboard shortcut of a control, beside its label: ⌘K, or Ctrl K. Hidden from assistive
 * technologies (the control names it with `aria-keyshortcuts`) and on small screens.
 */
export function ShortcutHint({ letter, className }: ShortcutHintProps) {
  const [apple] = React.useState(isApplePlatform);
  return (
    <kbd
      aria-hidden
      data-slot="shortcut-hint"
      className={cn(
        'pointer-events-none hidden h-5 select-none items-center gap-0.5 rounded-sm border bg-card px-1.5 font-medium font-sans text-muted-foreground text-xs sm:inline-flex',
        className,
      )}
    >
      {apple ? '⌘' : 'Ctrl'}
      <span>{letter.toUpperCase()}</span>
    </kbd>
  );
}
