import { RecipientField, Surface } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';
import { nothing } from '../../samples-views.tsx';

const recipients = [
  { id: 'ada', label: 'Ada Lovelace' },
  { id: 'tom', label: 'tom@atelier.example' },
];

export default defineEntry({
  id: 'recipient-field',
  name: 'RecipientField',
  group: 'input',
  text: 'Who a message goes to: a chip per person inside the field, what is written beside them. Enter or a comma makes a chip; the error is under the field.\nOn a phone, the same.',
  states: [
    {
      id: 'chips',
      name: 'Two people and a line',
      render: () => (
        <Surface className="mx-auto w-[min(440px,100%)]">
          <RecipientField
            label="To"
            help="Separate people with a comma."
            recipients={recipients}
            onRemove={nothing}
            value="Lou"
            onValueChange={nothing}
            placeholder="Name or email address"
          />
        </Surface>
      ),
    },
    {
      id: 'empty',
      name: 'Nobody yet',
      render: () => (
        <Surface className="mx-auto w-[min(440px,100%)]">
          <RecipientField
            label="To"
            help="Separate people with a comma."
            recipients={[]}
            onRemove={nothing}
            value=""
            onValueChange={nothing}
            placeholder="Name or email address"
          />
        </Surface>
      ),
    },
  ],
});
