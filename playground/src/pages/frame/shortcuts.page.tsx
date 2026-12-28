import { Button, Shortcuts } from '@ismou-workspace/ui';
import * as React from 'react';
import { defineEntry } from '../../catalogue/entry.ts';

const groups = [
  {
    title: 'Everywhere',
    shortcuts: [
      { keys: '/', label: 'Search, ask' },
      { keys: 'C', label: 'Create' },
      { keys: 'X', label: 'Choose the row' },
      { keys: 'Ctrl Z', label: 'Undo' },
    ],
  },
  {
    title: 'Mail',
    shortcuts: [
      { keys: 'R', label: 'Reply' },
      { keys: 'E', label: 'Archive' },
      { keys: 'S', label: 'Follow' },
      { keys: 'V', label: 'Move to a folder' },
    ],
  },
];

function Demo() {
  const [open, setOpen] = React.useState(true);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Shortcuts</Button>
      <Shortcuts open={open} onClose={() => setOpen(false)} groups={groups} />
    </>
  );
}

export default defineEntry({
  id: 'shortcuts',
  name: 'Shortcuts',
  group: 'frame',
  text: 'The “?” sheet: 720 wide, two columns, 36 a line, by app. The same gesture has the same key everywhere.\nNot offered on a phone.',
  phone: false,
  states: [{ id: 'open', name: 'The sheet', overlay: true, render: () => <Demo /> }],
});
