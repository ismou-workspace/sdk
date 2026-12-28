import { Button, Empty } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';

export default defineEntry({
  id: 'empty',
  name: 'Empty',
  group: 'feedback',
  text: 'What will come here, and how. No drawing, no excuse. Title 28, 72 above and below.\nOn a phone, the same.',
  states: [
    {
      id: 'plain',
      name: 'Nothing yet',
      render: () => (
        <Empty title="Nothing here yet">Drop a photo, or touch the + at the bottom.</Empty>
      ),
    },
    {
      id: 'action',
      name: 'With its action',
      render: () => (
        <Empty title="No calendar yet" action={<Button variant="ink">Add one</Button>}>
          Yours, or one from another account.
        </Empty>
      ),
    },
  ],
});
