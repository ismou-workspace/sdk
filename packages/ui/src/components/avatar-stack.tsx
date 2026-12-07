import { Tooltip as TooltipPrimitive } from 'radix-ui';
import type * as React from 'react';
import { cn } from '../lib/cn.ts';
import { EntityAvatar } from './entity-avatar.tsx';

export interface AvatarStackPerson {
  /** The account's id: the seed of its face, and the key of its avatar. */
  id: string;
  /** Its name, shown on hover and read by screen readers. */
  name: string;
  /** Its uploaded picture, if any. */
  imageUrl?: string;
}

export interface AvatarStackProps {
  /** The people, in the order they show (the first in front). */
  people: readonly AvatarStackPerson[];
  /** How many faces show before a "+N". Defaults to 4. */
  max?: number;
  /** Diameter of each face, in CSS pixels. Defaults to 28. */
  size?: number;
  /** What the stack is, for screen readers ("People in this note"). */
  label: string;
  /** The "+N" of those left out, for screen readers ("3 more"). */
  moreLabel: (count: number) => string;
  className?: string;
}

/**
 * Faces overlapping one another: the people with you on something (a note several edit at once).
 * Each names its person on hover; past `max`, a "+N" stands for the rest, naming them all.
 */
export function AvatarStack({
  people,
  max = 4,
  size = 28,
  label,
  moreLabel,
  className,
}: AvatarStackProps) {
  if (people.length === 0) return null;
  const shown = people.slice(0, max);
  const rest = people.slice(max);
  return (
    <TooltipPrimitive.Provider delayDuration={200}>
      <ul
        data-slot="avatar-stack"
        aria-label={label}
        className={cn('flex items-center -space-x-1.5', className)}
      >
        {shown.map((person) => (
          <li key={person.id} className="flex">
            <TooltipPrimitive.Root>
              <TooltipPrimitive.Trigger asChild>
                <span className="flex rounded-full outline-none focus-ring">
                  <EntityAvatar
                    name={person.id}
                    imageUrl={person.imageUrl}
                    size={size}
                    ring
                    label={person.name}
                  />
                </span>
              </TooltipPrimitive.Trigger>
              <StackTooltip>{person.name}</StackTooltip>
            </TooltipPrimitive.Root>
          </li>
        ))}
        {rest.length > 0 && (
          <li className="flex">
            <TooltipPrimitive.Root>
              <TooltipPrimitive.Trigger asChild>
                <span
                  role="img"
                  aria-label={moreLabel(rest.length)}
                  className="flex items-center justify-center rounded-full bg-muted font-medium text-muted-foreground text-xs ring-2 ring-background outline-none focus-ring"
                  style={{ width: size, height: size }}
                >
                  +{rest.length}
                </span>
              </TooltipPrimitive.Trigger>
              <StackTooltip>{rest.map((person) => person.name).join(', ')}</StackTooltip>
            </TooltipPrimitive.Root>
          </li>
        )}
      </ul>
    </TooltipPrimitive.Provider>
  );
}

function StackTooltip({ children }: { children: React.ReactNode }) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        side="bottom"
        sideOffset={6}
        className="z-50 max-w-64 rounded-md bg-popover px-3 py-1.5 text-popover-foreground text-xs shadow-md ring-1 ring-border animate-in fade-in-0"
      >
        {children}
      </TooltipPrimitive.Content>
    </TooltipPrimitive.Portal>
  );
}
