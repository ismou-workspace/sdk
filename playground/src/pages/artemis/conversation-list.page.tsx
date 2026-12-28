import { Button, ConversationList } from '@ismou-workspace/ui';
import { TrashIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { defineEntry } from '../../catalogue/entry.ts';
import { nothing } from '../../samples-views.tsx';

const actions = [{ id: 'trash', label: 'Trash', icon: TrashIcon, onSelect: nothing }];

function Demo() {
  const [open, setOpen] = React.useState(true);
  const [search, setSearch] = React.useState('');
  return (
    <>
      <Button onClick={() => setOpen(true)}>Conversations</Button>
      <ConversationList
        open={open}
        onClose={() => setOpen(false)}
        current="main"
        onSelect={() => setOpen(false)}
        onNew={() => setOpen(false)}
        search={search}
        onSearchChange={setSearch}
        conversations={[
          { id: 'main', title: 'Artemis', detail: 'The main conversation', main: true },
          {
            id: 'shed',
            title: 'Insulate the shed before winter',
            detail: 'New answer',
            waiting: true,
          },
          { id: 'pornic', title: 'Two days in Pornic', detail: 'Saturday', actions },
        ]}
      />
    </>
  );
}

export default defineEntry({
  id: 'conversation-list',
  name: 'ConversationList',
  group: 'artemis',
  text: 'A dialog, never a column: the main thread first, a pink dot (8) where an answer waits.\nOn a phone, a sheet.',
  states: [{ id: 'open', name: 'Open', overlay: true, render: () => <Demo /> }],
});
