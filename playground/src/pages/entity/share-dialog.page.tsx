import { Button, ShareDialog, type ShareEntry } from '@ismou-workspace/ui';
import * as React from 'react';
import { defineEntry } from '../../catalogue/entry.ts';

type Level = 'busy' | 'view' | 'edit';

const sacha = { id: 'sacha', name: 'Sacha', email: 'sacha@maison.example' };
const camille = { id: 'camille', name: 'Camille', email: 'camille@maison.example' };
const odile = { id: 'odile', name: 'Granny Odile', email: 'odile@maison.example' };
const others = [
  { id: 'mum', name: 'Mum', email: 'mum@maison.example' },
  { id: 'tom', name: 'Tom', email: 'tom@atelier.example' },
];

function Demo({ you = 'sacha', several = false }: { you?: string; several?: boolean }) {
  const [open, setOpen] = React.useState(true);
  const [search, setSearch] = React.useState('');
  const [entries, setEntries] = React.useState<ShareEntry<Level>[]>([
    { person: sacha, level: 'owner' },
    { person: camille, level: several ? 'mixed' : 'edit' },
    { person: odile, level: 'view', inheritedFrom: 'Holidays' },
  ]);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Share</Button>
      <ShareDialog<Level>
        open={open}
        onClose={() => setOpen(false)}
        title="Share “Pornic”"
        description="They will see everything in it."
        you={you}
        entries={entries}
        levels={[
          ...(several ? [{ value: 'busy' as const, label: 'Busy times only' }] : []),
          { value: 'view', label: 'View' },
          { value: 'edit', label: 'Edit', description: 'Change and add' },
        ]}
        canManage={you === 'sacha'}
        search={search}
        onSearchChange={setSearch}
        results={others}
        onAdd={(person, level) => setEntries((now) => [...now, { person, level }])}
        onChangeLevel={(id, level) =>
          setEntries((now) =>
            now.map((entry) => (entry.person.id === id ? { ...entry, level } : entry)),
          )
        }
        onRemove={(id) => setEntries((now) => now.filter((entry) => entry.person.id !== id))}
        onLeave={() => setOpen(false)}
      />
    </>
  );
}

export default defineEntry({
  id: 'share-dialog',
  name: 'ShareDialog',
  group: 'entity',
  text: 'The same for a folder, a note, a calendar, a vault or a card: search, touch, done. What one can do is a pill at the end of the line; what comes from above says so and can’t change. One button, “Done”. 560 wide.\nOn a phone, a sheet, the search above the keyboard.',
  states: [
    { id: 'owner', name: 'Sharing', overlay: true, render: () => <Demo /> },
    { id: 'several', name: 'Several things', overlay: true, render: () => <Demo several /> },
    {
      id: 'reader',
      name: 'Who only reads it',
      overlay: true,
      render: () => <Demo you="camille" />,
    },
  ],
});
