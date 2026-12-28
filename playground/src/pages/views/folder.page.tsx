import { Folder, FolderGrid } from '@ismou-workspace/ui';
import { TrashIcon } from '@phosphor-icons/react';
import { defineEntry } from '../../catalogue/entry.ts';
import { SAMPLES } from '../../samples.ts';
import { budget, nothing, recipe } from '../../samples-views.tsx';

const actions = [{ id: 'trash', label: 'Trash', icon: TrashIcon, onSelect: nothing }];

export default defineEntry({
  id: 'folder',
  name: 'Folder, FolderGrid',
  group: 'views',
  text: 'A folder shows what it holds. Its pictures follow the box’s curve: that tells it from a photo. Box radius 28, pictures 20, 260 wide at least.\nOn a phone, two a row, without the faces.',
  states: [
    {
      id: 'folders',
      name: 'Folders',
      render: () => (
        <FolderGrid>
          <Folder
            name="Mushrooms"
            detail="4 photos, 1 document"
            previews={[
              { id: 'a', image: SAMPLES.field },
              { id: 'b', image: SAMPLES.meadow },
              { id: 'c', image: SAMPLES.poppies },
            ]}
            onOpen={nothing}
            actions={actions}
          />
          <Folder
            name="Home"
            detail="3 documents"
            previews={[
              { id: 'a', paper: budget, tint: 'mint' },
              { id: 'b', paper: recipe, tint: 'coral' },
              { id: 'c', paper: recipe, tint: 'blue' },
            ]}
            people={[{ name: 'Camille' }, { name: 'Odile' }]}
            onOpen={nothing}
          />
          <Folder name="Empty" detail="Nothing yet" onOpen={nothing} />
        </FolderGrid>
      ),
    },
  ],
});
