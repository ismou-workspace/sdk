import { ChartAnswer } from '@ismou-workspace/ui/rich';
import { defineEntry } from '../../catalogue/entry.ts';

const months = (values: number[], names: string[], unit: string) =>
  values.map((value, index) => ({
    label: names[index] ?? '',
    value,
    text: `${value}${unit}`,
  }));

export default defineEntry({
  id: 'chart-answer',
  name: 'ChartAnswer',
  group: 'rich',
  text: 'The value first (28), then where it comes from (160), one point in ink, the last. The pill is green for good news, not for a rise: a bill that falls is green.\nOn a phone, a tap gives a point’s value.',
  states: [
    {
      id: 'bars',
      name: 'Bars',
      render: () => (
        <ChartAnswer
          label="Electricity, in August"
          value="228 kWh"
          trend={{ text: '30% less', rising: false, good: true }}
          points={months([330, 300, 310, 228], ['M', 'J', 'Jy', 'A'], ' kWh')}
        />
      ),
    },
    {
      id: 'line',
      name: 'A curve',
      render: () => (
        <ChartAnswer
          label="Photos in Drive"
          value="1,204"
          shape="line"
          trend={{ text: '214 more', rising: true, good: true }}
          points={months(
            [180, 330, 450, 640, 790, 1204],
            ['March', 'April', 'May', 'June', 'July', 'August'],
            ' photos',
          )}
        />
      ),
    },
  ],
});
