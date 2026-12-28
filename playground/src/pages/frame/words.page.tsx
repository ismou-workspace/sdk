import { Words } from '@ismou-workspace/ui';
import * as React from 'react';
import { defineEntry } from '../../catalogue/entry.ts';

const places = [
  { id: 'inbox', label: 'Inbox' },
  { id: 'followed', label: 'Followed' },
  { id: 'sent', label: 'Sent' },
  { id: 'folders', label: 'Folders' },
];

function Demo({ start = 'inbox' }) {
  const [current, setCurrent] = React.useState(start);
  return (
    <div data-tint="blue" data-on-light className="light-scene rounded-box p-7">
      <Words places={places} current={current} onSelect={setCurrent} />
    </div>
  );
}

export default defineEntry({
  id: 'words',
  name: 'Words',
  group: 'frame',
  text: 'An app’s places, written large: 50 where one is, 28 the others, 28 apart, all in ink. A word is no button: no ground, it grows (110 % on hover, 260 ms on a click). Five at most.\nOn a phone, 34 and 20: the row slides and fades at the edge.',
  states: [
    { id: 'first', name: 'At the first', render: () => <Demo /> },
    { id: 'third', name: 'At another', render: () => <Demo start="sent" /> },
  ],
});
