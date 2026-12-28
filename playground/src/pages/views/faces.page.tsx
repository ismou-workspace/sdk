import { Faces } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';
import { SAMPLES } from '../../samples.ts';
import { nothing } from '../../samples-views.tsx';

const people = [
  { id: 'odile', name: 'Granny Odile', ratio: 0.75, image: SAMPLES.meadow },
  { id: 'camille', name: 'Camille', ratio: 0.75, image: SAMPLES.dusk },
  { id: 'lou', name: 'Lou', ratio: 1, image: SAMPLES.poppies },
  { id: 'tom', name: 'Tom', ratio: 0.75, image: SAMPLES.sea },
].map((person) => ({ ...person, onOpen: nothing }));

export default defineEntry({
  id: 'faces',
  name: 'Faces',
  group: 'views',
  text: 'Those one is close to, large: the wall, with the name always written. Rows of about 330.\nOn a phone, 210, 4 apart.',
  states: [{ id: 'people', name: 'People', render: () => <Faces label="People" items={people} /> }],
});
