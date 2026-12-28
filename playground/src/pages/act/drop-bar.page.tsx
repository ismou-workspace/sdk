import { DragArea, DropBar, Surface, useDrag, useHeld } from '@ismou-workspace/ui';
import { ArchiveIcon, FolderSimpleIcon, TrashIcon, TrayIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { defineEntry } from '../../catalogue/entry.ts';

const places = [
  { id: 'inbox', label: 'Inbox', icon: TrayIcon, here: true },
  { id: 'archive', label: 'Archive', icon: ArchiveIcon },
  { id: 'house', label: 'House', icon: FolderSimpleIcon },
  { id: 'school', label: 'School of the valley and its canteen', icon: FolderSimpleIcon },
  { id: 'trash', label: 'Trash', icon: TrashIcon },
];

function Thing() {
  const { ref, props, held } = useDrag({ id: 'mail', label: 'The hens are well' });
  return (
    <div ref={ref} {...props} className={held ? 'opacity-40' : 'cursor-grab'}>
      <Surface>Hold me, and drop me on a place</Surface>
    </div>
  );
}

function WhileHeld() {
  return useHeld() ? <DropBar places={places} /> : <p className="text-center">The bar is here.</p>;
}

function Demo() {
  const [at, setAt] = React.useState<string>();
  return (
    <DragArea onDrop={(_, place) => setAt(place)}>
      <div className="grid gap-4" data-tint="blue">
        <Thing />
        <WhileHeld />
        <p className="text-center text-small">{at ? `Dropped in ${at}` : 'Nothing moved yet'}</p>
      </div>
    </DragArea>
  );
}

export default defineEntry({
  id: 'drop-bar',
  name: 'DropBar, useDrag',
  group: 'act',
  text: 'While a thing is held the bar is one pill per destination, 180 wide at most; the aimed one in ink at 104 %; where the thing is, faded. Dropped elsewhere, nothing moves.\nOn a phone, a long press takes; the row slides near the edge.',
  states: [
    {
      id: 'held',
      name: 'While held',
      render: () => (
        <DragArea onDrop={() => {}}>
          <div data-tint="blue">
            <DropBar places={places} aimed="house" />
          </div>
        </DragArea>
      ),
    },
    { id: 'live', name: 'To try', render: () => <Demo /> },
  ],
});
