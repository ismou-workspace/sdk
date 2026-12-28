import { DayStrip } from '@ismou-workspace/ui';
import * as React from 'react';
import { defineEntry } from '../../catalogue/entry.ts';
import { day } from '../../samples-views.tsx';

const week = Array.from({ length: 7 }, (_, index) => day(index));

function Demo() {
  const [selected, setSelected] = React.useState(day(0));
  return (
    <DayStrip
      days={week}
      selected={selected}
      onSelect={setSelected}
      busy={(date) => [24, 25, 26, 28].includes(date.getDate())}
      tint="coral"
    />
  );
}

export default defineEntry({
  id: 'day-strip',
  name: 'DayStrip',
  group: 'views',
  text: 'The week in one row over a single day. The open day in ink, a dot says something happens. It exists on a phone only: on a computer, columns take its place.',
  states: [{ id: 'week', name: 'A week', render: () => <Demo /> }],
});
