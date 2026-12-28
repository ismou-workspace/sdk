import { Select, Surface } from '@ismou-workspace/ui';
import { useState } from 'react';
import { defineEntry } from '../../catalogue/entry.ts';

const calendars = ['House', 'School', 'Workshop'].map((label) => ({ value: label, label }));
const warn = ['When it happens', '10 minutes before', 'An hour before', 'The day before'].map(
  (label) => ({ value: label, label }),
);

function Demo() {
  const [calendar, setCalendar] = useState('House');
  const [before, setBefore] = useState('10 minutes before');
  return (
    <Surface className="mx-auto grid w-[min(480px,100%)] gap-4">
      <Select label="Calendar" value={calendar} options={calendars} onChange={setCalendar} />
      <div className="flex items-center justify-between gap-4">
        <span>Warn</span>
        <Select shape="pill" label="Warn" value={before} options={warn} onChange={setBefore} />
      </div>
      <Select
        label="Nothing yet"
        value={undefined}
        empty="Choose a calendar"
        options={calendars}
        onChange={setCalendar}
      />
    </Surface>
  );
}

export default defineEntry({
  id: 'select',
  name: 'Select',
  group: 'input',
  text: 'A button that shows the value and opens a menu: a field in a form, a pill in a row. Past nine choices, a line to search. 44 high, the arrow at the right.\nOn a phone, the list rises from the bottom.',
  states: [{ id: 'shapes', name: 'Field and pill', render: () => <Demo /> }],
});
