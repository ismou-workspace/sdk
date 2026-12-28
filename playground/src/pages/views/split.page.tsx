import {
  Button,
  IconButton,
  KindIcon,
  List,
  Notice,
  Reader,
  Row,
  Split,
} from '@ismou-workspace/ui';
import { ArchiveIcon, DotsThreeIcon, ImageIcon, StarIcon, TrashIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { defineEntry } from '../../catalogue/entry.ts';
import { nothing } from '../../samples-views.tsx';

function Letter() {
  return (
    <Reader
      title="Your stay"
      head={
        <>
          <span>
            <b className="block font-medium">Pornic agency</b>
            <small className="block text-grey text-small">Yesterday at 17:40, to you</small>
          </span>
          <span className="flex">
            <IconButton icon={StarIcon} label="Follow" />
            <IconButton icon={ArchiveIcon} label="Archive" />
            <IconButton icon={TrashIcon} label="Trash" />
            <IconButton icon={DotsThreeIcon} label="More actions" weight="bold" />
          </span>
        </>
      }
    >
      <Notice tone="warning" icon={ImageIcon} small action={{ label: 'Show them', onAct: nothing }}>
        Pictures from elsewhere are hidden.
      </Notice>
      <p>The keys are in the box left of the gate. The lease is attached.</p>
      <div className="flex items-center gap-3 rounded-inner bg-mist p-2">
        <KindIcon kind="pdf" />
        <span>
          <b className="block font-medium">Lease</b>
          <small className="block text-grey text-small">240 KB</small>
        </span>
      </div>
    </Reader>
  );
}

function Demo() {
  const [open, setOpen] = React.useState(true);
  return (
    <Split
      onBack={() => setOpen(false)}
      list={
        <List>
          <Row
            title="Pornic agency"
            detail="Your stay"
            current={open}
            onOpen={() => setOpen(true)}
          />
          <Row title="Camille" detail="Sunday lunch" onOpen={() => setOpen(true)} />
        </List>
      }
      reading={open && <Letter />}
    />
  );
}

export default defineEntry({
  id: 'split',
  name: 'Split, Reader',
  group: 'views',
  text: 'A list at the left, what is open at the right, on a surface. The list is 300 to 380, 28 between, the reading 600 wide at most: text, photo and attachment share their edges.\nOn a phone, one then the other, back by the round button.',
  states: [
    { id: 'open', name: 'A mail open', render: () => <Demo /> },
    {
      id: 'reader',
      name: 'The reading alone',
      render: () => (
        <>
          <Letter />
          <Button className="mt-4">Reply</Button>
        </>
      ),
    },
  ],
});
