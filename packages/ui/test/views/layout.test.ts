import { describe, expect, it } from 'vitest';
import {
  type CalendarEvent,
  isMultiDay,
  placeInLanes,
  segmentsOfDay,
} from '../../src/views/day-events.ts';
import { byLetter } from '../../src/views/directory.tsx';
import { justifyRows } from '../../src/views/justify.ts';
import { playTime } from '../../src/views/player.tsx';

describe('justifyRows', () => {
  it('fills every row to the width, the last one too', () => {
    const ratios = [1.33, 1.33, 1, 0.75, 1.33, 0.75, 1.5];
    const sizes = justifyRows(ratios, 800, 230, 8);
    let row: number[] = [];
    const rows: number[][] = [];
    for (const [index, size] of sizes.entries()) {
      expect(size.width / size.height).toBeCloseTo(ratios[index] as number);
      const used = row.reduce((sum, width) => sum + width + 8, 0) + size.width;
      if (used > 800) {
        rows.push(row);
        row = [];
      }
      row.push(size.width);
    }
    rows.push(row);
    for (const widths of rows) {
      const used = widths.reduce((sum, width) => sum + width, 8 * (widths.length - 1));
      expect(used).toBeGreaterThan(798);
      expect(used).toBeLessThanOrEqual(800);
    }
  });

  it('does not blow up a lone narrow tile', () => {
    expect(justifyRows([0.75], 800, 230, 8)[0]?.height).toBeCloseTo(437, 0);
  });
});

const event = (start: string, end: string, allDay = false): CalendarEvent => ({
  id: start,
  title: 'Train',
  start: new Date(start),
  end: new Date(end),
  allDay,
  tint: 'coral',
  onOpen: () => {},
});

describe('a moment over days', () => {
  it('stays among the hours under 24, cut where it goes on', () => {
    const night = event('2026-08-24T21:30', '2026-08-25T08:00');
    expect(isMultiDay(night)).toBe(false);
    expect(segmentsOfDay([night], new Date('2026-08-24T00:00'))).toMatchObject([
      { from: 1290, to: 1440, continuesBefore: false, continuesAfter: true },
    ]);
    expect(segmentsOfDay([night], new Date('2026-08-25T00:00'))).toMatchObject([
      { from: 0, to: 480, continuesBefore: true, continuesAfter: false },
    ]);
  });

  it('goes to the top from 24 hours, or for a whole day', () => {
    expect(isMultiDay(event('2026-08-24T08:00', '2026-08-25T08:00'))).toBe(true);
    expect(isMultiDay(event('2026-08-24T00:00', '2026-08-25T00:00', true))).toBe(true);
  });

  it('puts overlapping ones side by side', () => {
    const placed = placeInLanes([
      { from: 60, to: 180 },
      { from: 120, to: 240 },
      { from: 300, to: 360 },
    ]);
    expect(placed.map(({ lane, lanes }) => [lane, lanes])).toEqual([
      [0, 2],
      [1, 2],
      [0, 1],
    ]);
  });
});

describe('byLetter', () => {
  it('files accented names under their plain letter, in order, # last', () => {
    const entry = (name: string) => ({ id: name, name, onOpen: () => {} });
    const groups = byLetter([entry('Zoé'), entry('Émile'), entry('Eva'), entry('42')], 'fr');
    expect(groups.map((group) => [group.letter, group.entries.map((e) => e.name)])).toEqual([
      ['E', ['Émile', 'Eva']],
      ['Z', ['Zoé']],
      ['#', ['42']],
    ]);
  });
});

describe('playTime', () => {
  it('writes minutes and seconds, hours when there are', () => {
    expect([playTime(12), playTime(73), playTime(3727), playTime(Number.NaN)]).toEqual([
      '0:12',
      '1:13',
      '1:02:07',
      '0:00',
    ]);
  });
});
