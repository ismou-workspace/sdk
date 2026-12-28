import { NoteCard, NoteGrid } from '@ismou-workspace/ui';
import * as React from 'react';
import { defineEntry } from '../../catalogue/entry.ts';
import { SAMPLES } from '../../samples.ts';
import { nothing } from '../../samples-views.tsx';

function Demo() {
  const [items, setItems] = React.useState([
    { id: 'sun', label: 'Sun cream', done: true },
    { id: 'bowl', label: 'Dog bowl', done: false },
    { id: 'net', label: 'Landing net', done: false },
  ]);
  return (
    <NoteGrid>
      <NoteCard title="The mushroom corner" image={SAMPLES.field} onOpen={nothing}>
        Behind the second fence, not the first.
      </NoteCard>
      <NoteCard
        title="Suitcase for Pornic"
        tint="peach"
        items={items}
        onToggle={(id, done) =>
          setItems((current) => current.map((item) => (item.id === id ? { ...item, done } : item)))
        }
        onOpen={nothing}
      />
    </NoteGrid>
  );
}

export default defineEntry({
  id: 'note-card',
  name: 'NoteCard, NoteGrid',
  group: 'views',
  text: 'A note is shown by what it says, on white or a chosen pastel, 7 lines at most; its boxes tick without opening it. Box 28, picture 20.\nOn a phone, two a row.',
  states: [{ id: 'notes', name: 'Notes', render: () => <Demo /> }],
});
