import { capitalize, type Locale } from '@ismou-workspace/translations';
import { useFormatLocale, useLocale, useSharedMessages } from '@ismou-workspace/translations/react';
import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import {
  addDays,
  addMonths,
  endOfWeek,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import * as React from 'react';
import { IconButton } from '../act/icon-button.tsx';
import { cn } from '../lib/cn.ts';

type WeekStart = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** The first day of a week, as the locale has it: Sunday in the United States, Monday in France. */
export function weekStartsOn(locale: Locale): WeekStart {
  const known = new Intl.Locale(locale) as Intl.Locale & {
    getWeekInfo?: () => { firstDay: number };
    weekInfo?: { firstDay: number };
  };
  const first = (known.getWeekInfo?.() ?? known.weekInfo)?.firstDay;
  // Intl counts Sunday as 7.
  return ((first ?? (locale.startsWith('en') ? 7 : 1)) % 7) as WeekStart;
}

/** The arrows of the keyboard, in days. */
const STEPS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

export interface MonthProps {
  value: Date | undefined;
  onSelect: (day: Date) => void;
  today?: Date | undefined;
  /** Focused once shown: the picker just opened. */
  autoFocus?: boolean;
}

/** One month to pick a day from. The arrows of the keyboard go from day to day, and past it. */
export function Month({ value, onSelect, today = new Date(), autoFocus = false }: MonthProps) {
  const t = useSharedMessages().ui.datePicker;
  const locale = useLocale();
  const dates = useFormatLocale();
  const [at, setAt] = React.useState(value ?? today);
  const grid = React.useRef<HTMLDivElement>(null);
  const move = React.useRef(autoFocus);

  React.useEffect(() => {
    if (!move.current) return;
    move.current = false;
    grid.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
  });

  const formats = React.useMemo(
    () => ({
      month: new Intl.DateTimeFormat(dates, { month: 'long', year: 'numeric' }),
      weekday: new Intl.DateTimeFormat(dates, { weekday: 'narrow' }),
      day: new Intl.DateTimeFormat(dates, { dateStyle: 'full' }),
    }),
    [dates],
  );
  const start = { weekStartsOn: weekStartsOn(locale) };
  const first = startOfWeek(startOfMonth(at), start);
  const last = endOfWeek(addDays(startOfMonth(addMonths(at, 1)), -1), start);
  const days: Date[] = [];
  for (let day = first; day <= last; day = addDays(day, 1)) days.push(day);

  return (
    <div className="grid w-fit max-w-full gap-1 phone:w-full">
      <div className="flex w-[304px] max-w-full items-center phone:w-full">
        <b aria-live="polite" className="min-w-0 flex-1 truncate pl-2 font-medium text-reading">
          {capitalize(formats.month.format(at), locale)}
        </b>
        <IconButton
          icon={CaretLeftIcon}
          weight="bold"
          label={t.previousMonth}
          onClick={() => setAt(addMonths(at, -1))}
        />
        <IconButton
          icon={CaretRightIcon}
          weight="bold"
          label={t.nextMonth}
          onClick={() => setAt(addMonths(at, 1))}
        />
      </div>
      <div
        ref={grid}
        className="grid grid-cols-[repeat(7,40px)] gap-1 text-center tabular-nums phone:grid-cols-7"
      >
        {days.slice(0, 7).map((day) => (
          <span key={day.getDay()} aria-hidden className="h-7 text-grey text-small leading-7">
            {formats.weekday.format(day).toUpperCase()}
          </span>
        ))}
        {days.map((day) =>
          isSameMonth(day, at) ? (
            <button
              key={day.getTime()}
              type="button"
              tabIndex={isSameDay(day, at) ? 0 : -1}
              aria-label={formats.day.format(day)}
              aria-pressed={value !== undefined && isSameDay(day, value)}
              aria-current={isSameDay(day, today) ? 'date' : undefined}
              onClick={() => onSelect(day)}
              onKeyDown={(event) => {
                const step = STEPS[event.key];
                if (step === undefined) return;
                event.preventDefault();
                move.current = true;
                setAt(addDays(day, step));
              }}
              className={cn(
                'hit h-10 rounded-segment transition-[background-color] duration-quick aria-pressed:bg-ink aria-pressed:text-white',
                isSameDay(day, today) ? 'bg-tint-soft' : 'hoverable:bg-mist',
              )}
            >
              {day.getDate()}
            </button>
          ) : (
            <span key={day.getTime()} />
          ),
        )}
      </div>
    </div>
  );
}
