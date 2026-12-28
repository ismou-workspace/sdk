import { Button, type Toast, Toasts } from '@ismou-workspace/ui';
import * as React from 'react';
import { defineEntry } from '../../catalogue/entry.ts';

function Demo() {
  const [toast, setToast] = React.useState<Toast>();
  return (
    <div className="grid justify-items-center gap-3">
      <Toasts toast={toast} onDismiss={() => setToast(undefined)} />
      <Button
        onClick={() =>
          setToast({
            id: String(Date.now()),
            text: 'Note moved to trash',
            onUndo: () => setToast(undefined),
          })
        }
      >
        See it for real
      </Button>
    </div>
  );
}

export default defineEntry({
  id: 'toasts',
  name: 'Toasts',
  group: 'feedback',
  text: 'What just happened, above the bar, one at a time: ink, 44, 12 from the bar. 8 s with Undo, 4 without.\nOn a phone, the same place.',
  states: [
    {
      id: 'undo',
      name: 'With Undo',
      render: () => (
        <Toasts
          toast={{ id: 'a', text: 'Note moved to trash', onUndo: () => {} }}
          onDismiss={() => {}}
        />
      ),
    },
    {
      id: 'plain',
      name: 'Without',
      render: () => <Toasts toast={{ id: 'b', text: 'Link copied' }} onDismiss={() => {}} />,
    },
    {
      id: 'busy',
      name: 'Undoing',
      render: () => (
        <Toasts
          toast={{ id: 'c', text: 'Note moved to trash', onUndo: () => {}, busy: true }}
          onDismiss={() => {}}
        />
      ),
    },
    { id: 'live', name: 'To try', render: () => <Demo /> },
  ],
});
