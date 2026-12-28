import { RescueKey } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';

export default defineEntry({
  id: 'rescue-key',
  name: 'RescueKey',
  group: 'input',
  text: 'A key written on paper: groups of four, in a fixed width, without look-alike signs. Shown once: going on waits for the key to be said saved. Radius 28, 20 of margin.\nOn a phone, the same, without shrinking.',
  states: [
    {
      id: 'key',
      name: 'A key',
      render: () => (
        <div className="mx-auto w-[min(400px,100%)]">
          <RescueKey
            value="K7QF2MNA94TXLB6R0WEPH3VD8RJ5C1YZ7GT4PXN2KMA9Q3WE5RT6"
            onContinue={() => undefined}
          />
        </div>
      ),
    },
  ],
});
