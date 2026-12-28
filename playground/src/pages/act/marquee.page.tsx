import { Marquee, SELECTABLE_ATTRIBUTE, useMarquee } from '@ismou-workspace/ui';
import * as React from 'react';
import { defineEntry } from '../../catalogue/entry.ts';

const IDS = ['one', 'two', 'three', 'four', 'five', 'six'];

function Demo({ drawn }: { drawn?: boolean }) {
  const [picked, setPicked] = React.useState<string[]>(drawn ? ['one', 'two'] : []);
  const ref = useMarquee({
    onStart: (additive) => additive || setPicked([]),
    onChange: setPicked,
  });
  return (
    <div ref={ref} className="relative flex flex-wrap gap-4 p-4">
      {IDS.map((id) => (
        <div
          key={id}
          {...{ [SELECTABLE_ATTRIBUTE]: id }}
          className={
            picked.includes(id)
              ? 'h-28 w-36 rounded-inner bg-mist-deep ring-4 ring-ink'
              : 'h-28 w-36 rounded-inner bg-mist-deep'
          }
        />
      ))}
      {drawn && <Marquee className="absolute top-12 left-8 h-28 w-64" />}
    </div>
  );
}

export default defineEntry({
  id: 'marquee',
  name: 'Marquee, useMarquee',
  group: 'act',
  text: 'Drag from an empty place: all the frame touches is picked, Shift adds. A 1.5 ink outline on a veil of 8 %, radius 12.\nOn a phone, none, the long press does it.',
  phone: false,
  states: [
    { id: 'drawn', name: 'Drawn', render: () => <Demo drawn /> },
    { id: 'live', name: 'To try', render: () => <Demo /> },
  ],
});
