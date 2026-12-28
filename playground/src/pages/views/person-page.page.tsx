import { PersonPage } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';
import { SAMPLES } from '../../samples.ts';

const lines = [
  { label: 'Phone', value: '06 00 00 00 51', href: 'tel:+33600000051' },
  { label: 'Mail', value: 'tom@atelier.example', href: 'mailto:tom@atelier.example' },
  { label: 'Address', value: '12, rue de la Scierie' },
];

export default defineEntry({
  id: 'person-page',
  name: 'PersonPage',
  group: 'views',
  text: 'The photo large at the left (340, radius 28), lines of 72 with a rule, a small label over the value, a button that copies.\nOn a phone, the photo above, 5 to 4.',
  states: [
    {
      id: 'photo',
      name: 'With a photo',
      render: () => <PersonPage name="Tom" photo={SAMPLES.dusk} lines={lines} />,
    },
    { id: 'drawn', name: 'Without one', render: () => <PersonPage name="Tom" lines={lines} /> },
  ],
});
