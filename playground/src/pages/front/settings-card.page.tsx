import { FolderGrid, SettingsCard } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';
import { nothing } from '../../samples-views.tsx';

export default defineEntry({
  id: 'settings-card',
  name: 'SettingsCard',
  group: 'front',
  text: 'An app in its light, then what matters about it in one line: its state, not what it does. The folder’s box with a scene instead of photos: 136, radius 20, the icon 72. Artemis too.\nOn a phone, two a row, the scene 104, a 12 dot for the badge.',
  states: [
    {
      id: 'apps',
      name: 'Every app’s settings',
      render: () => (
        <FolderGrid>
          <SettingsCard
            app="artemis"
            tint="pink"
            name="Artemis"
            state="Answers, 3 memories"
            onOpen={nothing}
          />
          <SettingsCard
            app="mail"
            tint="blue"
            name="Mail"
            state="2 mailboxes"
            badge={{ label: 'To check', tone: 'warning' }}
            onOpen={nothing}
          />
          <SettingsCard
            app="drive"
            tint="butter"
            name="Drive"
            state="38 GB of 200"
            onOpen={nothing}
          />
          <SettingsCard
            tint="mint"
            name="People"
            state="4 accounts"
            scene={<span className="font-medium text-title">4</span>}
            onOpen={nothing}
          />
          <SettingsCard
            app="pass"
            tint="lilac"
            name="Pass"
            state="Locks after 15 min"
            onOpen={nothing}
          />
        </FolderGrid>
      ),
    },
  ],
});
