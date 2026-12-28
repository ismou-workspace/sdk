import { Answer } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';
import { nothing } from '../../samples-views.tsx';

export default defineEntry({
  id: 'answer',
  name: 'Answer',
  group: 'artemis',
  text: 'She answers above the bar, without changing screen: 1 to 3 sentences, then the things. What she did shows behind, and can be undone. The same answer is in the conversation.',
  states: [
    {
      id: 'done',
      name: 'What she did',
      render: () => (
        <Answer
          actions={[
            { label: 'See', onAct: nothing },
            { label: 'Undo', onAct: nothing },
          ]}
        >
          <p>Done. 3 photos are in “August photos”, and I touched nothing else.</p>
        </Answer>
      ),
    },
  ],
});
