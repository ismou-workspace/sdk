import type { Tint } from '@ismou-workspace/contracts';
import { useFormatLocale } from '@ismou-workspace/translations/react';
import { cn } from '../lib/cn.ts';
import { sameDay } from './day-events.ts';

export interface DayStripProps {
  /** A week. */
  days: readonly Date[];
  selected: Date;
  onSelect: (day: Date) => void;
  /** Whether something happens that day: a dot says so. */
  busy: (day: Date) => boolean;
  /** The app's tint, which the dots take. */
  tint: Tint;
  className?: string;
}

/** The week in one row over a single day: a phone's, where columns don't fit. */
export function DayStrip({ days, selected, onSelect, busy, tint, className }: DayStripProps) {
  const locale = useFormatLocale();
  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'narrow' });
  const full = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' });
  return (
    <div data-tint={tint} className={cn('grid grid-cols-7', className)}>
      {days.map((day) => {
        const on = sameDay(day, selected);
        return (
          <button
            key={day.getTime()}
            type="button"
            aria-pressed={on}
            aria-label={full.format(day)}
            onClick={() => onSelect(day)}
            className="grid justify-items-center gap-1 text-small uppercase"
          >
            {weekday.format(day)}
            <b
              className={cn(
                'grid size-11 place-items-center rounded-full font-medium text-reading',
                on && 'bg-ink text-white',
              )}
            >
              {day.getDate()}
            </b>
            <span aria-hidden className={cn('size-1.5 rounded-full', busy(day) && 'bg-tint')} />
          </button>
        );
      })}
    </div>
  );
}
