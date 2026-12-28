import { List, PartialFailure, Row, Surface } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';

export default defineEntry({
  id: 'partial-failure',
  name: 'PartialFailure',
  group: 'feedback',
  text: 'A source doesn’t answer: the rest shows. One notice at the top, even for two sources, says what is missing.\nOn a phone, the same.',
  states: [
    {
      id: 'one',
      name: 'One source silent',
      render: () => (
        <div className="grid gap-2">
          <PartialFailure
            sources={['Google']}
            title="Google isn’t answering: its contacts are missing"
            onRetry={() => {}}
          />
          <Surface padding="rows">
            <List>
              <Row media={{ person: { name: 'Odile' } }} title="Odile" detail="02 40 00 00 12" />
              <Row media={{ person: { name: 'Tom' } }} title="Tom" detail="06 00 00 00 51" />
            </List>
          </Surface>
        </div>
      ),
    },
    {
      id: 'two',
      name: 'Two sources',
      render: () => <PartialFailure sources={['Google', 'iCloud']} onRetry={() => {}} />,
    },
  ],
});
