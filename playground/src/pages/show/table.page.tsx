import { Facts, Surface, Table } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';

export default defineEntry({
  id: 'table',
  name: 'Table, Facts',
  group: 'show',
  text: 'A table only to compare numbers, at the right, one rule per line, 14 above and below. Facts are a thing’s properties: the name in grey, the value in ink, 12 between lines, 28 between columns.\nOn a phone, the first column stays, long values wrap.',
  states: [
    {
      id: 'table',
      name: 'Table',
      render: () => (
        <Surface className="mx-auto w-[min(520px,100%)]">
          <Table
            label="Electricity"
            columns={['Electricity', 'June', 'July', 'August']}
            rows={[
              { id: 'full', name: 'Full hours', cells: ['118 kWh', '121 kWh', '87 kWh'] },
              { id: 'low', name: 'Low hours', cells: ['196 kWh', '204 kWh', '141 kWh'] },
            ]}
          />
        </Surface>
      ),
    },
    {
      id: 'facts',
      name: 'Facts',
      render: () => (
        <Surface className="mx-auto w-[min(440px,100%)]">
          <Facts
            facts={[
              { id: 'kind', name: 'Kind', value: 'Photo' },
              { id: 'place', name: 'Place', value: 'August in Pornic' },
              { id: 'taken', name: 'Taken', value: 'Sunday 16 August at 8:02' },
              { id: 'access', name: 'Access', value: 'You, Camille (edits), Grandma Odile (sees)' },
            ]}
          />
        </Surface>
      ),
    },
  ],
});
