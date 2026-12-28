import { Button, ContextMenu, IconButton, Menu, type MenuItem, Surface } from '@ismou-workspace/ui';
import {
  DotsThreeIcon,
  FolderOpenIcon,
  FolderSimpleIcon,
  PencilSimpleIcon,
  TrashIcon,
  UserPlusIcon,
} from '@phosphor-icons/react';
import { defineEntry } from '../../catalogue/entry.ts';

const items: MenuItem[] = [
  { id: 'open', label: 'Open', icon: FolderOpenIcon },
  { id: 'share', label: 'Share', icon: UserPlusIcon },
  { id: 'rename', label: 'Rename', icon: PencilSimpleIcon },
  {
    id: 'move',
    label: 'Move to',
    icon: FolderSimpleIcon,
    items: [
      { id: 'house', label: 'House', icon: FolderSimpleIcon },
      { id: 'school', label: 'School', icon: FolderSimpleIcon },
    ],
  },
  'line',
  { id: 'trash', label: 'Trash', icon: TrashIcon, danger: true, shortcut: 'Del' },
];

const choices: MenuItem[] = [
  { heading: 'Show' },
  { id: 'all', label: 'Everything', media: { icon: 'stack' }, checked: true },
  { id: 'report', label: 'Report', media: { kind: 'document' }, hint: 'Yesterday' },
  { id: 'cloud', label: 'iCloud', icon: FolderSimpleIcon, disabled: 'Read only' },
];

export default defineEntry({
  id: 'menu',
  name: 'Menu, ContextMenu',
  group: 'act',
  text: 'The actions of a thing, by a right click or its three dots: the same, in the same order, everywhere. 44 a line, 9 lines at most; a list inside opens in place with its name on top; what removes the thing comes last, under a rule.\nOn a phone, a sheet at the bottom, lines of 56.',
  states: [
    {
      id: 'open',
      name: 'Open',
      overlay: true,
      render: () => (
        <Menu
          open
          items={items}
          trigger={<IconButton icon={DotsThreeIcon} weight="bold" label="Actions" />}
        />
      ),
    },
    {
      id: 'choices',
      name: 'Headings, ticks, pictures',
      overlay: true,
      render: () => <Menu open items={choices} trigger={<Button>Show</Button>} />,
    },
    {
      id: 'closed',
      name: 'Its two doors',
      render: () => (
        <ContextMenu items={items}>
          <Surface className="flex items-center justify-between">
            <span>Right click here, or use the dots</span>
            <Menu
              items={items}
              trigger={<IconButton icon={DotsThreeIcon} weight="bold" label="Actions" />}
            />
          </Surface>
        </ContextMenu>
      ),
    },
  ],
});
