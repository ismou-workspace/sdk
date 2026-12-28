import { Bubble, QueuedMessage, Reaction, Thread } from '@ismou-workspace/ui';
import { CopyIcon, PencilSimpleIcon } from '@phosphor-icons/react';
import { defineEntry } from '../../catalogue/entry.ts';
import { nothing } from '../../samples-views.tsx';

const actions = [
  { id: 'copy', label: 'Copy', icon: CopyIcon, onSelect: nothing },
  { id: 'edit', label: 'Edit', icon: PencilSimpleIcon, onSelect: nothing },
];

export default defineEntry({
  id: 'thread',
  name: 'Thread, Bubble',
  group: 'artemis',
  text: 'One main thread, for ever. Her at the left in white, you at the right in ink: no name, no picture. Radius 22, 6 between bubbles, 16 where the voice changes, 80 % wide at most. Actions on hover or by a right click.\nOn a phone, this is the home screen.',
  states: [
    {
      id: 'talk',
      name: 'A conversation',
      render: () => (
        <div className="flex h-80 flex-col">
          <Thread>
            <Bubble from="me" actions={actions}>
              when is the dog’s booster?
            </Bubble>
            <Bubble from="her" actions={actions}>
              On 14 October.
            </Bubble>
            <Bubble from="her" actions={actions}>
              Shall I put it in your calendar? The vet is free in the morning.
            </Bubble>
            <Bubble from="me" actions={actions}>
              yes
            </Bubble>
          </Thread>
        </div>
      ),
    },
    {
      id: 'working',
      name: 'While she works',
      render: () => (
        <div className="flex h-60 flex-col">
          <Thread>
            <Bubble from="me" reaction={<Reaction sign="💛" label="Loved" />}>
              I found the cat!!
            </Bubble>
            <QueuedMessage when="She’ll read it after this step">tidy its photos too</QueuedMessage>
          </Thread>
        </div>
      ),
    },
  ],
});
