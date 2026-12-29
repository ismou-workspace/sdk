import type { Tint } from '@ismou-workspace/contracts';
import { useFormatLocale, useSharedMessages } from '@ismou-workspace/translations/react';
import { cn } from '../lib/cn.ts';
import { type EventState, sameDay } from './day-events.ts';

export interface MonthMoment {
  id: string;
  title: string;
  tint: Tint;
  state?: EventState;
}

export interface MonthGridProps {
  /** Whole weeks, one day after the other. */
  days: readonly Date[];
  /** The month shown: days outside it are faded. */
  month: number;
  moments: (day: Date) => readonly MonthMoment[];
  today: Date;
  /** A day opens; `moments` says one of them, or the count of the others, was pressed. */
  onOpen: (day: Date, moments: boolean) => void;
  /** How many moments a cell writes before the count of the others. */
  max?: number;
  className?: string;
}

/** A box per day: the first moments, then how many are left. A dot per moment on a phone. */
export function MonthGrid({
  days,
  month,
  moments,
  today,
  onOpen,
  max = 2,
  className,
}: MonthGridProps) {
  const { monthGrid: t, event: states } = useSharedMessages().ui;
  const locale = useFormatLocale();
  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'short' });
  const initial = new Intl.DateTimeFormat(locale, { weekday: 'narrow' });
  const full = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' });
  return (
    <div
      data-surface
      className={cn(
        'grid grid-cols-7 gap-1 rounded-box bg-white p-2 shadow-rest phone:gap-0 phone:p-1',
        className,
      )}
    >
      {days.slice(0, 7).map((day) => (
        <span
          key={day.getTime()}
          aria-hidden
          className="text-center text-grey text-small leading-8"
        >
          {/* A phone has no room for three letters: one, as the preview has. */}
          <span className="phone:hidden">{weekday.format(day).replace('.', '')}</span>
          <span className="hidden phone:inline">{initial.format(day)}</span>
        </span>
      ))}
      {days.map((day) => {
        const all = moments(day);
        const outside = day.getMonth() !== month;
        const current = sameDay(day, today);
        return (
          <button
            key={day.getTime()}
            type="button"
            aria-label={t.day(
              full.format(day),
              all.map((moment) =>
                moment.state && moment.state !== 'busy'
                  ? `${moment.title} (${states[moment.state]})`
                  : moment.title,
              ),
            )}
            aria-current={current ? 'date' : undefined}
            onClick={(click) =>
              onOpen(day, (click.target as Element).closest('[data-moment]') !== null)
            }
            className="flex min-h-28 min-w-0 flex-col items-stretch gap-1 rounded-inner p-1 text-small transition-[background-color] duration-quick hoverable:bg-mist phone:min-h-18 phone:flex-row phone:flex-wrap phone:content-start phone:justify-center phone:gap-x-0.5 phone:px-0"
          >
            <b
              className={cn(
                'grid size-8 shrink-0 place-items-center rounded-full font-medium text-body phone:mx-[calc(50%-16px)]',
                current && 'bg-ink text-white',
                outside && !current && 'text-placeholder',
              )}
            >
              {day.getDate()}
            </b>
            {all.slice(0, max).map((moment) => (
              <span
                key={moment.id}
                data-moment
                data-tint={moment.tint}
                className={cn(
                  'h-6 truncate rounded-image bg-tint-soft px-2.5 text-left leading-6 phone:size-1.5 phone:rounded-full phone:bg-tint phone:p-0',
                  moment.state === 'pending' &&
                    'border-2 border-tint bg-white leading-5 phone:border phone:bg-white',
                  moment.state === 'declined' && 'line-through',
                  outside && 'opacity-60',
                )}
              >
                <span className="phone:hidden">{moment.title}</span>
              </span>
            ))}
            {all.length > max && (
              <span data-moment className="px-2.5 text-left text-grey phone:hidden">
                {t.more(all.length - max)}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
