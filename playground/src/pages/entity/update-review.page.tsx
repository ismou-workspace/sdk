import { Button, UpdateReview } from '@ismou-workspace/ui';
import * as React from 'react';
import { defineEntry } from '../../catalogue/entry.ts';
import { REMIND } from '../../samples-entity.ts';

function Demo() {
  const [open, setOpen] = React.useState(true);
  const close = () => setOpen(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Review</Button>
      <UpdateReview
        open={open}
        onClose={close}
        appName="Contacts"
        changes={[
          {
            label: 'Address',
            from: 'maison.example/contacts',
            to: 'people.maison.example',
          },
          { label: 'Types', to: 'Adds “Label”' },
        ]}
        added={[REMIND]}
        onAccept={close}
        onDeny={close}
      />
    </>
  );
}

export default defineEntry({
  id: 'update-review',
  name: 'UpdateReview',
  group: 'entity',
  text: 'An update asking for more rights waits for an answer: the old struck through then the new, “New” on each right added, two buttons. The app keeps its rights meanwhile.\nOn a phone, a sheet with two big buttons.',
  states: [{ id: 'asking', name: 'Asking', overlay: true, render: () => <Demo /> }],
});
