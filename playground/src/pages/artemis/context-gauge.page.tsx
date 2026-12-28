import { ContextGauge } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';

export default defineEntry({
  id: 'context-gauge',
  name: 'ContextGauge',
  group: 'artemis',
  text: 'For who runs the house, in developer mode only: a pill of 32 above the composer. Paused, it turns coral and says so.',
  states: [
    {
      id: 'weights',
      name: 'Filling, paused',
      render: () => (
        <div className="flex gap-4">
          <ContextGauge value={62} />
          <ContextGauge value={100} paused />
        </div>
      ),
    },
  ],
});
