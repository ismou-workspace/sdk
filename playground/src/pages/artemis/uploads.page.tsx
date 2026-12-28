import { Uploads } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';
import { SAMPLES } from '../../samples.ts';
import { nothing } from '../../samples-views.tsx';

export default defineEntry({
  id: 'uploads',
  name: 'Uploads',
  group: 'artemis',
  text: 'A file leaves as soon as joined, seen at once, veiled with a spinner; the arrow lights when all have arrived. 10 files of 25 MB at most, 72 high. An Ismou thing joins the same, without sending anything.\nOn a phone, a row that slides.',
  states: [
    {
      id: 'arriving',
      name: 'Arriving',
      render: () => (
        <Uploads
          uploads={[
            { id: 'photo', name: 'The dune', preview: SAMPLES.dune, busy: true },
            { id: 'quote', name: 'Quote.pdf', media: { kind: 'pdf' }, busy: true },
            { id: 'vet', name: 'Vet', media: { icon: 'calendar-blank' }, detail: 'Event' },
          ]}
          onRemove={nothing}
        />
      ),
    },
  ],
});
