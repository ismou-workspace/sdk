import { EditInPlace, Surface } from '@ismou-workspace/ui';
import { useState } from 'react';
import { defineEntry } from '../../catalogue/entry.ts';

function Demo() {
  const [name, setName] = useState('Holidays');
  const [note, setNote] = useState('');
  return (
    <Surface className="mx-auto grid w-[min(440px,100%)] justify-items-start gap-3">
      <EditInPlace label="Name" value={name} onKeep={setName} />
      <EditInPlace label="Note" value={note} empty="Add a note" onKeep={setNote} />
      <EditInPlace
        label="Refused"
        value="Press me, change, press Enter"
        onKeep={() => Promise.reject(new Error('That name is taken. Try another.'))}
      />
    </Surface>
  );
}

export default defineEntry({
  id: 'edit-in-place',
  name: 'EditInPlace',
  group: 'input',
  text: 'A value becomes its field where it is: Enter keeps, Escape leaves. Refused, the text stays with the reason under it.\nOn a phone, the keyboard’s tick keeps.',
  states: [{ id: 'values', name: 'Values', render: () => <Demo /> }],
});
