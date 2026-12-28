import { InlineAutofill } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';

export default defineEntry({
  id: 'inline-autofill',
  name: 'InlineAutofill',
  group: 'pass',
  text: 'In another site’s field, Pass is discreet: its small icon, 28, and a list under it once touched, this site’s login first. One touch fills, and copies the code.\nOn a phone, pills above the keyboard.',
  states: [
    {
      id: 'open',
      name: 'Open',
      render: () => (
        <div className="mx-auto w-[min(440px,100%)]">
          <InlineAutofill
            defaultOpen
            onFill={() => undefined}
            suggestions={[
              {
                id: 'town',
                title: 'Town hall',
                detail: 'sacha.m',
                media: { person: { name: 'Town' } },
              },
              {
                id: 'key',
                title: 'Sacha’s passkey',
                detail: 'No password',
                media: { icon: 'key' },
              },
            ]}
          />
        </div>
      ),
    },
  ],
});
