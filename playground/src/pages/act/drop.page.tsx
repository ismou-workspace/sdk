import { Drop, WindowDrop } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';

export default defineEntry({
  id: 'drop',
  name: 'Drop, WindowDrop',
  group: 'act',
  text: 'The whole window takes a file. The zone, radius 28, dashed 10 from the edge, shows only when one comes near, and says where it goes.\nOn a phone, there is none, the plus does it.',
  states: [
    { id: 'zone', name: 'The zone', render: () => <Drop where="In “August in Pornic”" /> },
    { id: 'title', name: 'Its title alone', render: () => <Drop /> },
    { id: 'aimed', name: 'Aimed at', render: () => <Drop where="In “August in Pornic”" aimed /> },
    {
      id: 'window',
      name: 'Drop a file on this window',
      render: () => (
        <WindowDrop where="In “August in Pornic”" onDrop={() => {}}>
          <p className="py-14 text-center">Drag a file from your computer here.</p>
        </WindowDrop>
      ),
    },
  ],
});
