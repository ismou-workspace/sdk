import { Check, Radio, Surface, Tick } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';

export default defineEntry({
  id: 'check',
  name: 'Check, Radio',
  group: 'input',
  text: 'Always a circle, the shortest of pills: a tick when several can be taken, a dot when only one. 24 in a line of 44, the whole line answers.\nOn a phone, the line is 56.',
  states: [
    {
      id: 'both',
      name: 'Ticks and dots',
      render: () => (
        <Surface className="mx-auto grid w-[min(440px,100%)] gap-5">
          <div>
            <Check defaultChecked>Sun cream</Check>
            <Check>The dog’s bowl</Check>
            <Check disabled>Landing net</Check>
          </div>
          <div role="radiogroup" aria-label="Warn">
            <Radio name="warn">Right away</Radio>
            <Radio name="warn" defaultChecked>
              In the morning
            </Radio>
            <Radio name="warn">Never</Radio>
          </div>
        </Surface>
      ),
    },
    {
      id: 'tick',
      name: 'The circle in a list',
      render: () => (
        <Surface className="mx-auto grid w-[min(440px,100%)] gap-1" padding="rows">
          {['Mum', 'Lou', 'Tom'].map((name) => (
            // biome-ignore lint/a11y/noLabelWithoutControl: `Tick` holds the input.
            <label key={name} className="flex min-h-11 items-center gap-3 px-2">
              <Tick type="radio" name="sender" defaultChecked={name === 'Lou'} />
              <span>{name}</span>
            </label>
          ))}
        </Surface>
      ),
    },
  ],
});
