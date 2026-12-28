import { Surface, type Swatch, Swatches } from '@ismou-workspace/ui';
import { useState } from 'react';
import { defineEntry } from '../../catalogue/entry.ts';

function Demo({ white = false }: { white?: boolean }) {
  const [value, setValue] = useState<Swatch>('mint');
  return (
    <Surface className="mx-auto w-fit max-w-full">
      <Swatches value={value} onChange={setValue} white={white} />
    </Surface>
  );
}

export default defineEntry({
  id: 'swatches',
  name: 'Swatches',
  group: 'input',
  text: 'Six pastels, the same everywhere, 44 each, 8 apart: the pastel is the ground, an electric dot says which. No pink, it is Artemis’s. A note may stay white.\nOn a phone, on two rows if need be.',
  states: [
    { id: 'six', name: 'Six', render: () => <Demo /> },
    { id: 'white', name: 'With white', render: () => <Demo white /> },
  ],
});
