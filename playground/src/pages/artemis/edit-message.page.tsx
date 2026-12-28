import { EditMessage } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';
import { nothing } from '../../samples-views.tsx';

export default defineEntry({
  id: 'edit-message',
  name: 'EditMessage',
  group: 'artemis',
  text: 'The message becomes a field again, in its place, 520 at most: sending redoes what follows, and the former is not lost.\nOn a phone, the whole width.',
  states: [
    {
      id: 'editing',
      name: 'Editing',
      render: () => (
        <div className="flex flex-col">
          <EditMessage
            initial="Write me a script that files the photos by month."
            onSend={nothing}
            onCancel={nothing}
          />
        </div>
      ),
    },
  ],
});
