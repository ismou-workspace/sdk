import { TableAnswer } from '@ismou-workspace/ui/rich';
import { defineEntry } from '../../catalogue/entry.ts';

export default defineEntry({
  id: 'table-answer',
  name: 'TableAnswer',
  group: 'rich',
  text: 'The system’s table in a box: three or four columns, 28 at the left.\nOn a phone, it slides aside.',
  states: [
    {
      id: 'prices',
      name: 'Prices',
      render: () => (
        <TableAnswer
          label="Insulation prices"
          columns={['Insulation', '10 cm', '12 m²']}
          rows={[
            { id: 'wood', name: 'Wood wool', cells: ['€14', '€168'] },
            { id: 'hemp', name: 'Hemp and flax', cells: ['€17', '€204'] },
            { id: 'cork', name: 'Cork', cells: ['€23', '€276'] },
          ]}
        />
      ),
    },
  ],
});
