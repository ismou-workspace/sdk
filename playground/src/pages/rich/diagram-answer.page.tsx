import { DiagramAnswer } from '@ismou-workspace/ui/rich';
import { defineEntry } from '../../catalogue/entry.ts';

export default defineEntry({
  id: 'diagram-answer',
  name: 'DiagramAnswer',
  group: 'rich',
  text: 'Pills and what links them, redrawn with the system’s shapes and pastels, whatever wrote it. Line of 1.8.\nOn a phone, it slides if it must.',
  states: [
    {
      id: 'roof',
      name: 'A drawing',
      render: () => (
        <DiagramAnswer
          source={
            'graph TD\n  A[The roof] -->|then| B[The walls]\n  A -->|if damp| C[The floor]\n  B --> D[The door]\n  C --> D'
          }
        />
      ),
    },
  ],
});
