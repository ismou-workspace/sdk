import { useDroppable } from '@dnd-kit/core';
import { useSharedMessages } from '@ismou-workspace/translations/react';
import type { Icon } from '@phosphor-icons/react';
import { cn } from '../lib/cn.ts';

export interface DropPlace {
  id: string;
  label: string;
  icon: Icon;
  /** Where the thing is already. */
  here?: boolean;
}

function Place({ place, aimed }: { place: DropPlace; aimed: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: place.id, disabled: place.here === true });
  const over = isOver || aimed;
  const Drawing = place.icon;
  return (
    <li
      ref={setNodeRef}
      aria-current={over || undefined}
      className={cn(
        'flex h-11 max-w-45 shrink-0 items-center gap-2 rounded-full px-5 font-medium transition-[scale,background-color] duration-quick',
        place.here ? 'bg-mist text-ink opacity-[0.38]' : 'bg-tint-soft text-tint-ink',
        over && !place.here && 'scale-[1.04] bg-ink text-white',
      )}
    >
      <Drawing aria-hidden weight="bold" className="size-5 shrink-0" />
      <span className="truncate">{place.label}</span>
    </li>
  );
}

/**
 * While a thing is held, the bar is one pill per destination, at the same place. Inside a
 * `DragArea`, whose `onDrop` hears which.
 */
export function DropBar({
  places,
  aimed,
  className,
}: {
  places: DropPlace[];
  /** The place under the pointer, when the pointer isn't the browser's: for the catalogue. */
  aimed?: string;
  className?: string;
}) {
  const t = useSharedMessages().ui.dropBar;
  return (
    <ul
      aria-label={t.label}
      className={cn(
        'mx-auto flex h-14 w-fit max-w-full items-center justify-center-safe gap-1 overflow-x-auto rounded-full bg-white p-1.5 shadow-float scrollbar-none',
        className,
      )}
    >
      {places.map((place) => (
        <Place key={place.id} place={place} aimed={aimed === place.id} />
      ))}
    </ul>
  );
}
