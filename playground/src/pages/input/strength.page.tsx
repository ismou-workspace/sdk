import { Field, Strength, type StrengthLevel, Surface } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';

const demo = (level: StrengthLevel | undefined, value: string) => (
  <div className="grid gap-2">
    <Field label="Main password" defaultValue={value} />
    <Strength level={level} />
  </div>
);

export default defineEntry({
  id: 'strength',
  name: 'Strength',
  group: 'input',
  text: 'Five pills, 8 high and 44 wide at most, and a word. They fill in ink: no red or green, the word is enough. Before anything is typed, the pills are empty and the word is “Strength”.\nOn a phone, the same.',
  states: [
    {
      id: 'levels',
      name: 'From too short to very strong',
      render: () => (
        <Surface className="mx-auto grid w-[min(440px,100%)] gap-5">
          {demo(undefined, '')}
          {demo(0, 'lamp')}
          {demo(2, 'lamp pie')}
          {demo(4, 'lamp pie orchard violin')}
        </Surface>
      ),
    },
  ],
});
