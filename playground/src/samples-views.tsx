import { type CalendarEvent, Paper, type WallItem, Waveform } from '@ismou-workspace/ui';
import { SAMPLES } from './samples.ts';

export const nothing = () => {};

export const recipe = (
  <Paper>
    <b className="mb-2 block text-body text-ink">Mulberry tart</b>
    <span className="block">A pastry, 600 g of mulberries, two eggs, 100 g of sugar.</span>
    <span className="mt-1.5 block">Crush a handful at the bottom: they drink the paste.</span>
  </Paper>
);

export const budget = (
  <Paper>
    <b className="mb-2 block text-body text-ink">Budget</b>
    {[
      ['Rent', '870'],
      ['Canteen', '112'],
      ['Kibble', '48'],
      ['Lou’s bike', '90'],
    ].map(([label, amount]) => (
      <span key={label} className="flex justify-between border-line border-b py-1">
        <span>{label}</span>
        <span className="tabular-nums">{amount}</span>
      </span>
    ))}
  </Paper>
);

export const LEVELS = [
  0.5, 0.3, 0.2, 0.7, 0.9, 0.6, 0.6, 0.25, 0.8, 0.3, 1, 0.4, 0.3, 0.55, 0.85, 0.85, 0.65, 0.4, 0.35,
  0.9, 0.4,
];

export const WALL: WallItem[] = [
  { id: 'dune', name: 'Dune in the morning', ratio: 1.333, image: SAMPLES.dune, onOpen: nothing },
  {
    id: 'tart',
    name: 'Mulberry tart',
    ratio: 0.78,
    kind: 'document',
    tint: 'blue',
    paper: recipe,
    onOpen: nothing,
  },
  { id: 'poppies', name: 'Poppies', ratio: 1, image: SAMPLES.poppies, onOpen: nothing },
  { id: 'meadow', name: 'The meadow', ratio: 0.75, image: SAMPLES.meadow, onOpen: nothing },
  { id: 'sea', name: 'The cove', ratio: 1.333, image: SAMPLES.sea, onOpen: nothing },
  {
    id: 'budget',
    name: 'Budget',
    ratio: 0.85,
    kind: 'spreadsheet',
    tint: 'mint',
    paper: budget,
    onOpen: nothing,
  },
  {
    id: 'note',
    name: 'Voice note',
    ratio: 1,
    kind: 'audio',
    tint: 'lilac',
    paper: <Waveform levels={LEVELS} className="min-h-0 flex-1 px-5 pt-5" />,
    duration: '1:13',
    onOpen: nothing,
  },
];

/** Monday 24 August 2026, in the reader's own zone. */
export const day = (offset: number, hours = 0, minutes = 0) =>
  new Date(2026, 7, 24 + offset, hours, minutes);

export const WEEK = [0, 1, 2, 3, 4].map((offset) => day(offset));

const moment = (
  id: string,
  title: string,
  tint: CalendarEvent['tint'],
  start: Date,
  end: Date,
  more: Partial<CalendarEvent> = {},
): CalendarEvent => ({ id, title, tint, start, end, onOpen: nothing, ...more });

export const EVENTS: CalendarEvent[] = [
  moment('vet', 'Vet', 'lilac', day(0, 9), day(0, 10), { movable: true }),
  moment('pool', 'Swimming', 'coral', day(0, 15), day(0, 16)),
  moment('studio', 'Workshop', 'blue', day(1, 12), day(1, 14), {
    detail: '12:00',
    movable: true,
  }),
  moment('eggs', 'Eggs at Granny’s', 'coral', day(2, 12), day(2, 13, 30)),
  moment('walk', 'Walk', 'mint', day(2, 14, 30), day(2, 17), { image: SAMPLES.dusk }),
  moment('camille', 'Camille', 'mint', day(3, 9, 30), day(3, 10, 30)),
  moment('call', 'Call the school', 'butter', day(3, 10), day(3, 10, 30)),
  moment('pornic', 'Pornic', 'blue', day(4, 10), day(4, 14), {
    detail: 'Leaving at 10:00',
    image: SAMPLES.sea,
  }),
  moment('holidays', 'Holidays', 'peach', day(3), day(6), { allDay: true }),
];
