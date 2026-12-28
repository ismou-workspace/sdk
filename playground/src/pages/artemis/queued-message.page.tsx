import { QueuedMessage } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';

export default defineEntry({
  id: 'queued-message',
  name: 'QueuedMessage, Reaction',
  group: 'artemis',
  text: 'One doesn’t wait one’s turn: a message written while she works is grey and says when she reads it. Sometimes she answers only with a sign, on the bubble’s corner (28 × 32).',
  states: [
    {
      id: 'queued',
      name: 'Waiting to be read',
      render: () => (
        <div className="flex flex-col gap-1.5">
          <QueuedMessage when="She’ll read it after this step">tidy its photos too</QueuedMessage>
        </div>
      ),
    },
  ],
});
