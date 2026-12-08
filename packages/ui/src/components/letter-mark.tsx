import { cn } from '../lib/cn.ts';

export interface LetterMarkProps {
  /** Who or what it stands for: its first letter shows. */
  name: string;
  className?: string;
}

/** The first letter of a name, or `?` when it has none: a letter or a digit, upper case. */
export function initialOf(name: string): string {
  const letter = Array.from(name.trim()).find((character) => /[\p{L}\p{N}]/u.test(character));
  return letter ? letter.toLocaleUpperCase() : '?';
}

/**
 * The picture of someone known only by a name or an address (a mail's sender): its first letter
 * on a quiet square tile, the size of a row's avatar (40px). Its corners follow the row's
 * (`rounded-lg` less the row's 10px padding), concentric with it.
 */
export function LetterMark({ name, className }: LetterMarkProps) {
  return (
    <span
      aria-hidden
      data-slot="letter-mark"
      className={cn(
        'flex size-10 shrink-0 select-none items-center justify-center rounded-[calc(var(--radius-lg)-var(--spacing)*2.5)] bg-muted font-medium text-base text-muted-foreground',
        className,
      )}
    >
      {initialOf(name)}
    </span>
  );
}
