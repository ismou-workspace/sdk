import { FileList, Surface } from '@ismou-workspace/ui';
import { TrashIcon } from '@phosphor-icons/react';
import { defineEntry } from '../../catalogue/entry.ts';
import { SAMPLES } from '../../samples.ts';
import { nothing } from '../../samples-views.tsx';

const actions = [{ id: 'trash', label: 'Trash', icon: TrashIcon, onSelect: nothing }];
const files = [
  {
    id: 'dune',
    name: 'Dune in the morning',
    place: 'August in Pornic',
    day: '16 August',
    size: '3.1 MB',
    media: { image: SAMPLES.dune },
  },
  {
    id: 'budget',
    name: 'Budget',
    place: 'Home',
    day: 'Monday',
    size: '38 KB',
    media: { kind: 'spreadsheet' as const },
  },
  {
    id: 'vaccines',
    name: 'Vaccination book',
    place: 'The animals',
    day: '25 June',
    size: '1.1 MB',
    media: { kind: 'pdf' as const },
  },
].map((file) => ({ ...file, onOpen: nothing, actions }));

export default defineEntry({
  id: 'file-list',
  name: 'FileList',
  group: 'views',
  text: 'The wall, for who prefers to read: picture, name, place, day, size, always in that order (150, 90, 80). The circle comes over the picture.\nOn a phone, the name and one line.',
  states: [
    {
      id: 'files',
      name: 'Files',
      render: () => (
        <Surface>
          <FileList label="Files" files={files} />
        </Surface>
      ),
    },
  ],
});
