import { ActionTrace } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';
import { SAMPLES } from '../../samples.ts';
import { nothing } from '../../samples-views.tsx';

export default defineEntry({
  id: 'action-trace',
  name: 'ActionTrace',
  group: 'artemis',
  text: 'Acting on the open page, she leaves a line under her answer: the app (24), the gesture, one way out. Undo when the thing can be, See when it is elsewhere.',
  states: [
    {
      id: 'lines',
      name: 'Two gestures',
      render: () => (
        <ActionTrace
          items={[
            {
              id: 'open',
              app: SAMPLES.poppies,
              text: 'Opened on Friday 4 September',
              ways: [{ kind: 'see', onAct: nothing }],
            },
            {
              id: 'add',
              app: SAMPLES.field,
              text: 'A line added to “Painting the kitchen”',
              ways: [{ kind: 'undo', onAct: nothing }],
            },
          ]}
        />
      ),
    },
  ],
});
