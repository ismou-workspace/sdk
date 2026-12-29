import { TileSkeleton } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';

export default defineEntry({
  id: 'tile-skeleton',
  name: 'TileSkeleton',
  group: 'feedback',
  text: 'While a wall of tiles loads: the shape of the screen, tiles of different heights, 8 apart, two columns on a phone. Not read by a screen reader.\nOn a phone, two columns, 4 apart.',
  states: [
    {
      id: 'wall',
      name: 'A wall of files',
      render: () => <TileSkeleton />,
    },
    {
      id: 'short',
      name: 'Five tiles',
      render: () => <TileSkeleton count={5} />,
    },
  ],
});
