import { useSharedMessages } from '@ismou-workspace/translations/react';
import type * as React from 'react';
import { cn } from '../lib/cn.ts';

export interface MonthGridDay {
  /** Unique in the grid, e.g. the date `2026-06-01`. */
  key: string;
  /** Its number in the month. */
  label: string;
  /** Its full name, read by screen readers ("Monday 1 June"). */
  description: string;
  /** Of the month before or after: drawn quieter. */
  outside?: boolean;
  today?: boolean;
  /** Its number opens the day. */
  onOpen?: () => void;
  /** A click in its empty space, e.g. to add an event that day. */
  onSelect?: () => void;
  /** What happens that day (`EventChip`s), one under the other; the rest is cut. */
  children?: React.ReactNode;
  /** How many more things happen that day than shown: an "N more" opening the day. */
  more?: number;
}

export interface MonthGridProps {
  /** The names of the days of the week, in the grid's order ("Mon"). */
  weekdays: readonly string[];
  /** The weeks shown, seven days each. */
  weeks: readonly (readonly MonthGridDay[])[];
}

/**
 * A month as a grid of weeks: each day its number and what happens then. The weeks share the
 * height of the panel holding the grid.
 */
export function MonthGrid({ weekdays, weeks }: MonthGridProps) {
  const t = useSharedMessages().ui.monthGrid;
  return (
    <div data-slot="month-grid" className="flex h-full min-h-0 flex-col">
      <div className="grid shrink-0 grid-cols-7 border-b">
        {weekdays.map((weekday) => (
          <div
            key={weekday}
            className="px-2 pb-2 font-medium text-muted-foreground text-xs uppercase tracking-wide"
          >
            {weekday}
          </div>
        ))}
      </div>
      <div className="flex min-h-0 flex-1 flex-col divide-y">
        {weeks.map((week) => (
          <div key={week[0]?.key} className="grid min-h-24 flex-1 grid-cols-7 divide-x">
            {week.map((day) => (
              // biome-ignore lint/a11y/noStaticElementInteractions: the day's empty space; its number is the keyboard way in.
              // biome-ignore lint/a11y/useKeyWithClickEvents: same.
              <div
                key={day.key}
                data-outside={day.outside || undefined}
                onClick={(event) => {
                  if (event.target === event.currentTarget) day.onSelect?.();
                }}
                className="flex min-h-0 min-w-0 flex-col gap-0.5 overflow-hidden p-1 data-outside:bg-muted/40"
              >
                <button
                  type="button"
                  aria-label={day.description}
                  aria-current={day.today ? 'date' : undefined}
                  onClick={day.onOpen}
                  className={cn(
                    'flex size-6 shrink-0 items-center justify-center self-start rounded-full text-xs tabular-nums outline-none transition-colors hover:bg-accent focus-ring',
                    day.outside && 'text-muted-foreground',
                    day.today &&
                      'bg-primary font-semibold text-primary-foreground hover:bg-primary-dark',
                  )}
                >
                  {day.label}
                </button>
                {day.children}
                {day.more !== undefined && day.more > 0 && (
                  <button
                    type="button"
                    onClick={day.onOpen}
                    className="self-start rounded-sm px-1.5 text-muted-foreground text-xs outline-none hover:text-foreground focus-ring"
                  >
                    {t.more(day.more)}
                  </button>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
