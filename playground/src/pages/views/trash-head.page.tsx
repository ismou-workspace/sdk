import { TrashHead } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';
import { nothing } from '../../samples-views.tsx';

export default defineEntry({
  id: 'trash-head',
  name: 'TrashHead',
  group: 'views',
  text: 'The same sentence in every app: kept 30 days. One pale red button empties, and asks.\nOn a phone, the button goes under the sentence.',
  states: [
    {
      id: 'head',
      name: 'At the top of a trash',
      render: () => <TrashHead onEmpty={nothing} />,
    },
  ],
});
