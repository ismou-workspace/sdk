import { Notice, Surface } from '@ismou-workspace/ui';
import { WifiSlashIcon } from '@phosphor-icons/react';
import { defineEntry } from '../../catalogue/entry.ts';

export default defineEntry({
  id: 'notice',
  name: 'Notice',
  group: 'feedback',
  text: 'A lasting situation at the top of its page. It leaves when solved, not when closed. Radius 28, the pastel of its sense; the action is an underlined link.\nOn a phone, the link under the text.',
  states: [
    {
      id: 'tones',
      name: 'Its senses',
      render: () => (
        <div className="grid gap-4">
          <Notice tone="warning" icon={WifiSlashIcon} title="No connection">
            Your changes will leave when it comes back.
          </Notice>
          <Notice
            tone="danger"
            title="The living room disk is almost full"
            action={{ label: 'Make room', onAct: () => {} }}
          >
            2 GB left out of 200.
          </Notice>
          <Notice title="A new version is ready" action={{ label: 'See it', href: '#notice' }}>
            It installs tonight.
          </Notice>
          <Notice tone="success">Nothing unusual in this app.</Notice>
          <Notice tone="neutral">Kept at home.</Notice>
        </div>
      ),
    },
    {
      id: 'small',
      name: 'In a box',
      render: () => (
        <Surface padding="rows">
          <Notice tone="warning" small action={{ label: 'Show them', onAct: () => {} }}>
            Pictures from elsewhere are hidden.
          </Notice>
        </Surface>
      ),
    },
  ],
});
