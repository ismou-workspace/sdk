import { PageHead } from '@ismou-workspace/ui';
import { ShareNetworkIcon, TrashIcon, UserPlusIcon } from '@phosphor-icons/react';
import { defineEntry } from '../../catalogue/entry.ts';

const nothing = () => {};
const share = { id: 'share', label: 'Share', icon: UserPlusIcon, onAct: nothing };

export default defineEntry({
  id: 'page-head',
  name: 'PageHead',
  group: 'frame',
  text: 'Inside a folder, a note, a person, the word becomes its name: a round back at the left, the path above, a sentence below. 2 actions at most, the rest in a menu.\nOn a phone, back and actions above, the name the full width.',
  states: [
    {
      id: 'folder',
      name: 'A folder',
      render: () => (
        <div data-tint="butter" data-on-light className="light-scene rounded-box px-7">
          <PageHead
            title="August in Pornic"
            path={[{ label: 'My Drive', onSelect: nothing }]}
            sentence="6 photos, 2 documents. With Camille"
            onBack={nothing}
            actions={[share]}
          />
        </div>
      ),
    },
    {
      id: 'more',
      name: 'More actions, a search',
      render: () => (
        <div data-tint="blue" data-on-light className="light-scene rounded-box px-7">
          <PageHead
            title="The mail of the school of the valley"
            onBack={nothing}
            search={{ text: 'canteen', onClear: nothing }}
            actions={[
              share,
              { id: 'link', label: 'Link', icon: ShareNetworkIcon, onAct: nothing },
              { id: 'trash', label: 'Trash', icon: TrashIcon, danger: true, onAct: nothing },
            ]}
          />
        </div>
      ),
    },
  ],
});
