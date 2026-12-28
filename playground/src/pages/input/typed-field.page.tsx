import { FieldPair, Surface, TypedField } from '@ismou-workspace/ui';
import { useState } from 'react';
import { defineEntry } from '../../catalogue/entry.ts';

const phones = ['Mobile', 'Home', 'Work', 'Other'].map((label) => ({ value: label, label }));
const kinds = [
  { value: 'text', label: 'Text' },
  { value: 'hidden', label: 'Hidden' },
  { value: 'link', label: 'Link' },
];

function Demo() {
  const [phone, setPhone] = useState('Mobile');
  const [name, setName] = useState('Secret question');
  const [value, setValue] = useState('The name of the cat');
  const [kind, setKind] = useState('hidden');
  return (
    <Surface className="mx-auto grid w-[min(440px,100%)] grid-cols-1 gap-5">
      <TypedField
        label="Telephone"
        type="tel"
        defaultValue="06 00 00 00 51"
        kinds={phones}
        kind={phone}
        onKindChange={setPhone}
      />
      <FieldPair
        name={name}
        onNameChange={setName}
        value={value}
        onValueChange={setValue}
        kinds={kinds}
        kind={kind}
        onKindChange={setKind}
        onRemove={() => setValue('')}
      />
    </Surface>
  );
}

export default defineEntry({
  id: 'typed-field',
  name: 'TypedField',
  group: 'input',
  text: 'Mobile or home: a small pill in the field, before the value, 32 high and 148 wide at most. A name one writes oneself stacks over its value, and one cross takes both.\nOn a phone, the same.',
  states: [{ id: 'kinds', name: 'With its kind', render: () => <Demo /> }],
});
