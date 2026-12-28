import { Slider, Stepper, Surface } from '@ismou-workspace/ui';
import { useState } from 'react';
import { defineEntry } from '../../catalogue/entry.ts';

function Demo() {
  const [size, setSize] = useState(60);
  const [people, setPeople] = useState(4);
  return (
    <Surface className="mx-auto grid w-[min(440px,100%)] gap-5">
      <Slider label="Size of the photos" value={size} onChange={setSize} />
      <div className="flex items-center gap-3">
        <span>People</span>
        <Stepper label="People" value={people} onChange={setPeople} min={1} />
      </div>
    </Surface>
  );
}

export default defineEntry({
  id: 'slider',
  name: 'Slider, Stepper',
  group: 'input',
  text: 'A slider when the exact value matters little, 32 high with a knob of 24. A stepper when one counts, each half 44.\nOn a phone, the finger may start anywhere on the track.',
  states: [{ id: 'both', name: 'Both', render: () => <Demo /> }],
});
