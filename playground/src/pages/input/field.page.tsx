import { Field, Surface } from '@ismou-workspace/ui';
import { useState } from 'react';
import { defineEntry } from '../../catalogue/entry.ts';

function Search() {
  const [query, setQuery] = useState('pornic');
  return (
    <Field
      search
      label="Search the list"
      value={query}
      onChange={(event) => setQuery(event.target.value)}
      onClear={() => setQuery('')}
    />
  );
}

const form = 'mx-auto grid w-[min(440px,100%)] gap-5';

export default defineEntry({
  id: 'field',
  name: 'Field',
  group: 'input',
  text: 'The name is above, never inside. Help is read before the error, which says what to do and comes once the field is left. 44 high, 18 before the first letter, a halo of 4 while writing.\nOn a phone, text of 16 at least, so it does not zoom.',
  states: [
    {
      id: 'filled',
      name: 'Filled',
      render: () => (
        <Surface className={form}>
          <Field label="Name of the folder" placeholder="Winter holidays" />
          <Field label="Address of your Ismou" defaultValue="house" suffix=".example" />
          <Field
            label="Mail"
            defaultValue="odile@"
            error="The end of the address is missing, after the @."
          />
          <Field
            label="Password"
            type="password"
            defaultValue="visible-example"
            help="Twelve signs or more."
          />
        </Surface>
      ),
    },
    {
      id: 'search',
      name: 'Search and disabled',
      render: () => (
        <Surface className={form}>
          <Search />
          <Field label="Cannot be changed" defaultValue="house.example" disabled />
        </Surface>
      ),
    },
  ],
});
