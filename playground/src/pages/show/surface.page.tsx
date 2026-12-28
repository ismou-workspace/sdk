import { Surface } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';

export default defineEntry({
  id: 'surface',
  name: 'Surface',
  group: 'show',
  text: 'The only card: white, radius 28. What it holds sits at 8 from its edge (radius 20) or at 28.\nOn a phone, the same.',
  states: [
    {
      id: 'both',
      name: 'Over the page, flat on it',
      render: () => (
        <div className="mx-auto grid w-[min(440px,100%)] gap-5">
          <Surface>Over the page.</Surface>
          <Surface elevation="rest">Flat on it.</Surface>
        </div>
      ),
    },
  ],
});
