import { SectionHead } from '@ismou-workspace/ui/showcase';
import { defineEntry } from '../../catalogue/entry.ts';

export default defineEntry({
  id: 'section-head',
  name: 'SectionHead',
  group: 'showcase',
  text: 'A large title at the left, a sentence at the right, level at their feet; three columns at most below. The title 88, 56 before what follows, 168 between two sections. Outside the apps, the only place where text passes 50.\nOn a phone, 40, one under the other.',
  states: [
    {
      id: 'head',
      name: 'A title and its columns',
      render: () => (
        <SectionHead
          title="Real life"
          columns={[
            { title: 'Your things', text: 'They take the room.' },
            { title: 'One word', text: 'It says where one is.' },
            { title: 'One bar', text: 'It does the rest.' },
          ]}
        >
          Photos from a phone, a cat, a shopping list.
        </SectionHead>
      ),
    },
  ],
});
