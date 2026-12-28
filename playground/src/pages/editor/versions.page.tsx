import { Surface } from '@ismou-workspace/ui';
import { Versions } from '@ismou-workspace/ui/editor';
import { defineEntry } from '../../catalogue/entry.ts';
import { nothing } from '../../samples-views.tsx';

const versions = [
  { id: 'now', when: 'Now', detail: 'You, 26 words' },
  { id: 'yesterday', when: 'Yesterday at 21:04', detail: 'You, 8 words' },
  { id: 'sunday', when: 'Sunday at 11:20', detail: 'Mum, 9 words' },
];

const demo = (props: Partial<React.ComponentProps<typeof Versions>>) => (
  <Versions versions={versions} selected="yesterday" onSelect={nothing} {...props}>
    <p>She measures nothing.</p>
    <p>Pancakes: let the batter rest.</p>
  </Versions>
);

export default defineEntry({
  id: 'versions',
  name: 'Versions',
  group: 'editor',
  text: 'At the left, when and by whom; at the right, what the page said: a list of 240, 28 between. Restoring a version makes a new one, so nothing asks.\nOn a phone, the list above the page.',
  states: [
    { id: 'list', name: 'Three versions', render: () => <Surface>{demo({})}</Surface> },
    { id: 'loading', name: 'Loading', render: () => demo({ status: 'loading' }) },
    {
      id: 'failed',
      name: 'Could not load',
      render: () => demo({ status: 'failed', onRetry: nothing }),
    },
    { id: 'none', name: 'None yet', render: () => demo({ versions: [] }) },
  ],
});
