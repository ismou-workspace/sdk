import { NotePage } from '@ismou-workspace/ui/editor';
import { defineEntry } from '../../catalogue/entry.ts';
import { SAMPLES } from '../../samples.ts';
import { nothing } from '../../samples-views.tsx';

const lines = [
  { label: 'Tent and pegs', done: true },
  { label: 'Saucepan and the small stove, with the spare canister from the cellar', done: false },
  { label: 'Dog bed', done: false },
];

export default defineEntry({
  id: 'note-page',
  name: 'NotePage',
  group: 'editor',
  text: 'A white page, its title in the head, a picture edge to edge on top. In a list the circle ticks, the text is written in place and the handle at the end moves the line; / at the start of a line opens title, list, image. A line is 44, the text 18/28.\nOn a phone, the handle is always there.',
  states: [
    {
      id: 'list',
      name: 'A list with a picture',
      render: () => (
        <NotePage image={SAMPLES.dune}>
          {lines.map((line) => (
            <NotePage.Item
              key={line.label}
              label={line.label}
              checked={line.done}
              onCheckedChange={nothing}
              handle={{ draggable: true }}
            >
              {line.label}
            </NotePage.Item>
          ))}
          <NotePage.AddItem onAdd={nothing} />
        </NotePage>
      ),
    },
    {
      id: 'text',
      name: 'Text, to read',
      render: () => (
        <NotePage>
          <NotePage.Item label="Tent and pegs" checked>
            Tent and pegs
          </NotePage.Item>
          <p className="mt-4">The keys are in the box to the left of the gate.</p>
        </NotePage>
      ),
    },
  ],
});
