import { describe, expect, it } from 'vitest';
import { placeEvents, type TimeGridEvent } from '../../src/layout/time-grid.tsx';

const event = (key: string, startMinutes: number, endMinutes: number): TimeGridEvent => ({
  key,
  startMinutes,
  endMinutes,
  node: null,
});

const layout = (events: TimeGridEvent[]) =>
  Object.fromEntries(placeEvents(events).map(({ key, lane, lanes }) => [key, [lane, lanes]]));

describe('placeEvents', () => {
  it('gives the whole width to events that do not overlap, even back to back', () => {
    expect(layout([event('a', 60, 120), event('b', 120, 180), event('c', 300, 360)])).toEqual({
      a: [0, 1],
      b: [0, 1],
      c: [0, 1],
    });
  });

  it('puts overlapping events side by side, the longer one first when they start together', () => {
    expect(
      layout([event('short', 60, 90), event('long', 60, 180), event('late', 100, 130)]),
    ).toEqual({
      long: [0, 2],
      short: [1, 2],
      late: [1, 2],
    });
  });

  it('reuses a freed lane, and every event of a group shares the group’s widest count', () => {
    // a ─────────┐
    // b ───┐ c ──┘ (c starts when b ended: back in b's lane)
    expect(layout([event('a', 0, 240), event('b', 30, 90), event('c', 90, 150)])).toEqual({
      a: [0, 2],
      b: [1, 2],
      c: [1, 2],
    });
  });

  it('keeps separate groups apart: a crowd in the morning does not narrow the afternoon', () => {
    const placed = layout([
      event('a', 0, 60),
      event('b', 0, 60),
      event('c', 0, 60),
      event('d', 600, 660),
    ]);

    expect(placed.a?.[1]).toBe(3);
    expect(placed.d).toEqual([0, 1]);
  });

  it('does not reorder or mutate what it is given', () => {
    const events = [event('b', 120, 180), event('a', 0, 60)];

    placeEvents(events);

    expect(events.map(({ key }) => key)).toEqual(['b', 'a']);
  });
});
