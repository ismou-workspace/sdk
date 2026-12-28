import { FactCard } from '@ismou-workspace/ui/rich';
import { defineEntry } from '../../catalogue/entry.ts';

export default defineEntry({
  id: 'fact-card',
  name: 'FactCard',
  group: 'rich',
  text: 'A thing and its numbers. Those that count in weight 500 (two at most), the others stay without shouting.',
  states: [
    {
      id: 'wool',
      name: 'A material',
      render: () => (
        <FactCard
          title="Wood wool"
          detail="Semi-rigid panel, 10 cm"
          facts={[
            { label: 'For 12 m²', value: '€168', strong: true },
            { label: 'Weight', value: '5.5 kg per m²' },
            { label: 'Fitting', value: 'Between rafters, no glue' },
            { label: 'Life', value: 'About 50 years' },
          ]}
        />
      ),
    },
  ],
});
