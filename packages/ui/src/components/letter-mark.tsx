import { CheckIcon } from '@phosphor-icons/react';
import { cn } from '../lib/cn.ts';

export interface LetterMarkProps {
  /** Who or what it stands for: its first letter shows. */
  name: string;
  /**
   * It picks its row (a mail's, in a `RowLead`): a checkbox of its own, apart from opening the
   * row. Hovered or focused, a check takes the letter's place; picked, a white check on the
   * primary colour.
   */
  onCheckedChange?: (checked: boolean) => void;
  /** Picked, with `onCheckedChange`. */
  checked?: boolean;
  /** Accessible name of the pick, with `onCheckedChange`: "Select Invoice". */
  label?: string;
  className?: string;
}

/** The first letter of a name, or `?` when it has none: a letter or a digit, upper case. */
export function initialOf(name: string): string {
  const letter = Array.from(name.trim()).find((character) => /[\p{L}\p{N}]/u.test(character));
  return letter ? letter.toLocaleUpperCase() : '?';
}

/** Its tile: corners concentric with the row's (`rounded-lg` less the row's 10px padding). */
const TILE =
  'flex size-10 shrink-0 select-none items-center justify-center rounded-[calc(var(--radius-lg)-var(--spacing)*2.5)] border border-current bg-muted font-medium text-base text-muted-foreground';

/**
 * The picture of someone known only by a name or an address (a mail's sender): its first letter
 * on a quiet square tile outlined in the letter's colour, the size of a row's avatar (40px). With
 * `onCheckedChange`, it also picks its row.
 */
export function LetterMark({
  name,
  onCheckedChange,
  checked = false,
  label,
  className,
}: LetterMarkProps) {
  if (!onCheckedChange) {
    return (
      <span aria-hidden data-slot="letter-mark" className={cn(TILE, className)}>
        {initialOf(name)}
      </span>
    );
  }
  return (
    <button
      type="button"
      aria-pressed={checked}
      aria-label={label}
      data-slot="letter-mark"
      data-checked={checked || undefined}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        TILE,
        'group/mark cursor-pointer outline-none transition-colors focus-ring',
        'data-checked:border-transparent data-checked:bg-primary data-checked:text-primary-foreground',
        className,
      )}
    >
      <span
        aria-hidden
        className="group-hover/mark:hidden group-focus-visible/mark:hidden group-data-checked/mark:hidden"
      >
        {initialOf(name)}
      </span>
      <CheckIcon
        aria-hidden
        weight="bold"
        className="hidden size-5 group-hover/mark:block group-focus-visible/mark:block group-data-checked/mark:block"
      />
    </button>
  );
}
