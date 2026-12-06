import { capitalize } from '@ismou-workspace/translations';
import { useLocale, useSharedMessages } from '@ismou-workspace/translations/react';
import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { addDays, addMonths, isSameDay, isSameMonth, startOfMonth, startOfWeek } from 'date-fns';
import * as React from 'react';
import { cn } from '../lib/cn.ts';
import { Button } from './button.tsx';

export interface MiniMonthProps {
  /** Any day of the month shown. */
  month: Date;
  onMonthChange: (month: Date) => void;
  /** The day picked, marked. */
  selected?: Date;
  onSelect: (day: Date) => void;
  /** Marked too, more quietly. Defaults to now. */
  today?: Date;
  /** 0: Sunday, 1: Monday (the default). */
  weekStartsOn?: 0 | 1;
}

/** A small month to pick a day from: six weeks, the month's name and arrows to the others. */
export function MiniMonth({
  month,
  onMonthChange,
  selected,
  onSelect,
  today = new Date(),
  weekStartsOn = 1,
}: MiniMonthProps) {
  const first = startOfWeek(startOfMonth(month), { weekStartsOn });
  const days = Array.from({ length: 42 }, (_, index) => addDays(first, index));
  const t = useSharedMessages().ui.miniMonth;
  const locale = useLocale();
  const formats = React.useMemo(
    () => ({
      weekday: new Intl.DateTimeFormat(locale, { weekday: 'narrow' }),
      month: new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }),
      day: new Intl.DateTimeFormat(locale, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
      dayNumber: new Intl.DateTimeFormat(locale, { day: 'numeric' }),
    }),
    [locale],
  );
  const weekdays = days.slice(0, 7).map((day) => formats.weekday.format(day));

  return (
    <div data-slot="mini-month" className="flex flex-col gap-1">
      <div className="flex items-center justify-between gap-2 pl-2">
        <span className="font-medium text-sm" aria-live="polite">
          {capitalize(formats.month.format(month), locale)}
        </span>
        <div className="flex">
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label={t.previousMonth}
            className="text-muted-foreground"
            onClick={() => onMonthChange(addMonths(month, -1))}
          >
            <CaretLeftIcon />
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label={t.nextMonth}
            className="text-muted-foreground"
            onClick={() => onMonthChange(addMonths(month, 1))}
          >
            <CaretRightIcon />
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-7 text-center">
        {weekdays.map((weekday, index) => (
          <span
            // Narrow names repeat (T, S): the position tells them apart.
            key={`${index}-${weekday}`}
            aria-hidden
            className="py-1 text-muted-foreground text-xs"
          >
            {weekday}
          </span>
        ))}
        {days.map((day) => {
          const isSelected = selected !== undefined && isSameDay(day, selected);
          return (
            <button
              key={day.toISOString()}
              type="button"
              aria-label={capitalize(formats.day.format(day), locale)}
              aria-pressed={isSelected}
              onClick={() => onSelect(day)}
              className={cn(
                'mx-auto flex size-7 items-center justify-center rounded-full text-xs tabular-nums outline-none transition-colors hover:bg-accent focus-ring',
                !isSameMonth(day, month) && 'text-muted-foreground/70',
                isSameDay(day, today) && 'font-semibold',
                // Selected, it sits on the primary: its text takes the primary's foreground.
                isSelected
                  ? 'bg-primary text-primary-foreground hover:bg-primary-dark'
                  : isSameDay(day, today) && 'text-primary',
              )}
            >
              {formats.dayNumber.format(day)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
