import { Surface, Trace } from '@ismou-workspace/ui';
import { BooksIcon, ChatCircleIcon, GlobeIcon, MagnifyingGlassIcon } from '@phosphor-icons/react';
import { defineEntry } from '../../catalogue/entry.ts';

export default defineEntry({
  id: 'trace',
  name: 'Trace',
  group: 'artemis',
  text: 'Everything she read, searched and changed, in order, with the time it took (column 52, sign 40). A line that says more opens; a failed step is coral, with why.\nOn a phone, no time column: the duration stays.',
  states: [
    {
      id: 'steps',
      name: 'What she did',
      render: () => (
        <Surface>
          <Trace
            steps={[
              { id: 'memory', icon: BooksIcon, label: 'Memory read', at: 0, took: 0.2 },
              {
                id: 'search',
                icon: MagnifyingGlassIcon,
                label: 'Searched “insulate a shed”',
                at: 0.5,
                took: 1.3,
                details: <p className="text-small">maison-sobre, bricole</p>,
              },
              {
                id: 'read',
                icon: GlobeIcon,
                label: 'Read materiaux.example',
                at: 1.8,
                took: 4,
                failed: 'The site did not answer.',
              },
              { id: 'answer', icon: ChatCircleIcon, label: 'Answered', at: 5.8, took: 2.2 },
            ]}
          />
        </Surface>
      ),
    },
  ],
});
