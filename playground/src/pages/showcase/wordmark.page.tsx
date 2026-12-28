import { Wordmark } from '@ismou-workspace/ui/showcase';
import { defineEntry } from '../../catalogue/entry.ts';

export default defineEntry({
  id: 'wordmark',
  name: 'Wordmark',
  group: 'showcase',
  text: 'Five round letters, lower case, very tight: Host Grotesk 600, −6.5 %, never a drawing apart. Ink on white, white on a photo, never on a pastel, never with Artemis inside.\nThe same on a phone.',
  states: [
    {
      id: 'word',
      name: 'The word',
      render: () => (
        <div className="grid place-items-center py-14">
          <Wordmark size="clamp(72px, 12vw, 160px)" />
        </div>
      ),
    },
    {
      id: 'photo',
      name: 'On a photo',
      render: () => (
        <div className="rounded-box bg-ink p-7">
          <Wordmark size={36} onPhoto />
        </div>
      ),
    },
  ],
});
