import { Link } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';

export default defineEntry({
  id: 'link',
  name: 'Link',
  group: 'act',
  text: 'Underlined, always: 1.5 thick, 4 from the word.\nOn a phone, the same.',
  states: [
    {
      id: 'in-text',
      name: 'In a sentence',
      render: () => (
        <p className="max-w-[34em] text-reading">
          The rental is in <Link href="#link">August in Pornic</Link>, with Camille’s addresses.
        </p>
      ),
    },
  ],
});
