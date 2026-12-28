import { Surface, TextArea } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';

export default defineEntry({
  id: 'text-area',
  name: 'TextArea',
  group: 'input',
  text: 'Grows with its text, 116 high at first, no scrollbar before ten lines, radius 22.\nOn a phone, it may fill the screen above the keyboard.',
  states: [
    {
      id: 'short',
      name: 'Short and long',
      render: () => (
        <Surface className="mx-auto grid w-[min(440px,100%)] gap-5">
          <TextArea label="A word for them" placeholder="See you Saturday" />
          <TextArea
            label="A long one"
            help="It grows as you write."
            defaultValue={Array.from({ length: 5 }, (_, i) => `Line ${i + 1} of the note.`).join(
              '\n',
            )}
          />
        </Surface>
      ),
    },
  ],
});
