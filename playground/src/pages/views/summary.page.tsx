import { Summary } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';
import { nothing } from '../../samples-views.tsx';

export default defineEntry({
  id: 'summary',
  name: 'Summary',
  group: 'views',
  text: 'A ring of 88, a sentence with the number, one action, 20 apart. One per page, on top.\nOn a phone, the button goes under.',
  states: [
    {
      id: 'vault',
      name: 'A vault',
      render: () => (
        <Summary
          value={60}
          title="6 of 10 are strong"
          detail="1 in a leak, 2 used twice, 1 too short"
          action={{ label: 'Look for leaks', onAct: nothing }}
        />
      ),
    },
  ],
});
