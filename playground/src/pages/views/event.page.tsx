import { Event } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';
import { SAMPLES } from '../../samples.ts';
import { nothing } from '../../samples-views.tsx';

export default defineEntry({
  id: 'event',
  name: 'Event',
  group: 'views',
  text: 'A moment in a day, in its calendar’s colour; an attached photo becomes its ground. Radius 20, 12 and 16 inside. An hour is 52 high, 60 on a phone. An invitation still to answer is only outlined; a refused one is struck through.',
  states: [
    {
      id: 'events',
      name: 'Moments',
      render: () => (
        <div className="grid grid-cols-2 gap-2 phone:grid-cols-1">
          <div className="grid gap-2">
            <Event title="Vet" detail="9:00, with the book" tint="lilac" onOpen={nothing} />
            <Event title="Eggs at Granny’s" detail="12:30" tint="coral" onOpen={nothing} />
            <Event title="Call the school" tint="butter" short onOpen={nothing} />
          </div>
          <Event
            title="Walk"
            detail="17:00, if he wakes up"
            tint="mint"
            image={SAMPLES.dusk}
            onOpen={nothing}
            className="min-h-34"
          />
        </div>
      ),
    },
    {
      id: 'invitations',
      name: 'Invitations',
      render: () => (
        <div className="grid grid-cols-2 gap-2 phone:grid-cols-1">
          <Event title="Vet" detail="9:00" tint="lilac" state="pending" onOpen={nothing} />
          <Event title="Fair" detail="14:00" tint="coral" state="declined" onOpen={nothing} />
          <Event title="Call the school" tint="butter" state="pending" short onOpen={nothing} />
          <Event title="Choir" tint="mint" state="declined" short onOpen={nothing} />
        </div>
      ),
    },
  ],
});
