import { useSharedMessages } from '@ismou-workspace/translations/react';
import { cn } from '../lib/cn.ts';

/** From too short (0) to very strong (4). */
export type StrengthLevel = 0 | 1 | 2 | 3 | 4;
const LEVELS = ['tooShort', 'easy', 'fair', 'strong', 'veryStrong'] as const;

/** Five pills that fill in ink, and a word. No red or green: the word says it. */
export function Strength({
  level,
  word,
  className,
}: {
  level: StrengthLevel;
  /** An app's own word for the level. */
  word?: string | undefined;
  className?: string | undefined;
}) {
  const t = useSharedMessages().ui.strength;
  return (
    <div className={cn('flex h-5 items-center gap-1 px-[18px]', className)}>
      {LEVELS.map((name, index) => (
        <span
          key={name}
          data-free-corners
          aria-hidden
          className={cn('h-2 max-w-11 flex-1 rounded-word', index <= level ? 'bg-ink' : 'bg-track')}
        />
      ))}
      <span role="status" className="ml-2 min-w-21 text-grey text-small on-light:text-ink">
        {word ?? t[LEVELS[level]]}
      </span>
    </div>
  );
}
