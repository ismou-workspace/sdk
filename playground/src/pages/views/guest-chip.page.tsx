import { GuestChip } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';
import { nothing } from '../../samples-views.tsx';

const GUESTS = [
  { name: 'Sacha Morel', answer: 'accepted' },
  { name: 'Lou', answer: 'tentative' },
  { name: 'Odile Varin', answer: 'declined' },
  { name: 'grandma@garden.example', answer: 'needs-action' },
] as const;

export default defineEntry({
  id: 'guest-chip',
  name: 'GuestChip',
  group: 'views',
  text: 'A guest of an event: face, name and the mark of their answer (a check, a question, a cross, a clock), 32 high. No mark for someone who wasn’t asked. The same on a phone.',
  states: [
    {
      id: 'answers',
      name: 'Answers',
      render: () => (
        <div className="flex flex-wrap gap-3">
          {GUESTS.map((guest) => (
            <GuestChip key={guest.name} {...guest} onOpen={nothing} />
          ))}
        </div>
      ),
    },
    {
      id: 'writing',
      name: 'While writing the event',
      render: () => (
        <div className="flex flex-wrap gap-3">
          <GuestChip name="Sacha Morel" onRemove={nothing} />
          <GuestChip name="Lou" answer="accepted" onRemove={nothing} />
        </div>
      ),
    },
  ],
});
