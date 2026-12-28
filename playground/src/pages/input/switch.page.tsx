import { Surface, Switch } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';

export default defineEntry({
  id: 'switch',
  name: 'Switch',
  group: 'input',
  text: 'A setting that takes effect at once. 52 × 32, a knob of 24, one bounce of 220 ms, 30 wide while pressed. Its name says what on means.\nOn a phone, the same, the whole line answers.',
  states: [
    {
      id: 'lines',
      name: 'On, off, not possible',
      render: () => (
        <Surface className="mx-auto w-[min(440px,100%)]">
          <Switch
            label="Back up at night"
            hint="About 3 am, on the living room disk"
            defaultChecked
          />
          <Switch label="Tell me when someone shares" />
          <Switch label="Cannot be changed" disabled />
        </Surface>
      ),
    },
  ],
});
