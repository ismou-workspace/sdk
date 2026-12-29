import { Sheet } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';

export default defineEntry({
  id: 'sheet',
  name: 'Sheet',
  group: 'views',
  text: 'The document sheet of the viewer, for an app to put a text, a markdown, some code or an archive’s listing on: white, 680 wide, 56 inside, radius 28, 70 % high at least, 18 on 28. Its name is the first line, 34 on 38. Code is 14 on 22, in monospace.\nOn a phone, 24 wide and 28 inside.',
  states: [
    {
      id: 'text',
      name: 'A text',
      render: () => (
        <Sheet className="whitespace-pre-wrap">
          {'Mulberry tart\n\nA pastry, 600 g of mulberries, two eggs, 100 g of sugar.'}
        </Sheet>
      ),
    },
    {
      id: 'markdown',
      name: 'A markdown',
      render: () => (
        <Sheet>
          <b>Mulberry tart</b>
          <p>A pastry, 600 g of mulberries, two eggs, 100 g of sugar.</p>
          <p>Crush a handful at the bottom: they drink the paste.</p>
        </Sheet>
      ),
    },
    {
      id: 'code',
      name: 'Code',
      render: () => (
        <Sheet>
          <b>tart.ts</b>
          <pre>{'export const tart = { mulberries: 600, eggs: 2 };'}</pre>
        </Sheet>
      ),
    },
  ],
});
