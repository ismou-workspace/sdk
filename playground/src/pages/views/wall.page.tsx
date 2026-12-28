import { useRowSelection, Wall } from '@ismou-workspace/ui';
import { DownloadSimpleIcon, TrashIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { defineEntry } from '../../catalogue/entry.ts';
import { nothing, WALL } from '../../samples-views.tsx';

const actions = [
  { id: 'download', label: 'Download', icon: DownloadSimpleIcon, onSelect: nothing },
  { id: 'trash', label: 'Trash', icon: TrashIcon, danger: true, onSelect: nothing },
];

function Demo({ picked = [] }: { picked?: string[] }) {
  const selection = useRowSelection(WALL.map((item) => item.id));
  const { select } = selection;
  React.useEffect(() => select(picked), []);
  return (
    <Wall
      label="Files"
      items={WALL.map((item) => ({ ...item, actions, selection: selection.rowPick(item.id) }))}
    />
  );
}

export default defineEntry({
  id: 'wall',
  name: 'Wall',
  group: 'views',
  text: 'Photos and documents in full rows, nothing cropped: rows of about 230, 8 apart, radius 20, the last one full too. A photo’s name comes on hover; a document always has one.\nOn a phone, 4 apart and 190.',
  states: [
    { id: 'files', name: 'Photos and documents', render: () => <Demo /> },
    { id: 'choosing', name: 'Two picked', render: () => <Demo picked={['dune', 'tart']} /> },
  ],
});
