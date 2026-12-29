import { Button, Menu, MenuHead, type MenuItem } from '@ismou-workspace/ui';
import { FolderOpenIcon, UserPlusIcon } from '@phosphor-icons/react';
import { defineEntry } from '../../catalogue/entry.ts';

const items: MenuItem[] = [
  { id: 'open', label: 'Open', icon: FolderOpenIcon },
  { id: 'share', label: 'Share', icon: UserPlusIcon },
];

export default defineEntry({
  id: 'menu-head',
  name: 'MenuHead',
  group: 'act',
  text: 'The head of a menu, as its header: whose menu it is, a face, a picture or an icon at 40, the name, and its address under it. The lines come below it.\nOn a phone, the same, in the sheet.',
  states: [
    {
      id: 'person',
      name: 'A person’s',
      overlay: true,
      render: () => (
        <Menu
          open
          items={items}
          header={
            <MenuHead
              media={{ person: { name: 'Ada Lovelace' } }}
              title="Ada Lovelace"
              detail="ada@example.com"
            />
          }
          trigger={<Button>Ada</Button>}
        />
      ),
    },
    {
      id: 'file',
      name: 'A file’s',
      overlay: true,
      render: () => (
        <Menu
          open
          items={items}
          header={
            <MenuHead media={{ icon: 'folder' }} title="August in Pornic" detail="In Photos" />
          }
          trigger={<Button>August</Button>}
        />
      ),
    },
  ],
});
