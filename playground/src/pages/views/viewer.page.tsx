import { Button, Viewer } from '@ismou-workspace/ui';
import { TrashIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { defineEntry } from '../../catalogue/entry.ts';
import { SAMPLES } from '../../samples.ts';
import { nothing } from '../../samples-views.tsx';

const actions = [{ id: 'trash', label: 'Trash', icon: TrashIcon, onSelect: nothing }];
const picture = {
  id: 'sea',
  name: 'The cove',
  detail: '15 August',
  contentType: 'image/svg+xml',
  source: SAMPLES.sea,
  actions,
};
const text = {
  id: 'recipe',
  name: 'Tart.txt',
  contentType: 'text/plain',
  source: new Blob(['Mulberry tart\n\nA pastry, 600 g of mulberries, two eggs.'], {
    type: 'text/plain',
  }),
};
const other = {
  id: 'archive',
  name: 'Accounts.zip',
  contentType: 'application/zip',
  source: new Blob(['PK']),
};

function Demo({ first }: { first: number }) {
  const [index, setIndex] = React.useState<number | null>(first);
  return (
    <>
      <Button onClick={() => setIndex(first)}>Open</Button>
      <Viewer
        items={[picture, text, other]}
        index={index}
        onIndexChange={setIndex}
        onClose={() => setIndex(null)}
      />
    </>
  );
}

export default defineEntry({
  id: 'viewer',
  name: 'Viewer',
  group: 'views',
  text: 'A picture, a PDF, a text, a sound or a film, from an address or its bytes; else its icon and Download. It grows from its place; the buttons leave after 2.6 s and any gesture calls them back. Radius 28.\nOn a phone, a swipe goes to the next.',
  states: [
    { id: 'picture', name: 'A picture', overlay: true, render: () => <Demo first={0} /> },
    { id: 'text', name: 'A text', overlay: true, render: () => <Demo first={1} /> },
    { id: 'other', name: 'What can’t be shown', overlay: true, render: () => <Demo first={2} /> },
  ],
});
