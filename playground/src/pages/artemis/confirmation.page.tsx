import { Confirmation } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';
import { nothing } from '../../samples-views.tsx';

const change = {
  about: { media: { icon: 'calendar-blank' }, label: 'Event, in Calendar' },
  title: 'Change “Moka’s booster”?',
  changes: [
    { label: 'Day', before: 'Tuesday 13 October', after: 'Wednesday 14 October' },
    { label: 'Time', before: '9:00', after: '10:30' },
  ],
  verb: 'Change',
  onAllow: nothing,
  onRefuse: nothing,
};

export default defineEntry({
  id: 'confirmation',
  name: 'Confirmation',
  group: 'artemis',
  text: 'Before struck through, after beside it, the verb on the button. Allow everything for this answer, or always this gesture, except to send, share or delete. Without an answer in 10 minutes, nothing changes.',
  states: [
    {
      id: 'change',
      name: 'A change',
      render: () => (
        <Confirmation
          {...change}
          onAllowAll={nothing}
          always={{ gesture: 'change an event', onAllow: nothing }}
        />
      ),
    },
    {
      id: 'delete',
      name: 'A deletion',
      render: () => (
        <Confirmation
          about={{ media: { kind: 'image' }, label: 'File, in Drive' }}
          title="Delete “Thumb in front of the lens” for good?"
          changes={[{ label: 'Then', after: 'It can’t be found again' }]}
          verb="Delete"
          danger
          onAllow={nothing}
          onRefuse={nothing}
        />
      ),
    },
    { id: 'over', name: 'Over', render: () => <Confirmation {...change} end="unanswered" /> },
  ],
});
