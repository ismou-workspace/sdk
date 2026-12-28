import { Directory, Surface } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';
import { nothing } from '../../samples-views.tsx';

const people = [
  { id: 'camille', name: 'Camille', phone: '06 00 00 00 12', email: 'camille@maison.example' },
  { id: 'charlotte', name: 'Charlotte', phone: '06 00 00 00 27', email: 'charlotte@example.com' },
  { id: 'odile', name: 'Odile', phone: '06 00 00 00 33' },
].map((person) => ({ ...person, onOpen: nothing }));

export default defineEntry({
  id: 'directory',
  name: 'Directory',
  group: 'views',
  text: 'The letter in a 44 margin, the number and the mail read in the row: the number copies, the mail writes.\nOn a phone, the name and its detail.',
  states: [
    {
      id: 'contacts',
      name: 'Contacts',
      render: () => (
        <Surface>
          <Directory entries={people} />
        </Surface>
      ),
    },
  ],
});
