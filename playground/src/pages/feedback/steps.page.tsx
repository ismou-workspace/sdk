import { Steps, Surface } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';

export default defineEntry({
  id: 'steps',
  name: 'Steps',
  group: 'feedback',
  text: 'What is done in order, without you: done, under way, to come. 44 a step, sign box 24. A failure stops the rest.\nOn a phone, the same.',
  states: [
    {
      id: 'under-way',
      name: 'Under way',
      render: () => (
        <Surface padding="rows" className="mx-auto w-[min(440px,100%)]">
          <Steps
            steps={[
              { id: '1', label: 'Download 0.17.0', state: 'done' },
              { id: '2', label: 'Install it', state: 'running' },
              { id: '3', label: 'Restart Ismou', state: 'todo' },
              { id: '4', label: 'Come back here', state: 'todo' },
            ]}
          />
        </Surface>
      ),
    },
    {
      id: 'failed',
      name: 'Failed',
      render: () => (
        <Surface padding="rows" className="mx-auto w-[min(440px,100%)]">
          <Steps
            steps={[
              { id: '1', label: 'Download 0.17.0', state: 'done' },
              { id: '2', label: 'Install it', state: 'failed' },
              { id: '3', label: 'Restart Ismou', state: 'todo' },
            ]}
          />
        </Surface>
      ),
    },
  ],
});
