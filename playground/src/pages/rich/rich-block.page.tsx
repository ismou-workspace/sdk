import { RichBlock } from '@ismou-workspace/ui/rich';
import { defineEntry } from '../../catalogue/entry.ts';

export default defineEntry({
  id: 'rich-block',
  name: 'RichBlock',
  group: 'rich',
  text: 'What is no text is a message of its own, without a bubble, radius 28. While it comes, its shape (180) is there; if it can’t be drawn, what she had written is shown.\nOn a phone, the whole width.',
  states: [
    { id: 'coming', name: 'Coming', render: () => <RichBlock coming="The table is coming" /> },
    {
      id: 'failed',
      name: 'Failed',
      render: () => <RichBlock failed={'graph TD\n  Roof --> Walls\n  Walls -->'} />,
    },
  ],
});
