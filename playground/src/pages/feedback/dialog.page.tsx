import { Button, Dialog } from '@ismou-workspace/ui';
import * as React from 'react';
import { defineEntry } from '../../catalogue/entry.ts';

function Demo({ long = false, startOpen = true }: { long?: boolean; startOpen?: boolean }) {
  const [open, setOpen] = React.useState(startOpen);
  const close = () => setOpen(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Delete a photo</Button>
      <Dialog
        open={open}
        onClose={close}
        title="Delete “Finger over the lens” for good?"
        actions={
          <>
            <Button onClick={close}>Keep</Button>
            <Button variant="danger" onClick={close}>
              Delete
            </Button>
          </>
        }
      >
        <p>No one can bring it back, Artemis neither.</p>
        {long &&
          Array.from({ length: 24 }, (_, index) => (
            <p key={index}>Line {index + 1} of what a long form holds.</p>
          ))}
      </Dialog>
    </>
  );
}

export default defineEntry({
  id: 'dialog',
  name: 'Dialog',
  group: 'feedback',
  text: 'One decision: the title is the question, the buttons are verbs, never “OK”. What can be undone opens none. 480 wide at most, margin and radius 28, veil 40 %, rises 8 in 220 ms.\nOn a phone, a sheet at 8 from the edges, two buttons of 56.',
  states: [
    { id: 'open', name: 'A decision', overlay: true, render: () => <Demo /> },
    { id: 'long', name: 'Long: its buttons stay', overlay: true, render: () => <Demo long /> },
    { id: 'closed', name: 'To try', render: () => <Demo startOpen={false} /> },
  ],
});
