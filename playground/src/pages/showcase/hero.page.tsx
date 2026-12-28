import { Hero } from '@ismou-workspace/ui/showcase';
import { defineEntry } from '../../catalogue/entry.ts';
import { SAMPLES } from '../../samples.ts';

export default defineEntry({
  id: 'hero',
  name: 'Hero',
  group: 'showcase',
  text: 'It opens and closes a page, edge to edge: 92 % of the window, 980 at most. The sentence in white, in the calm half; a soft shade at the top and bottom, never a whole veil; 56 from the edges, no radius.\nOn a phone, 560 high.',
  states: [
    {
      id: 'opening',
      name: 'An opening',
      render: () => (
        <div className="-m-4">
          <Hero photo={{ src: SAMPLES.sea, alt: 'A blue cove' }} sentence="Shall we go?" />
        </div>
      ),
    },
  ],
});
