import { MonthGrid } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';
import { day, nothing } from '../../samples-views.tsx';

const moments: Record<number, [string, 'mint' | 'lilac' | 'coral' | 'blue'][]> = {
  18: [['Dinner', 'mint']],
  20: [['Bike', 'lilac']],
  24: [
    ['Vet', 'lilac'],
    ['Swimming', 'coral'],
    ['Eggs', 'coral'],
  ],
  26: [['Eggs', 'coral']],
  28: [['Pornic', 'blue']],
  29: [['Barbecue', 'mint']],
};
const days = Array.from({ length: 14 }, (_, index) => day(index - 7));

export default defineEntry({
  id: 'month-grid',
  name: 'MonthGrid',
  group: 'views',
  text: 'A box per day, 112 high: the first moments, then how many are left. Today in ink. A day opens. An invitation still to answer is only outlined; a refused one is struck through.\nOn a phone, a dot per moment.',
  states: [
    {
      id: 'month',
      name: 'A month',
      render: () => (
        <MonthGrid
          days={days}
          month={7}
          today={day(0)}
          onOpen={nothing}
          moments={(date) =>
            (moments[date.getDate()] ?? []).map(([title, tint]) => ({
              id: title,
              title,
              tint,
              ...(title === 'Swimming' && { state: 'pending' as const }),
              ...(title === 'Bike' && { state: 'declined' as const }),
            }))
          }
        />
      ),
    },
  ],
});
