import type { Tint } from '@ismou-workspace/contracts';
import type { MenuItem } from '../lib/types.ts';

const DAY = 24 * 60 * 60 * 1000;

/** What someone said to an invitation; `needs-action` while nothing. */
export type GuestAnswer = 'needs-action' | 'accepted' | 'tentative' | 'declined';

/** How a moment stands: invited and still to answer, or refused; or only known to be taken. */
export type EventState = 'pending' | 'declined' | 'busy';

/** A moment of a calendar. */
export interface CalendarEvent {
  id: string;
  title: string;
  /** A second line: a time, a place. */
  detail?: string;
  start: Date;
  /** Not included: an all-day event ends at the midnight that follows it. */
  end: Date;
  allDay?: boolean;
  /** Its calendar's colour. */
  tint: Tint;
  state?: EventState;
  /** An attached photo, which becomes its ground. */
  image?: string;
  onOpen: () => void;
  /** Can be dragged and stretched. */
  movable?: boolean;
  /** What a right click (or a long press) offers on it. */
  menu?: MenuItem[];
}

export const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

export const sameDay = (a: Date, b: Date) => startOfDay(a).getTime() === startOfDay(b).getTime();

export const dayAfter = (date: Date, days = 1) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

/** Under 24 hours it stays among the hours, even over midnight; from there it goes to the top. */
export const isMultiDay = ({
  start,
  end,
  allDay,
}: Pick<CalendarEvent, 'start' | 'end' | 'allDay'>) =>
  Boolean(allDay) || end.getTime() - start.getTime() >= DAY;

export interface DaySegment {
  event: CalendarEvent;
  /** Minutes since the day's midnight. */
  from: number;
  to: number;
  /** It goes on before this day, or after it: that side is cut square. */
  continuesBefore: boolean;
  continuesAfter: boolean;
}

/** What of each event falls on a day. */
export function segmentsOfDay(events: readonly CalendarEvent[], day: Date): DaySegment[] {
  const first = startOfDay(day);
  const next = dayAfter(first);
  const minutes = (date: Date) => date.getHours() * 60 + date.getMinutes();
  return events
    .filter((event) => event.start < next && event.end > first)
    .map((event) => ({
      event,
      from: event.start < first ? 0 : minutes(event.start),
      to: event.end >= next ? 24 * 60 : minutes(event.end),
      continuesBefore: event.start < first,
      continuesAfter: event.end > next,
    }));
}

export type Placed<T> = T & { lane: number; lanes: number };

/**
 * Lays overlapping segments side by side: each group overlapping one another shares the width in
 * as many lanes as it needs at once, each in the first lane free at its start.
 */
export function placeInLanes<T extends { from: number; to: number }>(
  segments: readonly T[],
): Placed<T>[] {
  const sorted = [...segments].sort((a, b) => a.from - b.from || b.to - a.to);
  const placed: Placed<T>[] = [];
  let group: Placed<T>[] = [];
  let groupEnd = -1;
  const close = () => {
    const lanes = Math.max(1, ...group.map((entry) => entry.lane + 1));
    for (const entry of group) entry.lanes = lanes;
    group = [];
  };
  for (const segment of sorted) {
    if (segment.from >= groupEnd) close();
    const ends: number[] = [];
    for (const other of group) ends[other.lane] = Math.max(ends[other.lane] ?? 0, other.to);
    let lane = ends.findIndex((end) => end <= segment.from);
    if (lane < 0) lane = ends.length;
    const entry = { ...segment, lane, lanes: 1 };
    group.push(entry);
    placed.push(entry);
    groupEnd = Math.max(groupEnd, segment.to);
  }
  close();
  return placed;
}
