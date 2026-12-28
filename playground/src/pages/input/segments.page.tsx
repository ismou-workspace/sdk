import { Segments, Surface } from '@ismou-workspace/ui';
import { ListIcon, SquaresFourIcon } from '@phosphor-icons/react';
import { useState } from 'react';
import { defineEntry } from '../../catalogue/entry.ts';

function Demo() {
  const [span, setSpan] = useState('month');
  const [look, setLook] = useState('wall');
  const spans = [
    { value: 'month', label: 'Month' },
    { value: 'week', label: 'Week' },
    { value: 'day', label: 'Day' },
  ];
  return (
    <Surface className="mx-auto grid w-[min(440px,100%)] justify-items-start gap-4">
      <Segments label="Span" options={spans} value={span} onChange={setSpan} />
      <Segments
        label="Look"
        options={[
          { value: 'wall', label: 'As a wall', icon: SquaresFourIcon },
          { value: 'list', label: 'As a list', icon: ListIcon },
        ]}
        value={look}
        onChange={setLook}
      />
      <Segments full label="Span, full width" options={spans} value={span} onChange={setSpan} />
    </Surface>
  );
}

export default defineEntry({
  id: 'segments',
  name: 'Segments',
  group: 'input',
  text: 'Two to four ways to see the same thing. One is always chosen: one ink ground, 36 high, slides to it in 220 ms. Beyond four, a list.\nOn a phone, in a form, the whole width and equal parts.',
  states: [{ id: 'all', name: 'Words, icons, full', render: () => <Demo /> }],
});
