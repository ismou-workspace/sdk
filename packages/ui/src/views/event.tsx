import { useSharedMessages } from '@ismou-workspace/translations/react';
import type * as React from 'react';
import { cn } from '../lib/cn.ts';
import type { CalendarEvent } from './day-events.ts';

export interface EventProps
  extends Pick<CalendarEvent, 'title' | 'detail' | 'tint' | 'image' | 'onOpen' | 'state'>,
    Omit<React.ComponentProps<'button'>, 'title'> {
  /** Too short for two lines: on one. */
  short?: boolean;
  /** It goes on before or after what is drawn: that side is cut square. */
  continuesBefore?: boolean;
  continuesAfter?: boolean;
  /** Which way it goes on: down a day's hours, or across the days of the top band. */
  direction?: 'down' | 'across';
}

const CUT = {
  down: { before: 'rounded-t-none', after: 'rounded-b-none' },
  across: { before: 'rounded-l-none', after: 'rounded-r-none' },
};

/**
 * A moment in a day, in its calendar's colour; its photo, when it has one, for ground. Still to
 * answer, it is only outlined; refused, it is struck through; only known to be taken, hatched.
 */
export function Event({
  title,
  detail,
  tint,
  image,
  onOpen,
  state,
  short = false,
  continuesBefore = false,
  continuesAfter = false,
  direction = 'down',
  className,
  ...props
}: EventProps) {
  const t = useSharedMessages().ui.event;
  const struck = state === 'declined' && 'line-through';
  return (
    <button
      type="button"
      data-tint={tint}
      data-free-corners={continuesBefore || continuesAfter || undefined}
      onClick={onOpen}
      className={cn(
        'relative flex min-h-11 min-w-0 flex-col items-stretch rounded-inner px-4 py-3 text-left text-small transition-[box-shadow,scale] duration-quick hoverable:z-local-3 hoverable:shadow-lift',
        image ? 'justify-end overflow-hidden bg-ink text-white' : 'bg-tint-soft',
        state === 'busy' &&
          '[background:repeating-linear-gradient(45deg,var(--tint-soft)_0_6px,var(--color-white)_6px_10px)]',
        state === 'pending' && 'border-2 border-tint',
        state === 'pending' && !image && 'bg-white',
        !short && 'overflow-hidden',
        // On one line, what a finger reaches goes past what is drawn.
        short &&
          'min-h-0 flex-row items-center gap-2 rounded-small px-3 py-1 after:absolute after:inset-x-0 after:-inset-y-2.5',
        // The border takes its room from the padding.
        short && state === 'pending' && 'py-0.5',
        continuesBefore && CUT[direction].before,
        continuesAfter && CUT[direction].after,
        className,
      )}
      {...props}
    >
      {image && (
        <>
          <img src={image} alt="" className="absolute inset-0 size-full object-cover" />
          <span aria-hidden className="absolute inset-0 bg-gradient-to-b from-ink/10 to-ink/70" />
        </>
      )}
      <b
        className={cn(
          'relative block max-w-full font-medium text-body',
          short && 'truncate text-small',
          struck,
        )}
      >
        {title}
      </b>
      {detail && (
        <span className={cn('relative block max-w-full', short && 'truncate', struck)}>
          {detail}
        </span>
      )}
      {state && state !== 'busy' && <span className="sr-only">{t[state]}</span>}
    </button>
  );
}

/**
 * A moment of 24 hours or more, in the band above the days: cut square on the side where it goes
 * on.
 */
export function MultiDayEvent(props: Omit<EventProps, 'direction' | 'short'>) {
  return <Event {...props} short direction="across" />;
}
