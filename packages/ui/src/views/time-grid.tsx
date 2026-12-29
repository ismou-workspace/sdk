import { useLocale, useSharedMessages } from '@ismou-workspace/translations/react';
import * as React from 'react';
import { ContextMenu } from '../act/menu.tsx';
import { cn } from '../lib/cn.ts';
import {
  type CalendarEvent,
  dayAfter,
  isMultiDay,
  placeInLanes,
  sameDay,
  segmentsOfDay,
  startOfDay,
} from './day-events.ts';
import { Event, MultiDayEvent } from './event.tsx';

const DAY_MINUTES = 24 * 60;
const SNAP = 15;
/** A finger or a mouse that moves less than this only pressed. */
const SLOP = 6;

const at = (day: Date, minutes: number) =>
  new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minutes);

const snap = (minutes: number) =>
  Math.min(DAY_MINUTES, Math.max(0, Math.round(minutes / SNAP) * SNAP));

/** The top and the height of a span, in hours of `--hour`, on a grid starting at `first` minutes. */
const span = (from: number, to: number, first: number): React.CSSProperties => ({
  top: `calc(var(--hour) * ${(from - first) / 60})`,
  height: `calc(var(--hour) * ${Math.max(to - from, 30) / 60})`,
});

export interface TimeGridProps {
  /** A week, or a day. */
  days: readonly Date[];
  events: readonly CalendarEvent[];
  /** The one day a phone shows: the first when not given. */
  selected?: Date;
  /** A phone's swipe to another day. */
  onSelect?: (day: Date) => void;
  now?: Date;
  /** The first and last hours drawn: the whole day unless said. Events must fit. */
  from?: number;
  to?: number;
  /** The hour at the top when the grid appears. */
  openAt?: number;
  /** A day's name opens it alone. */
  onOpenDay?: (day: Date) => void;
  /** A drag down an empty column, or a press: half an hour then. */
  onCreate?: (start: Date, end: Date) => void;
  /** A movable event dragged to another time or day, or stretched by its edge. */
  onMove?: (event: CalendarEvent, start: Date, end: Date) => void;
  className?: string;
}

interface Gesture {
  kind: 'create' | 'move' | 'stretch';
  /** The column it started in, and the one it is over. */
  column: number;
  over: number;
  from: number;
  to: number;
  event?: CalendarEvent;
  moved: boolean;
}

/**
 * Days as columns of hours: moments of 24 hours and more on top, the others at their time, side by
 * side when they overlap. A drag creates, an edge stretches, a block moves; the line of ink is now.
 * A phone shows one day, under a `DayStrip`, and swipes to the next.
 */
export function TimeGrid({
  days,
  events,
  selected = days[0],
  onSelect,
  now,
  from: firstHour = 0,
  to: lastHour = 24,
  openAt = 7,
  onOpenDay,
  onCreate,
  onMove,
  className,
}: TimeGridProps) {
  const t = useSharedMessages().ui.timeGrid;
  const locale = useLocale();
  const scroller = React.useRef<HTMLDivElement>(null);
  const columns = React.useRef<(HTMLDivElement | null)[]>([]);
  const [gesture, setGesture] = React.useState<Gesture>();
  const dragged = React.useRef(false);
  const swipe = React.useRef<number>(undefined);
  const hourLabel = new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'short' });
  const full = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' });
  const banded = events.filter(isMultiDay);
  const timed = events.filter((event) => !isMultiDay(event));

  const hours = lastHour - firstHour;
  const first = firstHour * 60;
  const height = `calc(var(--hour) * ${hours})`;
  const time = new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const opening = React.useRef(openAt);

  React.useLayoutEffect(() => {
    const element = scroller.current;
    // A little above the hour, so that its label shows whole.
    if (element) {
      element.scrollTop = (element.scrollHeight / hours) * (opening.current - firstHour) - 12;
    }
  }, [hours, firstHour]);

  const minutesAt = (column: number, clientY: number) => {
    const box = columns.current[column]?.getBoundingClientRect();
    return box?.height ? first + ((clientY - box.top) / box.height) * hours * 60 : first;
  };
  const columnAt = (clientX: number, fallback: number) => {
    const found = columns.current.findIndex((element) => {
      const box = element?.getBoundingClientRect();
      return box && clientX >= box.left && clientX < box.right;
    });
    return found < 0 ? fallback : found;
  };

  /** Follows the pointer from a press until it lifts, then tells what was done. */
  const start = (pointer: React.PointerEvent, first: Omit<Gesture, 'moved' | 'over'>) => {
    // A finger scrolls: it creates by a press, and never drags.
    if (pointer.button !== 0 || pointer.pointerType === 'touch') return;
    const origin = { x: pointer.clientX, y: pointer.clientY };
    const grip = minutesAt(first.column, origin.y);
    let current: Gesture = { ...first, over: first.column, moved: false };
    dragged.current = false;
    const move = (event: PointerEvent) => {
      const moved =
        current.moved || Math.hypot(event.clientX - origin.x, event.clientY - origin.y) > SLOP;
      if (!moved) return;
      const minutes = minutesAt(first.column, event.clientY);
      const length = first.to - first.from;
      if (first.kind === 'create') {
        const edge = snap(minutes);
        current = { ...current, from: Math.min(first.from, edge), to: Math.max(first.from, edge) };
      } else if (first.kind === 'stretch') {
        current = { ...current, to: Math.max(first.from + SNAP, snap(minutes)) };
      } else {
        const from = Math.min(DAY_MINUTES - SNAP, snap(first.from + minutes - grip));
        current = {
          ...current,
          from,
          to: from + length,
          over: columnAt(event.clientX, first.column),
        };
      }
      current.moved = true;
      dragged.current = true;
      setGesture(current);
    };
    let cancelled = false;
    const stop = (event?: PointerEvent) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
      window.removeEventListener('keydown', onEscape, true);
      setGesture(undefined);
      if (cancelled || event?.type === 'pointercancel' || !current.moved) return;
      const day = days[current.over] as Date;
      if (current.kind === 'create') {
        onCreate?.(at(day, current.from), at(day, Math.max(current.to, current.from + SNAP)));
      } else if (current.event) {
        onMove?.(current.event, at(day, current.from), at(day, current.to));
      }
    };
    // Escape gives the gesture up: nothing is told.
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      cancelled = true;
      dragged.current = true;
      stop();
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
    window.addEventListener('keydown', onEscape, true);
  };

  const cell = (day: Date) => cn(!(selected && sameDay(day, selected)) && 'phone:hidden');
  const grid = {
    gridTemplateColumns: `var(--gutter) repeat(var(--columns), minmax(0, 1fr))`,
    '--days': days.length,
  } as React.CSSProperties;
  const layout =
    'grid gap-x-2 [--columns:var(--days)] [--gutter:52px] phone:[--columns:1] phone:[--gutter:48px]';

  return (
    <section
      aria-label={t.label}
      data-surface
      onPointerDown={(event) => {
        swipe.current = event.pointerType === 'touch' ? event.clientX : undefined;
      }}
      onPointerUp={(event) => {
        const from = swipe.current;
        if (from === undefined || !selected || Math.abs(event.clientX - from) < 60) return;
        onSelect?.(dayAfter(selected, event.clientX < from ? 1 : -1));
      }}
      className={cn('flex min-h-0 flex-col rounded-box bg-white p-2 shadow-rest', className)}
    >
      <div className={layout} style={grid}>
        <span />
        {days.map((day) => {
          const today = now && sameDay(day, now);
          return (
            <div
              key={day.getTime()}
              className={cn('grid min-w-0 content-start gap-1 pb-2', cell(day))}
            >
              <DayName
                day={day}
                today={today}
                weekday={weekday.format(day).replace('.', '')}
                label={full.format(day)}
                {...(onOpenDay && { onOpen: () => onOpenDay(day) })}
              />
              {banded
                .filter((event) => event.start < dayAfter(day) && event.end > startOfDay(day))
                .map((event) => (
                  <WithMenu key={event.id} event={event}>
                    <MultiDayEvent
                      title={event.title}
                      tint={event.tint}
                      onOpen={event.onOpen}
                      data-event={event.id}
                      {...(event.detail && { detail: event.detail })}
                      {...(event.image && { image: event.image })}
                      {...(event.state && { state: event.state })}
                      continuesBefore={event.start < startOfDay(day)}
                      continuesAfter={event.end > dayAfter(day)}
                    />
                  </WithMenu>
                ))}
            </div>
          );
        })}
      </div>
      <div ref={scroller} className="min-h-0 flex-1 touch-pan-y overflow-y-auto">
        <div className={cn(layout, 'relative [--hour:52px] phone:[--hour:60px]')} style={grid}>
          <div
            aria-hidden
            className="relative text-grey text-small tabular-nums"
            style={{ height }}
          >
            {Array.from({ length: hours - 1 }, (_, hour) => (
              <span
                key={hour}
                className="absolute right-1 -translate-y-1/2 whitespace-nowrap"
                style={{ top: `calc(var(--hour) * ${hour + 1})` }}
              >
                {hourLabel.format(new Date(2000, 0, 1, firstHour + hour + 1))}
              </span>
            ))}
          </div>
          {days.map((day, column) => (
            // The empty hours: a mouse draws a moment there; the bar's plus is the keyboard's way.
            // biome-ignore lint/a11y/noStaticElementInteractions: said above.
            // biome-ignore lint/a11y/useKeyWithClickEvents: said above.
            <div
              key={day.getTime()}
              ref={(element) => {
                columns.current[column] = element;
              }}
              data-date={full.format(day)}
              onPointerDown={(pointer) => {
                if (!onCreate || pointer.target !== pointer.currentTarget) return;
                const from = snap(minutesAt(column, pointer.clientY) - SNAP / 2);
                start(pointer, { kind: 'create', column, from, to: from });
              }}
              onClick={(click) => {
                if (!onCreate || click.target !== click.currentTarget || dragged.current) return;
                const from = Math.floor(minutesAt(column, click.clientY) / 30) * 30;
                onCreate(at(day, from), at(day, from + 30));
              }}
              style={{ height }}
              className={cn(
                'relative min-w-0 [background:repeating-linear-gradient(var(--color-line)_0_1px,transparent_1px_var(--hour))]',
                onCreate && 'cursor-copy',
                cell(day),
              )}
            >
              {placeInLanes(segmentsOfDay(timed, day)).map((segment) => {
                const { event, lane, lanes } = segment;
                const held = gesture?.event?.id === event.id;
                const short = segment.to - segment.from <= 45;
                const movable =
                  onMove && event.movable && !segment.continuesBefore && !segment.continuesAfter;
                const own = { column, from: segment.from, to: segment.to, event };
                return (
                  <div
                    key={event.id}
                    className={cn('absolute px-px', held && 'opacity-40')}
                    style={{
                      ...span(segment.from, segment.to, first),
                      left: `${(lane / lanes) * 100}%`,
                      width: `${100 / lanes}%`,
                    }}
                  >
                    <WithMenu event={event}>
                      <Event
                        data-event={event.id}
                        title={event.title}
                        tint={event.tint}
                        {...(event.detail && { detail: event.detail })}
                        {...(event.image && { image: event.image })}
                        {...(event.state && { state: event.state })}
                        short={short}
                        continuesBefore={segment.continuesBefore}
                        continuesAfter={segment.continuesAfter}
                        onOpen={() => {
                          if (!dragged.current) event.onOpen();
                          dragged.current = false;
                        }}
                        onPointerDown={(pointer) => {
                          dragged.current = false;
                          if (movable) start(pointer, { ...own, kind: 'move' });
                        }}
                        className="size-full min-h-0 justify-start"
                      />
                    </WithMenu>
                    {movable && (
                      <span
                        aria-hidden
                        onPointerDown={(pointer) => start(pointer, { ...own, kind: 'stretch' })}
                        className="absolute inset-x-4 bottom-0 h-2 cursor-ns-resize"
                      />
                    )}
                  </div>
                );
              })}
              {gesture && gesture.over === column && (
                <div
                  aria-hidden
                  data-free-corners
                  className="pointer-events-none absolute inset-x-0 z-local-9 rounded-inner bg-ink/10 ring-2 ring-ink"
                  style={span(gesture.from, gesture.to, first)}
                >
                  {gesture.kind === 'create' && (
                    <p className="px-3 py-1 text-small">
                      <b className="block font-medium">{t.created}</b>
                      {time.formatRange(at(day, gesture.from), at(day, gesture.to))}
                    </p>
                  )}
                </div>
              )}
              {now && sameDay(day, now) && (
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 z-local-5 h-0.5 bg-ink"
                  style={{
                    top: `calc(var(--hour) * ${(now.getHours() * 60 + now.getMinutes() - first) / 60})`,
                    display:
                      now.getHours() < firstHour || now.getHours() >= lastHour ? 'none' : undefined,
                  }}
                />
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** What a right click offers on an event, when it offers anything. */
function WithMenu({ event, children }: { event: CalendarEvent; children: React.ReactElement }) {
  return event.menu ? <ContextMenu items={event.menu}>{children}</ContextMenu> : children;
}

/** The day's name and number, over its column; a button when it opens the day. */
function DayName({
  day,
  today,
  weekday,
  label,
  onOpen,
}: {
  day: Date;
  today: boolean | undefined;
  weekday: string;
  label: string;
  onOpen?: () => void;
}) {
  const content = (
    <>
      {weekday}
      <b
        aria-current={today ? 'date' : undefined}
        className={cn(
          'mx-auto mt-1 grid size-11 place-items-center rounded-full font-medium text-subtitle',
          today && 'bg-ink text-white',
        )}
      >
        {day.getDate()}
      </b>
    </>
  );
  const className = 'pt-2 pb-1 text-center text-small phone:hidden';
  return onOpen ? (
    <button
      type="button"
      aria-label={label}
      onClick={onOpen}
      className={cn(className, 'rounded-inner hoverable:bg-mist')}
    >
      {content}
    </button>
  ) : (
    <p className={className}>{content}</p>
  );
}
