import { Account } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';
import { SAMPLES } from '../../samples.ts';

const nothing = () => {};
const account = (open: boolean) => (
  <div className="flex justify-end">
    <Account
      {...(open && { open })}
      person={{ name: 'Sacha', email: 'sacha@house.example', photo: SAMPLES.poppies }}
      appSettings={{ app: 'Mail', onSelect: nothing }}
      onSettings={nothing}
      onSources={nothing}
      onPeople={nothing}
      onSignOut={nothing}
      storage={{ used: 19, text: '38 GB of 200, at home' }}
    />
  </div>
);

export default defineEntry({
  id: 'account',
  name: 'Account',
  group: 'frame',
  text: 'One’s photo, top right of every app, 36 in a zone of 44. This app’s settings first, then all settings, sources, people, shortcuts, signing out, and the storage, read only here.\nOn a phone the menu rises from the bottom.',
  states: [
    { id: 'open', name: 'Open', overlay: true, render: () => account(true) },
    { id: 'closed', name: 'Its photo', render: () => account(false) },
  ],
});
