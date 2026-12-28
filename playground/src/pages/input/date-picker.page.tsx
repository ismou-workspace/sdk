import { DatePicker, PeriodNav, Surface } from '@ismou-workspace/ui';
import { useState } from 'react';
import { defineEntry } from '../../catalogue/entry.ts';

const today = new Date(2026, 7, 24);

function Demo({ open = false }: { open?: boolean }) {
  const [day, setDay] = useState<Date>(new Date(2026, 7, 27));
  return (
    <Surface className="mx-auto w-[min(360px,100%)]">
      <DatePicker label="Day" value={day} onChange={setDay} today={today} defaultOpen={open} />
    </Surface>
  );
}

function Period() {
  const [week, setWeek] = useState(0);
  return (
    <div className="mx-auto w-[min(440px,100%)]">
      <PeriodNav
        title={`Week ${35 + week}`}
        value={new Date(2026, 7, 24 + 7 * week)}
        today={today}
        onPick={() => setWeek(0)}
        onStep={(step) => setWeek(week + step)}
      />
    </div>
  );
}

export default defineEntry({
  id: 'date-picker',
  name: 'DatePicker, PeriodNav',
  group: 'input',
  text: 'The field says the day in words; the month opens below, in the form, never over it. Days of 40, 4 apart, the first of the week as the language has it. The title of a period opens the same month, arrows of 44 step.\nOn a phone, the month takes the width; a swipe steps a period.',
  states: [
    { id: 'closed', name: 'Closed', render: () => <Demo /> },
    { id: 'open', name: 'Open', render: () => <Demo open /> },
    { id: 'period', name: 'Period', render: () => <Period /> },
  ],
});
