import * as React from 'react';

const MINUTES_PER_DAY = 24 * 60;
/** The hour the grid opens on, so a working day shows without scrolling. */
const FIRST_VISIBLE_HOUR = 7;

export interface TimeGridEvent {
  key: string;
  /** Minutes since the day's midnight; clipped to the day. */
  startMinutes: number;
  endMinutes: number;
  /** What to draw (an `EventChip` with `variant="block"`): it fills the box it is given. */
  node: React.ReactNode;
}

export interface TimeGridColumn {
  key: string;
  /** The day's name over the column. */
  label: React.ReactNode;
  today?: boolean;
  /** Its all-day events (`EventChip`s), over the hours. */
  allDay?: React.ReactNode;
  events: readonly TimeGridEvent[];
  /** A click in an empty slot, with its time (minutes since midnight, by half hours). */
  onSlotSelect?: (minutes: number) => void;
}

export interface TimeGridProps {
  columns: readonly TimeGridColumn[];
  /** The label of an hour in the gutter ("9 AM"). */
  hourLabel: (hour: number) => string;
}

interface PlacedEvent extends TimeGridEvent {
  lane: number;
  lanes: number;
}

/**
 * Lays overlapping events side by side: each group of events overlapping one another shares the
 * width in as many lanes as it needs at once, each event in the first lane free at its start.
 */
export function placeEvents(events: readonly TimeGridEvent[]): PlacedEvent[] {
  const sorted = [...events].sort(
    (left, right) => left.startMinutes - right.startMinutes || right.endMinutes - left.endMinutes,
  );
  const placed: PlacedEvent[] = [];
  let group: PlacedEvent[] = [];
  let groupEnd = -1;
  const closeGroup = () => {
    const lanes = Math.max(1, ...group.map((event) => event.lane + 1));
    for (const event of group) event.lanes = lanes;
    group = [];
  };
  for (const event of sorted) {
    if (event.startMinutes >= groupEnd) closeGroup();
    const laneEnds: number[] = [];
    for (const other of group)
      laneEnds[other.lane] = Math.max(laneEnds[other.lane] ?? 0, other.endMinutes);
    let lane = laneEnds.findIndex((end) => end <= event.startMinutes);
    if (lane < 0) lane = laneEnds.length;
    const entry = { ...event, lane, lanes: 1 };
    group.push(entry);
    placed.push(entry);
    groupEnd = Math.max(groupEnd, event.endMinutes);
  }
  closeGroup();
  return placed;
}

const percent = (minutes: number) =>
  `${(Math.min(Math.max(minutes, 0), MINUTES_PER_DAY) / MINUTES_PER_DAY) * 100}%`;

/**
 * Days as columns of hours (a week, a day): all-day events on top, timed events placed at their
 * time, overlapping ones side by side. Opens scrolled to the morning.
 */
export function TimeGrid({ columns, hourLabel }: TimeGridProps) {
  const body = React.useRef<HTMLDivElement>(null);
  const hours = Array.from({ length: 24 }, (_, hour) => hour);

  React.useLayoutEffect(() => {
    const element = body.current;
    if (element) element.scrollTop = (element.scrollHeight / 24) * FIRST_VISIBLE_HOUR;
  }, []);

  return (
    <div data-slot="time-grid" className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 border-b">
        <div className="w-14 shrink-0" />
        {columns.map((column) => (
          <div
            key={column.key}
            data-today={column.today || undefined}
            className="flex min-w-0 flex-1 flex-col gap-1 border-l px-1 pb-2 data-today:text-primary"
          >
            <div className="truncate px-1 font-medium text-sm">{column.label}</div>
            <div className="flex min-h-5 flex-col gap-0.5">{column.allDay}</div>
          </div>
        ))}
      </div>
      {/* The last hours scroll past the assistant's composer, when one floats over the panels. */}
      <div ref={body} className="min-h-0 flex-1 overflow-y-auto pb-(--frame-clearance)">
        <div className="relative flex h-288">
          <div className="relative w-14 shrink-0">
            {hours.slice(1).map((hour) => (
              <span
                key={hour}
                className="absolute right-2 -translate-y-1/2 text-muted-foreground text-xs tabular-nums"
                style={{ top: percent(hour * 60) }}
              >
                {hourLabel(hour)}
              </span>
            ))}
          </div>
          {columns.map((column) => (
            // biome-ignore lint/a11y/noStaticElementInteractions: empty slots; events and the "New" button are the keyboard ways.
            // biome-ignore lint/a11y/useKeyWithClickEvents: same.
            <div
              key={column.key}
              className="relative min-w-0 flex-1 border-l"
              onClick={(event) => {
                if (event.target !== event.currentTarget || !column.onSlotSelect) return;
                const { top, height } = event.currentTarget.getBoundingClientRect();
                const minutes = ((event.clientY - top) / height) * MINUTES_PER_DAY;
                column.onSlotSelect(Math.floor(minutes / 30) * 30);
              }}
            >
              {hours.slice(1).map((hour) => (
                <div
                  key={hour}
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 border-t"
                  style={{ top: percent(hour * 60) }}
                />
              ))}
              {placeEvents(column.events).map((event) => (
                <div
                  key={event.key}
                  className="absolute px-0.5"
                  style={{
                    top: percent(event.startMinutes),
                    height: `max(1.25rem, ${percent(event.endMinutes - event.startMinutes)})`,
                    left: `${(event.lane / event.lanes) * 100}%`,
                    width: `${100 / event.lanes}%`,
                  }}
                >
                  {event.node}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
