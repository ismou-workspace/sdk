import { CheckIcon } from '@phosphor-icons/react';
import { useState } from 'react';
import { cn } from '../lib/cn.ts';

export interface LetterMarkProps {
  /** Who or what it stands for: its first letter shows. */
  name: string;
  /**
   * A small picture of it (a site's icon, at least 24px), on a white tile in place of the
   * letter once it loads. Not with `onCheckedChange`.
   */
  src?: string;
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

/**
 * The square tile of a row's mark: 40px, corners concentric with the row's (`rounded-lg` less
 * the row's 10px padding). An `IconMark` of `shape="tile"` takes it too.
 */
export const MARK_TILE_CLASS_NAME =
  'size-10 shrink-0 rounded-[calc(var(--radius-lg)-var(--spacing)*2.5)]';

const TILE = cn(
  MARK_TILE_CLASS_NAME,
  'flex select-none items-center justify-center border border-current bg-muted font-medium text-base text-muted-foreground',
);

/**
 * The picture of someone known only by a name or an address (a mail's sender): its first letter
 * on a quiet square tile outlined in the letter's colour, the size of a row's avatar (40px). With
 * `onCheckedChange`, it also picks its row. With `src`, its own small picture (a site's icon)
 * stands on a white tile instead, the letter showing while it loads and if it fails.
 */
export function LetterMark({
  name,
  src,
  onCheckedChange,
  checked = false,
  label,
  className,
}: LetterMarkProps) {
  // What became of which picture: another `src` starts again from the letter. Never reset in an
  // effect: a picture already in memory (an object URL) may load before it runs, and stay hidden.
  const [outcome, setOutcome] = useState<{ src: string; loaded: boolean }>();
  const loaded = outcome !== undefined && outcome.src === src && outcome.loaded;
  const failed = outcome !== undefined && outcome.src === src && !outcome.loaded;

  if (!onCheckedChange) {
    const picture = src !== undefined && !failed;
    return (
      <span
        aria-hidden
        data-slot="letter-mark"
        className={cn(
          TILE,
          picture && loaded && 'border-border bg-card',
          'relative overflow-hidden',
          className,
        )}
      >
        {!(picture && loaded) && initialOf(name)}
        {picture && (
          <img
            // A picture loaded before React heard it (in memory, in the cache) counts too.
            ref={(image) => {
              if (src && !loaded && image?.complete && image.naturalWidth > 0) {
                setOutcome({ src, loaded: true });
              }
            }}
            src={src}
            alt=""
            draggable={false}
            onLoad={() => src && setOutcome({ src, loaded: true })}
            onError={() => src && setOutcome({ src, loaded: false })}
            className={cn('pointer-events-none size-6 object-contain', !loaded && 'hidden')}
          />
        )}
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
