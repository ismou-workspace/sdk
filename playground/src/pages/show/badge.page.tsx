import { Badge, Counter, Dot, Surface } from '@ismou-workspace/ui';
import { CheckIcon } from '@phosphor-icons/react';
import { defineEntry } from '../../catalogue/entry.ts';

export default defineEntry({
  id: 'badge',
  name: 'Badge, Counter, Dot',
  group: 'show',
  text: 'A state in one or two words, with an icon or a word beside the colour. 32 high, 14; a counter of 24, past 99 “99+”.\nOn a phone, the same.',
  states: [
    {
      id: 'all',
      name: 'Tones',
      render: () => (
        <Surface className="mx-auto grid w-[min(440px,100%)] gap-4">
          <div className="flex flex-wrap gap-2">
            <Badge>Draft</Badge>
            <Badge tone="info">Sent</Badge>
            <Badge tone="success" icon={CheckIcon}>
              In place
            </Badge>
            <Badge tone="warning">Not seen yet</Badge>
            <Badge tone="danger">Wrong</Badge>
            <Badge tone="tint">Shared</Badge>
          </div>
          <div className="flex items-center gap-3">
            <Counter value={3} label="3 unread" />
            <Counter value={240} label="240 unread" />
            <Dot label="New" />
            <Dot tint="pink" size={8} label="An answer waits" />
          </div>
        </Surface>
      ),
    },
  ],
});
