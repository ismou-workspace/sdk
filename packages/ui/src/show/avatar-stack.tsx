import { useSharedMessages } from '@ismou-workspace/translations/react';
import { cn } from '../lib/cn.ts';
import { Avatar, type AvatarProps } from './avatar.tsx';

export interface AvatarStackProps {
  people: Pick<AvatarProps, 'name' | 'photo' | 'seed'>[];
  /** How many faces show before the count of the others. */
  max?: number;
  size?: number;
  className?: string;
}

/** Several people: faces overlapping by 8, each ringed in white. */
export function AvatarStack({ people, max = 3, size = 36, className }: AvatarStackProps) {
  const t = useSharedMessages().ui.avatarStack;
  const shown = people.slice(0, max);
  const others = people.length - shown.length;
  return (
    <span
      role="img"
      aria-label={t.people(people.map((person) => person.name).join(', '))}
      className={cn('flex shrink-0', className)}
    >
      {shown.map((person) => (
        <Avatar
          key={person.seed ?? person.name}
          {...person}
          size={size}
          className="not-first:-ml-2 ring-2 ring-white"
        />
      ))}
      {others > 0 && (
        <span
          data-free-corners
          aria-hidden
          style={{ width: size, height: size }}
          className="-ml-2 grid shrink-0 place-items-center rounded-full bg-white font-medium text-ink text-small ring-2 ring-white"
        >
          +{others}
        </span>
      )}
    </span>
  );
}
