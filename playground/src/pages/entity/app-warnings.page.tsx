import { AppWarnings } from '@ismou-workspace/ui';
import { LockOpenIcon, ShieldWarningIcon } from '@phosphor-icons/react';
import { defineEntry } from '../../catalogue/entry.ts';

export default defineEntry({
  id: 'app-warnings',
  name: 'AppWarnings',
  group: 'entity',
  text: 'What deserves a look before adding an app: one card per reason, one sentence each. Nothing to say is said too.',
  states: [
    {
      id: 'reasons',
      name: 'Two reasons',
      render: () => (
        <AppWarnings
          warnings={[
            {
              id: 'http',
              icon: LockOpenIcon,
              title: 'The connection isn’t encrypted',
              text: 'What is sent to this app can be read on the way.',
            },
            {
              id: 'sensitive',
              icon: ShieldWarningIcon,
              title: 'Sensitive rights',
              text: 'It can read your mail and send some for you.',
            },
          ]}
        />
      ),
    },
    { id: 'none', name: 'Nothing unusual', render: () => <AppWarnings warnings={[]} /> },
  ],
});
