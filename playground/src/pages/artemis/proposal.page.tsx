import { Proposal } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';
import { nothing } from '../../samples-views.tsx';

export default defineEntry({
  id: 'proposal',
  name: 'Proposal',
  group: 'artemis',
  text: 'When she would rather have your agreement first: who, what, and one button with the exact verb. 340 wide at most; it shows exactly what will leave.',
  states: [
    {
      id: 'mail',
      name: 'A mail to send',
      render: () => (
        <Proposal to="To Granny Odile" verb="Send" onAct={nothing} onEdit={nothing}>
          We’ll come on Wednesday for the eggs. Keep us some pancakes.
        </Proposal>
      ),
    },
  ],
});
