import { SelectionBar } from '@ismou-workspace/ui';
import {
  ArchiveIcon,
  FolderSimpleIcon,
  StarIcon,
  TagIcon,
  TrashIcon,
  UserPlusIcon,
} from '@phosphor-icons/react';
import { defineEntry } from '../../catalogue/entry.ts';

const nothing = () => {};
const actions = [
  { id: 'share', label: 'Share', icon: UserPlusIcon, onAct: nothing },
  { id: 'move', label: 'Move', icon: FolderSimpleIcon, onAct: nothing },
  { id: 'trash', label: 'Trash', icon: TrashIcon, onAct: nothing },
];
const many = [
  ...actions,
  { id: 'archive', label: 'Archive', icon: ArchiveIcon, onAct: nothing },
  { id: 'star', label: 'Follow', icon: StarIcon, onAct: nothing },
  { id: 'tag', label: 'Label', icon: TagIcon, onAct: nothing },
];

export default defineEntry({
  id: 'selection-bar',
  name: 'SelectionBar',
  group: 'act',
  text: 'Once something is chosen, the bar gives its place to this one, at the same place and size, in ink: count, 4 actions at most, Ask Artemis, Done. Escape closes it.\nOn a phone, a long press picks the first, a touch the next.',
  states: [
    {
      id: 'three',
      name: 'Three chosen',
      render: () => (
        <SelectionBar
          count={3}
          actions={actions}
          onDone={nothing}
          className="mx-auto w-[min(640px,100%)]"
        />
      ),
    },
    {
      id: 'more',
      name: 'More than four, with Artemis',
      render: () => (
        <SelectionBar
          count={2}
          detail="3.4 MB"
          actions={many}
          onAskArtemis={nothing}
          onDone={nothing}
          className="mx-auto w-[min(640px,100%)]"
        />
      ),
    },
  ],
});
