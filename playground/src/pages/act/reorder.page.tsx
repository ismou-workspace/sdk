import { Reorder, Surface } from '@ismou-workspace/ui';
import * as React from 'react';
import { defineEntry } from '../../catalogue/entry.ts';

function Demo() {
  const [items, setItems] = React.useState([
    { id: 'mail', label: 'Mail' },
    { id: 'calendar', label: 'Calendar' },
    { id: 'drive', label: 'Drive' },
  ]);
  return (
    <Surface padding="rows" className="mx-auto w-[min(440px,100%)]">
      <Reorder
        items={items}
        onReorder={(ids) =>
          setItems(ids.flatMap((id) => items.find((item) => item.id === id) ?? []))
        }
      />
    </Surface>
  );
}

export default defineEntry({
  id: 'reorder',
  name: 'Reorder',
  group: 'act',
  text: 'A list put in order: its handle (pointer, or Space and the arrows), or one step up or down.\nOn a phone, the handle is always visible.',
  states: [{ id: 'list', name: 'A list', render: () => <Demo /> }],
});
