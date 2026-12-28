import { Chart, Surface } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';

const months = [31, 22, 48, 92, 71, 110, 156, 214].map((value, index) => ({
  id: String(index),
  label: 'JFMAMJJA'[index] ?? '',
  value,
}));

export default defineEntry({
  id: 'chart',
  name: 'Chart',
  group: 'show',
  text: 'Upright pills, 28 wide at most. All is pale but what is spoken of, and a sentence above gives the answer before the drawing.\nOn a phone, a tap on a bar gives its value.',
  states: [
    {
      id: 'months',
      name: 'By month',
      render: () => (
        <Surface className="mx-auto w-[min(440px,100%)]">
          <Chart summary="214 photos in August, the busiest month" bars={months} highlight="7" />
        </Surface>
      ),
    },
  ],
});
