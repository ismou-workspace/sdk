import { MultiDayEvent } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';
import { nothing } from '../../samples-views.tsx';

export default defineEntry({
  id: 'multi-day-event',
  name: 'MultiDayEvent',
  group: 'views',
  text: 'Under 24 hours, a moment stays in the grid, even over midnight; from there it goes to the top band. Where it goes on, the edge is cut square: round means it ends here.',
  states: [
    {
      id: 'sides',
      name: 'Going on, ending',
      render: () => (
        <div className="grid grid-cols-2 gap-2">
          <MultiDayEvent title="Night train" tint="coral" continuesAfter onOpen={nothing} />
          <MultiDayEvent title="Night train" tint="coral" continuesBefore onOpen={nothing} />
        </div>
      ),
    },
  ],
});
