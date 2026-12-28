import { Dictation, Launcher } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';
import { APPS, DRIVE } from '../../samples-frame.ts';
import { nothing } from '../../samples-views.tsx';

const exits = {
  onCancel: nothing,
  onKeep: nothing,
  onSend: nothing,
  app: <Launcher current={DRIVE} apps={APPS} />,
};

export default defineEntry({
  id: 'dictation',
  name: 'Dictation',
  group: 'artemis',
  text: 'The voice takes the place of the text, with its duration. Three ways out, always at the same places: the cross cancels, the square keeps the words, the arrow sends them.\nOn a phone, the same; the screen stays on.',
  states: [
    { id: 'listening', name: 'Listening', render: () => <Dictation seconds={7} {...exits} /> },
    { id: 'writing', name: 'Writing', render: () => <Dictation seconds={7} writing {...exits} /> },
  ],
});
