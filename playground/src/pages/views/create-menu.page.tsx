import { Button, CreateMenu } from '@ismou-workspace/ui';
import { FolderPlusIcon, PlusIcon, TreeIcon, UploadSimpleIcon } from '@phosphor-icons/react';
import { defineEntry } from '../../catalogue/entry.ts';
import { nothing } from '../../samples-views.tsx';

const own = [
  { id: 'upload', label: 'Upload files', icon: UploadSimpleIcon, onSelect: nothing },
  { id: 'folder', label: 'New folder', icon: FolderPlusIcon, onSelect: nothing },
];
const others = [
  {
    id: 'document',
    label: 'Document',
    app: 'Office',
    media: { kind: 'document' as const },
    templates: [{ id: 'letter', label: 'A letter', onSelect: nothing }],
  },
  { id: 'form', label: 'Form', app: 'Office', media: { kind: 'form' as const }, onSelect: nothing },
  { id: 'garden', label: 'Garden plan', app: 'Garden', icon: TreeIcon, onSelect: nothing },
];

export default defineEntry({
  id: 'create-menu',
  name: 'CreateMenu',
  group: 'views',
  text: 'The menu of the plus: the app’s kinds, then what other apps make, each under its app’s name. An arrow says there are models; one level only.\nOn a phone, a sheet; the models take its place, with a way back.',
  states: [
    {
      id: 'open',
      name: 'Open',
      overlay: true,
      render: () => (
        <div className="grid h-dvh place-items-start p-4">
          <CreateMenu
            open
            own={own}
            others={others}
            trigger={<Button icon={PlusIcon}>Create</Button>}
          />
        </div>
      ),
    },
  ],
});
