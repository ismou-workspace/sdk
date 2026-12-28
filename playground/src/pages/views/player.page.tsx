import { Player } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';
import { SAMPLES } from '../../samples.ts';
import { LEVELS } from '../../samples-views.tsx';

/** A second of silence: enough for the player to show a sound. */
const SILENCE =
  'data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQgAAACAgICAgICAgA==';

export default defineEntry({
  id: 'player',
  name: 'Player',
  group: 'views',
  text: 'One player for a film and a sound: play (44), where it is, how long; 56 high, 8 from the edge. A sound shows its shape in its kind’s tint.\nOn a phone, the same; a press on the picture pauses.',
  states: [
    {
      id: 'sound',
      name: 'A sound',
      render: () => <Player kind="audio" name="Voice note" src={SILENCE} levels={LEVELS} />,
    },
    {
      id: 'film',
      name: 'A film',
      render: () => (
        <Player
          kind="video"
          name="The grass in the wind"
          src=""
          poster={SAMPLES.field}
          className="aspect-[3/2] w-full max-w-120"
        />
      ),
    },
  ],
});
