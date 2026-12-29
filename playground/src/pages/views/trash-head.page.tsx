import { TrashHead } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';
import { nothing } from '../../samples-views.tsx';

export default defineEntry({
  id: 'trash-head',
  name: 'TrashHead',
  group: 'views',
  text: 'The same sentence in every app: items are deleted permanently after 30 days. The sentence and one red button that empties, and asks, on one line, full width, 16 above the list.\nOn a phone, the button goes under the sentence.',
  states: [
    {
      id: 'head',
      name: 'At the top of a trash',
      render: () => <TrashHead onEmpty={nothing} />,
    },
  ],
});
